import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { GetApp } from "@/components/laws/GetApp";
import { LawSearch } from "@/components/laws/LawSearch";
import { type Article, articlePath, articlesOf, heading, lawOf, laws, longDate } from "@/lib/laws";

// The law pages exist in Spanish only. Every call returns the whole list with its language: the build asks once
// per language of the site and drops the pages when one of those answers is empty. Other languages are sent to
// Spanish by next.config.ts, and the page itself refuses them.
export function generateStaticParams() {
  return laws.map((law) => ({ locale: "es", ley: law.slug }));
}

type Params = Promise<{ locale: string; ley: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { ley } = await params;
  const law = lawOf(ley);
  if (!law) return {};
  return {
    title: `${law.name}: texto vigente por artículo — LeyMX`,
    description: `${law.name}, completa: ${law.articles.toLocaleString("es-MX")} artículos con la última reforma publicada el ${longDate(law.reform)}. Índice, buscador y una página por artículo.`,
    alternates: { canonical: `/es/leyes/${law.slug}` },
    openGraph: { title: `${law.name}, artículo por artículo`, url: `/es/leyes/${law.slug}`, locale: "es_MX", type: "website" },
    twitter: { card: "summary_large_image", title: `${law.name}, artículo por artículo` },
  };
}

type Group = { heads: { depth: number; kind: string; name: string; id?: string }[]; items: Article[] };

/** Articles that share their headings, with the headings that change in front of each group. */
function groups(articles: Article[]): Group[] {
  const out: Group[] = [];
  let previous: string[] | null = null;
  for (const article of articles) {
    const same = previous && previous.length === article.path.length && previous.every((p, i) => p === article.path[i]);
    if (!same) {
      const from = previous ? article.path.findIndex((p, i) => p !== previous![i]) : 0;
      const start = from === -1 ? article.path.length : from;
      out.push({
        heads: article.path.slice(start).map((raw, i) => ({
          depth: start + i,
          ...heading(raw),
          id: start + i === 0 ? `s${out.length}` : undefined,
        })),
        items: [],
      });
      previous = article.path;
    }
    out[out.length - 1].items.push(article);
  }
  return out;
}

export default async function LawPage({ params }: { params: Params }) {
  const { locale, ley } = await params;
  setRequestLocale(locale);
  const law = lawOf(ley);
  if (!law || locale !== "es") notFound();
  const sections = groups(articlesOf(law.slug));
  const parts = sections.flatMap((g) => g.heads.filter((h) => h.id));

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10 sm:px-8 lg:pt-12">
      <nav aria-label="Ruta" className="crumbs">
        <Link href="/leyes">Leyes</Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <span aria-current="page">{law.short}</span>
      </nav>

      <header className="mt-8 max-w-3xl">
        <p className="law-kind">Texto vigente</p>
        <h1 className="t-h2 mt-3 text-balance">{law.name}</h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">
          {law.articles.toLocaleString("es-MX")} artículos. Última reforma publicada en el Diario Oficial de la Federación el{" "}
          {longDate(law.reform)}.{" "}
          <a href={law.source} rel="noopener" className="underline decoration-[var(--accent)] underline-offset-4 hover:text-foreground">
            Documento oficial (PDF)
          </a>
          , que además trae los artículos transitorios.
        </p>
      </header>

      <section aria-label={`Buscar en ${law.short}`} className="mt-8 max-w-3xl">
        <LawSearch laws={[{ slug: law.slug, short: law.short }]} />
      </section>

      {parts.length > 2 && (
        <nav aria-label="Partes de la ley" className="mt-10">
          <h2 className="text-sm font-semibold text-foreground">Partes</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {parts.map((part) => (
              <li key={part.id}>
                <a href={`#${part.id}`} className="chip inline-block">
                  {part.kind ? `${part.kind.charAt(0)}${part.kind.slice(1).toLowerCase()}` : part.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <section aria-label="Índice de artículos" className="mt-10">
        {sections.map((group, g) => (
          <div key={g} className="mt-8 first:mt-0">
            {group.heads.map((head) =>
              head.depth === 0 ? (
                <h2 key={head.depth} id={head.id} className="mt-12 scroll-mt-24 border-t border-[var(--hairline)] pt-8 first:mt-0">
                  {head.kind && <span className="law-kind block">{head.kind}</span>}
                  {head.name && <span className="t-h3 mt-1.5 block text-balance">{head.name}</span>}
                </h2>
              ) : (
                <h3 key={head.depth} className="mt-6 max-w-3xl text-[15px] leading-snug">
                  {head.kind && <span className="law-kind mr-2.5">{head.kind}</span>}
                  <span className="font-display text-[1.08rem] text-foreground">{head.name}</span>
                </h3>
              )
            )}
            <div className="art-grid mt-4">
              {group.items.map((article) => (
                // A plain link: thousands of them as <Link> triple the page and prefetch every article in view.
                <a key={article.slug} href={`/es${articlePath(law.slug, article.slug)}`} title={article.label}>
                  {article.label.replace("Artículo ", "")}
                </a>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="mt-20">
        <GetApp
          place="ley"
          title={`${law.short}, también sin conexión`}
          lead="En la app LeyMX llevas esta ley en el iPhone, la buscas sin señal y le preguntas al asistente, que responde citando el artículo."
        />
      </section>
    </div>
  );
}
