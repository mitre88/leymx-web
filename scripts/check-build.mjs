// After `next build`: every article must have been written as a static page. Run with `npm run check:build`.
// The build once dropped all of them without an error, because of how the routes were listed.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const root = path.resolve(import.meta.dirname, "..");
const index = JSON.parse(fs.readFileSync(path.join(root, "src/data/laws/index.json"), "utf8"));
const built = path.join(root, ".next/server/app/es/leyes");
assert.ok(fs.existsSync(path.join(built, "..", "leyes.html")), "the index of laws was not built: run `npm run build` first");

let pages = 0;
for (const law of index.laws) {
  assert.ok(fs.existsSync(path.join(built, `${law.slug}.html`)), `${law.slug}: the page of the law is missing`);
  const articles = fs.readdirSync(path.join(built, law.slug)).filter((f) => /^articulo-.+\.html$/.test(f));
  assert.equal(articles.length, law.articles, `${law.slug}: ${articles.length} article pages, expected ${law.articles}`);
  pages += articles.length;
}
console.log(`ok: ${pages} article pages built`);
