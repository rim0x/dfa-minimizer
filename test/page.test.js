import { test } from "node:test";
import assert from "node:assert/strict";
import { EXAMPLES } from "../js/dfa.js";
import { minimize } from "../js/minimize.js";
import { layout } from "../js/diagram.js";
import { TEXTS } from "../js/i18n.js";

test("the three languages have the same texts", () => {
  const keys = (texts) => Object.entries(texts).map(([key, value]) => `${key}: ${typeof value}`);
  assert.deepEqual(keys(TEXTS.fr), keys(TEXTS.en));
  assert.deepEqual(keys(TEXTS.ar), keys(TEXTS.en));
});

test("in the diagrams of the examples, no label covers a state or another label", () => {
  for (const [name, example] of Object.entries(EXAMPLES)) {
    for (const dfa of [example, minimize(example).minimal]) {
      const { places, arrows } = layout(dfa);
      const boxes = [
        ...[...places.values()].map((p) => ({ x: p.x, y: p.y, w: 2 * p.rx, h: 2 * p.ry })),
        ...arrows.map((arrow) => arrow.label),
      ];
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const [a, b] = [boxes[i], boxes[j]];
          const apart =
            Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2;
          assert.ok(apart, `${name}: ${JSON.stringify(a)} touches ${JSON.stringify(b)}`);
        }
      }
    }
  }
});
