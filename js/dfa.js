// Rules about DFAs, with no HTML. The page and the tests both use this file.
//
// A DFA is stored like this:
// {
//   states:      ["q0", "q1"],
//   alphabet:    ["0", "1"],
//   start:       "q0",
//   accepting:   ["q1"],
//   transitions: { q0: { "0": "q1", "1": "q0" }, q1: { "0": "q1", "1": "q0" } }
// }

// Turns "q0, q1 ,q1,, q2" into { items: ["q0", "q1", "q2"], duplicates: ["q1"] }.
export function parseList(text) {
  const items = [];
  const duplicates = [];
  for (const raw of text.split(",")) {
    const item = raw.trim();
    if (item === "") continue;
    if (items.includes(item)) {
      if (!duplicates.includes(item)) duplicates.push(item);
    } else {
      items.push(item);
    }
  }
  return { items, duplicates };
}

// Returns a list of problems. An empty list means the DFA is valid.
// Each problem is { key, values } so the page can show it in any language.
export function validate(dfa) {
  const problems = [];
  const { states, alphabet, start, accepting, transitions } = dfa;

  if (states.length === 0) problems.push({ key: "noStates" });
  if (alphabet.length === 0) problems.push({ key: "noAlphabet" });
  if (problems.length > 0) return problems;

  if (!states.includes(start)) {
    problems.push({ key: "badStart" });
  }

  for (const state of accepting) {
    if (!states.includes(state)) {
      problems.push({ key: "badAccepting", values: { state } });
    }
  }

  // A DFA needs exactly one arrow for every state and every symbol.
  for (const state of states) {
    for (const symbol of alphabet) {
      const target = transitions[state]?.[symbol];
      if (!target) {
        problems.push({ key: "missingTransition", values: { state, symbol } });
      } else if (!states.includes(target)) {
        problems.push({ key: "badTarget", values: { state, symbol, target } });
      }
    }
  }

  return problems;
}

// A small DFA that can be minimized: q1 and q2 behave the same,
// and so do q3 and q4, so 6 states become 4.
export const EXAMPLE = {
  states: ["q0", "q1", "q2", "q3", "q4", "q5"],
  alphabet: ["0", "1"],
  start: "q0",
  accepting: ["q3", "q4"],
  transitions: {
    q0: { 0: "q1", 1: "q2" },
    q1: { 0: "q3", 1: "q4" },
    q2: { 0: "q4", 1: "q3" },
    q3: { 0: "q5", 1: "q5" },
    q4: { 0: "q5", 1: "q5" },
    q5: { 0: "q5", 1: "q5" },
  },
};
