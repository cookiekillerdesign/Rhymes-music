import { test } from "node:test";
import assert from "node:assert/strict";
import { flight, packPoints } from "./discs.js";

const circle = (x, y) => (x - 200) ** 2 + (y - 200) ** 2 < 180 ** 2;

test("в фигуре ровно столько дисков, сколько просили, и все внутри", () => {
  for (const n of [150, 400, 550]) {
    const { points, step } = packPoints(circle, 400, 400, n);
    assert.equal(points.length, n);
    assert.ok(points.every(([x, y]) => circle(x, y)));
    assert.ok(step > 5);
  }
});

test("диски не перекрываются: расстояние не меньше шага сетки", () => {
  const { points, step } = packPoints(circle, 400, 400, 150);
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      assert.ok(Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]) >= step * 0.99);
    }
  }
});

test("к концу отрезка долетают все, до начала никто не стартует", () => {
  for (const delay of [0, 0.5, 1]) {
    assert.equal(flight(0.1, [0.1, 0.3], delay), 0);
    assert.equal(flight(0.3, [0.1, 0.3], delay), 1);
  }
  assert.ok(flight(0.2, [0.1, 0.3], 0) > flight(0.2, [0.1, 0.3], 1));
});
