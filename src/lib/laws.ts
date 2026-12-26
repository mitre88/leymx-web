import fs from "node:fs";
import path from "node:path";
import index from "@/data/laws/index.json";

/** Text as published ("p"), an amendment note ("n"), or one row of a table ("r"). */
export type Block = { t: "p" | "n"; x: string } | { t: "r"; x: string[] };
export type Article = {
  slug: string;
  n: number;
  label: string;
  /** Headings the article sits under, outermost first: "TITULO CUARTO · Del Registro Civil". */
  path: string[];
  blocks: Block[];
};
export type Law = (typeof index.laws)[number];

/** The day the official files were read. */
export const fetched: string = index.fetched;
export const laws: Law[] = index.laws;

const cache = new Map<string, Article[]>();

export function lawOf(slug: string): Law | undefined {
  return laws.find((law) => law.slug === slug);
}

export function articlesOf(slug: string): Article[] {
  let articles = cache.get(slug);
  if (!articles) {
    const file = path.join(process.cwd(), "src/data/laws", `${slug}.json`);
    articles = JSON.parse(fs.readFileSync(file, "utf8")).articles as Article[];
    cache.set(slug, articles);
  }
  return articles;
}

/** "de la Constitución", "del Código Civil Federal". */
export const ofLaw = (law: Law) => (law.short.startsWith("Código") ? `del ${law.short}` : `de la ${law.short}`);

export const articlePath = (law: string, article: string) => `/leyes/${law}/articulo-${article}`;

const months = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** "2026-10-07" → "7 de octubre de 2026". */
export function longDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} de ${months[month - 1]} de ${year}`;
}

/** "2026-10-07" → "07-10-2026", the way the Diario Oficial is cited. */
export const dofDate = (iso: string) => iso.split("-").reverse().join("-");

/**
 * A heading of the law, split into its kind ("Título Cuarto") and its name ("Del Registro Civil").
 * The official files mix "Título Primero" with "TITULO CUARTO"; names set in capitals are lowered so the
 * page reads evenly. Nothing else is rewritten.
 */
/** Words that the official files print in capitals without their accent. */
const ACCENTED: Record<string, string> = {
  titulo: "título", capitulo: "capítulo", seccion: "sección", subseccion: "subsección", unico: "único", unica: "única",
  septimo: "séptimo", septima: "séptima", decimo: "décimo", decima: "décima", undecimo: "undécimo", duodecimo: "duodécimo",
  decimoseptimo: "decimoséptimo", vigesimo: "vigésimo", dieciseis: "dieciséis", bis: "Bis", ter: "Ter",
};
const ROMAN = /^[IVXLCDM]+$/;

/** "CAPITULO V" → "Capítulo V", "TITULO DECIMO BIS" → "Título décimo Bis". Numerals keep their capitals. */
export function kindLabel(kind: string): string {
  const words = kind.split(" ").map((word, index) => {
    if (index > 0 && ROMAN.test(word)) return word;
    const low = word.toLowerCase();
    return ACCENTED[low] ?? low;
  });
  const text = words.join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function heading(raw: string): { kind: string; name: string } {
  const [first, ...rest] = raw.split(" · ");
  const name = rest.join(" · ");
  const keyword = /^(libro|(primera|segunda|tercera|cuarta|quinta) parte|parte (primera|segunda|tercera|cuarta|quinta)|t[ií]tulo|cap[ií]tulo|secci[oó]n|subsecci[oó]n)\b/i.test(first);
  const lower = (s: string) => (s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s);
  if (!keyword) return { kind: "", name: lower(raw) };
  return { kind: kindLabel(first), name: lower(name).replace(/\.$/, "") };
}

/** The first words of an article, for descriptions and lists. */
export function excerpt(article: Article, length = 155): string {
  const text = article.blocks
    .filter((b): b is { t: "p"; x: string } => b.t === "p")
    .map((b) => b.x)
    .join(" ");
  if (text.length <= length) return text;
  return text.slice(0, text.lastIndexOf(" ", length)).replace(/[,;:]$/, "") + "…";
}
