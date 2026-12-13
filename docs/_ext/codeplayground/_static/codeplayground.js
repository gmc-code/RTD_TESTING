/* codeplayground - live HTML, CSS and JavaScript editor with a preview.

   The preview runs in a sandboxed iframe (scripts only: it cannot reach this
   page, its storage or the student's login). A small "bridge" script inside
   the preview reports console messages and errors back with postMessage.

   Work is saved in localStorage under "codeplayground:<id>", so it is kept
   in this browser until the student presses Reset. */
(function () {
  "use strict";

  const TAB_NAMES = { html: "HTML", css: "CSS", js: "JavaScript" };
  const STORE_PREFIX = "codeplayground:";

  // Sample pictures (images/...) are served from _static/cp_assets/.
  const ASSET_BASE = (function () {
    const own = document.currentScript && document.currentScript.src;
    try {
      return own ? new URL("cp_assets/", own).href : "";
    } catch (e) {
      return "";
    }
  })();

  // A page opened straight from the computer (file://) cannot give the sandboxed
  // preview its sample pictures, so swap images/... for the data URLs in
  // cp_assets.js. On a web server the paths are left alone.
  const LOCAL_ASSETS = (location.protocol === "file:" && window.CODEPLAYGROUND_ASSETS) || null;

  function useLocalAssets(text) {
    if (!LOCAL_ASSETS || !text) return text;
    return text.replace(/(^|["'(\s=])(?:\.\/)?(images\/[\w.-]+)/g, function (match, before, path) {
      return LOCAL_ASSETS[path] ? before + LOCAL_ASSETS[path] : match;
    });
  }

  // ------------------------------------------------------------ helpers
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [key, value] of Object.entries(attrs)) {
        if (value === null || value === undefined || value === false) continue;
        if (key === "text") node.textContent = value;
        else if (key === "class") node.className = value;
        else node.setAttribute(key, value === true ? "" : value);
      }
    }
    for (const child of children || []) {
      if (child) node.append(child);
    }
    return node;
  }

  function debounce(fn, ms) {
    let timer = null;
    return function () {
      clearTimeout(timer);
      timer = setTimeout(fn, ms);
    };
  }

  function storageGet(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function storageRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (e) { /* storage blocked */ }
  }

  function countLines(text) {
    return text ? text.split("\n").length : 1;
  }

  function stripCssComments(css) {
    return css.replace(/\/\*[\s\S]*?\*\//g, "");
  }

  function stripJsComments(js) {
    // Good enough for checking student code: drops // and /* */ comments
    // that are not inside simple strings.
    return js
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
  }

  // Wrap a bare fragment so it is a whole document; keep a whole document.
  function splitDocument(htmlCode) {
    const isWhole = /<html[\s>]/i.test(htmlCode) || /<!doctype/i.test(htmlCode);
    if (isWhole) return { whole: true, html: htmlCode };
    return { whole: false, html: htmlCode };
  }

  // The bridge runs first inside the preview. It must stay ES5-simple and
  // must not throw, whatever the student's code does.
  function bridgeScript(token) {
    return "(function(){" +
      "var T=" + JSON.stringify(token) + ";" +
      "function send(kind,text,line){try{parent.postMessage({cpToken:T,kind:kind,text:String(text),line:line||0},'*');}catch(e){}}" +
      "function show(v){if(typeof v==='string')return v;" +
      "if(v instanceof Element){return '<'+v.tagName.toLowerCase()+(v.id?' id=\"'+v.id+'\"':'')+(v.className&&typeof v.className==='string'?' class=\"'+v.className+'\"':'')+'>';}" +
      "if(v instanceof NodeList||v instanceof HTMLCollection){return 'NodeList('+v.length+')';}" +
      "try{var s=JSON.stringify(v);return s===undefined?String(v):s;}catch(e){return String(v);}}" +
      "['log','info','warn','error'].forEach(function(k){var old=console[k];console[k]=function(){" +
      "var parts=[];for(var i=0;i<arguments.length;i++)parts.push(show(arguments[i]));" +
      "send(k,parts.join(' '));try{old.apply(console,arguments);}catch(e){}};});" +
      "window.addEventListener('error',function(e){if(e.message){send('error',e.message,e.lineno);}" +
      "else if(e.target&&e.target.tagName){var t=e.target;send('warn','Could not load '+t.tagName.toLowerCase()+': '+(t.getAttribute('src')||t.getAttribute('href')||''));}},true);" +
      "window.addEventListener('unhandledrejection',function(e){send('error',(e.reason&&e.reason.message)||e.reason);});" +
      "document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;" +
      "var h=a.getAttribute('href');e.preventDefault();" +
      "if(h.charAt(0)==='#'){var t=document.getElementById(h.slice(1));if(t)t.scrollIntoView();return;}" +
      "send('info','The link to \"'+h+'\" works on a real website. In the playground, links do not open other pages.');},true);" +
      "document.addEventListener('submit',function(e){e.preventDefault();send('info','The form was submitted (the playground does not send it anywhere).');},true);" +
      "window.addEventListener('load',function(){send('loaded','');});" +
      "})();";
  }

  // Build the document shown in the preview (or downloaded).
  // Returns { doc, jsStartLine } where jsStartLine is the line of the
  // document on which the student's first line of JavaScript sits.
  function buildDocument(code, options) {
    const opts = options || {};
    const local = opts.base ? useLocalAssets : function (text) { return text; };
    const htmlCode = local(code.html || "");
    const cssCode = local(code.css || "");
    const jsCode = local(code.js || "");
    const parts = splitDocument(htmlCode);

    const headBits = [];
    if (opts.base) headBits.push('<base href="' + opts.base + '">');
    if (opts.bridge) headBits.push("<script>" + opts.bridge + "<\/script>");
    if (cssCode) headBits.push("<style>\n" + cssCode + "\n</style>");
    const head = headBits.join("\n");

    let before;
    let after;
    if (parts.whole) {
      let doc = parts.html;
      if (/<head[^>]*>/i.test(doc)) {
        doc = doc.replace(/<head[^>]*>/i, m => m + "\n" + head + "\n");
      } else if (/<html[^>]*>/i.test(doc)) {
        doc = doc.replace(/<html[^>]*>/i, m => m + "\n<head>\n" + head + "\n</head>\n");
      } else {
        doc = head + "\n" + doc;
      }
      const closeBody = doc.search(/<\/body>/i);
      if (closeBody >= 0) {
        before = doc.slice(0, closeBody);
        after = doc.slice(closeBody);
      } else {
        before = doc + "\n";
        after = "";
      }
    } else {
      before = "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n" +
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n" +
        head + "\n</head>\n<body>\n" + htmlCode + "\n";
      after = "</body>\n</html>\n";
    }

    if (!jsCode) return { doc: before + after, jsStartLine: 0 };
    const scriptOpen = "<script>\n";
    const jsStartLine = countLines(before + scriptOpen);
    return {
      doc: before + scriptOpen + jsCode + "\n<\/script>\n" + after,
      jsStartLine: jsStartLine,
    };
  }

  // ------------------------------------------------------------ checks
  function parseHtml(code) {
    const built = buildDocument({ html: code.html || "" }, {});
    return new DOMParser().parseFromString(built.doc, "text/html");
  }

  function safeQuery(doc, selector, all) {
    try {
      return all ? doc.querySelectorAll(selector) : doc.querySelector(selector);
    } catch (e) {
      return null;
    }
  }

  function normaliseText(text) {
    return (text || "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  function runCheck(check, state) {
    const value = check.value;
    switch (check.type) {
      case "html":
        return !!safeQuery(state.doc, value);
      case "count": {
        const m = value.match(/^(.*\S)\s+(\d+)$/);
        if (!m) return false;
        const found = safeQuery(state.doc, m[1], true);
        return !!found && found.length >= parseInt(m[2], 10);
      }
      case "none": {
        const found = safeQuery(state.doc, value, true);
        return !!found && found.length === 0;
      }
      case "changed": {
        const now = safeQuery(state.doc, value);
        if (!now) return false;
        const start = safeQuery(state.startDoc, value);
        const startText = start ? normaliseText(start.textContent) : "";
        const nowText = normaliseText(now.textContent);
        return nowText !== "" && nowText !== startText;
      }
      case "text": {
        const eq = value.indexOf("=");
        if (eq < 0) return false;
        const found = safeQuery(state.doc, value.slice(0, eq).trim());
        return !!found && normaliseText(found.textContent)
          .indexOf(normaliseText(value.slice(eq + 1))) >= 0;
      }
      case "css":
        try {
          return new RegExp(value, "i").test(stripCssComments(state.code.css || ""));
        } catch (e) {
          return false;
        }
      case "js":
        try {
          // JavaScript is case sensitive, so its checks are too.
          return new RegExp(value).test(stripJsComments(state.code.js || ""));
        } catch (e) {
          return false;
        }
      case "console":
        return state.consoleText.toLowerCase().indexOf(value.toLowerCase()) >= 0;
      case "noerrors":
        // Only counts once the student has changed something.
        return state.loaded && state.errors === 0 && state.edited;
      default:
        return false;
    }
  }

  // ------------------------------------------------------------ editor
  function insertText(textarea, text) {
    textarea.focus();
    // execCommand keeps Ctrl+Z working; setRangeText is the fallback.
    let ok = false;
    try {
      ok = document.execCommand("insertText", false, text);
    } catch (e) {
      ok = false;
    }
    if (!ok) {
      textarea.setRangeText(text, textarea.selectionStart, textarea.selectionEnd, "end");
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }

  function makeEditor(lang, startText, height, onChange) {
    const gutter = el("div", { class: "cp-gutter", "aria-hidden": "true" });
    const textarea = el("textarea", {
      class: "cp-code",
      spellcheck: "false",
      autocapitalize: "off",
      autocomplete: "off",
      wrap: "off",
      "aria-label": TAB_NAMES[lang] + " code. Press Escape, then Tab, to leave the editor.",
    });
    textarea.value = startText;
    const wrap = el("div", { class: "cp-editor", "data-lang": lang }, [gutter, textarea]);
    wrap.style.height = height + "px";

    let escaped = false;
    let shownLines = 0;

    function renumber() {
      const n = countLines(textarea.value);
      if (shownLines === n) return;
      shownLines = n;
      const lines = [];
      for (let i = 1; i <= n; i++) lines.push(i);
      gutter.textContent = lines.join("\n");
    }

    textarea.addEventListener("scroll", () => {
      gutter.scrollTop = textarea.scrollTop;
    });
    textarea.addEventListener("input", () => {
      renumber();
      gutter.scrollTop = textarea.scrollTop;
      onChange();
    });
    textarea.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        escaped = true;
        return;
      }
      if (event.key === "Tab" && !escaped && !event.ctrlKey && !event.altKey && !event.metaKey) {
        event.preventDefault();
        if (event.shiftKey) {
          outdent(textarea);
        } else {
          insertText(textarea, "  ");
        }
        return;
      }
      escaped = false;
      if (event.key === "Enter" && !event.shiftKey && !event.ctrlKey) {
        // Keep the indentation of the line above.
        const value = textarea.value;
        const lineStart = value.lastIndexOf("\n", textarea.selectionStart - 1) + 1;
        const indent = (value.slice(lineStart).match(/^[ \t]*/) || [""])[0];
        const prevChar = value.charAt(textarea.selectionStart - 1);
        const extra = (prevChar === "{" || (lang === "html" && /<[a-z][^\/>]*>$/i.test(value.slice(lineStart, textarea.selectionStart)))) ? "  " : "";
        event.preventDefault();
        insertText(textarea, "\n" + indent + extra);
      }
    });
    textarea.addEventListener("blur", () => {
      escaped = false;
    });

    renumber();
    return {
      wrap: wrap,
      textarea: textarea,
      get: () => textarea.value,
      set: value => {
        textarea.value = value;
        renumber();
      },
    };
  }

  function outdent(textarea) {
    const value = textarea.value;
    const pos = textarea.selectionStart;
    const lineStart = value.lastIndexOf("\n", pos - 1) + 1;
    const remove = value.slice(lineStart, lineStart + 2).match(/^ {1,2}/);
    if (!remove) return;
    textarea.setSelectionRange(lineStart, lineStart + remove[0].length);
    insertText(textarea, "");
    const back = Math.max(lineStart, pos - remove[0].length);
    textarea.setSelectionRange(back, back);
  }

  // ------------------------------------------------------------ one block
  let tokenCount = 0;

  function initBlock(block) {
    if (block.dataset.cpReady) return;
    block.dataset.cpReady = "true";

    const configNode = block.querySelector(".cp-config");
    const mount = block.querySelector(".cp-mount");
    if (!configNode || !mount) return;
    let config;
    try {
      config = JSON.parse(configNode.textContent);
    } catch (e) {
      mount.textContent = "This playground could not be loaded.";
      return;
    }

    const storeKey = STORE_PREFIX + config.id;
    const startCode = Object.assign({}, config.code);
    const tabs = Object.keys(startCode);
    const saved = storageGet(storeKey);
    const code = Object.assign({}, startCode);
    let restored = false;
    if (saved && saved.code) {
      for (const tab of tabs) {
        if (typeof saved.code[tab] === "string") {
          if (saved.code[tab] !== startCode[tab]) restored = true;
          code[tab] = saved.code[tab];
        }
      }
    }

    const token = "cp" + (++tokenCount) + "-" + Math.random().toString(36).slice(2);
    const bridge = bridgeScript(token);
    let jsStartLine = 0;
    let consoleLines = [];
    let errorCount = 0;
    let allPassedBefore = false;
    let loaded = false;

    // ---- toolbar
    const tablist = el("div", { class: "cp-tabs", role: "tablist", "aria-label": "Code" });
    const editors = {};
    const tabButtons = {};

    const scheduleSave = debounce(() => {
      storageSet(storeKey, { code: currentCode(), saved: Date.now() });
      savedNote.textContent = "Saved in this browser";
    }, 400);
    const scheduleRun = debounce(() => run(), 700);
    const scheduleCheck = debounce(() => updateChecks(), 250);

    function onChange() {
      savedNote.textContent = "Saving…";
      scheduleSave();
      scheduleCheck();
      if (autoBox.checked) scheduleRun();
      else runButton.classList.add("cp-run-pending");
    }

    const editorArea = el("div", { class: "cp-editors" });
    for (const tab of tabs) {
      const editor = makeEditor(tab, code[tab], config.editorHeight, onChange);
      const panelId = token + "-" + tab;
      editor.wrap.id = panelId;
      editor.wrap.setAttribute("role", "tabpanel");
      editors[tab] = editor;
      editorArea.append(editor.wrap);
      const button = el("button", {
        type: "button",
        class: "cp-tab cp-tab-" + tab,
        role: "tab",
        "aria-controls": panelId,
        text: TAB_NAMES[tab],
      });
      button.addEventListener("click", () => openTab(tab, true));
      button.addEventListener("keydown", event => {
        const i = tabs.indexOf(tab);
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          const next = tabs[(i + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
          openTab(next, false);
          tabButtons[next].focus();
        }
      });
      tabButtons[tab] = button;
      tablist.append(button);
    }

    function openTab(tab, focusEditor) {
      for (const t of tabs) {
        const active = t === tab;
        tabButtons[t].setAttribute("aria-selected", active ? "true" : "false");
        tabButtons[t].tabIndex = active ? 0 : -1;
        editors[t].wrap.hidden = !active;
      }
      if (focusEditor) editors[tab].textarea.focus();
    }

    function currentCode() {
      const out = {};
      for (const tab of tabs) out[tab] = editors[tab].get();
      return out;
    }

    const runButton = el("button", { type: "button", class: "cp-btn cp-btn-run", text: "▶ Run" });
    const autoBox = el("input", { type: "checkbox", class: "cp-auto-box" });
    autoBox.checked = !!config.autorun;
    const autoLabel = el("label", { class: "cp-auto", title: "Update the preview as you type" },
      [autoBox, document.createTextNode(" Auto-update")]);
    const resetButton = el("button", { type: "button", class: "cp-btn", text: "↺ Reset" });
    const downloadButton = el("button", { type: "button", class: "cp-btn", text: "⤓ Download" });
    downloadButton.title = "Save your code as one .html file";

    const toolbar = el("div", { class: "cp-toolbar" }, [
      tablist,
      el("div", { class: "cp-actions" }, [runButton, autoLabel, resetButton, downloadButton]),
    ]);

    // ---- preview
    const widths = [["Full", ""], ["Tablet", "768"], ["Phone", "375"]];
    const widthGroup = el("div", { class: "cp-widths", role: "group", "aria-label": "Preview width" });
    const widthButtons = [];
    const frameWrap = el("div", { class: "cp-frame-wrap" });
    const frame = el("iframe", {
      class: "cp-frame",
      title: "Preview of your code",
      sandbox: "allow-scripts allow-modals",
      loading: "lazy",
    });
    frame.style.height = config.height + "px";
    frameWrap.append(frame);
    const widthLabel = el("span", { class: "cp-width-label" });
    for (const [name, px] of widths) {
      const b = el("button", { type: "button", class: "cp-chip", text: name, "aria-pressed": px === "" ? "true" : "false" });
      b.addEventListener("click", () => {
        for (const other of widthButtons) other.setAttribute("aria-pressed", "false");
        b.setAttribute("aria-pressed", "true");
        frame.style.width = px ? px + "px" : "100%";
        frameWrap.classList.toggle("cp-frame-narrow", !!px);
        widthLabel.textContent = px ? px + " px wide" : "";
      });
      widthButtons.push(b);
      widthGroup.append(b);
    }
    const previewHead = el("div", { class: "cp-preview-head" }, [
      el("span", { class: "cp-label", text: "Preview" }), widthGroup, widthLabel,
    ]);

    // ---- console
    const consoleList = el("ol", { class: "cp-console-list", "aria-live": "polite" });
    const consoleCount = el("span", { class: "cp-console-count" });
    const clearButton = el("button", { type: "button", class: "cp-chip", text: "Clear" });
    const consoleBox = el("details", { class: "cp-console" }, [
      el("summary", null, [el("span", { text: "Console" }), consoleCount]),
      consoleList,
      el("div", { class: "cp-console-foot" }, [clearButton]),
    ]);
    if (tabs.indexOf("js") >= 0) consoleBox.open = true;
    clearButton.addEventListener("click", () => {
      consoleLines = [];
      errorCount = 0;
      consoleList.textContent = "";
      updateConsoleCount();
    });

    function updateConsoleCount() {
      const n = consoleList.childElementCount;
      consoleCount.textContent = errorCount
        ? " · " + errorCount + (errorCount === 1 ? " error" : " errors")
        : (n ? " · " + n : "");
      consoleBox.classList.toggle("cp-has-errors", errorCount > 0);
    }

    function addConsoleLine(kind, text, line) {
      let message = text;
      if (kind === "error") {
        errorCount++;
        if (line && jsStartLine && line >= jsStartLine) {
          message += "  (JavaScript line " + (line - jsStartLine + 1) + ")";
        }
        consoleBox.open = true;
      }
      consoleLines.push(text);
      const item = el("li", { class: "cp-console-" + kind }, [
        el("span", { class: "cp-console-icon", "aria-hidden": "true",
          text: { error: "✖", warn: "⚠", info: "ℹ", log: "›" }[kind] || "›" }),
        el("span", { class: "cp-console-text", text: message }),
      ]);
      if (kind === "error") {
        item.append(el("span", { class: "cp-console-hint", text: hintFor(text) }));
      }
      consoleList.append(item);
      if (consoleList.childElementCount > 200) consoleList.firstElementChild.remove();
      consoleList.scrollTop = consoleList.scrollHeight;
      updateConsoleCount();
    }

    // Plain-English hints for the errors students meet most often.
    function hintFor(text) {
      const t = String(text);
      if (/reading 'addEventListener'|of null/i.test(t)) {
        return "Tip: querySelector found nothing. Check the spelling of the id or class, and the # or . in front.";
      }
      if (/is not defined/i.test(t)) {
        return "Tip: check the spelling and capital letters of that name. JavaScript is case sensitive.";
      }
      if (/Unexpected token|Unexpected end|missing \)|Unexpected identifier|Invalid or unexpected/i.test(t)) {
        return "Tip: look for a missing or extra bracket ( ) { }, quote mark or comma near that line.";
      }
      if (/is not a function/i.test(t)) {
        return "Tip: check the spelling of the method, and that you called it on the right object.";
      }
      return "";
    }

    window.addEventListener("message", event => {
      const data = event.data;
      if (!data || data.cpToken !== token || event.source !== frame.contentWindow) return;
      if (data.kind === "loaded") {
        loaded = true;
        if (hasConsoleChecks) updateChecks();
        return;
      }
      addConsoleLine(data.kind, data.text, data.line);
      if (hasConsoleChecks) scheduleCheck();
    });

    function run() {
      runButton.classList.remove("cp-run-pending");
      consoleLines = [];
      errorCount = 0;
      loaded = false;
      consoleList.textContent = "";
      updateConsoleCount();
      const built = buildDocument(currentCode(), { bridge: bridge, base: ASSET_BASE });
      jsStartLine = built.jsStartLine;
      frame.srcdoc = built.doc;
    }

    runButton.addEventListener("click", run);
    autoBox.addEventListener("change", () => {
      if (autoBox.checked) run();
    });

    resetButton.addEventListener("click", () => {
      if (!window.confirm("Go back to the starting code? Your changes in this playground will be lost.")) return;
      for (const tab of tabs) editors[tab].set(startCode[tab]);
      storageRemove(storeKey);
      savedNote.textContent = "Back to the starting code";
      restoredNote.hidden = true;
      updateChecks();
      run();
    });

    downloadButton.addEventListener("click", () => {
      const built = buildDocument(currentCode(), {});
      const blob = new Blob([built.doc], { type: "text/html" });
      const link = el("a", { href: URL.createObjectURL(blob), download: "playground.html" });
      document.body.append(link);
      link.click();
      setTimeout(() => {
        URL.revokeObjectURL(link.href);
        link.remove();
      }, 1000);
    });

    // ---- checks
    const checks = config.checks || [];
    const hasConsoleChecks = checks.some(c => c.type === "console" || c.type === "noerrors");
    const checkItems = [];
    const checkSummary = el("span", { class: "cp-check-summary" });
    const checkList = el("ul", { class: "cp-check-list" });
    for (const check of checks) {
      const item = el("li", { class: "cp-check" }, [
        el("span", { class: "cp-check-mark", "aria-hidden": "true" }),
        el("span", { class: "cp-check-label", text: check.label }),
        el("span", { class: "cp-visually-hidden cp-check-state" }),
      ]);
      checkItems.push(item);
      checkList.append(item);
    }
    const checkBox = checks.length ? el("div", { class: "cp-checks", "aria-live": "polite" }, [
      el("div", { class: "cp-checks-head" }, [el("span", { class: "cp-label", text: "Your task" }), checkSummary]),
      checkList,
    ]) : null;
    const startDoc = parseHtml(startCode);

    function updateChecks() {
      if (!checks.length) return;
      const current = currentCode();
      const state = {
        code: current,
        doc: parseHtml(current),
        startDoc: startDoc,
        consoleText: consoleLines.join("\n"),
        loaded: loaded,
        errors: errorCount,
        edited: tabs.some(tab => current[tab] !== startCode[tab]),
      };
      let passed = 0;
      checks.forEach((check, i) => {
        const ok = runCheck(check, state);
        if (ok) passed++;
        checkItems[i].classList.toggle("cp-check-ok", ok);
        checkItems[i].querySelector(".cp-check-state").textContent = ok ? " (done)" : " (not done yet)";
      });
      const all = passed === checks.length;
      checkSummary.textContent = all ? "All done! ✓" : passed + " of " + checks.length + " done";
      checkBox.classList.toggle("cp-checks-all", all);
      if (all && !allPassedBefore) {
        block.dispatchEvent(new CustomEvent("activitygroup:complete", {
          bubbles: true, detail: { how: "check" },
        }));
      }
      allPassedBefore = all;
    }

    // ---- solution
    let solutionBox = null;
    const solutionTabs = Object.keys(config.solution || {});
    if (solutionTabs.length) {
      const inner = [];
      for (const tab of solutionTabs) {
        inner.push(el("div", { class: "cp-solution-label", text: TAB_NAMES[tab] }));
        inner.push(el("pre", { class: "cp-solution-code", text: config.solution[tab] }));
      }
      const useButton = el("button", { type: "button", class: "cp-btn", text: "Put this code in the editor" });
      useButton.addEventListener("click", () => {
        if (!window.confirm("Replace your code with this solution? Try to understand it, then change it to make it your own.")) return;
        for (const tab of solutionTabs) {
          if (editors[tab]) editors[tab].set(config.solution[tab]);
        }
        onChange();
        run();
      });
      inner.push(useButton);
      solutionBox = el("details", { class: "cp-solution" }, [
        el("summary", { text: "Stuck? Show a solution" }),
        el("div", { class: "cp-solution-body" }, inner),
      ]);
    }

    // ---- notes and assembly
    const savedNote = el("span", { class: "cp-saved", text: "" });
    const restoredNote = el("div", { class: "cp-restored", text: "Welcome back: your saved code was loaded. Press Reset to start again." });
    restoredNote.hidden = !restored;

    mount.textContent = "";
    // checkBox and solutionBox are null when the playground has no checks or no
    // solution. append() would write those as the text "null", so leave them out.
    mount.append(...[
      toolbar,
      restoredNote,
      editorArea,
      el("div", { class: "cp-editor-foot" }, [
        el("span", { class: "cp-help", text: "Tab indents. Press Esc then Tab to move on." }),
        savedNote,
      ]),
      checkBox,
      previewHead,
      frameWrap,
      consoleBox,
      solutionBox
    ].filter(Boolean));

    openTab(config.open && editors[config.open] ? config.open : tabs[0], false);
    updateChecks();

    // Build the preview when the block first comes near the screen.
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) {
          io.disconnect();
          run();
        }
      }, { rootMargin: "300px" });
      io.observe(block);
    } else {
      run();
    }
  }

  function initAll() {
    document.querySelectorAll(".codeplayground-block").forEach(initBlock);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }

  // For tests.
  window.codeplayground = { buildDocument: buildDocument, runCheck: runCheck };
})();
