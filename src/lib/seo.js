/*
 * Мета-данные страниц: одни и те же функции работают в браузере (useSeo) и при сборке
 * (scripts/prerender.mjs), поэтому поисковик и человек видят одинаковые заголовки.
 * Файл не зависит от React и браузера.
 */
import { LABEL } from "../data/content.js";
import { formatDate, formatExact, plural } from "./format.js";

const BRAND = "Rhymes Music";
export const OFFICIAL_URL = "https://rhymesmusic.ru";
/** Сайт — подарок лейблу, а не официальный ресурс: говорим об этом и в выдаче, и в превью ссылок */
const UNOFFICIAL = "Неофициальный сайт, подарок лейблу.";

/** Длиннее ~160 знаков поисковик обрежет сам, но посреди слова */
function clip(text, max = 160) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/[\s,.:;—-]+\S*$/, "")}…`;
}

/** Постоянные страницы. path → title и description */
export const STATIC_SEO = {
  "/": {
    title: `${BRAND} — лейбл: артисты, релизы, букинг`,
    description: `Дора, кис-кис, МУККА, pyrokinesis и другие артисты лейбла. Новые релизы, клипы, заявка на концерт и отправка демо. ${UNOFFICIAL}`
  },
  "/artists": {
    title: `Артисты лейбла ${BRAND} — полный список`,
    description: "Все артисты лейбла: от кьют-рока и поп-панка до рейва и хип-хопа. Музыка, клипы, концерты и заявка на выступление."
  },
  "/releases": {
    title: `Новые релизы ${BRAND} — синглы и альбомы`,
    description: "Синглы, EP и альбомы артистов лейбла от новых к старым. Фильтр по артисту и типу, прослушивание прямо на сайте."
  },
  "/videos": {
    title: `Клипы артистов ${BRAND}`,
    description: "Клипы и живые выступления артистов лейбла: Дора, МУККА, Ганвест, Ivan Valeev, 4etvergov и другие."
  },
  "/concerts": {
    title: `Концерты артистов ${BRAND} — афиша и билеты`,
    description: "Ближайшие и прошедшие концерты артистов лейбла по городам. Можно оставить заявку и привезти артиста в свой город."
  },
  "/booking": {
    title: `Заказать выступление артиста — ${BRAND}`,
    description: "Соберите лайнап из артистов лейбла, укажите город и дату. Концерты, фестивали, клубные шоу, корпоративы и интеграции с брендами."
  },
  "/for-artists": {
    title: `Отправить демо на лейбл ${BRAND}`,
    description: "Как попасть на лейбл: путь от демо до тура, что получает артист и форма для отправки трека."
  },
  "/merch": {
    title: `Мерч артистов ${BRAND}`,
    description: "Концепты мерча по мотивам релизов артистов лейбла и разработка коллекции под тур."
  },
  "/team": { title: `Команда лейбла ${BRAND}`, description: "Кто и чем занимается на лейбле: отделы, направления и контакты." },
  "/jobs": { title: `Вакансии ${BRAND}`, description: "Открытые вакансии музыкального лейбла: задачи, требования и как откликнуться." },
  "/contacts": {
    title: `Контакты ${BRAND} — букинг, реклама, демо`,
    description: "Почты отделов лейбла: выступления и реклама, демозаписи, вакансии и общие вопросы."
  },
  "/legal": { title: `Документы — ${BRAND}`, description: "Политика конфиденциальности, пользовательское соглашение и документы лейбла." }
};

/**
 * Справка об артисте без биографии: только факты каталога, без обещаний «скоро появится».
 * releases — от новых к старым, popular — от популярных.
 */
export function artistFacts(artist, releases = [], popular = []) {
  const facts = [`${artist.name} — артист лейбла ${BRAND}.`];
  const latest = releases.find((r) => r.released_on);
  if (latest) facts.push(`Последний релиз — «${latest.title}», ${formatDate(latest.released_on)}.`);
  const hit = popular.find((t) => t.streams);
  if (hit) facts.push(`Самый популярный трек — «${hit.title}»: ${formatExact(hit.streams)} ${plural(hit.streams, ["прослушивание", "прослушивания", "прослушиваний"])} в Spotify.`);
  return facts.join(" ");
}

export function artistSeo(artist, { releases = [], popular = [], concerts = [] } = {}) {
  const lead = artist.bio || artistFacts(artist, releases, popular);
  return {
    title: `${artist.name} — песни, клипы, концерты | ${BRAND}`,
    description: clip(`${artist.name}: песни, релизы, клипы${concerts.length ? ", билеты на концерты" : ""} и заявка на выступление. ${lead}`),
    image: artist.photo || undefined,
    type: "profile"
  };
}

export const merchSeo = (item, artist) => ({
  title: `${item.title}${artist ? ` — мерч ${artist.name}` : ""} | ${BRAND}`,
  description: clip(item.description || `${item.type} по мотивам ${artist ? `релизов артиста ${artist.name}` : "релизов лейбла"}.`),
  image: item.image || undefined
});

export const jobSeo = (job) => ({
  title: `${job.title} — вакансия ${BRAND}`,
  description: clip(`${job.place}, ${job.employment}. ${job.summary}`)
});

export const NOT_FOUND_SEO = { title: `Страница не найдена — ${BRAND}`, description: "Такой страницы нет.", noindex: true };

/* ---------- Разметка Schema.org ---------- */
const ORG_ID = `${OFFICIAL_URL}/#label`;

