// The page: reads what the user enters, and calls the other files.
import { parseList, validate, EXAMPLES } from "./dfa.js";
import { minimize } from "./minimize.js";
import { drawSteps, element } from "./steps.js";
import { LANGUAGES, TEXTS } from "./i18n.js";

const find = (id) => document.getElementById(id);
const statesInput = find("states");
const alphabetInput = find("alphabet");
const listMessage = find("list-message");
const exampleMenu = find("example");
const tableCard = find("table-card");
const table = find("table");
const problemsBox = find("problems");
const stepsBox = find("steps");

const EXAMPLE_NAMES = {
  merge: "exampleMerge",
  unreachable: "exampleUnreachable",
  divisible: "exampleDivisible",
  minimal: "exampleMinimal",
};

// The states and alphabet used to build the current table.
let states = [];
let alphabet = [];

// What is on screen, kept so it can be drawn again in another language.
let notes = [];
let problems = [];
let solved = null; // { dfa, steps, view }

let language = savedLanguage();
let t = TEXTS[language];

// The browser can refuse to store anything, so both functions allow for it.
function savedLanguage() {
  try {
    const saved = localStorage.getItem("language");
    if (Object.hasOwn(TEXTS, saved)) return saved;
  } catch {}
  const browser = navigator.language.slice(0, 2);
  return Object.hasOwn(TEXTS, browser) ? browser : "en";
}

function setLanguage(code) {
  language = code;
  t = TEXTS[code];
  try {
    localStorage.setItem("language", code);
  } catch {}
  drawTexts();
}

function drawTexts() {
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  document.title = t.title;
  for (const el of document.querySelectorAll("[data-text]")) el.textContent = t[el.dataset.text];

  find("languages").setAttribute("aria-label", t.language);
  for (const button of find("languages").children) {
    button.setAttribute("aria-pressed", button.lang === language);
  }

  const chosen = exampleMenu.value;
  exampleMenu.replaceChildren(new Option(t.chooseExample, ""));
  for (const [key, name] of Object.entries(EXAMPLE_NAMES)) {
    exampleMenu.append(new Option(t[name], key));
  }
  exampleMenu.value = chosen;

  if (states.length > 0) drawTable(readTable());
  drawNotes();
  drawProblems();
  if (solved) drawSteps(stepsBox, solved.dfa, solved.steps, t, solved.view);
}

// Reads what is currently chosen in the table, so it can be kept
// when the table is rebuilt, and used when asked.
function readTable() {
  const start = table.querySelector('input[name="start"]:checked')?.value ?? "";
  const accepting = [...table.querySelectorAll('input[name="accepting"]:checked')].map(
    (box) => box.value,
  );
  // No prototype, so a state can even be called "constructor".
  const transitions = Object.create(null);
  for (const select of table.querySelectorAll("select")) {
    const { state, symbol } = select.dataset;
    transitions[state] ??= Object.create(null);
    if (select.value) transitions[state][symbol] = select.value;
  }
  return { states, alphabet, start, accepting, transitions };
}

function drawTable(previous) {
  table.replaceChildren();

  const headRow = element("tr");
  headRow.append(element("th", t.state), element("th", t.start), element("th", t.accepting));
  for (const symbol of alphabet) headRow.append(element("th", symbol));
  const head = element("thead");
  head.append(headRow);

  const body = element("tbody");
  for (const state of states) {
    const row = element("tr");

    const startCell = element("td");
    const startRadio = element("input");
    startRadio.type = "radio";
    startRadio.name = "start";
    startRadio.value = state;
    startRadio.checked = previous.start === state;
    startRadio.setAttribute("aria-label", t.startLabel(state));
    startCell.append(startRadio);

    const acceptCell = element("td");
    const acceptBox = element("input");
    acceptBox.type = "checkbox";
    acceptBox.name = "accepting";
    acceptBox.value = state;
    acceptBox.checked = previous.accepting.includes(state);
    acceptBox.setAttribute("aria-label", t.acceptLabel(state));
    acceptCell.append(acceptBox);

    row.append(element("td", state, "state"), startCell, acceptCell);

    for (const symbol of alphabet) {
      const cell = element("td");
      const select = element("select");
      select.dataset.state = state;
      select.dataset.symbol = symbol;
      select.setAttribute("aria-label", t.arrowLabel(state, symbol));
      select.append(new Option("—", ""));
      for (const target of states) select.append(new Option(target, target));
      const kept = previous.transitions[state]?.[symbol];
      if (kept && states.includes(kept)) select.value = kept;
      cell.append(select);
      row.append(cell);
    }

    body.append(row);
  }

  table.append(head, body);
}

function drawNotes() {
  listMessage.textContent = notes.map(({ key, value }) => t[key](value)).join(" ");
}

function drawProblems() {
  problemsBox.hidden = problems.length === 0;
  const list = element("ul");
  for (const { key, values } of problems) list.append(element("li", t[key](values ?? {})));
  problemsBox.replaceChildren(element("strong", t.notComplete), list);
}

// An old answer must not stay under a table that has changed.
function forgetAnswer() {
  problems = [];
  solved = null;
  drawProblems();
  stepsBox.hidden = true;
  stepsBox.replaceChildren();
}

function showTable(dfa) {
  states = dfa.states;
  alphabet = dfa.alphabet;
  drawTable(dfa);
  drawNotes();
  forgetAnswer();
  tableCard.hidden = false;
}

function build() {
  const newStates = parseList(statesInput.value);
  const newAlphabet = parseList(alphabetInput.value);

  notes = [];
  if (newStates.items.length === 0) notes.push({ key: "noStates" });
  if (newAlphabet.items.length === 0) notes.push({ key: "noAlphabet" });
  const duplicates = [...newStates.duplicates, ...newAlphabet.duplicates];
  if (duplicates.length > 0) notes.push({ key: "repeated", value: duplicates.join(", ") });

  if (newStates.items.length === 0 || newAlphabet.items.length === 0) {
    drawNotes();
    return;
  }

  // Keep the choices already made, if the table is rebuilt.
  showTable({ ...readTable(), states: newStates.items, alphabet: newAlphabet.items });
}

function loadExample() {
  const example = EXAMPLES[exampleMenu.value];
  if (!example) return;
  statesInput.value = example.states.join(", ");
  alphabetInput.value = example.alphabet.join(", ");
  notes = [];
  showTable(example);
}

function solve() {
  forgetAnswer();
  const dfa = readTable();
  problems = validate(dfa);
  drawProblems();
  if (problems.length > 0) return;

  solved = { dfa, steps: minimize(dfa), view: { round: 0, word: "" } };
  drawSteps(stepsBox, dfa, solved.steps, t, solved.view);
  find("summary").focus();
}

for (const [code, name] of Object.entries(LANGUAGES)) {
  const button = element("button", name);
  button.type = "button";
  button.lang = code;
  button.addEventListener("click", () => setLanguage(code));
  find("languages").append(button);
}

find("build").addEventListener("click", build);
find("minimize").addEventListener("click", solve);
exampleMenu.addEventListener("change", loadExample);
table.addEventListener("change", forgetAnswer);
for (const input of [statesInput, alphabetInput]) {
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") build();
  });
}

drawTexts();
