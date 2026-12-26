import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { IMAGE_WIDTHS, optimizedUrl, smallCover } from "./image.js";

test("размеры совпадают с vercel.json", () => {
  const { images } = JSON.parse(readFileSync(new URL("../../vercel.json", import.meta.url), "utf8"));
  assert.deepEqual(images.sizes, IMAGE_WIDTHS);
});

test("адрес оптимизатора кодирует исходный адрес целиком", () => {
  assert.equal(optimizedUrl("https://rhymesmusic.ru/a%20b.png?x=1", 640), "/_vercel/image?url=https%3A%2F%2Frhymesmusic.ru%2Fa%2520b.png%3Fx%3D1&w=640&q=75");
});

test("маленькая обложка берётся меньшего размера, большая — исходная", () => {
  const dz = "https://cdn-images.dzcdn.net/images/cover/abc/1000x1000-000000-80-0-0.jpg";
  assert.match(smallCover(dz, 500), /500x500/);
  assert.equal(smallCover(dz, 1000), dz);
  assert.match(smallCover("https://i.scdn.co/image/ab67616d0000b273ff", 64), /ab67616d00001e02ff/);
});
