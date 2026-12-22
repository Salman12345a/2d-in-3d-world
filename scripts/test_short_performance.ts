// Compile from the repo root with the command in teamwork/skills/performance-direction.md.
import { strict as assert } from "node:assert";
import { CARD_UNIT, PROFILE_STEP, cardPoint, dialogueAt, gaitAt, track } from "../src/longform/pbr_base/performance";
import { bodyBack, bodyFront, bodySide, Pen, RICH_MERCHANT } from "../src/longform/pbr_base/toon";

const near = (x: number, expected: number) => assert.ok(Math.abs(x - expected) < 1e-7, `${x} != ${expected}`);
const curve = track([5, 1], [15, 3, "linear"], [23, -1, "hold"], [29, 0]);
assert.deepEqual([29, 5, 12, 23, 22, 26, 55, 1].map(curve), [0, 1, 2.4, -1, 3, -.5, 0, 1]);
assert.throws(() => track([1, 0], [1, 1]));
assert.throws(() => track());
const speech = [{ s: 1, e: 1.2 }, { s: 1.5, e: 1.7 }];
assert.equal(dialogueAt(29, speech).talk, false);
assert.equal(dialogueAt(30, speech).mouth, "dash");
assert.equal(dialogueAt(32, speech).mouth, "O");
assert.equal(dialogueAt(36, speech).talk, false);
assert.equal(dialogueAt(45, speech).talk, true);

for (const scale of [.75, 1, 1.3]) {
  const step = PROFILE_STEP * CARD_UNIT * scale;
  const path = [[0, 0, 0], [12, step, 0], [24, step, 0]] as const;
  for (const f of [0, 4, 9, 12]) {
    const { x, phase } = gaitAt(path, f, scale);
    // World position of the planted profile ankle must stay fixed throughout stance.
    near(x + (.5 - phase * 2) * step, step / 2);
  }
  assert.equal(gaitAt(path, 6, scale, true).mode, "carry");
  assert.equal(gaitAt(path, 18, scale, true).mode, "stand");
  near(gaitAt(path, 18, scale).phase, .5);
}

// A ray through the grip should reach the same screen pixel on a mirrored card.
for (const flip of [false, true]) {
  const [x, y] = cardPoint([.1, 1, .5], [0, 0, 0], [0, 2, 3], .8, flip);
  near((x - 300) * .8 * CARD_UNIT * (flip ? -1 : 1), .12);
  near((975 - y) * .8 * CARD_UNIT, .8);
}
assert.throws(() => cardPoint([0, 0, 4], [0, 0, 0], [0, 2, 3], 1));

// Observe the real Pen transforms without a browser. Hands must stay pinned
// even as the spine leans. An angry actor can open their mouth in either drawing.
const noop = () => {};
const ctx = new Proxy({} as CanvasRenderingContext2D, {
  get: (_, name) => String(name).includes("Gradient") ? () => ({ addColorStop: noop }) : noop,
});
const targets: [[number, number], [number, number]] = [[162, 557], [449, 525]];
for (const body of [bodyFront, bodySide, bodyBack]) {
  for (const tilt of [-12, 0, 9]) {
    const pen = new Pen(ctx);
    const dots: [number, number][] = [];
    const colors = new Set<string>();
    pen.dot = (x, y) => { dots.push(pen.P(x, y)); };
    pen.poly = (_, fill) => { if (fill) colors.add(fill); };
    body(pen, RICH_MERCHANT, {
      tilt, hands: targets, mode: "stand", squash: .12, expr: "furious", mouth: "O",
    });
    for (const [tx, ty] of targets) {
      assert.ok(dots.some(([x, y]) => Math.hypot(x - tx, y - ty) < .0001), "wrist missed grip");
    }
    assert.equal(colors.has("#5a1e28"), body !== bodyBack, "articulation");
    assert.ok(colors.has("#352e40"), "missing top hat brim");
  }
}
console.log("Passed track, dialogue, stance, projection, three-view grips and costume checks.");