/** Лейбл как организация: адрес — официальный сайт, чтобы не выдавать этот за него */
const organization = {
  "@type": "Organization",
  "@id": ORG_ID,
  name: BRAND,
  url: OFFICIAL_URL,
  foundingDate: String(LABEL.since),
  sameAs: LABEL.socials.map((s) => s.url)
};

const breadcrumbs = (site, trail) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: site + path }))
});

const graph = (...nodes) => ({ "@context": "https://schema.org", "@graph": nodes.filter(Boolean) });

const albumType = (type) => (type === "Альбом" ? "https://schema.org/AlbumRelease" : type === "EP" ? "https://schema.org/EPRelease" : "https://schema.org/SingleRelease");

const musicEvent = (site, gig, artist) => ({
  "@type": "MusicEvent",
  name: `${artist.name} — ${gig.city}`,
  startDate: gig.date,
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  eventStatus: "https://schema.org/EventScheduled",
  location: { "@type": "Place", name: gig.venue || gig.city, address: { "@type": "PostalAddress", addressLocality: gig.city } },
  performer: { "@type": "MusicGroup", name: artist.name, url: `${site}/artist/${artist.slug}` },
  image: artist.photo || undefined,
  offers: gig.ticket_url ? { "@type": "Offer", url: gig.ticket_url } : undefined
});

export const homeJsonLd = (site) => graph(
  { "@type": "WebSite", "@id": `${site}/#site`, url: `${site}/`, name: `${BRAND} — неофициальный сайт`, inLanguage: "ru", about: { "@id": ORG_ID } },
  organization
);

export const artistsJsonLd = (site, artists) => graph(
  {
    "@type": "ItemList",
    name: `Артисты лейбла ${BRAND}`,
    numberOfItems: artists.length,
    itemListElement: artists.map((a, i) => ({ "@type": "ListItem", position: i + 1, name: a.name, url: `${site}/artist/${a.slug}` }))
  },
  breadcrumbs(site, [["Главная", "/"], ["Артисты", "/artists"]])
);

/** Сколько релизов описывать разметкой: полный каталог раздул бы страницу без пользы */
const MARKUP_RELEASES = 12;

export const artistJsonLd = (site, artist, { releases = [], concerts = [] } = {}) => graph(
  {
    "@type": "MusicGroup",
    "@id": `${site}/artist/${artist.slug}#artist`,
    name: artist.name,
    url: `${site}/artist/${artist.slug}`,
    description: artist.bio || undefined,
    image: artist.photo || undefined,
    sameAs: (artist.socials ?? []).map((s) => s.url),
    album: releases.slice(0, MARKUP_RELEASES).map((r) => ({
      "@type": "MusicAlbum", name: r.title, albumReleaseType: albumType(r.type),
      datePublished: r.released_on || undefined, image: r.cover || undefined,
      byArtist: { "@type": "MusicGroup", name: r.artists }
    }))
  },
  ...concerts.map((c) => musicEvent(site, c, artist)),
  breadcrumbs(site, [["Главная", "/"], ["Артисты", "/artists"], [artist.name, `/artist/${artist.slug}`]])
);

export const concertsJsonLd = (site, concerts, artists) => {
  const bySlug = new Map(artists.map((a) => [a.slug, a]));
  return graph(
    ...concerts.filter((c) => bySlug.has(c.artist_slug)).map((c) => musicEvent(site, c, bySlug.get(c.artist_slug))),
    breadcrumbs(site, [["Главная", "/"], ["Концерты", "/concerts"]])
  );
};
