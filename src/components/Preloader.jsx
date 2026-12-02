import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { LOGO_PATHS, logoMaskUrl } from "./Logo";
import { markReady } from "./Ready";
import { getLenis, prefersReducedMotion } from "../lib/scroll";

const SEEN_KEY = "rm-intro-seen";
const FROM_YEAR = 2011;
const TEXT = "Создаём музыкальную индустрию в России с 2011 года";
const GLYPHS = "АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЭЮЯ0123456789#/*";

/** Лоадер — один раз за сессию, только на первом заходе и не для тех, кто просит меньше движения */
export function shouldShowPreloader() {
  if (typeof window === "undefined" || prefersReducedMotion()) return false;
  try { return sessionStorage.getItem(SEEN_KEY) !== "1"; } catch { return true; }
}

/* Строка «расшифровывается»: случайные символы по очереди превращаются в нужные буквы */
function scramble(el, text, duration) {
  const state = { p: 0 };
  return gsap.to(state, {
    p: 1, duration, ease: "none",
    onUpdate: () => {
      const solved = Math.floor(state.p * text.length);
      let out = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (i < solved || ch === " ") out += ch;
        else if (i < solved + 10) out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
        else out += " ";
      }
      el.textContent = out;
    }
  });
}

/*
 * Первый заход, около 3,5 секунды:
 * 1. Знак лейбла рисуется жёлтым контуром и заливается.
 * 2. Под ним расшифровывается «Создаём музыкальную индустрию в России с 2011 года»,
 *    в углу счётчик лет бежит от 2011 до текущего, по низу идёт линия прогресса.
 * 3. Камера пролетает сквозь знак: в чёрном экране раскрывается дыра в форме логотипа,
 *    растёт на весь экран, и через неё видно сайт.
 * Клик, Esc, Пробел или Enter пропускают интро.
 */
export default function Preloader({ enabled }) {
  const root = useRef(null);
  const [done, setDone] = useState(!enabled);
  const nowYear = new Date().getFullYear();

  useEffect(() => {
    if (!enabled) return undefined;
    const html = document.documentElement;
    html.classList.add("is-locked");
    getLenis()?.stop();
    try { sessionStorage.setItem(SEEN_KEY, "1"); } catch { /* приватный режим */ }

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      html.classList.remove("is-locked");
      getLenis()?.start();
      setDone(true);
    };

    const el = root.current;
    const paths = el.querySelectorAll(".intro__logo path");
    paths.forEach((p) => { const len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = len; });
    const counter = { y: FROM_YEAR };
    const yearEl = el.querySelector(".intro__year");
    const REVEAL = 2.7;
    const logoWidth = () => el.querySelector(".intro__logo").getBoundingClientRect().width;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: finish });
      tl.to(paths, { strokeDashoffset: 0, duration: 1.2, ease: "power2.inOut", stagger: 0.15 }, 0.1)
        .to(paths, { fillOpacity: 1, duration: 0.5, ease: "power1.out" }, 1.1)
        .to(paths, { strokeOpacity: 0, duration: 0.3 }, 1.4)
        .fromTo(".intro__logo", { scale: 0.9 }, { scale: 1, duration: 1.6, ease: "expo.out" }, 0)
        .add(scramble(el.querySelector(".intro__text"), TEXT, 1.3), 0.5)
        .fromTo(".intro__bar i", { scaleX: 0 }, { scaleX: 1, duration: REVEAL - 0.2, ease: "power2.inOut" }, 0.1)
        .to(counter, { y: nowYear, duration: REVEAL - 0.4, ease: "power3.inOut", onUpdate: () => { yearEl.textContent = Math.round(counter.y); } }, 0.2)
        .fromTo(".intro__glow", { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 1.4, ease: "power2.out" }, 0.6)
        // пролёт сквозь знак
        .to([".intro__text", ".intro__meta", ".intro__glow", ".intro__skip"], { autoAlpha: 0, duration: 0.35, ease: "power1.in" }, REVEAL - 0.35)
        .set(".intro__logo", { autoAlpha: 0 }, REVEAL)
        .add(markReady, REVEAL)
        // дыра стартует ровно в размер знака, поэтому знак будто превращается в окно
        .fromTo(".intro__curtain", { "--hole": () => `${logoWidth()}px` }, { "--hole": () => `${logoWidth() * 90}px`, duration: 1.15, ease: "expo.in", immediateRender: false }, REVEAL)
        .to(".intro__curtain", { autoAlpha: 0, duration: 0.2 }, REVEAL + 1.0);

      const skip = () => { if (tl.time() < REVEAL - 0.35) tl.seek(REVEAL - 0.35); };
      const onKey = (e) => { if (["Escape", " ", "Enter"].includes(e.key)) skip(); };
      el.addEventListener("click", skip);
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, root);

    return () => { ctx.revert(); finish(); };
  }, [enabled, nowYear]);

  if (done) return null;
  return (
    <div className="intro" ref={root} aria-hidden="true">
      <div className="intro__curtain" style={{ "--mask": logoMaskUrl() }} />
      <div className="intro__glow" />
      <div className="intro__center">
        <svg className="intro__logo" viewBox="-1 -1 54 42">
          {LOGO_PATHS.map((d) => <path key={d.slice(0, 12)} d={d} />)}
        </svg>
        <p className="intro__text">&nbsp;</p>
      </div>
      <div className="intro__meta">
        <span className="intro__label">Rhymes Music</span>
        <span className="intro__bar"><i /></span>
        <span className="intro__year">{FROM_YEAR}</span>
      </div>
      <span className="intro__skip">Нажмите, чтобы пропустить</span>
    </div>
  );
}
