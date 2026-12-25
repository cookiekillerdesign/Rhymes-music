import { useEffect } from "react";

/** Самый длинный шаг кадра, мс: после возврата на вкладку анимация не прыгает */
const MAX_STEP_MS = 50;

/**
 * Кадровый цикл, который работает, только пока элемент на экране (и вкладка открыта).
 * draw(dt, now) вызывается каждый кадр; функция должна быть стабильной (useCallback).
 */
export function useFrameLoop(ref, draw, enabled = true) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return undefined;
    let raf = 0;
    let last = 0;
    const loop = (now) => {
      draw(Math.min(now - last, MAX_STEP_MS), now);
      last = now;
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (!entry.isIntersecting) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }, { rootMargin: "10% 0px" });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [ref, draw, enabled]);
}
