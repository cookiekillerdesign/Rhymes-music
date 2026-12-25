import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "../lib/useQuery";
import { getArtists, getMerch } from "../lib/api";
import { formatPrice, MERCH_STATUS, safeUrl } from "../lib/format";
import MerchCard from "../components/MerchCard";
import { ArtistPhoto } from "../components/Media";
import { Icon } from "../components/Icons";
import { merchSeo } from "../lib/seo";
import { useSeo } from "../lib/useSeo";
import NotFound from "./NotFound";

/*
 * Страница вещи: большая галерея с превью, справа (липко) — название, цена, выбор размера,
 * покупка и карточка артиста. Ниже — другие вещи артиста, а если их мало, то весь мерч.
 */
export default function MerchItem() {
  const { id } = useParams();
  const merch = useQuery(getMerch, []);
  const artists = useQuery(getArtists, []);
  const item = merch.data?.find((m) => m.id === id);
  const artist = artists.data?.find((a) => a.slug === item?.artist);
  const photos = useMemo(() => [item?.image, ...(item?.gallery ?? [])].map(safeUrl).filter(Boolean), [item]);
  const [shown, setShown] = useState(0);
  const [size, setSize] = useState(null);

  useEffect(() => { setShown(0); setSize(null); }, [id]);
  useSeo(item ? merchSeo(item, artist) : null);

  if (merch.loading || artists.loading) return <main className="page wrap"><div className="page-loading" /></main>;
  if (!item) return <NotFound />;

  const byArtist = (slug) => artists.data?.find((a) => a.slug === slug);
  const [c1, c2] = artist?.palette ?? ["#f5e52a", "#ffffff"];
  const buy = item.status === "available" ? safeUrl(item.buyUrl) : null;
  const needSize = item.sizes.length > 1;
  const same = (merch.data ?? []).filter((m) => m.id !== item.id && m.artist === item.artist);
  const more = (same.length >= 2 ? same : (merch.data ?? []).filter((m) => m.id !== item.id)).slice(0, 4);
  const step = (d) => setShown((i) => (i + d + photos.length) % photos.length);

  return (
    <main className="page wrap section--last mitem" style={{ "--c1": c1, "--c2": c2 }}>
      <nav className="mitem__crumbs" aria-label="Навигация">
        <Link to="/merch">Мерч</Link><span aria-hidden="true">/</span>
        {artist ? <Link to={`/artist/${artist.slug}`}>{artist.name}</Link> : <span>Rhymes Music</span>}
        <span aria-hidden="true">/</span><span aria-current="page">{item.title}</span>
      </nav>

      <div className="mitem__grid">
        <div className="mitem__media">
          <div className="mitem__stage">
            {photos.length ? <img key={photos[shown]} src={photos[shown]} alt={item.title} /> : <span className="mcard__type" aria-hidden="true">{item.type}</span>}
            {photos.length > 1 && (
              <div className="mitem__arrows">
                <button className="icon-btn" onClick={() => step(-1)} aria-label="Предыдущее фото"><Icon name="prev" /></button>
                <span>{shown + 1} / {photos.length}</span>
                <button className="icon-btn" onClick={() => step(1)} aria-label="Следующее фото"><Icon name="next" /></button>
              </div>
            )}
          </div>
          {photos.length > 1 && (
            <div className="mitem__thumbs" role="group" aria-label="Фото вещи">
              {photos.map((src, i) => (
                <button key={src} type="button" aria-pressed={i === shown} aria-label={`Фото ${i + 1} из ${photos.length}`} onClick={() => setShown(i)}>
                  <img src={src} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mitem__info">
          <span className={`mcard__status mcard__status--${item.status} mitem__status`}>{MERCH_STATUS[item.status] ?? MERCH_STATUS.soon}</span>
          <h1 className="mitem__title">{item.title}</h1>
          <p className="mitem__kicker">{item.type} · {artist ? artist.name : "Rhymes Music"}</p>
          {formatPrice(item.price) && <p className="mitem__price">{formatPrice(item.price)}</p>}

          {item.sizes.length > 0 && (
            <div className="mitem__sizes">
              <span className="mitem__label">Размер{size ? `: ${size}` : ""}</span>
              <div role="radiogroup" aria-label="Размер">
                {item.sizes.map((s) => (
                  <button key={s} type="button" role="radio" aria-checked={size === s} onClick={() => setSize(s)}>{s}</button>
                ))}
              </div>
            </div>
          )}

          {buy ? (
            <a className="btn btn--accent btn--lg mitem__buy" href={buy} target="_blank" rel="noopener noreferrer">
              {needSize && !size ? "Купить в магазине" : `Купить${size ? `, ${size}` : ""}`} <Icon name="arrow" size={16} />
            </a>
          ) : (
            item.status === "available" ? (
              // В продаже, но ссылки на магазин в админке нет — даём написать лейблу, а не тупик
              <a className="btn btn--accent btn--lg mitem__buy" href={`mailto:sales@rhymesmusic.com?subject=${encodeURIComponent(`Мерч: ${item.title}${size ? `, ${size}` : ""}`)}`}>
                Узнать, как купить <Icon name="arrow" size={16} />
              </a>
            ) : (
              <p className="mitem__note">{item.status === "sold_out" ? "Эта вещь распродана. Следите за новыми дропами артиста." : "Продажи скоро откроются — следите за анонсами артиста."}</p>
            )
          )}
          {buy && needSize && <p className="muted small">Размер выберете в магазине — здесь он для удобства, чтобы не забыть.</p>}

          {item.description && (
            <details className="mitem__more" open>
              <summary>Описание</summary>
              <p>{item.description}</p>
            </details>
          )}

          {artist && (
            <Link to={`/artist/${artist.slug}`} className="mitem__artist">
              <span className="mitem__avatar"><ArtistPhoto artist={artist} sizes="64px" alt="" /></span>
              <span><small>Артист</small><b>{artist.name}</b></span>
              <Icon name="arrow" size={18} />
            </Link>
          )}
        </div>
      </div>

      {more.length > 0 && (
        <section className="section" aria-labelledby="h-more">
          <div className="section__head">
            <h2 className="h-lg" id="h-more">{same.length >= 2 ? `Ещё ${artist ? `от ${artist.name}` : "от лейбла"}` : "Ещё мерч"}</h2>
            <Link to="/merch" className="section__link">Весь мерч <Icon name="arrow" size={18} /></Link>
          </div>
          <ul className="mgrid mgrid--four">{more.map((m) => <MerchCard key={m.id} item={m} artist={byArtist(m.artist)} />)}</ul>
        </section>
      )}
    </main>
  );
}
