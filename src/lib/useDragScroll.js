import { useEffect } from "react";
import { prefersReducedMotion } from "./scroll";

const DRAG_THRESHOLD = 6;   // px: меньше — это клик, а не перетаскивание
const FRICTION = 0.92;      // затухание инерции за кадр

/**
 * Горизонтальную ленту можно тянуть мышью, как пальцем: с инерцией после отпускания.
 * На тач-экранах работает нативный скролл, хук трогает только мышь и перо.
 * Если ленту действительно потянули, клик по карточке под курсором гасится,
 * чтобы перетаскивание не запускало трек и не открывало ссылку.
 *
 * @param {React.RefObject<HTMLElement>} ref контейнер с overflow-x
 * @param {{ onStart?: () => void }} options onStart — вызывается при первом перетаскивании
 */
export function useDragScroll(ref, { onStart } = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const inertia = !prefersReducedMotion();

    let id = null, startX = 0, startLeft = 0, lastX = 0, lastT = 0, velocity = 0, dragged = false, frame = 0;

    const stopGlide = () => { if (frame) cancelAnimationFrame(frame); frame = 0; };
    const glide = () => {
      velocity *= FRICTION;
      if (Math.abs(velocity) < 0.3) { frame = 0; el.classList.remove("is-gliding"); return; }
      el.scrollLeft -= velocity;
      frame = requestAnimationFrame(glide);
    };

    const onDown = (e) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      stopGlide();
      id = e.pointerId; startX = lastX = e.clientX; startLeft = el.scrollLeft;
      lastT = performance.now(); velocity = 0; dragged = false;
    };
    const onMove = (e) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - startX;
      if (!dragged) {
        if (Math.abs(dx) < DRAG_THRESHOLD) return;
        dragged = true;
        el.setPointerCapture(id);
        el.classList.add("is-dragging");
        onStart?.();
      }
      const now = performance.now();
      velocity = (e.clientX - lastX) / Math.max(1, now - lastT) * 16;
      lastX = e.clientX; lastT = now;
      el.scrollLeft = startLeft - dx;
    };
    const onUp = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      el.classList.remove("is-dragging");
      if (dragged && inertia && Math.abs(velocity) > 1) { el.classList.add("is-gliding"); frame = requestAnimationFrame(glide); }
    };
    // Перетаскивание не должно превращаться в клик по карточке
    const onClick = (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } };
    const onDragStart = (e) => e.preventDefault(); // картинки и ссылки не тянутся «призраком»

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("click", onClick, true);
    el.addEventListener("dragstart", onDragStart);
    return () => {
      stopGlide();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("dragstart", onDragStart);
    };
  }, [ref, onStart]);
}
