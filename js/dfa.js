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
// The Arabic comma (،) works too.
export function parseList(text) {
  const items = [];
  const duplicates = [];
  for (const raw of text.split(/[,،]/)) {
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

// The examples of the page. The names shown in the menu are in i18n.js.
export const EXAMPLES = {
  // q1 and q2 behave the same, and so do q3 and q4: 6 states become 4.
  merge: {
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
  },
  // Words that end in "ab". No arrow leads to s4, and s0 and s3 are equivalent.
  unreachable: {
    states: ["s0", "s1", "s2", "s3", "s4"],
    alphabet: ["a", "b"],
    start: "s0",
    accepting: ["s2"],
    transitions: {
      s0: { a: "s1", b: "s0" },
      s1: { a: "s1", b: "s2" },
      s2: { a: "s1", b: "s3" },
      s3: { a: "s1", b: "s0" },
      s4: { a: "s1", b: "s2" },
    },
  },
  // Binary numbers divisible by 6. State r2 means "the remainder is 2".
  divisible: {
    states: ["r0", "r1", "r2", "r3", "r4", "r5"],
    alphabet: ["0", "1"],
    start: "r0",
    accepting: ["r0"],
    transitions: {
      r0: { 0: "r0", 1: "r1" },
      r1: { 0: "r2", 1: "r3" },
      r2: { 0: "r4", 1: "r5" },
      r3: { 0: "r0", 1: "r1" },
      r4: { 0: "r2", 1: "r3" },
      r5: { 0: "r4", 1: "r5" },
    },
  },
  // Binary numbers divisible by 3: nothing can be merged.
  minimal: {
    states: ["r0", "r1", "r2"],
    alphabet: ["0", "1"],
    start: "r0",
    accepting: ["r0"],
    transitions: {
      r0: { 0: "r0", 1: "r1" },
      r1: { 0: "r2", 1: "r0" },
      r2: { 0: "r1", 1: "r2" },
    },
  },
};
