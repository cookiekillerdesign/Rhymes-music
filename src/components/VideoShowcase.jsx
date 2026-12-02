import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePlayer } from "./Player";
import { Icon } from "./Icons";
import Dropdown from "./Dropdown";
import { RevealTitle } from "./Reveal";
import { formatDate, pluralize } from "../lib/format";

const ALL = "all";
/** Клип младше этого считается новым и получает бейдж */
const NEW_DAYS = 14;
/** Сколько клипов в ленте под главным; остальные — на страницах артистов */
const RAIL_LIMIT = 12;

const thumb = (id, hq = false) => `https://i.ytimg.com/vi/${id}/${hq ? "maxresdefault" : "hqdefault"}.jpg`;
const isNew = (v) => Boolean(v.published_at) && Date.now() - new Date(v.published_at).getTime() < NEW_DAYS * 864e5;

/*
 * Клипы лейбла: самый свежий клип крупно, остальные лентой под ним.
 * Клик по ленте ставит клип на главный экран, плеер YouTube грузится только по «Смотреть»,
 * музыка сайта при этом встаёт на паузу. Список обновляется сам (см. getVideos).
 */
export default function VideoShowcase({ videos, artists }) {
  const player = usePlayer();
  const [artist, setArtist] = useState(ALL);
  const [currentId, setCurrentId] = useState(null);
  const [playing, setPlaying] = useState(false);

  const list = useMemo(() => (artist === ALL ? videos : videos.filter((v) => v.slug === artist)), [videos, artist]);
  const current = list.find((v) => v.id === currentId) ?? list[0];
  const rest = list.filter((v) => v.id !== current?.id).slice(0, RAIL_LIMIT);

  const options = useMemo(() => {
    const count = new Map();
    videos.forEach((v) => count.set(v.slug, (count.get(v.slug) || 0) + 1));
    return artists.filter((a) => count.has(a.slug)).map((a) => ({ value: a.slug, label: a.name, count: count.get(a.slug) }));
  }, [videos, artists]);

  const pick = (v) => { setCurrentId(v.id); setPlaying(false); };
  const watch = () => { player.pause(); setPlaying(true); };

  if (!videos.length) return null;

  return (
    <section className="section videos" id="videos" aria-labelledby="h-videos">
      <div className="section__head wrap">
        <RevealTitle className="h-xl" as="h2">Клипы</RevealTitle>
        <div className="videos__tools" id="h-videos">
          <Dropdown
            label="Артист"
            value={artist}
            onChange={(v) => { setArtist(v); setCurrentId(null); setPlaying(false); }}
            options={[{ value: ALL, label: "Все артисты", count: videos.length }, ...options]}
          />
        </div>
      </div>

      {current && (
        <div className="wrap">
          <article className="vfeature">
            <div className="vfeature__frame">
              {playing ? (
                <iframe
                  key={current.id}
                  src={`https://www.youtube-nocookie.com/embed/${current.id}?autoplay=1&rel=0`}
                  title={`${current.artist} — ${current.title}`}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : (
                <button className="vfeature__poster" onClick={watch} data-cursor="Смотреть" aria-label={`Смотреть клип ${current.title}`}>
                  <img
                    key={current.id}
                    src={thumb(current.id, true)}
                    alt=""
                    loading="lazy"
                    onError={(e) => {
                      // maxresdefault есть не у всех роликов: откатываемся на hq, а если нет и его — прячем картинку
                      const img = e.currentTarget;
                      if (!img.dataset.fallback) { img.dataset.fallback = "1"; img.src = thumb(current.id); } else img.hidden = true;
                    }}
                  />
                  <span className="vfeature__shade" aria-hidden="true" />
                  <span className="vfeature__play" aria-hidden="true"><Icon name="play" size={30} /></span>
                </button>
              )}
            </div>
            <div className="vfeature__meta">
              <div className="vfeature__kicker">
                {isNew(current) && <span className="hero__badge">Новый клип</span>}
                {current.published_at && <time dateTime={current.published_at}>{formatDate(current.published_at)}</time>}
              </div>
              <h3 className="vfeature__title">{current.title}</h3>
              <Link to={`/artist/${current.slug}#videos`} className="section__link">{current.artist} <Icon name="arrow" size={18} /></Link>
            </div>
          </article>
        </div>
      )}

      {rest.length > 0 && (
        <ul className="rail vrail" aria-label="Другие клипы">
          {rest.map((v) => (
            <li key={v.id} className="vcard">
              <button className="vcard__btn" onClick={() => pick(v)} data-cursor="Выбрать" aria-label={`${v.artist} — ${v.title}`}>
                <span className="vcard__thumb">
                  <img src={thumb(v.id)} alt="" loading="lazy" onError={(e) => { e.currentTarget.hidden = true; }} />
                  {isNew(v) && <span className="hero__badge vcard__badge">Новое</span>}
                </span>
                <b>{v.title}</b>
                <span className="vcard__artist">{v.artist}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="wrap videos__note muted small">
        {pluralize(list.length, ["клип", "клипа", "клипов"])} · новые клипы с YouTube-каналов артистов появляются здесь автоматически
      </p>
    </section>
  );
}
