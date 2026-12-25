import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LogoMark } from "./Logo";
import { STATIC_SEO } from "../lib/seo";
import { applySeo } from "../lib/useSeo";
import { prefersReducedMotion, scrollToTarget, waitForHash, waitForStableLayout } from "../lib/scroll";

/*
 * Занавес между страницами: чёрная панель со знаком накрывает экран,
 * под ней меняется страница, затем панель уходит вверх.
 */
/** Прокрутка к якорю, когда нужный элемент появится (до 2 с) */
async function scrollToHash(hash) {
  const el = await waitForHash(hash);
  if (!el) return;
  await waitForStableLayout();
  ScrollTrigger.refresh();
  // Цель могла сместиться, пока ждали: берём элемент заново
  scrollToTarget(document.getElementById(el.id) ?? el);
}

/** После смены страницы переносим фокус в начало контента: скринридер и клавиатура начинают с новой страницы */
function focusContent() {
  const main = document.getElementById("content");
  main?.focus({ preventScroll: true });
}

export default function PageTransition({ children }) {
  const location = useLocation();
  const [shown, setShown] = useState(location);
  const curtain = useRef(null);

  useEffect(() => {
    if (location.pathname === shown.pathname) {
      if (location.hash) scrollToHash(location.hash);
      setShown(location);
      return undefined;
    }
    const swap = () => {
      setShown(location);
      requestAnimationFrame(() => {
        // ScrollTrigger при пересчёте возвращает позицию, запомненную на старой странице:
        // после нативного скролла (палец на телефоне) новая страница открывалась не сверху.
        // Стираем эту память, пересчитываем триггеры и только потом едем наверх.
        ScrollTrigger.clearScrollMemory("manual");
        ScrollTrigger.refresh();
        scrollToTarget(0, { immediate: true, offset: 0 });
        ScrollTrigger.update();
        focusContent();
        if (location.hash) scrollToHash(location.hash);
      });
    };
    if (prefersReducedMotion()) { swap(); return undefined; }
    const el = curtain.current;
    const tl = gsap.timeline();
    tl.set(el, { yPercent: 100, visibility: "visible" })
      .to(el, { yPercent: 0, duration: 0.6, ease: "expo.inOut" })
      .add(swap)
      .to(el, { yPercent: -100, duration: 0.75, ease: "expo.inOut", delay: 0.1 })
      .set(el, { visibility: "hidden" });
    // Переход прервали (например, «Назад» сразу после клика): убираем занавес,
    // иначе убитый таймлайн оставит панель поверх страницы. Новый переход начнётся с нуля.
    return () => {
      tl.kill();
      gsap.set(el, { visibility: "hidden", yPercent: 100 });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  useEffect(() => {
    // Артист, вещь и вакансия выставят своё, когда загрузят данные (useSeo)
    const seo = STATIC_SEO[shown.pathname.replace(/(.)\/+$/, "$1")];
    if (seo) applySeo(seo, shown.pathname);
  }, [shown]);

  return (
    <>
      {children(shown)}
      <div className="curtain" ref={curtain} aria-hidden="true"><LogoMark className="curtain__mark" /></div>
    </>
  );
}
