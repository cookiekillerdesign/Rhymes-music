import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "../lib/useQuery";
import { getArtists, getVideos } from "../lib/api";
import { usePlayer } from "../components/Player";
import { Thumb } from "../components/VideoShowcase";
import Dropdown from "../components/Dropdown";
import { RevealTitle } from "../components/Reveal";
import { Icon } from "../components/Icons";
import { formatDate, pluralize } from "../lib/format";
import { getLenis } from "../lib/scroll";
import { useRootClass } from "../lib/useRootClass";

const ALL = "all";
const NEW_DAYS = 14;
const isNew = (v) => Boolean(v.published_at) && Date.now() - new Date(v.published_at).getTime() < NEW_DAYS * 864e5;
const FALLBACK = ["#f5e52a", "#ff2e88"];

/* Плеер поверх страницы: Esc закрывает, ← → листают, фокус остаётся внутри */
function Lightbox({ list, index, onClose, onStep }) {
  const v = list[index];
  const dialog = useRef(null);
  useRootClass("is-locked", true);

  useEffect(() => {
    getLenis()?.stop();
    const prevFocus = document.activeElement;
    dialog.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onStep(1);
      if (e.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); getLenis()?.start(); prevFocus?.focus?.(); };
  }, [onClose, onStep]);

  return (
    <div className="vbox" role="dialog" aria-modal="true" aria-label={`${v.artist} — ${v.title}`} ref={dialog} tabIndex={-1} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="vbox__inner">
        <div className="vbox__frame">
          <iframe
            key={v.id}
            src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`}
            title={`${v.artist} — ${v.title}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
        <div className="vbox__bar">
          <div className="vbox__meta">
            <b>{v.title}</b>
            <Link to={`/artist/${v.slug}`} onClick={onClose}>{v.artist}</Link>
          </div>
          <div className="vbox__ctrl">
            <span className="vbox__count">{index + 1} / {list.length}</span>
            <button className="icon-btn" onClick={() => onStep(-1)} aria-label="Предыдущее видео"><Icon name="prev" /></button>
            <button className="icon-btn" onClick={() => onStep(1)} aria-label="Следующее видео"><Icon name="next" /></button>
            <button className="icon-btn" onClick={onClose} aria-label="Закрыть"><Icon name="close" /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

/*
 * Все видео лейбла сеткой. Первое (самое свежее) — крупная карточка на две колонки,
 * остальные — ровная сетка. Плеер открывается поверх страницы, музыка сайта встаёт на паузу.
 * Список пополняется сам: sync-catalog забирает новые видео с YouTube-каналов.
 */
export default function Videos() {
  const artists = useQuery(getArtists, []);
  const videos = useQuery(getVideos, [], { refreshOnFocus: true });
  const player = usePlayer();
  const [artist, setArtist] = useState(ALL);
  const [open, setOpen] = useState(-1);

  const all = useMemo(() => videos.data ?? [], [videos.data]);
  const list = useMemo(() => (artist === ALL ? all : all.filter((v) => v.slug === artist)), [all, artist]);
  const palette = useMemo(() => new Map((artists.data ?? []).map((a) => [a.slug, a.palette ?? FALLBACK])), [artists.data]);
  const options = useMemo(() => {
    const count = new Map();
    all.forEach((v) => count.set(v.slug, (count.get(v.slug) || 0) + 1));
    return (artists.data ?? []).filter((a) => count.has(a.slug)).map((a) => ({ value: a.slug, label: a.name, count: count.get(a.slug) }));
  }, [all, artists.data]);

  const close = useCallback(() => setOpen(-1), []);
  const step = useCallback((d) => setOpen((i) => (i + d + list.length) % list.length), [list.length]);
  const play = (i) => { player.pause(); setOpen(i); };

  if (!artists.data || !videos.data) return <div className="page-loading" />;

  return (
    <main className="page wrap vpage">
      <header className="vpage__head">
        <RevealTitle as="h1" className="h-xxl">Видео</RevealTitle>
        <div className="vpage__tools">
          <span className="muted">{pluralize(list.length, ["видео", "видео", "видео"])}</span>
          <Dropdown
            label="Артист" value={artist}
            onChange={(v) => { setArtist(v); setOpen(-1); }}
            options={[{ value: ALL, label: "Все артисты", count: all.length }, ...options]}
          />
        </div>
      </header>

      {list.length ? (
        <ul className="vgrid">
          {list.map((v, i) => {
            const [c1, c2] = palette.get(v.slug) ?? FALLBACK;
            return (
              <li key={v.id} className={`vtile ${i === 0 ? "vtile--lead" : ""}`} style={{ "--c1": c1, "--c2": c2, "--i": Math.min(i, 12) }}>
                <button className="vtile__btn" onClick={() => play(i)} data-cursor="Смотреть" aria-label={`Смотреть: ${v.artist} — ${v.title}`}>
                  <span className="vtile__media">
                    <Thumb v={v} hq={i === 0} palette={[c1, c2]} />
                    <span className="vtile__shade" aria-hidden="true" />
                    {isNew(v) && <span className="hero__badge vtile__badge">Новое</span>}
                    <span className="vtile__play" aria-hidden="true"><Icon name="play" size={i === 0 ? 26 : 18} /></span>
                    {i === 0 && (
                      <span className="vtile__over" aria-hidden="true">
                        <span className="vtile__kicker">Последнее видео</span>
                        <span className="vtile__big">{v.title}</span>
                        <span>{v.artist}</span>
                      </span>
                    )}
                  </span>
                  {i > 0 && (
                    <span className="vtile__meta">
                      <b>{v.title}</b>
                      <span>{v.artist}{v.published_at ? ` · ${formatDate(v.published_at)}` : ""}</span>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="empty empty--big"><p>Видео скоро появятся здесь.</p></div>
      )}

      {open >= 0 && list[open] && <Lightbox list={list} index={open} onClose={close} onStep={step} />}
    </main>
  );
}
