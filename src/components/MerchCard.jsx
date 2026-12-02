import { Link } from "react-router-dom";
import { formatPrice, MERCH_STATUS, safeUrl } from "../lib/format";

const FALLBACK = ["#f5e52a", "#ffffff"];

/*
 * Карточка вещи. Фон — мягкий градиент в цветах артиста, вещь на нём (лучше всего смотрятся
 * фото на прозрачном или однотонном фоне). При наведении фото меняется на второе из галереи,
 * а снизу выезжает «Смотреть». Без фото — крупное название типа вещи.
 */
export default function MerchCard({ item, artist, size = "md" }) {
  const photos = [item.image, ...(item.gallery ?? [])].map(safeUrl).filter(Boolean);
  const [c1, c2] = artist?.palette ?? FALLBACK;
  const price = formatPrice(item.price);
  return (
    <li className={`mcard mcard--${size} mcard--${item.status}`} style={{ "--c1": c1, "--c2": c2 }}>
      <Link to={`/merch/${item.id}`} className="mcard__link" data-cursor="Смотреть">
        <div className="mcard__stage">
          {photos[0] ? (
            <>
              <img className="mcard__img" src={photos[0]} alt="" loading="lazy" />
              {photos[1] && <img className="mcard__img mcard__img--alt" src={photos[1]} alt="" loading="lazy" />}
            </>
          ) : (
            <span className="mcard__type" aria-hidden="true">{item.type}</span>
          )}
          <span className={`mcard__status mcard__status--${item.status}`}>{MERCH_STATUS[item.status] ?? MERCH_STATUS.soon}</span>
          {item.sizes?.length > 0 && <span className="mcard__sizes" aria-hidden="true">{item.sizes.join(" · ")}</span>}
        </div>
        <div className="mcard__meta">
          <div>
            <b>{item.title}</b>
            <span>{artist ? artist.name : "Rhymes Music"}</span>
          </div>
          {price && <span className="mcard__price">{price}</span>}
        </div>
      </Link>
    </li>
  );
}
