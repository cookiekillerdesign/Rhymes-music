/*
 * Картинки нужного размера. Фото артистов лежат на чужих серверах большими PNG и JPG:
 * на Vercel их ужимает и отдаёт со своего кеша встроенный оптимизатор (/_vercel/image,
 * размеры и источники — блок images в vercel.json). Обложки Deezer и Spotify
 * умеют отдавать меньший размер сами — достаточно поправить адрес.
 */

/** Должны совпадать с images.sizes в vercel.json: другие размеры Vercel отклоняет */
export const IMAGE_WIDTHS = [320, 640, 960, 1200, 1920];
const HOSTS = /^https:\/\/(rhymesmusic\.ru|cdn-images\.dzcdn\.net|i\.scdn\.co|[a-z0-9]+\.supabase\.co)\//;

export const optimizedUrl = (src, width) => `/_vercel/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;

/** Оптимизатор есть только в сборке на Vercel; локально и в превью-артефакте — исходный файл */
export const canOptimize = (src) => __VERCEL_IMAGES__ && HOSTS.test(src ?? "");

export const imageSrcSet = (src) => IMAGE_WIDTHS.map((w) => `${optimizedUrl(src, w)} ${w}w`).join(", ");

/** Обложка для маленькой плитки: Deezer 1000 → 500 px, Spotify 640 → 300 px */
export function smallCover(src, width) {
  if (!src || width > 500) return src;
  if (src.includes("cdn-images.dzcdn.net")) return src.replace("/1000x1000-", "/500x500-");
  return width <= 300 ? src.replace("ab67616d0000b273", "ab67616d00001e02") : src;
}
