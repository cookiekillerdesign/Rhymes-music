import { useEffect } from "react";

const setMeta = (attr, key, content) => {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!content) { el?.remove(); return; }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.append(el);
  }
  el.setAttribute("content", content);
};

/**
 * Обновляет <head> при переходах внутри сайта. Первую загрузку обслуживает готовый HTML
 * (scripts/prerender.mjs), там же разметка Schema.org: при переходе она относится уже
 * к другой странице, поэтому убираем её.
 */
export function applySeo({ title, description, image, type = "website", noindex = false }, pathname = location.pathname) {
  const url = __SITE_URL__ + (pathname.length > 1 ? pathname.replace(/\/+$/, "") : "/");
  document.title = title;
  setMeta("name", "description", description);
  setMeta("name", "robots", noindex ? "noindex" : null);
  setMeta("property", "og:title", title);
  setMeta("property", "og:description", description);
  setMeta("property", "og:type", type);
  setMeta("property", "og:url", url);
  setMeta("property", "og:image", image || `${__SITE_URL__}/og.png`);

  let canonical = document.head.querySelector('link[rel="canonical"]');
  if (noindex) canonical?.remove();
  else {
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.append(canonical);
    }
    canonical.href = url;
  }

  const ld = document.getElementById("ld");
  if (ld && ld.dataset.path !== pathname) ld.remove();
}

/** Мета страницы с данными: seo = null, пока данные не загрузились */
export function useSeo(seo) {
  const key = seo ? JSON.stringify(seo) : null;
  useEffect(() => {
    if (key) applySeo(JSON.parse(key));
  }, [key]);
}
