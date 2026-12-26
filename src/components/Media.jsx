import { useState } from "react";
import { canOptimize, imageSrcSet, optimizedUrl, smallCover } from "../lib/image";

/**
 * Фото с подбором размера под экран. Если оптимизатор не справился (лимит, источник недоступен) —
 * берём исходный файл, если не загрузился и он — сообщаем через onFail.
 */
export function SmartImage({ src, sizes = "100vw", onFail, alt = "", ...rest }) {
  const [raw, setRaw] = useState(false);
  const optimize = !raw && canOptimize(src);
  return (
    <img
      {...rest}
      alt={alt}
      src={optimize ? optimizedUrl(src, 960) : src}
      srcSet={optimize ? imageSrcSet(src) : undefined}
      sizes={optimize ? sizes : undefined}
      decoding="async"
      onError={() => (optimize ? setRaw(true) : onFail?.())}
    />
  );
}

/*
 * Фото артиста с честным запасным вариантом: если фото нет или оно не загрузилось,
 * показываем градиент из палитры артиста и инициалы, а не битую картинку.
 */
export function ArtistPhoto({ artist, className = "", eager = false, sizes, alt = artist.name }) {
  const [failed, setFailed] = useState(false);
  const [c1, c2] = artist.palette;
  if (!artist.photo || failed) {
    const initials = artist.name.replace(/[^\p{L}\p{N} ]/gu, "").split(" ").map((w) => w[0]).join("").slice(0, 2);
    return (
      <div className={`photo photo--fallback ${className}`} style={{ "--c1": c1, "--c2": c2 }} aria-hidden="true">
        <span>{initials}</span>
      </div>
    );
  }
  return (
    <SmartImage
      className={`photo ${className}`}
      src={artist.photo}
      style={artist.photoPosition ? { objectPosition: artist.photoPosition } : undefined}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      sizes={sizes}
      onFail={() => setFailed(true)}
    />
  );
}

/** width — примерная ширина плитки в px: маленьким плиткам хватает уменьшенной обложки */
export function Cover({ src, alt = "", className = "", width = 1000, eager = false }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <div className={`cover cover--empty ${className}`} aria-hidden="true" />;
  return <img className={`cover ${className}`} src={smallCover(src, width)} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} />;
}
