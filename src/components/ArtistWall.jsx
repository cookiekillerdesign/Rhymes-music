import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { ArtistPhoto } from "./Media";
import { getLenis, prefersReducedMotion, scrollToTarget } from "../lib/scroll";
import { columnOffsets, columnWidth } from "../lib/wall";
import { useFrameLoop } from "../lib/useFrameLoop";

/*
 * Стена артистов: все фото ростера в косых полосах под углом штриха логотипа.
 * Соседние полосы едут навстречу друг другу и разгоняются от прокрутки страницы.
 * На компьютере полоса под курсором останавливается, раскрывается и становится цветной.
 * На тач-экранах полосы крутит CSS-анимация: она идёт на видеокарте и не зависит от скриптов.
 * Всё движение — только transform (раскладка — src/lib/wall.js).
 */
const COLUMNS = [[1100, 7], [700, 5], [0, 3]]; // от какой ширины экрана сколько полос
const MIN_ROWS = 5; // столько строк закрывают стену по высоте на любом экране
const EXPAND = 2.1; // во сколько раз раскрытая полоса шире соседних
const BASE_SPEED = 0.028; // px за мс
const SCROLL_BOOST = 0.02; // добавка к скорости за единицу скорости Lenis

const HOVER = "(hover: hover)";
const subscribeSize = (onChange) => {
  addEventListener("resize", onChange);
  return () => removeEventListener("resize", onChange);
};
const subscribeHover = (onChange) => {
  const query = matchMedia(HOVER);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** Короткий список повторяем по кругу, чтобы в полосе не было пустого места; повторы помечены copy */
const fillRows = (list) => list.length
  ? Array.from({ length: Math.max(MIN_ROWS, list.length) }, (_, k) => ({ artist: list[k % list.length], copy: k >= list.length }))
  : [];

/** Чётные полосы едут вверх, нечётные — вниз */
const place = (t, i) => { t.el.style.transform = `translate3d(0, ${i % 2 ? t.y - t.half : -t.y}px, 0)`; };

const Card = memo(function Card({ artist, copy = false }) {
  return (
    <li className="wall__cell" aria-hidden={copy || undefined}>
      <Link to={`/artist/${artist.slug}`} style={{ "--c1": artist.palette[0] }} tabIndex={copy ? -1 : undefined} draggable="false">
        <span className="wall__photo"><ArtistPhoto artist={artist} alt="" sizes="(max-width: 700px) 60vw, 40vw" /></span>
        <span className="wall__label"><b className="wall__name">{artist.name}</b></span>
      </Link>
    </li>
  );
});

export default function ArtistWall({ artists }) {
  const root = useRef(null);
  const count = useSyncExternalStore(subscribeSize, () => COLUMNS.find(([min]) => innerWidth >= min)[1]);
  const canHover = useSyncExternalStore(subscribeHover, () => matchMedia(HOVER).matches);
  const ratio = canHover ? EXPAND : 1;
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(-1);
  // Стена держится на фото: артисты без него остаются в полном списке на /artists
  const columns = useMemo(() => {
    const withPhoto = artists.filter((a) => a.photo);
    return Array.from({ length: count }, (_, i) => fillRows(withPhoto.filter((_a, k) => k % count === i)));
  }, [artists, count]);

  /** Движение полос живёт вне React: меняется каждый кадр. half — высота одной копии списка */
  const tracks = useRef([]);
  const activeRef = useRef(-1);
  activeRef.current = active;

  useEffect(() => {
    if (canHover) return undefined;
    // За экраном CSS-анимация стоит на паузе
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    io.observe(root.current);
    return () => io.disconnect();
  }, [canHover]);

  useEffect(() => {
    if (!canHover) return undefined;
    const els = [...root.current.querySelectorAll(".wall__track")];
    tracks.current = els.map((el) => ({ el, half: 0, y: 0, speed: BASE_SPEED }));
    // Высоту узнаём один раз на размер, а не читаем из вёрстки в каждом кадре
    const ro = new ResizeObserver(() => tracks.current.forEach((t) => { t.half = t.el.offsetHeight / 2; }));
    els.forEach((el) => ro.observe(el));
    return () => {
      ro.disconnect();
      els.forEach((el) => el.style.removeProperty("transform"));
    };
  }, [columns, canHover]);

  const draw = useCallback((dt) => {
    const boost = Math.abs(getLenis()?.velocity || 0) * SCROLL_BOOST;
    tracks.current.forEach((t, i) => {
      if (!t.half) return;
      // Полоса не встаёт рывком, а плавно тормозит под курсором
      t.speed += ((i === activeRef.current ? 0 : BASE_SPEED + boost) - t.speed) * Math.min(1, dt * 0.008);
      t.y = (t.y + t.speed * dt) % t.half;
      place(t, i);
    });
  }, []);
  useFrameLoop(root, draw, canHover && !prefersReducedMotion());

  /** Фокус с клавиатуры: карточка может быть за краем полосы — ставим её в середину */
  const onFocus = (i, e) => {
    if (!e.target.matches(":focus-visible")) return;
    setActive(i);
    const t = tracks.current[i];
    if (!t?.half) return;
    const cell = e.target.closest(".wall__cell");
    const offset = cell.offsetTop - (root.current.clientHeight - cell.offsetHeight) / 2;
    const y = i % 2 ? t.half - offset : offset;
    // В пределах первой копии списка: ссылки во второй (aria-hidden) клавиатуре недоступны
    t.y = Math.min(Math.max(y, 0), t.half - 1);
    t.speed = 0;
    place(t, i);
    // Браузер уже прокрутил страницу туда, где карточка была до сдвига полосы, — возвращаем стену в центр экрана
    const wall = root.current;
    requestAnimationFrame(() => scrollToTarget(wall, { immediate: true, offset: (wall.clientHeight - innerHeight) / 2 }));
  };

  return (
    <div className={`wall ${canHover ? "wall--hover" : "wall--touch"} ${visible ? "is-visible" : ""}`} ref={root} onPointerLeave={() => setActive(-1)}>
      <div className="wall__slope" style={{ "--col-w": `${columnWidth(count, ratio) * 100}%` }}>
        {columns.map((list, i) => {
          const { x, shift } = columnOffsets(i, count, ratio, active);
          return (
            <div
              key={`${count}-${i}`}
              className={`wall__col ${active === i ? "is-active" : ""}`}
              style={{ transform: `translate(${x}%)`, "--rows": list.length, "--shift": `${shift}%`, "--unshift": `${-shift}%` }}
              onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
              onFocus={(e) => onFocus(i, e)}
              onBlur={() => setActive(-1)}
            >
              <div className="wall__shift">
                {/* Список дважды: когда первая половина уехала, вторая стоит на её месте */}
                <div className="wall__track">
                  <ul>{list.map(({ artist, copy }, k) => <Card key={k} artist={artist} copy={copy} />)}</ul>
                  <ul aria-hidden="true">{list.map(({ artist }, k) => <Card key={k} artist={artist} copy />)}</ul>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
