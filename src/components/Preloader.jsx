import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { LogoMark } from "./Logo";
import { markReady } from "./Ready";
import { getLenis, prefersReducedMotion } from "../lib/scroll";

const SEEN_KEY = "rm-intro-seen";
const FROM_YEAR = 2011;
const LINES = [["Создаём", "музыкальную"], ["индустрию", "в", "России"], ["с", "2011", "года"]];

/** Лоадер показываем один раз за сессию, только на первом заходе, и не тем, кто просит меньше движения */
export function shouldShowPreloader() {
  if (typeof window === "undefined" || prefersReducedMotion()) return false;
  try { return sessionStorage.getItem(SEEN_KEY) !== "1"; } catch { return true; }
}

/*
 * Первый заход: слова «Создаём музыкальную индустрию в России с 2011 года» выезжают
 * из-под маски, справа счётчик лет бежит от 2011 до текущего, снизу растёт линия прогресса.
 * Затем знак лейбла вспыхивает, и экран уходит вверх двумя шторками.
 * Клик, Esc или Пробел пропускают интро.
 */
export default function Preloader({ enabled }) {
  const root = useRef(null);
  const year = useRef(null);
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

    const counter = { y: FROM_YEAR };
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: finish });
      tl.set(".intro__word > span", { yPercent: 110 })
        .to(".intro__word > span", { yPercent: 0, duration: 0.9, ease: "expo.out", stagger: 0.07 }, 0.2)
        .fromTo(".intro__bar i", { scaleX: 0 }, { scaleX: 1, duration: 2.1, ease: "power2.inOut" }, 0.2)
        .to(counter, {
          y: nowYear, duration: 2.1, ease: "power2.inOut",
          onUpdate: () => { if (year.current) year.current.textContent = Math.round(counter.y); }
        }, 0.2)
        .fromTo(".intro__mark", { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.6, ease: "back.out(2)" }, 1.9)
        .to(".intro__word > span", { yPercent: -110, duration: 0.6, ease: "expo.in", stagger: 0.03 }, 2.55)
        .to([".intro__year", ".intro__bar", ".intro__mark"], { autoAlpha: 0, duration: 0.35 }, 2.7)
        .add(markReady, 2.85)
        .to(".intro__half--top", { yPercent: -100, duration: 0.9, ease: "expo.inOut" }, 2.85)
        .to(".intro__half--bottom", { yPercent: 100, duration: 0.9, ease: "expo.inOut" }, 2.85);

      const skip = () => { if (tl.time() < 2.85) tl.seek(2.85); };
      const onKey = (e) => { if (e.key === "Escape" || e.key === " " || e.key === "Enter") skip(); };
      root.current.addEventListener("click", skip);
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, root);

    return () => { ctx.revert(); finish(); };
  }, [enabled, nowYear]);

  if (done) return null;
  return (
    <div className="intro" ref={root} aria-hidden="true">
      <div className="intro__half intro__half--top" />
      <div className="intro__half intro__half--bottom" />
      <div className="intro__content">
        <LogoMark className="intro__mark" />
        <p className="intro__text">
          {LINES.map((line, i) => (
            <span className="intro__line" key={i}>
              {line.map((w) => <span className={`intro__word ${w === "2011" ? "is-year" : ""}`} key={w}><span>{w}</span></span>)}
            </span>
          ))}
        </p>
        <div className="intro__foot">
          <span className="intro__bar"><i /></span>
          <span className="intro__year" ref={year}>{FROM_YEAR}</span>
        </div>
        <span className="intro__skip">Нажмите, чтобы пропустить</span>
      </div>
    </div>
  );
}
