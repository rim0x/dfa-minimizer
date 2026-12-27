import { test } from "node:test";
import assert from "node:assert/strict";
import { parseList, validate, EXAMPLES } from "../js/dfa.js";

const EXAMPLE = EXAMPLES.merge;

test("parseList trims, skips empty items and reports duplicates", () => {
  assert.deepEqual(parseList(" q0, q1 ,q1,, q2 "), {
    items: ["q0", "q1", "q2"],
    duplicates: ["q1"],
  });
  assert.deepEqual(parseList(""), { items: [], duplicates: [] });
});

test("every example is a valid DFA", () => {
  for (const example of Object.values(EXAMPLES)) assert.deepEqual(validate(example), []);
});

test("an empty DFA asks for states and an alphabet", () => {
  const keys = validate({
    states: [],
    alphabet: [],
    start: "",
    accepting: [],
    transitions: {},
  }).map((p) => p.key);
  assert.deepEqual(keys, ["noStates", "noAlphabet"]);
});

test("a missing start state is reported", () => {
  const dfa = { ...EXAMPLE, start: "" };
  assert.deepEqual(validate(dfa).map((p) => p.key), ["badStart"]);
});

test("every missing arrow is reported", () => {
  const dfa = {
    states: ["a", "b"],
    alphabet: ["x"],
    start: "a",
    accepting: [],
    transitions: { a: { x: "b" } },
  };
  assert.deepEqual(validate(dfa), [
    { key: "missingTransition", values: { state: "b", symbol: "x" } },
  ]);
});

test("an arrow to an unknown state is reported", () => {
  const dfa = {
    states: ["a"],
    alphabet: ["x"],
    start: "a",
    accepting: ["z"],
    transitions: { a: { x: "z" } },
  };
  assert.deepEqual(validate(dfa).map((p) => p.key), ["badAccepting", "badTarget"]);
});
