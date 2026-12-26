// Checks the law data the site is built from, and the store link. Run with `npm run check`.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const root = path.resolve(import.meta.dirname, "..");
const read = (file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
const index = read("src/data/laws/index.json");

assert.equal(index.laws.length, 4, "four free laws");
assert.match(index.fetched, /^\d{4}-\d{2}-\d{2}$/);

let total = 0;
for (const law of index.laws) {
  const { articles } = read(`src/data/laws/${law.slug}.json`);
  const search = read(`public/indice/${law.slug}.json`);
  assert.equal(articles.length, law.articles, `${law.code}: the index and the file agree on the count`);
  assert.equal(search.length, articles.length, `${law.code}: one search row per article`);
  assert.match(law.reform, /^\d{4}-\d{2}-\d{2}$/, `${law.code}: date of the last amendment`);
  assert.ok(law.source.startsWith("https://www.diputados.gob.mx/"), `${law.code}: official source`);

  const slugs = new Set();
  let previous = 0;
  for (const [i, article] of articles.entries()) {
    assert.match(article.slug, /^\d+(-[a-z0-9]+)*$/, `${law.code}: slug ${article.slug}`);
    assert.ok(!slugs.has(article.slug), `${law.code}: ${article.slug} appears twice`);
    slugs.add(article.slug);
    assert.ok(article.n >= previous, `${law.code}: ${article.label} goes backwards`);
    previous = article.n;
    assert.ok(article.label.startsWith(`Artículo ${article.n}`), `${law.code}: label of ${article.slug}`);
    assert.ok(article.blocks.length > 0, `${law.code}: ${article.label} is empty`);
    const first = article.blocks[0];
    if (first.t !== "r") assert.ok(!/^\p{Ll}/u.test(first.x), `${law.code}: ${article.label} starts in lower case`);
    for (const block of article.blocks) {
      if (block.t === "r") assert.ok(Array.isArray(block.x));
      else assert.ok(!/^(?:ART[IÍ]CULOS?\s+)?TRANSITORIOS?\s*:?$/i.test(block.x), `${law.code}: ${article.label} holds the transitory articles`);
    }
    assert.equal(search[i][0], article.slug, `${law.code}: search row ${i}`);
  }
  // Every number from 1 to the last one has an article.
  const numbers = new Set(articles.map((a) => a.n));
  for (let n = 1; n <= previous; n++) assert.ok(numbers.has(n), `${law.code}: no article ${n}`);
  total += articles.length;
}

// Articles whose numbers are easy to cut wrong (ordinals, Bis, letters): they must exist under their real numbers.
const has = (slug, article) => read(`src/data/laws/${slug}.json`).articles.some((a) => a.slug === article);
for (const [slug, article] of [
  ["codigo-civil-federal", "1"], ["codigo-civil-federal", "103-bis"], ["codigo-civil-federal", "410-a"], ["codigo-civil-federal", "2448-l"],
  ["codigo-penal-federal", "139-quinquies"], ["codigo-penal-federal", "199-octies"], ["codigo-penal-federal", "201-bis-1"],
  ["ley-federal-del-trabajo", "153-f-bis"], ["ley-federal-del-trabajo", "353-enie"], ["ley-federal-del-trabajo", "512-d-ter"],
  ["constitucion", "4"], ["constitucion", "123"], ["constitucion", "136"],
]) assert.ok(has(slug, article), `${slug}: article ${article}`);

const last = read("src/data/laws/constitucion.json").articles.at(-1);
assert.ok(JSON.stringify(last.blocks).length < 2000, "article 136 of the Constitution does not carry the decrees");

const store = fs.readFileSync(path.join(root, "src/lib/appStore.ts"), "utf8");
const appId = store.match(/export const appId = "(\d+)"/)[1];
for (const language of ["en", "es", "fr"]) {
  const qr = fs.readFileSync(path.join(root, `public/app/qr-${language}.svg`), "utf8");
  const url = qr.match(/<title>([^<]+)<\/title>/)[1].replace(/&amp;/g, "&");
  assert.ok(url.startsWith("https://apps.apple.com/") && url.includes(`/id${appId}`), `QR ${language}: ${url}`);
  assert.ok(fs.existsSync(path.join(root, `public/app/badge-${language}.svg`)), `badge ${language}`);
}

console.log(`ok: ${index.laws.length} laws, ${total} articles, read ${index.fetched}`);
