import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePlayer } from "./Player";
import { Icon } from "./Icons";
import Dropdown from "./Dropdown";
import { RevealTitle } from "./Reveal";
import { formatDate, pluralize } from "../lib/format";

const ALL = "all";
const NEW_DAYS = 14;
const LIST_LIMIT = 8;

const thumb = (id, hq = false) => `https://i.ytimg.com/vi/${id}/${hq ? "maxresdefault" : "hqdefault"}.jpg`;
const isNew = (v) => Boolean(v.published_at) && Date.now() - new Date(v.published_at).getTime() < NEW_DAYS * 864e5;
const pad2 = (n) => String(n).padStart(2, "0");

/* Превью клипа; если YouTube не отдал картинку — градиент в палитре артиста */
export function Thumb({ v, hq = false, palette }) {
  const [src, setSrc] = useState(thumb(v.id, hq));
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="vthumb vthumb--empty" style={{ "--c1": palette[0], "--c2": palette[1] }} aria-hidden="true" />;
  return (
    <img
      className="vthumb" src={src} alt="" loading="lazy"
      onError={() => (hq && src.includes("maxres") ? setSrc(thumb(v.id)) : setFailed(true))}
    />
  );
}

/*
 * Видео как кинозал: слева экран с «амбилайтом» — свечение в цвете артиста растекается
 * за кадр, справа плейлист-индекс с номерами. Наведение на строку подсвечивает экран
 * следующим клипом, клик ставит его. Плеер YouTube грузится только по «Смотреть».
 */
export default function VideoShowcase({ videos, artists, limit = LIST_LIMIT, title = "Видео", as = "h2" }) {
  const player = usePlayer();
  const [artist, setArtist] = useState(ALL);
  const [currentId, setCurrentId] = useState(null);
  const [hoverId, setHoverId] = useState(null);
  const [playing, setPlaying] = useState(false);

  const paletteOf = useMemo(() => {
    const map = new Map(artists.map((a) => [a.slug, a.palette || ["#f5e52a", "#ff2e88"]]));
    return (slug) => map.get(slug) || ["#f5e52a", "#ff2e88"];
  }, [artists]);

  const list = useMemo(() => (artist === ALL ? videos : videos.filter((v) => v.slug === artist)), [videos, artist]);
  const current = list.find((v) => v.id === currentId) ?? list[0];
  const shown = list.slice(0, limit);
  const preview = (!playing && shown.find((v) => v.id === hoverId)) || current;

  const options = useMemo(() => {
    const count = new Map();
    videos.forEach((v) => count.set(v.slug, (count.get(v.slug) || 0) + 1));
    return artists.filter((a) => count.has(a.slug)).map((a) => ({ value: a.slug, label: a.name, count: count.get(a.slug) }));
  }, [videos, artists]);

  if (!videos.length || !current) return null;
  const [c1, c2] = paletteOf(preview.slug);
  const index = list.indexOf(current);

  const pick = (v) => { setCurrentId(v.id); setPlaying(false); };
  const watch = () => { player.pause(); setPlaying(true); };

  return (
    <section className="section cinema" id="videos" aria-labelledby="h-videos" style={{ "--c1": c1, "--c2": c2 }}>
      <div className="cinema__glow" aria-hidden="true" />
      <div className="wrap cinema__head">
        <RevealTitle className="h-xl" as={as}>{title}</RevealTitle>
        <div className="cinema__tools" id="h-videos">
          <span className="cinema__count">{pluralize(list.length, ["видео", "видео", "видео"])}</span>
          <Dropdown
            label="Артист" value={artist}
            onChange={(v) => { setArtist(v); setCurrentId(null); setPlaying(false); }}
            options={[{ value: ALL, label: "Все артисты", count: videos.length }, ...options]}
          />
        </div>
      </div>

      <div className="wrap cinema__stage">
        <div className="cinema__screen">
          <div className="cinema__ambient" aria-hidden="true"><Thumb key={`a-${preview.id}`} v={preview} palette={paletteOf(preview.slug)} /></div>
          <div className="cinema__frame">
            {playing ? (
              <iframe
                key={current.id}
                src={`https://www.youtube-nocookie.com/embed/${current.id}?autoplay=1&rel=0`}
                title={`${current.artist} — ${current.title}`}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
              />
            ) : (
              <button className="cinema__poster" onClick={watch} data-cursor="Смотреть" aria-label={`Смотреть видео ${current.title}`}>
                <Thumb key={preview.id} v={preview} hq palette={paletteOf(preview.slug)} />
                <span className="cinema__vignette" aria-hidden="true" />
                <span className="cinema__caption" aria-hidden="true">
                  <span className="cinema__num">{pad2(list.indexOf(preview) + 1)}</span>
                  <span className="cinema__name">{preview.title}</span>
                  <span className="cinema__artist">{preview.artist}</span>
                </span>
                <span className="cinema__play" aria-hidden="true"><Icon name="play" size={28} /><i>Смотреть</i></span>
              </button>
            )}
          </div>
          <div className="cinema__meta">
            {isNew(current) && <span className="hero__badge">Новый клип</span>}
            <span>{pad2(index + 1)} / {pad2(list.length)}</span>
            {current.published_at && <time dateTime={current.published_at}>{formatDate(current.published_at)}</time>}
            <Link to={`/artist/${current.slug}#videos`} className="section__link">Все видео {current.artist} <Icon name="arrow" size={16} /></Link>
          </div>
        </div>

        <ol className="cinema__list" onPointerLeave={() => setHoverId(null)}>
          {shown.map((v, i) => (
            <li key={v.id}>
              <button
                className={`cinema__row ${v.id === current.id ? "is-current" : ""}`}
                onClick={() => pick(v)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHoverId(v.id)}
                onFocus={() => setHoverId(v.id)}
                aria-current={v.id === current.id ? "true" : undefined}
                style={{ "--rc": paletteOf(v.slug)[0] }}
              >
                <span className="cinema__rnum">{pad2(i + 1)}</span>
                <span className="cinema__rtext">
                  <b>{v.title}</b>
                  <small>{v.artist}{isNew(v) ? " · новое" : ""}</small>
                </span>
                <span className="cinema__rmini" aria-hidden="true"><Thumb v={v} palette={paletteOf(v.slug)} /></span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
