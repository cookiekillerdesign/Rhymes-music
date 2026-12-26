import { test } from "node:test";
import assert from "node:assert/strict";
import { columnOffsets, columnWidth } from "./wall.js";

const N = 7, R = 2.1;
const width = columnWidth(N, R);
const left = (i, active) => (columnOffsets(i, N, R, active).x / 100) * width;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);

test("без раскрытия полосы стоят равномерно", () => {
  for (let i = 0; i < N; i++) near(left(i, -1), i / N);
});

test("раскрытая полоса открыта целиком, а стена заполнена до края", () => {
  for (let active = 0; active < N; active++) {
    const next = active === N - 1 ? 1 : left(active + 1, active);
    near(next - left(active, active), width);
    near(left(N - 1, active) + (active === N - 1 ? width : width / R), 1);
  }
});

test("полоса не выезжает из-под курсора, когда раскрывается", () => {
  for (let i = 0; i < N; i++) {
    assert.ok(left(i, i) <= i / N + 1e-9);
    assert.ok(left(i, i) + width >= (i + 1) / N - 1e-9);
  }
});

test("на тач-экране полосы обычной ширины, без сдвига содержимого", () => {
  near(columnWidth(3, 1), 1 / 3);
  assert.deepEqual(columnOffsets(1, 3, 1), { x: 100, shift: 0 });
});
