/*
 * Геометрия сцены с дисками: куда лететь каждому диску, чтобы вместе они сложились
 * в цифры или в знак лейбла. Чистые функции, без React.
 */
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Точки шестиугольной сетки с шагом step, попавшие внутрь фигуры */
function gridInside(inside, width, height, step) {
  const points = [];
  const rowHeight = step * 0.866;
  for (let row = 0, y = step / 2; y < height; row++, y += rowHeight) {
    for (let x = step / 2 + (row % 2 ? step / 2 : 0); x < width; x += step) {
      if (inside(x, y)) points.push([x, y]);
    }
  }
  return points;
}

/**
 * Раскладывает ровно count дисков внутри фигуры как можно ровнее.
 * inside(x, y) — попадает ли точка в фигуру размером width × height.
 * Шаг сетки подбирается делением пополам; лишние точки убираются равномерно по списку.
 * @returns {{ points: [number, number][], step: number }}
 */
export function packPoints(inside, width, height, count) {
  let lo = 1;
  let hi = Math.max(width, height);
  let best = gridInside(inside, width, height, lo);
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    const points = gridInside(inside, width, height, mid);
    if (points.length >= count) { lo = mid; best = points; } else hi = mid;
  }
  const points = Array.from({ length: Math.min(count, best.length) }, (_, i) => best[Math.floor((i * best.length) / count)]);
  return { points, step: lo };
}

/** Доля пути диска в отрезке прокрутки [from, to] с личной задержкой delay (0…1) */
const SPREAD = 0.45; // какая часть отрезка уходит на разброс стартов
export const flight = (progress, [from, to], delay) =>
  easeInOut(clamp01((clamp01((progress - from) / (to - from)) - delay * SPREAD) / (1 - SPREAD)));
