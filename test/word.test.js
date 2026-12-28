import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLES } from "../js/dfa.js";
import { minimize } from "../js/minimize.js";
import { parseWord, followWord } from "../js/word.js";

test("a word is cut into symbols", () => {
  assert.deepEqual(parseWord(" 01 1,0 ", ["0", "1"]), { symbols: ["0", "1", "1", "0"], unknown: [] });
  assert.deepEqual(parseWord("left up  left", ["left", "up"]).symbols, ["left", "up", "left"]);
  assert.deepEqual(parseWord("", ["0"]), { symbols: [], unknown: [] });
});

test("symbols outside the alphabet are reported once", () => {
  assert.deepEqual(parseWord("0x1x", ["0", "1"]).unknown, ["x"]);
});

test("the path of a word is followed", () => {
  assert.deepEqual(followWord(EXAMPLES.unreachable, ["a", "b"]), {
    path: ["s0", "s1", "s2"],
    accepted: true,
  });
});

test("the empty word is accepted only if the start state is accepting", () => {
  assert.deepEqual(followWord(EXAMPLES.minimal, []), { path: ["r0"], accepted: true });
  assert.equal(followWord(EXAMPLES.merge, []).accepted, false);
});

test("before and after minimization, every short word gets the same answer", () => {
  for (const dfa of Object.values(EXAMPLES)) {
    const { minimal } = minimize(dfa);
    let words = [[]];
    for (let length = 0; length <= 8; length++) {
      for (const word of words) {
        assert.equal(followWord(dfa, word).accepted, followWord(minimal, word).accepted);
      }
      words = words.flatMap((word) => dfa.alphabet.map((symbol) => [...word, symbol]));
    }
  }
});
