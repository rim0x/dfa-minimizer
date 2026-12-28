// Builds the cards that explain the minimization: summary, then steps 3 to 6.
import { groupName, pairKey } from "./minimize.js";
import { drawDiagram, MAX_STATES } from "./diagram.js";
import { parseWord, followWord } from "./word.js";

const COLOURS = 6;

// Small helper so user text is always added as text, never as HTML.
export function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function card(title, hint) {
  const section = element("section", undefined, "card");
  section.append(element("h2", title));
  if (hint) section.append(element("p", hint, "hint"));
  return section;
}

function picture(title, dfa, t, classOf) {
  const figure = element("figure");
  figure.append(element("figcaption", title));
  if (dfa.states.length > MAX_STATES) {
    figure.append(element("p", t.tooBig(MAX_STATES), "hint"));
  } else {
    const wrap = element("div", undefined, "table-wrap");
    wrap.append(drawDiagram(dfa, title, classOf));
    figure.append(wrap);
  }
  return figure;
}

function summaryCard(dfa, steps, t) {
  const same = steps.minimal.states.length === dfa.states.length;
  const section = card(t.summary(dfa.states.length, steps.minimal.states.length));
  section.id = "summary";
  section.tabIndex = -1;

  // Only groups of two states or more get a colour.
  const merged = steps.groups.filter((group) => group.length > 1);
  const colourOf = (group) => {
    const index = merged.indexOf(group);
    return index === -1 ? "" : `group-${index % COLOURS}`;
  };
  const before = (state) => {
    if (steps.unreachable.includes(state)) return "removed";
    return colourOf(steps.groups.find((group) => group.includes(state)));
  };
  const after = (name) => colourOf(steps.groups.find((group) => groupName(group) === name));

  const notes = [];
  if (same) notes.push(t.alreadyMinimal);
  if (merged.length > 0) notes.push(t.colours);
  if (steps.unreachable.length > 0) notes.push(t.dashed);
  section.append(element("p", notes.join(" "), "hint"));
  const pictures = element("div", undefined, "pictures");
  pictures.append(picture(same ? "" : t.before, dfa, t, before));
  if (!same) pictures.append(picture(t.after, steps.minimal, t, after));
  section.append(pictures);
  return section;
}

function reachCard(steps, t, show) {
  const section = card(t.reachTitle, t.reachHint);
  const none = steps.unreachable.length === 0;
  const text = none ? t.allReached : t.removed(steps.unreachable.map(show).join(", "));
  section.append(element("p", text, "outcome"));
  return section;
}

// The triangular table. "shown" is the last round to display.
function pairTable(states, rounds, shown, finished) {
  const found = new Map();
  rounds.slice(0, shown + 1).forEach((round, number) => {
    for (const { pair } of round) found.set(pairKey(...pair, states), number);
  });

  const table = element("table", undefined, "pairs");
  table.dir = "ltr";
  const body = element("tbody");
  for (let row = 1; row < states.length; row++) {
    const line = element("tr");
    const head = element("th", states[row]);
    head.scope = "row";
    line.append(head);
    for (let column = 0; column < row; column++) {
      const number = found.get(pairKey(states[row], states[column], states));
      const cell = element("td");
      if (number !== undefined) {
        cell.textContent = number;
        cell.className = number === shown && !finished ? "marked new" : "marked";
      } else if (finished) {
        cell.textContent = "≡";
        cell.className = "equivalent";
      }
      line.append(cell);
    }
    body.append(line);
  }
  const last = element("tr");
  last.append(element("td", undefined, "corner"));
  for (const state of states.slice(0, -1)) {
    const head = element("th", state);
    head.scope = "col";
    last.append(head);
  }
  const foot = element("tfoot");
  foot.append(last);
  table.append(body, foot);
  return table;
}

