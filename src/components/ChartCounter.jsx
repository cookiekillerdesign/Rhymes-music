import { useEffect, useMemo, useRef, useState } from "react";
import { usePlayer } from "./Player";
import Odometer from "./Odometer";
import TrackList from "./TrackList";
import { Cover } from "./Media";
import { RevealTitle } from "./Reveal";
import { itemKey, pluralize } from "../lib/format";

const TOP = 10;
const TRACK_FORMS = ["трека", "треков", "треков"];

/*
 * Чарт со счётчиком. По умолчанию барабаны показывают сумму прослушиваний всех треков чарта;
 * наведите на трек (или включите его) — счётчик докрутится до его числа.
 */
export default function ChartCounter({ tracks }) {
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(null);
  const [seen, setSeen] = useState(false);
  const root = useRef(null);
  const player = usePlayer();
  const total = useMemo(() => tracks.reduce((sum, t) => sum + (t.streams || 0), 0), [tracks]);

  // Барабаны раскручиваются от нуля, когда счётчик впервые появился на экране
  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setSeen(true); io.disconnect(); }
    }, { threshold: 0.4 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  const playing = tracks.find((t) => player.isCurrent(t));
  const track = hovered ?? playing ?? null;
  const cover = track ?? tracks[0];

  return (
    <section className="section wrap chart" aria-labelledby="h-chart">
      <div className="chart__panel">
        <RevealTitle className="h-lg" as="h2" id="h-chart">Чарт лейбла</RevealTitle>
        <div className={`chart__count ${seen ? "" : "is-idle"}`} ref={root}>
          <Odometer value={track?.streams ?? total} length={String(total).length} />
        </div>
        <p className="chart__caption">
          {track
            ? <><b>{track.title}</b> — {track.artists}, прослушиваний в Spotify</>
            : <>прослушиваний в Spotify у {pluralize(tracks.length, TRACK_FORMS)} чарта</>}
        </p>
        <div className="chart__art" aria-hidden="true">
          {cover && <Cover key={itemKey(cover)} src={cover.cover} />}
        </div>
      </div>
      <div className="chart__list">
        <TrackList tracks={tracks} ranked exact limit={expanded ? undefined : TOP} onHover={setHovered} />
        {tracks.length > TOP && (
          <button className="btn btn--ghost section__more" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
            {expanded ? "Свернуть чарт" : `Показать все ${tracks.length}`}
          </button>
        )}
      </div>
    </section>
  );
}
