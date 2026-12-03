/* Единый экземпляр Lenis: им пользуются роутер, якоря и эффекты скорости скролла */
let lenis = null;
export const setLenis = (l) => { lenis = l; };
export const getLenis = () => lenis;

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Элемент по якорю «#id». getElementById, а не querySelector: id вроде «1-tour»
 * или с кириллицей — невалидный CSS-селектор, и querySelector бросает SyntaxError.
 */
function elementForHash(hash) {
  if (!hash || hash === "#") return null;
  let id = hash.replace(/^#/, "");
  try { id = decodeURIComponent(id); } catch { /* битая %-последовательность — ищем как есть */ }
  return document.getElementById(id);
}

/** Ждёт появления элемента по якорю: страница может ещё грузить lazy-чанк или данные */
export function waitForHash(hash, timeoutMs = 2000) {
  return new Promise((resolve) => {
    const started = performance.now();
    const check = () => {
      const el = elementForHash(hash);
      if (el || performance.now() - started > timeoutMs) resolve(el);
      else requestAnimationFrame(check);
    };
    check();
  });
}

/**
 * Плавно (или сразу) прокручивает к числу, элементу или «#якорю».
 * Цель считаем от реальной позиции страницы, а не от позиции, которую помнит Lenis:
 * если страницу сдвинули нативно (палец на телефоне, фокус с клавиатуры, браузер),
 * его внутреннее значение отстаёт, и прокрутка проскакивала нужный раздел.
 * Перед прокруткой обновляем размеры Lenis: страница могла дорасти после загрузки,
 * а со старой высотой он упирается в «конец» раньше настоящего.
 */
export function scrollToTarget(target, { immediate = false, offset = -80 } = {}) {
  let top;
  if (typeof target === "number") top = target + (offset ?? 0);
  else {
    const el = typeof target === "string" ? (target.startsWith("#") ? elementForHash(target) : document.querySelector(target)) : target;
    if (!el) return;
    top = el.getBoundingClientRect().top + window.scrollY + offset;
  }
  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  top = Math.round(Math.min(Math.max(top, 0), max));

  if (immediate || prefersReducedMotion()) {
    window.scrollTo({ top, behavior: "auto" });
    lenis?.resize(); // Lenis подхватывает новую позицию как текущую
    return;
  }
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(top, { duration: 1.3 });
    return;
  }
  window.scrollTo({ top, behavior: "smooth" });
}

/**
 * Ждёт, пока высота страницы перестанет меняться (догрузились данные, ScrollTrigger
 * добавил отступы под закреплённые блоки), чтобы прыжок по якорю попал точно.
 */
export function waitForStableLayout({ frames = 6, timeoutMs = 1500 } = {}) {
  return new Promise((resolve) => {
    const started = performance.now();
    let last = -1, same = 0;
    const tick = () => {
      const h = document.documentElement.scrollHeight;
      same = h === last ? same + 1 : 0;
      last = h;
      if (same >= frames || performance.now() - started > timeoutMs) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
