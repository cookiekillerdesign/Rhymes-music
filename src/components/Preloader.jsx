import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { LOGO_PATHS, logoMaskUrl } from "./Logo";
import { markReady } from "./Ready";
import { getLenis, prefersReducedMotion } from "../lib/scroll";

const SEEN_KEY = "rm-intro-seen";
const TEXT = "Создаём музыкальную индустрию в России с 2011 года";

/** Лоадер — один раз за сессию, только при первом заходе на главную и не для тех, кто просит меньше движения */
export function shouldShowPreloader() {
  if (typeof window === "undefined" || prefersReducedMotion()) return false;
  // Только при входе на главную: по прямой ссылке на артиста, релизы и т. п. человек сразу видит страницу.
  // В превью-артефакте путь всегда «/», а страницу артиста задаёт #slug.
  const onHome = import.meta.env.MODE === "artifact" ? !window.location.hash : window.location.pathname === "/";
  if (!onHome) return false;
  try { return sessionStorage.getItem(SEEN_KEY) !== "1"; } catch { return true; }
}

/*
 * Первый заход, около 3,6 секунды:
 * 1. Знак лейбла плавно рисуется жёлтым контуром и заливается.
 * 2. Под ним по словам проявляется «Создаём музыкальную индустрию в России с 2011 года»:
 *    каждое слово выплывает снизу из лёгкого размытия.
 * 3. Пролёт сквозь знак: в чёрном экране раскрывается окно в форме логотипа,
 *    растёт на весь экран, и через него видно сайт.
 * Клик, Esc, Пробел или Enter тихо пропускают интро.
 */
export default function Preloader({ enabled }) {
  const root = useRef(null);
  const [done, setDone] = useState(!enabled);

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
    const REVEAL = 2.9;
    // У SVG знака поле в 1 единицу с каждой стороны (viewBox -1 -1 54 42), сам знак — 52 из 54
    const logoWidth = () => el.querySelector(".intro__logo").getBoundingClientRect().width * (52 / 54);
    // Окно в шторке открывается по центру экрана, а знак стоит выше центра (под ним текст).
    // Пока текст гаснет, плавно опускаем знак ровно в центр — иначе в момент подмены он «прыгает».
    const toCenter = () => {
      const r = el.querySelector(".intro__logo").getBoundingClientRect();
      return window.innerHeight / 2 - (r.top + r.height / 2);
    };

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: finish });
      tl.fromTo(".intro__logo", { scale: 0.94, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 2.2, ease: "power3.out" }, 0)
        .to(paths, { strokeDashoffset: 0, duration: 1.5, ease: "power3.inOut", stagger: 0.12 }, 0)
        .to(paths, { fillOpacity: 1, duration: 0.8, ease: "sine.inOut" }, 1.15)
        .to(paths, { strokeOpacity: 0, duration: 0.6, ease: "sine.inOut" }, 1.5)
        .fromTo(".intro__glow", { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 1, duration: 2, ease: "sine.out" }, 0.4)
        .fromTo(".intro__word", { yPercent: 60, autoAlpha: 0, filter: "blur(8px)" },
          { yPercent: 0, autoAlpha: 1, filter: "blur(0px)", duration: 1, ease: "power3.out", stagger: 0.06 }, 0.75)
        // пролёт сквозь знак
        .to([".intro__text", ".intro__glow"], { autoAlpha: 0, duration: 0.45, ease: "sine.in" }, REVEAL - 0.6)
        .to(".intro__logo", { y: () => `+=${toCenter()}`, duration: 0.6, ease: "power2.inOut" }, REVEAL - 0.6)
        // знак не пропадает рывком, а растворяется, пока окно под ним начинает расти
        .to(".intro__logo", { autoAlpha: 0, scale: 1.12, duration: 0.45, ease: "power1.in" }, REVEAL)
        .add(markReady, REVEAL)
        // дыра стартует ровно в размер знака, поэтому знак будто превращается в окно
        .fromTo(".intro__curtain", { "--hole": () => `${logoWidth()}px` }, { "--hole": () => `${logoWidth() * 90}px`, duration: 1.3, ease: "power4.in", immediateRender: false }, REVEAL)
        .to(".intro__curtain", { autoAlpha: 0, duration: 0.25, ease: "sine.out" }, REVEAL + 1.1);

      const skip = () => { if (tl.time() < REVEAL - 0.6) tl.seek(REVEAL - 0.6); };
      const onKey = (e) => { if (["Escape", " ", "Enter"].includes(e.key)) skip(); };
      el.addEventListener("click", skip);
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, root);

    return () => { ctx.revert(); finish(); };
  }, [enabled]);

  if (done) return null;
  return (
    <div className="intro" ref={root} aria-hidden="true">
      <div className="intro__curtain" style={{ "--mask": logoMaskUrl() }} />
      <div className="intro__glow" />
      <div className="intro__center">
        <svg className="intro__logo" viewBox="-1 -1 54 42">
          {LOGO_PATHS.map((d) => <path key={d.slice(0, 12)} d={d} />)}
        </svg>
        <p className="intro__text">
          {TEXT.split(" ").map((w, i) => <span className="intro__word" key={i}>{w}</span>)}
        </p>
      </div>
    </div>
  );
}
