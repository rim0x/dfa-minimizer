import { test } from "node:test";
import assert from "node:assert/strict";
import { validate, EXAMPLES } from "../js/dfa.js";
import { minimize, markPairs, findReachable } from "../js/minimize.js";

function accepts(dfa, word) {
  let state = dfa.start;
  for (const symbol of word) state = dfa.transitions[state][symbol];
  return dfa.accepting.includes(state);
}

// Compares two DFAs on every possible word, by walking through both at once.
function sameLanguage(a, b) {
  const seen = new Set();
  const todo = [[a.start, b.start]];
  while (todo.length > 0) {
    const [x, y] = todo.pop();
    const key = JSON.stringify([x, y]);
    if (seen.has(key)) continue;
    seen.add(key);
    if (a.accepting.includes(x) !== b.accepting.includes(y)) return false;
    for (const s of a.alphabet) todo.push([a.transitions[x][s], b.transitions[y][s]]);
  }
  return true;
}

// Random numbers that are the same at every run, so a failure can be repeated.
function randomFrom(seed) {
  return (max) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return Math.floor((seed / 2147483648) * max);
  };
}

function randomDfa(random) {
  const states = Array.from({ length: 1 + random(8) }, (_, i) => `q${i}`);
  const alphabet = ["a", "b", "c"].slice(0, 1 + random(3));
  const pick = () => states[random(states.length)];
  return {
    states,
    alphabet,
    start: pick(),
    accepting: states.filter(() => random(3) === 0),
    transitions: Object.fromEntries(
      states.map((state) => [state, Object.fromEntries(alphabet.map((s) => [s, pick()]))]),
    ),
  };
}

test("the examples get the expected number of states", () => {
  const sizes = Object.entries(EXAMPLES).map(([name, dfa]) => [
    name,
    minimize(dfa).minimal.states.length,
  ]);
  assert.deepEqual(Object.fromEntries(sizes), {
    merge: 4,
    unreachable: 3,
    divisible: 4,
    minimal: 3,
  });
});

test("the first example merges q1 with q2 and q3 with q4", () => {
  const { groups, minimal } = minimize(EXAMPLES.merge);
  assert.deepEqual(groups, [["q0"], ["q1", "q2"], ["q3", "q4"], ["q5"]]);
  assert.deepEqual(minimal.accepting, ["{q3, q4}"]);
  assert.equal(minimal.transitions.q0["1"], "{q1, q2}");
});

test("an unreachable state is found", () => {
  assert.deepEqual(findReachable(EXAMPLES.unreachable).unreachable, ["s4"]);
});

test("the divisible by 6 example accepts exactly the multiples of 6", () => {
  const { minimal } = minimize(EXAMPLES.divisible);
  for (let n = 0; n < 200; n++) assert.equal(accepts(minimal, n.toString(2)), n % 6 === 0);
});

test("each mark in the table has a correct reason from an earlier round", () => {
  for (const dfa of Object.values(EXAMPLES)) {
    const { rounds } = markPairs(findReachable(dfa).reachable, dfa);
    const earlier = new Set();
    rounds.forEach((round, number) => {
      for (const { pair: [a, b], accepting, symbol, to } of round) {
        if (number === 0) {
          assert.deepEqual([a, b].filter((s) => dfa.accepting.includes(s)), [accepting]);
        } else {
          assert.deepEqual(to, [dfa.transitions[a][symbol], dfa.transitions[b][symbol]]);
          assert.ok(earlier.has([...to].sort().join()));
        }
      }
      for (const { pair } of round) earlier.add([...pair].sort().join());
    });
  }
});

test("a DFA with one state stays as it is", () => {
  const dfa = {
    states: ["q"], alphabet: ["a"], start: "q", accepting: ["q"], transitions: { q: { a: "q" } },
  };
  assert.deepEqual(minimize(dfa).minimal, dfa);
});

test("if every state accepts, one state is enough", () => {
  const dfa = { ...EXAMPLES.minimal, accepting: ["r0", "r1", "r2"] };
  assert.equal(minimize(dfa).minimal.states.length, 1);
});

test("2000 random DFAs: same language, and nothing left to merge", () => {
  const random = randomFrom(42);
  for (let i = 0; i < 2000; i++) {
    const dfa = randomDfa(random);
    const { minimal } = minimize(dfa);
    assert.deepEqual(validate(minimal), []);
    assert.ok(sameLanguage(dfa, minimal));
    assert.deepEqual(findReachable(minimal).unreachable, []);
    // Starting from two different states must never give the same language.
    for (const a of minimal.states) {
      for (const b of minimal.states) {
        if (a !== b) assert.ok(!sameLanguage({ ...minimal, start: a }, { ...minimal, start: b }));
      }
    }
  }
});
