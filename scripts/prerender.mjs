/*
 * Готовый HTML для каждой страницы после vite build. Сайт — одностраничное приложение,
 * и без этого шага поисковик, Telegram и VK видят пустую страницу с общим заголовком.
 *
 * В dist появляются: <путь>/index.html со своими title, description, превью, разметкой
 * Schema.org и текстом страницы; app.html — оболочка для адресов, созданных в админке после
 * сборки; 404.html; sitemap.xml и robots.txt. React при запуске заменяет текст живой страницей.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { formatDate, formatExact, todayISO } from "../src/lib/format.js";
import {
  STATIC_SEO, NOT_FOUND_SEO, OFFICIAL_URL, artistFacts, artistJsonLd, artistSeo, artistsJsonLd, concertsJsonLd, homeJsonLd, jobSeo, merchSeo
} from "../src/lib/seo.js";
import { SERVICE_SHOWCASE, LAUNCH, FAMILY } from "../src/data/content.js";
import { loadCatalog } from "./catalog.mjs";
import { siteUrl } from "./site-url.mjs";

const DIST = "dist";
const SITE = siteUrl();
const HOME_RELEASES = 24;
const LISTED_RELEASES = 200;

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const list = (items) => (items.length ? `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>` : "");
const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;
const p = (text) => (text ? `<p>${esc(text)}</p>` : "");
const section = (title, body) => (body ? `<section><h2>${esc(title)}</h2>${body}</section>` : "");

const NAV = [["/", "Главная"], ["/artists", "Артисты"], ["/releases", "Релизы"], ["/videos", "Видео"], ["/concerts", "Концерты"], ["/merch", "Мерч"], ["/booking", "Организаторам"], ["/for-artists", "Артистам"], ["/team", "Команда"], ["/jobs", "Вакансии"], ["/contacts", "Контакты"], ["/legal", "Документы"]];

function head(seo, path, jsonLd) {
  const url = SITE + path;
  const image = seo.image || `${SITE}/og.png`;
  const tags = [
    `<title>${esc(seo.title)}</title>`,
    `<meta name="description" content="${esc(seo.description)}" />`,
    seo.noindex ? '<meta name="robots" content="noindex" />' : path && `<link rel="canonical" href="${esc(url)}" />`,
    '<meta property="og:site_name" content="Rhymes Music, неофициальный сайт" />',
    '<meta property="og:locale" content="ru_RU" />',
    `<meta property="og:type" content="${seo.type ?? "website"}" />`,
    `<meta property="og:title" content="${esc(seo.title)}" />`,
    `<meta property="og:description" content="${esc(seo.description)}" />`,
    path && `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    // Подтверждение прав в Search Console и Вебмастере — из переменных Vercel
    process.env.GOOGLE_SITE_VERIFICATION && `<meta name="google-site-verification" content="${esc(process.env.GOOGLE_SITE_VERIFICATION)}" />`,
    process.env.YANDEX_VERIFICATION && `<meta name="yandex-verification" content="${esc(process.env.YANDEX_VERIFICATION)}" />`,
    // «<» экранируем: текст из базы не должен закрыть тег script
    jsonLd && `<script type="application/ld+json" id="ld" data-path="${esc(path)}">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`
  ];
  return tags.filter(Boolean).map((t) => `    ${t}`).join("\n");
}

const template = readFileSync(join(DIST, "index.html"), "utf8");
const HEAD_SLOT = /[ \t]*<!--seo-->[\s\S]*?<!--\/seo-->/;
const ROOT_SLOT = '<div id="root"></div>';
if (!HEAD_SLOT.test(template) || !template.includes(ROOT_SLOT)) throw new Error("index.html: не найдены места для мета-тегов (<!--seo-->) или <div id=\"root\">");

const paths = [];
function write(file, seo, { path = null, body = "", jsonLd } = {}) {
  const content = body && `<div class="prerender"><nav aria-label="Разделы">${list(NAV.map(([href, text]) => link(href, text)))}</nav><main>${body}</main></div>`;
  const html = template
    .replace(HEAD_SLOT, () => head(seo, path, jsonLd))
    .replace(ROOT_SLOT, () => `<div id="root">${content}</div>`);
  const target = join(DIST, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, html);
}
function page(path, seo, body, { jsonLd, lastmod } = {}) {
  write(path === "/" ? "index.html" : `${path.slice(1)}/index.html`, seo, { path, body, jsonLd });
  paths.push({ path, lastmod });
}

const { source, artists, releases, chart, concerts, jobs, merch, pages, label } = await loadCatalog();
const bySlug = new Map(artists.map((a) => [a.slug, a]));
const today = todayISO();
const upcoming = concerts.filter((c) => c.date >= today && bySlug.has(c.artist_slug));
const past = concerts.filter((c) => c.date < today && bySlug.has(c.artist_slug)).reverse();

const releaseItem = (r) => {
  const text = `${esc(r.artists)} — ${esc(r.title)} (${esc(r.type)}${r.released_on ? `, ${formatDate(r.released_on)}` : ""})`;
  return r.slug ? `<a href="/artist/${esc(r.slug)}">${text}</a>` : text;
};
const gigItem = (g) => `${formatDate(g.date)}, ${esc(g.city)}${g.venue ? `, ${esc(g.venue)}` : ""}: ${link(`/artist/${g.artist_slug}`, bySlug.get(g.artist_slug).name)}`;
const trackItem = (t) => `${esc(t.artists)} — ${esc(t.title)}${t.streams ? `: ${formatExact(t.streams)} прослушиваний в Spotify` : ""}`;
const artistLinks = list(artists.map((a) => `${link(`/artist/${a.slug}`, a.name)}${a.tagline ? ` — ${esc(a.tagline)}` : ""}`));
const newest = releases.find((r) => r.released_on)?.released_on;

page("/", STATIC_SEO["/"], [
  `<h1>Rhymes Music — музыкальный лейбл с ${label.since} года</h1>`, p(label.intro),
  `<p>Неофициальный сайт, подарок лейблу. Официальный сайт — ${link(OFFICIAL_URL, "rhymesmusic.ru")}.</p>`,
  section("Новые релизы", list(releases.slice(0, HOME_RELEASES).map(releaseItem))),
  section("Артисты", artistLinks),
  section("Чарт лейбла", list([...chart].sort((a, b) => (b.streams || 0) - (a.streams || 0)).map(trackItem))),
  section("Лейбл в цифрах", list(label.stats.map((s) => `${formatExact(s.value)}${esc(s.suffix)} ${esc(s.label)}`))),
  section("Как запускаем релиз", list(LAUNCH.map((s) => `${esc(s.title)}. ${esc(s.text)}`))),
  section("Уникальный сервис для артистов", list(SERVICE_SHOWCASE.map((s) => `${esc(s.title)}. ${esc(s.text)}`))),
  section("Вступай в семью", list(FAMILY.map((f) => `${esc(f.title)}. ${esc(f.text)} ${link(f.href, f.cta)}`)))
].join(""), { jsonLd: homeJsonLd(SITE), lastmod: newest });

page("/artists", STATIC_SEO["/artists"], `<h1>Артисты Rhymes Music</h1>${artistLinks}`, { jsonLd: artistsJsonLd(SITE, artists) });
page("/releases", STATIC_SEO["/releases"], `<h1>Релизы</h1>${list(releases.slice(0, LISTED_RELEASES).map(releaseItem))}`, { lastmod: newest });
page("/videos", STATIC_SEO["/videos"], `<h1>Видео</h1>${list(artists.flatMap((a) => a.videos.map((v) => `${link(`https://www.youtube.com/watch?v=${v.id}`, `${a.name} — ${v.title}`)}`)))}`);
page("/concerts", STATIC_SEO["/concerts"], `<h1>Концерты</h1>${section("Ближайшие", list(upcoming.map(gigItem)))}${section("Уже сыграли", list(past.map(gigItem)))}<p>${link("/booking", "Привезти артиста в свой город")}</p>`, { jsonLd: concertsJsonLd(SITE, upcoming, artists) });
page("/booking", STATIC_SEO["/booking"], `<h1>Организаторам и брендам</h1>${p("Концерты, фестивали, клубные шоу, частные события и интеграции с брендами. Соберите лайнап, опишите событие и получите ответ в течение двух рабочих дней.")}${section("Артисты для вашего события", artistLinks)}`);
page("/for-artists", STATIC_SEO["/for-artists"], `<h1>Артистам</h1>${p("Находим сильных молодых артистов и даём им всё, чтобы вырасти до больших сцен. Пришлите один самый сильный трек.")}${section("Как запускаем релиз", list(LAUNCH.map((s) => `${esc(s.title)}. ${esc(s.text)}`)))}`);
page("/merch", STATIC_SEO["/merch"], `<h1>Мерч</h1>${list(merch.map((m) => link(`/merch/${m.id}`, m.title)))}`);
page("/team", STATIC_SEO["/team"], "<h1>Команда</h1>");
page("/jobs", STATIC_SEO["/jobs"], `<h1>Вакансии</h1>${list(jobs.map((j) => `${link(`/jobs/${j.slug}`, j.title)}: ${esc(j.summary)}`))}`);
page("/contacts", STATIC_SEO["/contacts"], `<h1>Контакты</h1>${list(label.contacts.map((c) => `${esc(c.label)}: ${link(`mailto:${c.email}`, c.email)}`))}`);
page("/legal", STATIC_SEO["/legal"], `<h1>Документы</h1>${pages.map((d) => section(d.title, String(d.body ?? "").split(/\n{2,}/).map((t) => p(t.replace(/^#+\s*/, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"))).join(""))).join("")}`);

