"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Link } from "@/i18n/navigation";

type Row = [slug: string, label: string, text: string];
type Loaded = { law: string; short: string; rows: Row[]; norm: string[] };
type Hit = { law: string; short: string; slug: string; label: string; before: string; match: string; after: string; score: number };

const SHOWN = 40;
const SUFFIX = "bis|ter|quater|quintus|quinquies|sextus|sexies|septimus|septies|octavus|octies|nonies|decies";
const byNumber = new RegExp(`^(?:art(?:iculo|s)?\\.?\\s*)?(\\d{1,4})(?:[\\s-]*(${SUFFIX}|[a-zñ]))?(?:[\\s-]*(${SUFFIX}|\\d))?$`);

/** Lower case without accents. The length stays the same, so a position found here is a position in the text. */
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().normalize("NFC");

function find(data: Loaded[], query: string): { hits: Hit[]; total: number } {
  const q = fold(query).replace(/\s+/g, " ").trim();
  if (q.length < 2 && !/^\d$/.test(q)) return { hits: [], total: 0 };
  const hits: Hit[] = [];

  const numbered = q.match(byNumber);
  if (numbered) {
    const wanted = [numbered[1], numbered[2] === "ñ" ? "enie" : numbered[2], numbered[3]].filter(Boolean).join("-");
    for (const d of data) {
      for (const row of d.rows) {
        const exact = row[0] === wanted;
        if (!exact && !row[0].startsWith(`${wanted}-`)) continue;
        hits.push({ law: d.law, short: d.short, slug: row[0], label: row[1], before: "", match: "", after: row[2].slice(0, 190), score: exact ? 1000 : 900 });
      }
    }
    if (hits.length) return { hits: hits.sort((a, b) => b.score - a.score), total: hits.length };
  }

  const words = q.split(" ").filter((w) => w.length > 1);
  if (!words.length) return { hits: [], total: 0 };
  for (const d of data) {
    for (let i = 0; i < d.rows.length; i++) {
      const text = d.norm[i];
      if (!words.every((w) => text.includes(w))) continue;
      const row = d.rows[i];
      const phrase = text.indexOf(q);
      const at = phrase >= 0 ? phrase : text.indexOf(words[0]);
      const length = phrase >= 0 ? q.length : words[0].length;
      const from = Math.max(0, row[2].lastIndexOf(" ", Math.max(0, at - 70)) + 1);
      hits.push({
        law: d.law, short: d.short, slug: row[0], label: row[1],
        before: (from > 0 ? "… " : "") + row[2].slice(from, at),
        match: row[2].slice(at, at + length),
        after: row[2].slice(at + length, at + length + 150),
        score: (phrase >= 0 ? 100 : 0) + (at < 200 ? 20 : 0) - Math.min(i, 5000) / 5000,
      });
    }
  }
  hits.sort((a, b) => b.score - a.score);
  return { hits: hits.slice(0, SHOWN), total: hits.length };
}

/**
 * Search over the free laws, done in the browser: the first use downloads the text of the laws in view
 * (one file each), and nothing that is typed leaves the device.
 */
export function LawSearch({
  laws,
  examples = [],
}: {
  laws: { slug: string; short: string }[];
  examples?: string[];
}) {
  const [query, setQuery] = useState("");
  const [data, setData] = useState<Loaded[] | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "failed">("idle");
  const started = useRef(false);
  const input = useRef<HTMLInputElement>(null);

  function load() {
    if (started.current) return;
    started.current = true;
    setState("loading");
    Promise.all(
      laws.map(async (law) => {
        const response = await fetch(`/indice/${law.slug}.json`);
        if (!response.ok) throw new Error(String(response.status));
        const rows = (await response.json()) as Row[];
        return { law: law.slug, short: law.short, rows, norm: rows.map((r) => fold(r[2])) };
      })
    )
      .then((loaded) => { setData(loaded); setState("ready"); })
      .catch(() => { started.current = false; setState("failed"); });
  }

  // A search that arrives in the address (?q=) runs on arrival, and the address follows what is typed.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) { setQuery(q); load(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (query.trim()) url.searchParams.set("q", query.trim());
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);
  }, [query]);

  const found = useMemo(() => (data ? find(data, query) : { hits: [], total: 0 }), [data, query]);
  const typed = query.trim().length > 1 || /^\d$/.test(query.trim());

  return (
    <div>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="search-field">
        <Search className="size-5 shrink-0 text-faint" aria-hidden />
        <label htmlFor="law-search" className="sr-only">
          Buscar en las leyes
        </label>
        <input
          ref={input}
          id="law-search"
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          placeholder={laws.length > 1 ? "Busca un artículo o una palabra: 123, despido, patria potestad…" : "Un número de artículo o una palabra…"}
          value={query}
          onFocus={load}
          onChange={(e) => { setQuery(e.target.value); load(); }}
        />
        {query && (
          <button type="button" aria-label="Borrar la búsqueda" className="grid size-8 place-items-center rounded-full text-muted hover:text-foreground" onClick={() => { setQuery(""); input.current?.focus(); }}>
            <X className="size-4" aria-hidden />
          </button>
        )}
      </form>

      {!typed && examples.length > 0 && (
        <p className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-2 text-sm text-muted">
          <span>Prueba con</span>
          {examples.map((example) => (
            <button key={example} type="button" className="chip" onClick={() => { setQuery(example); load(); }}>
              {example}
            </button>
          ))}
        </p>
      )}

      <div aria-live="polite" className="mt-4">
        {typed && state === "loading" && <p className="text-sm text-muted">Cargando el texto de las leyes…</p>}
        {state === "failed" && (
          <p className="text-sm text-muted">
            No se pudo cargar el texto de las leyes. Revisa tu conexión y{" "}
            <button type="button" className="underline decoration-[var(--accent)] underline-offset-4" onClick={load}>
              inténtalo de nuevo
            </button>
            .
          </p>
        )}
        {typed && state === "ready" && found.total === 0 && (
          <p className="text-sm leading-relaxed text-muted">
            Sin resultados para «{query.trim()}» en {laws.length > 1 ? "las cuatro leyes de esta página" : laws[0].short}. Prueba con otra palabra o con el número del artículo.
          </p>
        )}
        {typed && state === "ready" && found.total > 0 && (
          <>
            <p className="text-sm text-muted">
              {found.total === 1 ? "1 artículo" : `${found.total.toLocaleString("es-MX")} artículos`}
              {found.total > found.hits.length ? `; se muestran los primeros ${found.hits.length}` : ""}
            </p>
            <ol className="mt-3 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
              {found.hits.map((hit) => (
                <li key={`${hit.law}/${hit.slug}`}>
                  <Link href={`/leyes/${hit.law}/articulo-${hit.slug}`} className="hit">
                    <span className="hit-title">
                      <span className="font-display text-[1.08rem] text-foreground">{hit.label}</span>
                      <span className="text-xs text-muted">{hit.short}</span>
                    </span>
                    <span className="hit-text">
                      {hit.before}
                      {hit.match && <mark>{hit.match}</mark>}
                      {hit.after}…
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
