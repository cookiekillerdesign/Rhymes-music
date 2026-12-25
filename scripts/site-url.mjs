/**
 * Адрес сайта для canonical, карты сайта и превью ссылок.
 * SITE_URL задаётся вручную, когда появится свой домен; без неё берём основной домен
 * проекта из системных переменных Vercel, а локально — текущий адрес на vercel.app.
 */
export function siteUrl(env = process.env) {
  const url = env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL && `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`) || "https://rhymesmusic.vercel.app";
  return url.replace(/\/+$/, "");
}
