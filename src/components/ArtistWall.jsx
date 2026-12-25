import { useCallback, useMemo, useRef, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { ArtistPhoto } from "./Media";
import { getLenis, prefersReducedMotion } from "../lib/scroll";
import { useFrameLoop } from "../lib/useFrameLoop";

/*
 * Стена артистов: все фото ростера в косых полосах под углом штриха логотипа.
 * Соседние полосы едут навстречу друг другу и разгоняются от прокрутки страницы.
 * На компьютере полоса под курсором останавливается, раскрывается и становится цветной.
 */
const COLUMNS = [[1100, 7], [700, 5], [0, 3]]; // от какой ширины экрана сколько полос
const BASE_SPEED = 0.028; // px за мс
const SCROLL_BOOST = 0.02; // добавка к скорости за единицу скорости Lenis

const columnsFor = (width) => COLUMNS.find(([min]) => width >= min)[1];
const subscribe = (onChange) => {
  addEventListener("resize", onChange);
  return () => removeEventListener("resize", onChange);
};

function Card({ artist, copy = false }) {
  return (
    <li className="wall__cell">
      <Link to={`/artist/${artist.slug}`} style={{ "--c1": artist.palette[0] }} tabIndex={copy ? -1 : undefined} draggable="false">
        <span className="wall__photo"><ArtistPhoto artist={artist} alt="" sizes="(max-width: 700px) 60vw, 30vw" /></span>
        <b className="wall__name">{artist.name}</b>
      </Link>
    </li>
  );
}

export default function ArtistWall({ artists }) {
  const root = useRef(null);
  const count = useSyncExternalStore(subscribe, () => columnsFor(innerWidth));
  const columns = useMemo(
    () => Array.from({ length: count }, (_, i) => artists.filter((_a, k) => k % count === i)),
    [artists, count]
  );
  /** Состояние полос живёт вне React: меняется каждый кадр */
  const state = useRef([]);

  const draw = useCallback((dt) => {
    const boost = Math.abs(getLenis()?.velocity || 0) * SCROLL_BOOST;
    root.current.querySelectorAll(".wall__track").forEach((track, i) => {
      const s = (state.current[i] ??= { y: 0, speed: BASE_SPEED, held: false });
      const half = track.scrollHeight / 2;
      if (!half) return;
      // Полоса не встаёт рывком, а плавно тормозит под курсором
      s.speed += ((s.held ? 0 : BASE_SPEED + boost) - s.speed) * Math.min(1, dt * 0.008);
      s.y = (((s.y + s.speed * dt) % half) + half) % half;
      const y = i % 2 ? s.y - half : -s.y;
      track.style.transform = `translate3d(0, ${y}px, 0)`;
    });
  }, []);
  useFrameLoop(root, draw, !prefersReducedMotion());

  const hold = (i, held) => { (state.current[i] ??= { y: 0, speed: BASE_SPEED, held }).held = held; };

  /** Фокус с клавиатуры: карточка может быть за краем полосы — ставим её в середину */
  const onFocus = (i, e) => {
    hold(i, true);
    if (!e.target.matches(":focus-visible")) return;
    const cell = e.target.closest(".wall__cell");
    const track = cell.parentElement;
    const half = track.scrollHeight / 2;
    const offset = cell.offsetTop - (root.current.clientHeight - cell.offsetHeight) / 2;
    const y = i % 2 ? half - offset : offset;
    state.current[i].y = ((y % half) + half) % half;
    state.current[i].speed = 0;
  };

  return (
    <div className="wall" ref={root}>
      <div className="wall__slope">
        {columns.map((list, i) => (
          <div
            key={`${count}-${i}`}
            className="wall__col"
            onPointerEnter={(e) => e.pointerType === "mouse" && hold(i, true)}
            onPointerLeave={() => hold(i, false)}
            onFocus={(e) => onFocus(i, e)}
            onBlur={() => hold(i, false)}
          >
            {/* Список дважды: когда первая половина уехала, вторая стоит на её месте */}
            <div className="wall__track">
              <ul>{list.map((a) => <Card key={a.slug} artist={a} />)}</ul>
              <ul aria-hidden="true">{list.map((a) => <Card key={a.slug} artist={a} copy />)}</ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
