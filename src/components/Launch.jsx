import { useEffect, useRef, useState } from "react";
import { LAUNCH } from "../data/content";
import { RevealTitle } from "./Reveal";

/*
 * «Как запускаем релиз»: пять направлений маркетинга. Строка, которая проходит середину экрана,
 * заливается жёлтым под углом логотипа; мышью можно выбрать любую.
 */
export default function Launch() {
  const list = useRef(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const rows = [...list.current.children];
    // Полоса в 2% высоты посередине экрана: в ней всегда не больше одной-двух строк
    const io = new IntersectionObserver((entries) => {
      const hit = entries.find((e) => e.isIntersecting);
      if (hit) setActive(rows.indexOf(hit.target));
    }, { rootMargin: "-49% 0px -49% 0px" });
    rows.forEach((row) => io.observe(row));
    return () => io.disconnect();
  }, []);

  return (
    <section className="section launch" aria-labelledby="h-launch">
      <div className="wrap section__head">
        <RevealTitle className="h-xl" as="h2" id="h-launch">{["Как запускаем", "релиз"]}</RevealTitle>
      </div>
      <ul className="launch__list" ref={list}>
        {LAUNCH.map((s, i) => (
          <li key={s.title} className={active === i ? "is-active" : ""} onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}>
            <div className="wrap launch__row">
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