function pairsCard(steps, t, show, view) {
  const section = card(t.pairsTitle, t.pairsHint);
  const { reachable, rounds, equivalent } = steps;
  if (reachable.length === 1) {
    section.append(element("p", t.onePair, "outcome"));
    return section;
  }

  const end = rounds.length; // one screen per round, then the end
  const controls = element("div", undefined, "buttons");
  const previous = element("button", t.previous, "secondary");
  const next = element("button", t.next);
  previous.type = next.type = "button";
  const title = element("strong", undefined, "round");
  title.setAttribute("role", "status");
  controls.append(previous, title, next);

  const wrap = element("div", undefined, "table-wrap");
  const text = element("p", undefined, "outcome");
  const list = element("ul", undefined, "reasons");

  function draw() {
    const finished = view.round === end;
    title.textContent = finished ? t.lastRound : t.round(view.round);
    previous.disabled = view.round === 0;
    next.disabled = finished;
    wrap.replaceChildren(pairTable(reachable, rounds, view.round, finished));
    list.replaceChildren();

    if (finished) {
      text.textContent = equivalent.length > 0 ? t.noMore : t.noEquivalent;
      for (const [a, b] of equivalent) list.append(element("li", `${show(a)} ≡ ${show(b)}`));
      return;
    }
    text.textContent = view.round === 0 ? t.roundZero : t.roundNext;
    if (rounds[view.round].length === 0) list.append(element("li", t.noneMarked));
    for (const { pair, accepting, symbol, to } of rounds[view.round]) {
      const [a, b] = pair.map(show);
      list.append(
        element(
          "li",
          view.round === 0
            ? t.markAccepting(a, b, show(accepting))
            : t.markSymbol(a, b, show(symbol), show(to[0]), show(to[1])),
        ),
      );
    }
  }

  previous.addEventListener("click", () => {
    view.round -= 1;
    draw();
  });
  next.addEventListener("click", () => {
    view.round += 1;
    draw();
  });
  draw();
  section.append(controls, wrap, text, list);
  return section;
}

function mergeCard(steps, t, show) {
  const section = card(t.mergeTitle, t.mergeHint);
  const { minimal } = steps;
  const groups = steps.groups.map((group) => show(`{${group.join(", ")}}`));
  section.append(element("p", t.groups(groups.join("  ")), "outcome"));

  const table = element("table");
  table.dir = "ltr";
  table.append(element("caption", t.minimalTable));
  const head = element("thead");
  const headRow = element("tr");
  for (const text of [t.state, t.start, t.accepting, ...minimal.alphabet]) {
    headRow.append(element("th", text));
  }
  head.append(headRow);
  const body = element("tbody");
  for (const state of minimal.states) {
    const row = element("tr");
    row.append(
      element("td", state, "state"),
      element("td", state === minimal.start ? "✓" : ""),
      element("td", minimal.accepting.includes(state) ? "✓" : ""),
    );
    for (const symbol of minimal.alphabet) {
      row.append(element("td", minimal.transitions[state][symbol]));
    }
    body.append(row);
  }
  table.append(head, body);
  const wrap = element("div", undefined, "table-wrap");
  wrap.append(table);
  section.append(wrap);
  return section;
}

// One line such as: q0 —0→ q1 —1→ q2
function pathLine(title, dfa, symbols) {
  const { path } = followWord(dfa, symbols);
  const box = element("div", undefined, "path-box");
  box.append(element("strong", title));
  const line = element("p", undefined, "path");
  line.dir = "ltr";
  path.forEach((state, i) => {
    // The first state has no arrow before it.
    const step = element("span", undefined, "step");
    if (i > 0) step.append(element("span", `—${symbols[i - 1]}→`, "by"));
    const accepting = dfa.accepting.includes(state);
    step.append(element("span", state, accepting ? "stop accepting" : "stop"));
    line.append(step, " ");
  });
  box.append(line);
  return box;
}

function wordCard(dfa, steps, t, show, view) {
  const section = card(t.wordTitle, t.wordHint);
  const label = element("label", t.word);
  label.htmlFor = "word";
  const input = element("input");
  input.id = "word";
  input.type = "text";
  input.dir = "ltr";
  input.autocomplete = "off";
  input.autocapitalize = "off";
  input.spellcheck = false;
  input.value = view.word;
  const answer = element("div");
  answer.setAttribute("role", "status");
  const paths = element("div");

  function draw() {
    view.word = input.value;
    const { symbols, unknown } = parseWord(input.value, dfa.alphabet);
    paths.replaceChildren();
    if (unknown.length > 0) {
      answer.className = "result bad";
      answer.textContent = t.unknownSymbols(unknown.map(show).join(", "));
      return;
    }
    const { accepted } = followWord(dfa, symbols);
    answer.className = accepted ? "result good" : "result bad";
    answer.textContent = accepted ? t.accepted : t.rejected;
    if (symbols.length === 0) paths.append(element("p", t.emptyWord, "hint"));
    paths.append(pathLine(t.before, dfa, symbols), pathLine(t.after, steps.minimal, symbols));
  }

  input.addEventListener("input", draw);
  draw();
  section.append(label, input, answer, paths);
  return section;
}

// "view" remembers the round and the word, so changing language keeps them.
export function drawSteps(container, dfa, steps, t, view) {
  // Keeps names like {q1, q2} in the right order inside an Arabic sentence.
  const show = (name) => `\u2066${name}\u2069`;
  container.replaceChildren(
    summaryCard(dfa, steps, t),
    reachCard(steps, t, show),
    pairsCard(steps, t, show, view),
    mergeCard(steps, t, show),
    wordCard(dfa, steps, t, show, view),
  );
  container.hidden = false;
}
