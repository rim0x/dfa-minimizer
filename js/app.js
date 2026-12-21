import { parseList, validate, EXAMPLE } from "./dfa.js";

const statesInput = document.getElementById("states");
const alphabetInput = document.getElementById("alphabet");
const listMessage = document.getElementById("list-message");
const tableCard = document.getElementById("table-card");
const table = document.getElementById("table");
const result = document.getElementById("result");

// The states and alphabet used to build the current table.
let states = [];
let alphabet = [];

const MESSAGES = {
  noStates: () => "Add at least one state.",
  noAlphabet: () => "Add at least one symbol to the alphabet.",
  badStart: () => "Choose a start state.",
  badAccepting: ({ state }) => `"${state}" is marked as accepting but is not a state.`,
  missingTransition: ({ state, symbol }) => `No arrow from ${state} with ${symbol}.`,
  badTarget: ({ state, symbol, target }) =>
    `The arrow from ${state} with ${symbol} goes to "${target}", which is not a state.`,
};

// Small helper so user text is always added as text, never as HTML.
function element(tag, text) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  return el;
}

// Reads what is currently chosen in the table, so it can be kept
// when the table is rebuilt, and checked when asked.
function readTable() {
  const start = table.querySelector('input[name="start"]:checked')?.value ?? "";
  const accepting = [...table.querySelectorAll('input[name="accepting"]:checked')].map(
    (box) => box.value,
  );
  const transitions = {};
  for (const select of table.querySelectorAll("select")) {
    const { state, symbol } = select.dataset;
    transitions[state] ??= {};
    if (select.value) transitions[state][symbol] = select.value;
  }
  return { states, alphabet, start, accepting, transitions };
}

function drawTable(previous) {
  table.replaceChildren();

  const headRow = element("tr");
  headRow.append(element("th", "State"), element("th", "Start"), element("th", "Accepting"));
  for (const symbol of alphabet) headRow.append(element("th", symbol));
  const head = element("thead");
  head.append(headRow);

  const body = element("tbody");
  for (const state of states) {
    const row = element("tr");

    const name = element("td", state);
    name.className = "state";

    const startCell = element("td");
    const startRadio = element("input");
    startRadio.type = "radio";
    startRadio.name = "start";
    startRadio.value = state;
    startRadio.checked = previous.start === state;
    startRadio.setAttribute("aria-label", `${state} is the start state`);
    startCell.append(startRadio);

    const acceptCell = element("td");
    const acceptBox = element("input");
    acceptBox.type = "checkbox";
    acceptBox.name = "accepting";
    acceptBox.value = state;
    acceptBox.checked = previous.accepting.includes(state);
    acceptBox.setAttribute("aria-label", `${state} is accepting`);
    acceptCell.append(acceptBox);

    row.append(name, startCell, acceptCell);

    for (const symbol of alphabet) {
      const cell = element("td");
      const select = element("select");
      select.dataset.state = state;
      select.dataset.symbol = symbol;
      select.setAttribute("aria-label", `From ${state} with ${symbol}, go to`);
      select.append(element("option", "—"));
      select.options[0].value = "";
      for (const target of states) {
        const option = element("option", target);
        option.value = target;
        select.append(option);
      }
      const kept = previous.transitions[state]?.[symbol];
      if (kept && states.includes(kept)) select.value = kept;
      cell.append(select);
      row.append(cell);
    }

    body.append(row);
  }

  table.append(head, body);
}

function build() {
  const parsedStates = parseList(statesInput.value);
  const parsedAlphabet = parseList(alphabetInput.value);

  const notes = [];
  if (parsedStates.items.length === 0) notes.push(MESSAGES.noStates());
  if (parsedAlphabet.items.length === 0) notes.push(MESSAGES.noAlphabet());
  const duplicates = [...parsedStates.duplicates, ...parsedAlphabet.duplicates];
  if (duplicates.length > 0) notes.push(`Repeated items were kept once: ${duplicates.join(", ")}.`);
  listMessage.textContent = notes.join(" ");

  if (parsedStates.items.length === 0 || parsedAlphabet.items.length === 0) return;

  // Keep the choices already made, if the table is rebuilt.
  const previous = states.length > 0 ? readTable() : { start: "", accepting: [], transitions: {} };

  states = parsedStates.items;
  alphabet = parsedAlphabet.items;
  drawTable(previous);
  result.hidden = true;
  tableCard.hidden = false;
}

function check() {
  const dfa = readTable();
  const problems = validate(dfa);
  result.replaceChildren();
  result.hidden = false;

  if (problems.length === 0) {
    result.className = "result good";
    result.append(
      element(
        "strong",
        `Valid DFA: ${dfa.states.length} states, ${dfa.alphabet.length} symbols, ` +
          `${dfa.accepting.length} accepting.`,
      ),
    );
    return;
  }

  result.className = "result bad";
  result.append(element("strong", "This is not a complete DFA yet:"));
  const list = element("ul");
  for (const problem of problems) {
    list.append(element("li", MESSAGES[problem.key](problem.values ?? {})));
  }
  result.append(list);
}

function loadExample() {
  statesInput.value = EXAMPLE.states.join(", ");
  alphabetInput.value = EXAMPLE.alphabet.join(", ");
  listMessage.textContent = "";
  states = EXAMPLE.states;
  alphabet = EXAMPLE.alphabet;
  drawTable(EXAMPLE);
  result.hidden = true;
  tableCard.hidden = false;
}

document.getElementById("build").addEventListener("click", build);
document.getElementById("check").addEventListener("click", check);
document.getElementById("example").addEventListener("click", loadExample);
