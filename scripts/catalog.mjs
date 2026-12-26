/*
 * Данные для сборки страниц: из Supabase (публичный ключ, видно только опубликованное),
 * а без переменных окружения или при ошибке сети — из локального каталога.
 */
import { ARTISTS, CHART, CONCERTS, JOBS, LABEL, LEGAL_PAGES, MERCH } from "../src/data/content.js";
import { sortReleasesNewestFirst, uniqueReleases } from "../src/lib/format.js";
import { supabasePublicEnv } from "./supabase-env.mjs";

const PAGE_SIZE = 1000; // предел Supabase на один ответ
const TIMEOUT_MS = 20_000;

async function table(base, key, name, query) {
  const rows = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const res = await fetch(`${base}/rest/v1/${name}?select=*&${query}&limit=${PAGE_SIZE}&offset=${offset}`, {
      headers: { apikey: key, ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}) },
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    if (!res.ok) throw new Error(`${name}: ${res.status} ${await res.text()}`);
    const page = await res.json();
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
  }
}

function localCatalog() {
  return {
    source: "локальный каталог",
    artists: ARTISTS,
    chart: CHART,
    concerts: CONCERTS,
    jobs: JOBS,
    merch: MERCH.map((m) => ({ ...m, id: String(m.id) })),
    pages: LEGAL_PAGES
  };
}

async function liveCatalog({ url, anonKey }) {
  const get = (name, query) => table(url, anonKey, name, query);
  const [artists, releases, tracks, videos, concerts, jobs, merch, pages] = await Promise.all([
    get("artists", "hidden=eq.false&order=sort,slug"),
    get("releases", "hidden=eq.false&order=sort,id"),
    get("tracks", "hidden=eq.false&order=streams.desc.nullslast,id"),
    get("videos", "hidden=eq.false&order=sort,id"),
    get("concerts", "status=eq.published&order=date,id"),
    get("jobs", "published=eq.true&order=sort,slug"),
    get("merch", "published=eq.true&order=sort,id"),
    get("pages", "published=eq.true&kind=eq.text&order=sort,slug")
  ]);
  const own = (rows, slug) => rows.filter((r) => r.artist_slug === slug);
  return {
    source: "Supabase",
    artists: artists.map((a) => ({ ...a, releases: own(releases, a.slug), popular: own(tracks, a.slug), videos: own(videos, a.slug).map((v) => ({ id: v.youtube_id, title: v.title })) })),
    chart: tracks.filter((t) => t.in_chart),
    concerts,
    jobs,
    merch: merch.map((m) => ({ ...m, id: String(m.id), artist: m.artist_slug })),
    pages
  };
}

export async function loadCatalog(env = process.env) {
  const supabase = supabasePublicEnv(env);
  let catalog;
  if (supabase.url && supabase.anonKey) {
    try {
      catalog = await liveCatalog(supabase);
    } catch (error) {
      // Сайт важнее свежести готового HTML: собираем из каталога, а браузер всё равно возьмёт данные из базы
      console.warn(`Supabase недоступен при сборке, HTML собирается из локального каталога: ${error.message}`);
    }
  }
  catalog ??= localCatalog();

  const artists = catalog.artists.map((a) => ({
    ...a,
    socials: a.socials ?? [],
    releases: sortReleasesNewestFirst(a.releases ?? []),
    popular: [...(a.popular ?? [])].sort((x, y) => (y.streams || 0) - (x.streams || 0)),
    videos: a.videos ?? []
  }));
  const releases = uniqueReleases(sortReleasesNewestFirst(artists.flatMap((a) => a.releases.map((r) => ({ ...r, slug: a.slug })))));
  return { ...catalog, artists, releases, label: LABEL };
}
