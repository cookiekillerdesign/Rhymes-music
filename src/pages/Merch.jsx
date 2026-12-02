import { useMemo } from "react";
import { Link } from "react-router-dom";
import { RevealTitle } from "../components/Reveal";
import { FilterBar } from "../components/Filters";
import MerchCard from "../components/MerchCard";
import { Icon } from "../components/Icons";
import { useQuery } from "../lib/useQuery";
import { getArtists, getMerch, isLive } from "../lib/api";
import { formatPrice, safeUrl, uniqueBy } from "../lib/format";
import { useFilters } from "../lib/useFilters";

const LABEL_MERCH = "label"; // значение фильтра для вещей самого лейбла (artist: null)
const ownerOf = (m) => m.artist ?? LABEL_MERCH;
const FIELDS = { artist: ownerOf, type: (m) => m.type };

const STEPS = [
  { n: "01", title: "Идея", text: "Отталкиваемся от релиза, тура или образа артиста." },
  { n: "02", title: "Дизайн", text: "Принты, вышивка, бирки и упаковка в одном стиле." },
  { n: "03", title: "Производство", text: "Проверенные подрядчики и материалы, контроль образцов." },
  { n: "04", title: "Продажи", text: "Интернет-магазин, концерты и доставка покупателям." }
];

/* Главный дроп: первая вещь в продаже (или просто первая), крупно на всю ширину */
function Drop({ item, artist }) {
  const image = safeUrl(item.image);
  const [c1, c2] = artist?.palette ?? ["#f5e52a", "#ffffff"];
  return (
    <Link to={`/merch/${item.id}`} className="mdrop" style={{ "--c1": c1, "--c2": c2 }} data-cursor="Смотреть">
      <div className="mdrop__stage">
        {image ? <img src={image} alt="" /> : <span className="mcard__type" aria-hidden="true">{item.type}</span>}
      </div>
      <div className="mdrop__info">
        <span className="mdrop__kicker">Дроп недели</span>
        <h2 className="mdrop__title">{item.title}</h2>
        <span className="mdrop__artist">{artist ? artist.name : "Rhymes Music"}</span>
        {item.description && <p className="mdrop__text">{item.description}</p>}
        <span className="mdrop__row">
          {formatPrice(item.price) && <b>{formatPrice(item.price)}</b>}
          <span className="more-link mdrop__cta">
            <span className="more-link__label">Смотреть</span>
            <span className="more-link__go" aria-hidden="true"><Icon name="arrow" size={18} /><Icon name="arrow" size={18} /></span>
          </span>
        </span>
      </div>
    </Link>
  );
}

export default function Merch() {
  const { data: artists } = useQuery(getArtists, []);
  const { data: merch } = useQuery(getMerch, []);
  const items = useMemo(() => merch ?? [], [merch]);
  const byArtist = (slug) => artists?.find((a) => a.slug === slug);
  const { values, set, reset, filtered } = useFilters(items, FIELDS);
  const filtering = values.artist !== "all" || values.type !== "all";

  const drop = useMemo(() => items.find((m) => m.status === "available") ?? items[0], [items]);
  const list = filtering ? filtered : filtered.filter((m) => m !== drop);

  const filters = [
    {
      key: "artist", label: "Артист", allLabel: "Все артисты", value: values.artist, onChange: set("artist"),
      options: uniqueBy(items, ownerOf).map((o) => ({ value: o, label: o === LABEL_MERCH ? "Rhymes Music" : byArtist(o)?.name ?? o }))
    },
    {
      key: "type", label: "Вещь", allLabel: "Все вещи", value: values.type, onChange: set("type"),
      options: uniqueBy(items, FIELDS.type).map((t) => ({ value: t, label: t }))
    }
  ];

  return (
    <main className="page wrap mshop">
      <header className="page__head mshop__head">
        <RevealTitle as="h1" className="h-xxl">Мерч</RevealTitle>
        <p className="section__lead">Официальный мерч артистов Rhymes Music: вещи по мотивам релизов и туров, сделанные вместе с артистами.</p>
      </header>

      {merch && !items.length ? (
        <p className="section__lead merch__empty">Коллекции готовятся. Загляните позже или напишите нам — сделаем мерч для вашего события.</p>
      ) : (
        <>
          {drop && !filtering && <Drop item={drop} artist={byArtist(drop.artist)} />}
          <FilterBar filters={filters} count={filtered.length} onReset={reset} />
          <ul className="mgrid">
            {list.map((m) => <MerchCard key={m.id} item={m} artist={byArtist(m.artist)} />)}
          </ul>
        </>
      )}
      {!isLive && <p className="muted small merch__note">Позиции показаны для примера: каталог, цены и фото товаров ведутся в админке лейбла.</p>}

      <section className="section section--last mfull" aria-labelledby="h-merch-b2b">
        <div className="mfull__head">
          <h2 className="h-lg" id="h-merch-b2b">Мерч под ключ</h2>
          <p className="section__lead">Разработаем коллекцию под артиста или тур: от идеи до продаж на концертах.</p>
        </div>
        <ol className="mfull__steps">
          {STEPS.map((s) => <li key={s.n}><span>{s.n}</span><b>{s.title}</b><p>{s.text}</p></li>)}
        </ol>
        <a className="btn btn--accent btn--lg" href="mailto:sales@rhymesmusic.com?subject=Мерч">Обсудить мерч</a>
      </section>
    </main>
  );
}
