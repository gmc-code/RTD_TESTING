/* changetype - pairs of before and after particle diagrams.  In a physical
   change the same particles are there before and after; they have only
   moved (melting, boiling, dissolving ...).  In a chemical change the atoms
   regroup into new molecules.  The answer for every pair is worked out from
   the particles, so any generated set can be checked.

   Part of the chemchange extension: chemchange-common.js must be loaded
   first (chemchange.py loads the files in the right order). */
(function () {
  "use strict";

  const {
    LETTERS, ATOM_SIZE, SIZE_STEPS, FONT, htmlEl, button,
    capitalise, listWords, makeRandom, wrapText, svgImage, downloadCanvas,
    printBlock, announceComplete, makeFeedback, pretty, particleWord, makePainter,
    arrowSvg, nextBlockId, I,
  } = window.ChemChange;

  /* =====================================================================
     changetype: the changes that can be generated
     Must match PHYSICAL_CHANGES and CHEMICAL_CHANGES in chemchange.py
     ===================================================================== */

  const CHANGES = {
    // physical
    melting: { name: "Ice melting", before: [I("H2O", 12, "solid")], after: [I("H2O", 12, "liquid")] },
    freezing: { name: "Water freezing", before: [I("H2O", 12, "liquid")], after: [I("H2O", 12, "solid")] },
    boiling: { name: "Water boiling", before: [I("H2O", 12, "liquid")], after: [I("H2O", 12, "gas")] },
    condensing: { name: "Steam condensing", before: [I("H2O", 12, "gas")], after: [I("H2O", 12, "liquid")] },
    "dry-ice": { name: "Dry ice (solid carbon dioxide) subliming",
      before: [I("CO2", 10, "solid")], after: [I("CO2", 10, "gas")] },
    iodine: { name: "Iodine subliming", before: [I("I2", 8, "solid")], after: [I("I2", 8, "gas")] },
    bromine: { name: "Bromine evaporating", before: [I("Br2", 8, "liquid")], after: [I("Br2", 8, "gas")] },
    dissolving: { name: "Sugar dissolving in water",
      before: [I("H2O", 16, "liquid"), I("sugar", 6, "solid")],
      after: [I("H2O", 16, "liquid"), I("sugar", 6, "liquid")] },
    // chemical
    "hydrogen-burning": { name: "Hydrogen burning in oxygen",
      before: [I("H2", 6), I("O2", 3)], after: [I("H2O", 6)] },
    "methane-burning": { name: "Methane (natural gas) burning",
      before: [I("CH4", 2), I("O2", 4)], after: [I("CO2", 2), I("H2O", 4)] },
    ammonia: { name: "Nitrogen and hydrogen making ammonia",
      before: [I("N2", 2), I("H2", 6)], after: [I("NH3", 4)] },
    "hydrogen-chloride": { name: "Hydrogen reacting with chlorine",
      before: [I("H2", 4), I("Cl2", 4)], after: [I("HCl", 8)] },
    "carbon-monoxide-burning": { name: "Carbon monoxide burning",
      before: [I("CO", 4), I("O2", 2)], after: [I("CO2", 4)] },
    "carbon-burning": { name: "Carbon burning in oxygen",
      before: [I("C", 5, "solid"), I("O2", 5)], after: [I("CO2", 5)] },
    "nitrogen-dioxide": { name: "Nitrogen monoxide reacting with oxygen",
      before: [I("NO", 4), I("O2", 2)], after: [I("NO2", 4)] },
    "hydrogen-fluoride": { name: "Hydrogen reacting with fluorine",
      before: [I("H2", 4), I("F2", 4)], after: [I("HF", 8)] },
    "nitrogen-monoxide": { name: "Nitrogen reacting with oxygen (in lightning)",
      before: [I("N2", 3), I("O2", 3)], after: [I("NO", 6)] },
    electrolysis: { name: "Splitting water with electricity (electrolysis)",
      before: [I("H2O", 6, "liquid")], after: [I("H2", 6), I("O2", 3)] },
    ozone: { name: "Ozone breaking down into oxygen",
      before: [I("O3", 4)], after: [I("O2", 6)] },
    "hydrogen-sulfide-burning": { name: "Hydrogen sulfide burning",
      before: [I("H2S", 2), I("O2", 3)], after: [I("H2O", 2), I("SO2", 2)] },
  };
  const PHYSICAL_KEYS = ["melting", "freezing", "boiling", "condensing", "dry-ice",
    "iodine", "bromine", "dissolving"];

  function kindsOf(items) {
    return Array.from(new Set(items.map(i => i.f))).sort();
  }

  function changeKind(pair) {
    return kindsOf(pair.before).join(" ") === kindsOf(pair.after).join(" ")
      ? "physical" : "chemical";
  }

  const MOVES = {
    "solid>liquid": ["melting", "have moved out of their rows and can now slide past each other"],
    "liquid>solid": ["freezing", "have stopped sliding past each other and are packed in rows"],
    "liquid>gas": ["evaporation", "have spread far apart and move about freely"],
    "gas>liquid": ["condensation", "have come close together"],
    "solid>gas": ["sublimation", "have left their rows and spread far apart"],
    "gas>solid": ["deposition", "have come together and are packed in rows"],
  };

  function stateOf(items, f, fallback) {
    const item = items.find(i => i.f === f);
    return (item && item.s) || fallback;
  }

  function explainPair(pair, defaultState) {
    if (pair.explain) return pair.explain;
    if (changeKind(pair) === "physical") {
      const kinds = kindsOf(pair.before);
      const states = kinds.map(f => [f, stateOf(pair.before, f, defaultState),
        stateOf(pair.after, f, defaultState)]);
      const same = "the same " + listWords(kinds.map(f => particleWord(f))) +
        " are there before and after.";
      // dissolving: a solid that ends up spread through a liquid
      const solute = states.find(([, a, b]) => a === "solid" && b === "liquid");
      const solvent = states.find(([f, a, b]) => a === "liquid" && b === "liquid");
      if (solute && solvent && kinds.length > 1) {
        return "Physical change (dissolving): " + same + " The " + particleWord(solute[0]) +
          " have spread out between the " + particleWord(solvent[0]) +
          ". No atoms have regrouped, so no new substance is made.";
      }
      const changed = states.find(([, a, b]) => a !== b);
      if (changed) {
        const move = MOVES[changed[1] + ">" + changed[2]];
        if (move) {
          return "Physical change (" + move[0] + "): " + same + " They " + move[1] +
            ". No atoms have regrouped, so no new substance is made.";
        }
      }
      return "Physical change: " + same + " They have only moved. No new substance is made.";
    }
    const before = kindsOf(pair.before), after = kindsOf(pair.after);
    const made = after.filter(f => !before.includes(f));
    return "Chemical change: the atoms have regrouped into new particles. Before: " +
      listWords(before.map(pretty)) + ". After: " + listWords(after.map(pretty)) + ". " +
      listWords(made.map(pretty)) + (made.length > 1 ? " are new substances" : " is a new substance") +
      ". The same atoms are there before and after; they are only joined differently.";
  }

  function makePairs(config, rnd) {
    const keys = config.changes && config.changes.length ? config.changes : Object.keys(CHANGES);
    const phys = keys.filter(k => PHYSICAL_KEYS.includes(k));
    const chem = keys.filter(k => !PHYSICAL_KEYS.includes(k));
    const n = config.pairCount;
    const take = (list, count) => {
      const out = [];
      let bag = rnd.shuffle(list);
      while (out.length < count && list.length) {
        if (!bag.length) bag = rnd.shuffle(list);
        out.push(bag.pop());
      }
      return out;
    };
    let chosen;
    if (config.task === "which") {
      const findList = config.find === "physical" ? phys : chem;
      const otherList = config.find === "physical" ? chem : phys;
      chosen = take(findList.length ? findList : keys, 1)
        .concat(take(otherList.length ? otherList : keys, n - 1));
    } else if (n >= 2 && phys.length && chem.length) {
      // at least one of each, then others not already used, if possible
      chosen = take(phys, 1).concat(take(chem, 1));
      const rest = rnd.shuffle(keys.filter(k => !chosen.includes(k)));
      while (chosen.length < n && rest.length) chosen.push(rest.pop());
      while (chosen.length < n) chosen.push(rnd.pick(keys));
    } else {
      chosen = take(keys, n);
    }
    return rnd.shuffle(chosen).map(key => {
      const c = CHANGES[key];
      const copy = items => items.map(i => ({ f: i.f, n: i.n, s: i.s }));
      return { name: c.name, before: copy(c.before), after: copy(c.after), explain: "", key: key };
    });
  }

  /* =====================================================================
     changetype block
     ===================================================================== */

  function initChangeType(root, config) {
    const blockId = nextBlockId();
    const sizing = {
      unit: typeof config.size === "number" ? config.size : (ATOM_SIZE[config.size] || ATOM_SIZE.medium),
      equal: config.atomSizes === "equal",
      minRel: config.symbols ? 0.8 : 0,
      spread: !!config.symbols,
    };
    const painter = makePainter(config, blockId);
    const generated = !config.pairs;
    const task = config.task;
    const find = config.find;
    const keywords = config.keywords || [];
    const state = { seed: config.seed >>> 0, pairs: [], choices: [], answerShown: false };

    /* ----- page structure ----- */
    if (config.title) root.appendChild(htmlEl("div", "cc-title", config.title));
    const question = htmlEl("div", "cc-question");
    if (task === "which") {
      question.textContent = "Which diagram shows a " + find + " change?";
    } else if (task === "classify") {
      question.textContent = "Does each diagram show a physical change or a chemical change?";
    }
    if (task !== "none") root.appendChild(question);
    const keyRow = htmlEl("div", "cc-key");
    if (config.key !== "none") root.appendChild(keyRow);
    const grid = htmlEl("div", "cc-pairs");
    grid.style.setProperty("--cc-columns", config.columns);
    root.appendChild(grid);

    // written explanation
    let explainBox = null, textarea = null, printText = null, wordMark = null, model = null;
    if (config.explain && task !== "none") {
      explainBox = htmlEl("div", "cc-explainbox");
      const prompt = htmlEl("label", "cc-explain-prompt", config.explain);
      textarea = htmlEl("textarea", "cc-textarea cc-noprint");
      textarea.rows = 3;
      textarea.id = blockId + "-explain";
      prompt.htmlFor = textarea.id;
      printText = htmlEl("div", "cc-print-lines");
      wordMark = htmlEl("div", "cc-word-mark cc-noprint");
      wordMark.setAttribute("aria-live", "polite");
      model = htmlEl("div", "cc-model");
      textarea.addEventListener("input", () => {
        printText.textContent = textarea.value;
        wordMark.textContent = "";
        wordMark.className = "cc-word-mark cc-noprint";
      });
      explainBox.append(prompt, textarea, printText, wordMark, model);
      root.appendChild(explainBox);
    }

    const controls = htmlEl("div", "cc-controls cc-noprint");
    const btnCheck = button("Check", "cc-btn-primary");
    const btnAnswer = button("Show answer");
    const btnReset = button("Start again");
    const btnNew = button(generated ? "New set" : "Redraw");
    const btnPrint = button("Print");
    const btnPng = button("Save PNG");
    btnPng.title = "Save the diagrams as a picture";
    const sizeGroup = htmlEl("span", "cc-size");
    sizeGroup.appendChild(htmlEl("span", "cc-size-label", "Size"));
    const btnSmaller = button("−", "cc-size-btn");
    const btnBigger = button("+", "cc-size-btn");
    btnSmaller.setAttribute("aria-label", "Smaller particles");
    btnBigger.setAttribute("aria-label", "Bigger particles");
    sizeGroup.append(btnSmaller, btnBigger);
    if (task !== "none") {
      controls.append(btnCheck);
      if (!config.noSolution) controls.append(btnAnswer);
      controls.append(btnReset);
    }
    if (config.dynamic) controls.append(btnNew);
    controls.append(btnPrint);
    if (!config.noPng) controls.append(btnPng);
    if (!config.noSizeButtons) controls.append(sizeGroup);
    const feedback = makeFeedback(root);
    root.append(controls, feedback);

    const instructions = htmlEl("div", "cc-instructions cc-noprint");
    root.appendChild(instructions);

    /* ----- building the pairs ----- */
    const cells = [];

    function correctCount() {
      return state.pairs.filter(p => p.kind === find).length;
    }

    function setInstructions() {
      let text = "";
      if (task === "classify") {
        text = "Choose Physical or Chemical under each diagram";
      } else if (task === "which") {
        text = correctCount() > 1
          ? "Choose every diagram that shows a " + find + " change"
          : "Choose the diagram that shows a " + find + " change";
      }
      if (text) {
        if (explainBox) text += ", write your explanation";
        text += ", then press Check.";
      }
      if (config.dynamic) text += (text ? " " : "") + "Press " + btnNew.textContent + " for " +
        (generated ? "different changes." : "a new drawing.");
      instructions.textContent = text;
    }

    function build(keep) {
      const saved = keep ? { choices: state.choices.slice(), shown: state.answerShown } : null;
      const setRnd = makeRandom(state.seed);
      const rnd = makeRandom((state.seed ^ 0x5bd1e995) >>> 0);
      state.pairs = generated ? makePairs(config, setRnd)
        : config.pairs.map(p => ({ name: p.name, before: p.before, after: p.after, explain: p.explain }));
      state.pairs.forEach((p, i) => {
        p.kind = changeKind(p);
        p.letter = config.noLabels ? "" : (LETTERS[i] || String(i + 1));
      });
      state.choices = state.pairs.map(() => null);
      state.answerShown = false;

      const all = [];
      state.pairs.forEach(p => { all.push(p.before, p.after); });
      const elements = painter.chooseFills(all);
      painter.drawKey(keyRow, elements);
      root._ccKeyElements = elements;
      grid.textContent = "";
      cells.length = 0;

      state.pairs.forEach((pair, i) => {
        const cell = htmlEl("div", "cc-pair");
        if (pair.letter) cell.appendChild(htmlEl("div", "cc-pair-letter", pair.letter));
        const row = htmlEl("div", "cc-pair-row");
        const side = (word, items) => {
          const s = htmlEl("div", "cc-side");
          s.appendChild(htmlEl("div", "cc-side-label", word));
          s.appendChild(painter.drawBox(items, config.state, sizing, rnd, word));
          return s;
        };
        const arrow = htmlEl("div", "cc-arrow");
        const name = htmlEl("span", "cc-arrow-text");
        arrow.append(name, arrowSvg());
        row.append(side("Before", pair.before), arrow, side("After", pair.after));
        cell.appendChild(row);
        const entry = { cell: cell, name: name, buttons: [], mark: null, explain: null, line: null };
        if (task !== "none") {
          const choices = htmlEl("div", "cc-choices cc-noprint");
          const opts = task === "classify"
            ? [["physical", "Physical change"], ["chemical", "Chemical change"]]
            : [["yes", "Choose " + (pair.letter || "this one")]];
          opts.forEach(([value, label]) => {
            const b = button(label, "cc-choice");
            b.dataset.value = value;
            b.setAttribute("aria-pressed", "false");
            b.addEventListener("click", () => choose(i, state.choices[i] === value ? null : value));
            choices.appendChild(b);
            entry.buttons.push(b);
          });
          cell.appendChild(choices);
          entry.mark = htmlEl("div", "cc-mark cc-noprint");
          entry.mark.setAttribute("aria-live", "polite");
          cell.appendChild(entry.mark);
          if (task === "classify") {
            entry.line = htmlEl("div", "cc-answer-line");
            cell.appendChild(entry.line);
          }
        }
        entry.explain = htmlEl("div", "cc-explain");
        cell.appendChild(entry.explain);
        grid.appendChild(cell);
        cells.push(entry);
      });

      feedback.set("", "");
      if (model) model.textContent = "";
      if (saved && saved.choices.length === state.choices.length) {
        state.choices = saved.choices;
        if (saved.shown) fillAnswers();
      }
      setInstructions();
      refresh();
    }

    function refresh() {
      cells.forEach((entry, i) => {
        const value = state.choices[i];
        entry.buttons.forEach(b => {
          const on = b.dataset.value === value;
          b.classList.toggle("cc-choice-on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
          b.disabled = state.answerShown;
        });
        if (entry.line) entry.line.textContent =
          value ? capitalise(value) + " change" : "";
        entry.cell.classList.toggle("cc-chosen", task === "which" && value === "yes");
        entry.name.textContent = (config.names || state.answerShown) ? (state.pairs[i].name || "") : "";
      });
      btnCheck.disabled = state.answerShown;
      btnAnswer.disabled = state.answerShown;
      if (textarea) textarea.disabled = state.answerShown;
    }

    function choose(i, value) {
      if (state.answerShown) return;
      if (task === "which" && value && correctCount() === 1) {
        // only one can be right, so choosing one clears the others
        state.choices = state.choices.map(() => null);
      }
      state.choices[i] = value;
      cells.forEach(entry => {
        entry.cell.classList.remove("cc-right", "cc-wrong");
        if (entry.mark) entry.mark.textContent = "";
      });
      refresh();
    }

    function keywordsMissing() {
      const text = (textarea ? textarea.value : "").toLowerCase();
      return keywords.filter(word => {
        const stem = word.toLowerCase().replace(/s$/, "");
        return !new RegExp("\\b" + stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(text);
      });
    }

    function checkExplanation() {
      if (!textarea) return true;
      const text = textarea.value.trim();
      let ok = false;
      if (!text) {
        wordMark.textContent = "Write your explanation in the box.";
        wordMark.className = "cc-word-mark cc-noprint cc-word-bad";
      } else {
        const missing = keywordsMissing();
        if (missing.length) {
          wordMark.textContent = "Use the word" + (missing.length > 1 ? "s " : " ") +
            listWords(missing.map(w => "“" + w + "”")) + " in your explanation.";
          wordMark.className = "cc-word-mark cc-noprint cc-word-bad";
        } else {
          wordMark.textContent = keywords.length
            ? "✓ Your explanation uses the word" + (keywords.length > 1 ? "s " : " ") +
              listWords(keywords.map(w => "“" + w + "”")) + ". Compare it with the answer when it is shown."
            : "✓ Explanation written. Compare it with the answer when it is shown.";
          wordMark.className = "cc-word-mark cc-noprint cc-word-good";
          ok = true;
        }
      }
      return ok;
    }

    function check() {
      let allRight = false;
      cells.forEach(entry => entry.cell.classList.remove("cc-right", "cc-wrong"));
      if (task === "classify") {
        let right = 0, blank = 0;
        state.pairs.forEach((pair, i) => {
          const entry = cells[i];
          const value = state.choices[i];
          if (!value) { blank++; entry.mark.textContent = ""; return; }
          const ok = value === pair.kind;
          if (ok) right++;
          entry.cell.classList.add(ok ? "cc-right" : "cc-wrong");
          entry.mark.textContent = ok ? "✓ Correct" : "✗ Try again";
        });
        const total = state.pairs.length;
        allRight = right === total;
        feedback.set(allRight ? "All " + total + " correct." :
          right + " out of " + total + " correct." +
          (blank ? " " + blank + " diagram" + (blank > 1 ? "s have" : " has") + " no answer yet." : ""),
          allRight ? "good" : (right ? "info" : "bad"));
      } else {
        const want = correctCount();
        let right = 0, wrong = 0;
        state.pairs.forEach((pair, i) => {
          const entry = cells[i];
          entry.mark.textContent = "";
          if (state.choices[i] !== "yes") return;
          const ok = pair.kind === find;
          if (ok) right++; else wrong++;
          entry.cell.classList.add(ok ? "cc-right" : "cc-wrong");
          entry.mark.textContent = ok ? "✓ Correct" : "✗ This is a " + pair.kind + " change";
        });
        allRight = right === want && wrong === 0;
        if (right + wrong === 0) feedback.set("Choose a diagram first.", "bad");
        else if (allRight) feedback.set(want > 1 ? "Correct. You found all " + want + "." : "Correct.", "good");
        else if (wrong) feedback.set("Not quite. Look for diagrams where the " +
          (find === "chemical" ? "atoms have regrouped into new particles." :
            "same particles are there before and after."), "bad");
        else feedback.set("Correct so far. There " + (want - right > 1 ? "are " + (want - right) + " more." :
          "is one more."), "info");
      }
      const wordsOk = checkExplanation();
      if (allRight && wordsOk) announceComplete(root, "check", "changetype");
      else if (allRight && textarea) {
        feedback.set(feedback.textContent + " Now finish your explanation.", "info");
      }
    }

    function modelAnswer() {
      const chemLetters = state.pairs.filter(p => p.kind === "chemical");
      const physLetters = state.pairs.filter(p => p.kind === "physical");
      const letters = list => listWords(list.map(p => p.letter || p.name || "?"));
      const parts = [];
      if (task === "which") {
        const found = find === "chemical" ? chemLetters : physLetters;
        parts.push((found.length > 1 ? "Diagrams " : "Diagram ") + letters(found) +
          (found.length > 1 ? " show" : " shows") + " a " + find + " change.");
      }
      parts.push("In a chemical change the atoms regroup (rearrange) to make new molecules, so a new substance is made. " +
        "In a physical change the same particles are there before and after; they are only rearranged or spread out, so no new substance is made.");
      if (task === "which" && find === "chemical" && chemLetters.length) {
        const p = chemLetters[0];
        const before = kindsOf(p.before), after = kindsOf(p.after);
        parts.push("In " + (p.letter || "it") + " the atoms in " + listWords(before.map(pretty)) +
          " have regrouped to make " + listWords(after.filter(f => !before.includes(f)).map(pretty)) + ".");
      }
      return "Answer: " + parts.join(" ");
    }

    function fillAnswers() {
      state.pairs.forEach((pair, i) => {
        if (task === "classify") state.choices[i] = pair.kind;
        if (task === "which") state.choices[i] = pair.kind === find ? "yes" : null;
        cells[i].cell.classList.remove("cc-right", "cc-wrong");
        if (cells[i].mark) cells[i].mark.textContent = "";
        cells[i].explain.textContent = explainPair(pair, config.state);
      });
      state.answerShown = true;
      if (model) model.textContent = modelAnswer();
    }

    function showAnswer() {
      fillAnswers();
      feedback.set("The answers are shown. Press Start again to have another go" +
        (config.dynamic && generated ? ", or New set for different changes." : "."), "info");
      refresh();
      announceComplete(root, "answer", "changetype");
    }

    function startAgain() {
      state.choices = state.choices.map(() => null);
      state.answerShown = false;
      cells.forEach(entry => {
        entry.cell.classList.remove("cc-right", "cc-wrong");
        if (entry.mark) entry.mark.textContent = "";
        entry.explain.textContent = "";
      });
      if (textarea) {
        textarea.value = "";
        printText.textContent = "";
        wordMark.textContent = "";
        model.textContent = "";
      }
      feedback.set("", "");
      refresh();
    }

    function changeSize(direction) {
      const steps = direction > 0 ? SIZE_STEPS.filter(v => v > sizing.unit + 0.01)
        : SIZE_STEPS.filter(v => v < sizing.unit - 0.01).reverse();
      if (!steps.length) return;
      sizing.unit = steps[0];
      build(true);
      btnSmaller.disabled = sizing.unit <= SIZE_STEPS[0];
      btnBigger.disabled = sizing.unit >= SIZE_STEPS[SIZE_STEPS.length - 1];
    }

    /* ----- Save PNG ----- */
    async function savePng() {
      const SCALE = 2, M = 30, BOXPX = 220, ARROW = 90, GAP = 44;
      const n = state.pairs.length;
      const cols = Math.max(1, Math.min(config.columns, n));
      const rows = Math.ceil(n / cols);
      const pairW = 2 * BOXPX + ARROW;
      const contentW = cols * pairW + (cols - 1) * GAP;
      const ctx0 = document.createElement("canvas").getContext("2d");
      ctx0.font = "15px " + FONT;
      const explains = state.pairs.map((p, i) =>
        state.answerShown ? wrapText(ctx0, cells[i].explain.textContent, pairW) : []);
      const letterH = state.pairs.some(p => p.letter) ? 30 : 0;
      const lineH = task === "classify" ? 46 : (task === "which" ? 30 : 0);
      const rowH = [];
      for (let r = 0; r < rows; r++) {
        const most = Math.max(0, ...explains.slice(r * cols, r * cols + cols).map(l => l.length));
        rowH.push(letterH + 26 + BOXPX + lineH + (most ? most * 19 + 10 : 0));
      }
      const elements = root._ccKeyElements || [];
      const showKey = config.key !== "none" && elements.length;
      ctx0.font = "17px " + FONT;
      const keyLines = [];
      if (showKey) {
        ctx0.font = "bold 17px " + FONT;
        let x = ctx0.measureText("Key:").width + 14;
        ctx0.font = "17px " + FONT;
        let line = [];
        elements.forEach(el => {
          const w = 26 + 6 + ctx0.measureText(painter.keyText(el)).width + 22;
          if (line.length && x + w > contentW) { keyLines.push(line); line = []; x = 0; }
          line.push({ el: el, x: x });
          x += w;
        });
        keyLines.push(line);
      }
      ctx0.font = "bold 18px " + FONT;
      const questionLines = task !== "none" ? wrapText(ctx0, question.textContent, contentW) : [];
      ctx0.font = "16px " + FONT;
      const promptLines = explainBox ? wrapText(ctx0, config.explain, contentW) : [];
      const written = textarea && textarea.value.trim() ? wrapText(ctx0, textarea.value.trim(), contentW) : [];
      ctx0.font = "15px " + FONT;
      const modelLines = model && model.textContent ? wrapText(ctx0, model.textContent, contentW) : [];
      const explainH = explainBox ? 20 + promptLines.length * 22 + Math.max(3, written.length) * 30 +
        (modelLines.length ? modelLines.length * 19 + 10 : 0) : 0;

      const titleH = config.title ? 38 : 0;
      const qH = questionLines.length ? questionLines.length * 24 + 8 : 0;
      const keyH = showKey ? keyLines.length * 32 + 14 : 0;
      const width = contentW + 2 * M;
      const height = M + titleH + qH + keyH + rowH.reduce((a, b) => a + b, 0) +
        (rows - 1) * GAP + explainH + M;

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * SCALE);
      canvas.height = Math.round(height * SCALE);
      const ctx = canvas.getContext("2d");
      ctx.scale(SCALE, SCALE);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.textBaseline = "middle";
      let y = M;
      if (config.title) {
        ctx.fillStyle = "#111827";
        ctx.font = "bold 22px " + FONT;
        ctx.fillText(config.title, M, y + 14);
        y += titleH;
      }
      if (qH) {
        ctx.fillStyle = "#111827";
        ctx.font = "bold 18px " + FONT;
        questionLines.forEach((t, k) => ctx.fillText(t, M, y + 11 + k * 24));
        y += qH;
      }
      if (showKey) {
        for (let li = 0; li < keyLines.length; li++) {
          const ly = y + li * 32 + 13;
          if (li === 0) {
            ctx.fillStyle = "#111827";
            ctx.font = "bold 17px " + FONT;
            ctx.fillText("Key:", M, ly);
          }
          for (const item of keyLines[li]) {
            const img = await svgImage(painter.keySvg(item.el), 26, 26);
            ctx.drawImage(img, M + item.x, ly - 13, 26, 26);
            ctx.fillStyle = "#334155";
            ctx.font = "17px " + FONT;
            ctx.fillText(painter.keyText(item.el), M + item.x + 32, ly);
          }
        }
        y += keyH;
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          if (i >= n) break;
          const pair = state.pairs[i];
          const x = M + c * (pairW + GAP);
          let py = y;
          ctx.textAlign = "left";
          if (pair.letter) {
            ctx.fillStyle = "#111827";
            ctx.font = "bold 20px " + FONT;
            ctx.fillText(pair.letter, x, py + 13);
            py += letterH;
          }
          ctx.textAlign = "center";
          ctx.fillStyle = "#334155";
          ctx.font = "bold 16px " + FONT;
          ctx.fillText("Before", x + BOXPX / 2, py + 10);
          ctx.fillText("After", x + BOXPX + ARROW + BOXPX / 2, py + 10);
          py += 26;
          const svgs = cells[i].cell.querySelectorAll("svg.cc-svg");
          ctx.drawImage(await svgImage(svgs[0], BOXPX, BOXPX), x, py, BOXPX, BOXPX);
          ctx.drawImage(await svgImage(svgs[1], BOXPX, BOXPX), x + BOXPX + ARROW, py, BOXPX, BOXPX);
          // arrow
          const mid = py + BOXPX / 2, x0 = x + BOXPX + 12, x1 = x + BOXPX + ARROW - 12;
          ctx.strokeStyle = "#334155";
          ctx.fillStyle = "#334155";
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(x0, mid); ctx.lineTo(x1 - 10, mid); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x1, mid); ctx.lineTo(x1 - 14, mid - 8);
          ctx.lineTo(x1 - 14, mid + 8); ctx.closePath(); ctx.fill();
          const name = cells[i].name.textContent;
          if (name) {
            ctx.font = "bold 13px " + FONT;
            wrapText(ctx, name, ARROW - 4).reverse()
              .forEach((t, k) => ctx.fillText(t, (x0 + x1) / 2, mid - 16 - k * 16));
          }
          py += BOXPX;
          if (task === "classify") {
            const ly = py + 36;
            ctx.strokeStyle = "#111827";
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(x + 60, ly); ctx.lineTo(x + pairW - 60, ly); ctx.stroke();
            if (state.choices[i]) {
              ctx.fillStyle = "#111827";
              ctx.font = "bold 16px " + FONT;
              ctx.fillText(capitalise(state.choices[i]) + " change", x + pairW / 2, ly - 12);
            }
            py += lineH;
          } else if (task === "which") {
            if (state.choices[i] === "yes") {
              ctx.fillStyle = "#1e3a8a";
              ctx.font = "bold 16px " + FONT;
              ctx.fillText("✓ Chosen", x + pairW / 2, py + 16);
            }
            py += lineH;
          }
          ctx.textAlign = "left";
          ctx.fillStyle = "#1e3a8a";
          ctx.font = "15px " + FONT;
          explains[i].forEach((t, k) => ctx.fillText(t, x, py + 12 + k * 19));
        }
        y += rowH[r] + GAP;
      }
      if (explainBox) {
        y -= GAP - 20;
        ctx.textAlign = "left";
        ctx.fillStyle = "#111827";
        ctx.font = "bold 16px " + FONT;
        promptLines.forEach((t, k) => ctx.fillText(t, M, y + 10 + k * 22));
        y += promptLines.length * 22;
        const lines = Math.max(3, written.length);
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1;
        for (let k = 0; k < lines; k++) {
          const ly = y + 30 + k * 30;
          ctx.beginPath(); ctx.moveTo(M, ly); ctx.lineTo(M + contentW, ly); ctx.stroke();
          if (written[k]) {
            ctx.fillStyle = "#111827";
            ctx.font = "16px " + FONT;
            ctx.fillText(written[k], M + 4, ly - 10);
          }
        }
        y += lines * 30 + 10;
        ctx.fillStyle = "#1e3a8a";
        ctx.font = "15px " + FONT;
        modelLines.forEach((t, k) => ctx.fillText(t, M, y + 12 + k * 19));
      }
      downloadCanvas(canvas, config.title, "physical or chemical change");
    }

    btnCheck.addEventListener("click", check);
    btnAnswer.addEventListener("click", showAnswer);
    btnReset.addEventListener("click", startAgain);
    btnNew.addEventListener("click", () => {
      state.seed = (Math.random() * 4294967296) >>> 0;
      build();
      if (textarea) startAgain();
    });
    btnPrint.addEventListener("click", () => printBlock(root));
    btnPng.addEventListener("click", () => {
      btnPng.disabled = true;
      savePng().catch(error => {
        console.error("changetype: could not save the picture", error);
        feedback.set("Sorry, the picture could not be saved in this browser.", "bad");
      }).finally(() => { btnPng.disabled = false; });
    });
    btnSmaller.addEventListener("click", () => changeSize(-1));
    btnBigger.addEventListener("click", () => changeSize(1));
    root._ccState = state;          // used by tests

    build();
    btnSmaller.disabled = sizing.unit <= SIZE_STEPS[0];
    btnBigger.disabled = sizing.unit >= SIZE_STEPS[SIZE_STEPS.length - 1];
  }

  window.ChemChange.register(root => !root.classList.contains("cc-evidence") && !root.classList.contains("cc-reaction") && !root.classList.contains("cc-mass"), initChangeType);
})();