for (const a of artists) {
  const gigs = upcoming.filter((c) => c.artist_slug === a.slug);
  page(`/artist/${a.slug}`, artistSeo(a, { releases: a.releases, popular: a.popular, concerts: gigs }), [
    `<h1>${esc(a.name)}</h1>`, p(a.tagline), p(a.bio || artistFacts(a, a.releases, a.popular)),
    section("Релизы", list(a.releases.map((r) => releaseItem({ ...r, slug: null })))),
    section("Популярное", list(a.popular.map(trackItem))),
    section("Клипы", list(a.videos.map((v) => link(`https://www.youtube.com/watch?v=${v.id}`, v.title)))),
    section("Концерты", list(gigs.map(gigItem))),
    `<p>${link("/booking", `Пригласить: ${a.name}`)}</p>`
  ].join(""), { jsonLd: artistJsonLd(SITE, a, { releases: a.releases, concerts: gigs }), lastmod: a.releases.find((r) => r.released_on)?.released_on });
}
for (const m of merch) page(`/merch/${m.id}`, merchSeo(m, bySlug.get(m.artist)), `<h1>${esc(m.title)}</h1>${p(m.description)}`);
for (const j of jobs) page(`/jobs/${j.slug}`, jobSeo(j), `<h1>${esc(j.title)}</h1>${p(j.summary)}`);

// Адреса, созданные в админке после сборки: без canonical, мета выставит браузер
write("app.html", { ...STATIC_SEO["/"], title: "Rhymes Music" });
write("404.html", NOT_FOUND_SEO);

const urls = paths.map(({ path, lastmod }) => `  <url><loc>${esc(SITE + path)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`);
writeFileSync(join(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
writeFileSync(join(DIST, "robots.txt"), `User-agent: *\nDisallow: /admin\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Готовый HTML: ${paths.length} страниц, данные — ${source}, адрес — ${SITE}`);
