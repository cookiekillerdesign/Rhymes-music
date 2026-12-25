import { test } from "node:test";
import assert from "node:assert/strict";
import { STATIC_SEO, artistFacts, artistJsonLd, artistSeo, concertsJsonLd } from "./seo.js";

const artist = { slug: "xassa", name: "XASSA", bio: "", photo: "https://x.test/a.jpg", socials: [{ url: "https://vk.com/x" }] };
const releases = [{ title: "Летчик", artists: "XASSA", type: "Сингл", released_on: "2026-11-14" }];

test("title и description постоянных страниц уникальны и влезают в выдачу", () => {
  const all = Object.values(STATIC_SEO);
  assert.equal(new Set(all.map((s) => s.title)).size, all.length);
  for (const { title, description } of all) {
    assert.ok(title.length <= 60, title);
    assert.ok(description.length <= 170, description);
  }
});

test("без биографии справка собирается из фактов каталога", () => {
  const text = artistFacts(artist, releases, [{ title: "Дикари", streams: 1200000 }]);
  assert.match(text, /«Летчик», 14 ноября 2026/);
  assert.match(text, /1\s200\s000 прослушиваний/);
});

test("нет релизов и треков — справка не выдумывает факты", () => {
  assert.equal(artistFacts(artist), "XASSA — артист лейбла Rhymes Music.");
});

test("длинное описание обрезается по слову", () => {
  const { description } = artistSeo({ ...artist, bio: "слово ".repeat(80) });
  assert.ok(description.length <= 160);
  assert.match(description, /слово…$/);
});

test("разметка артиста: соцсети, релизы, крошки", () => {
  const [group, crumbs] = artistJsonLd("https://s.test", artist, { releases })["@graph"];
  assert.deepEqual(group.sameAs, ["https://vk.com/x"]);
  assert.equal(group.album[0].datePublished, "2026-11-14");
  assert.equal(crumbs.itemListElement.at(-1).item, "https://s.test/artist/xassa");
});

test("концерт неизвестного артиста в разметку не попадает", () => {
  const graph = concertsJsonLd("https://s.test", [{ artist_slug: "nope", city: "Москва", date: "2027-01-01" }], [artist])["@graph"];
  assert.equal(graph.length, 1);
});
