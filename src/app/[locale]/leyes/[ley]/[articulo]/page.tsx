import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ArticleBody } from "@/components/laws/ArticleBody";
import { CopyCite } from "@/components/laws/CopyCite";
import { GetApp } from "@/components/laws/GetApp";
import { NotesToggle } from "@/components/laws/NotesToggle";
import { articlePath, articlesOf, dofDate, excerpt, fetched, heading, lawOf, laws, longDate, ofLaw } from "@/lib/laws";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://leymx.vercel.app";
const PREFIX = "articulo-";

// The law pages exist in Spanish only. Every call returns the whole list with its language: the build asks once
// per language of the site and drops the pages when one of those answers is empty. Other languages are sent to
// Spanish by next.config.ts, and the page itself refuses them.
export function generateStaticParams() {
  return laws.flatMap((law) =>
    articlesOf(law.slug).map((article) => ({ locale: "es", ley: law.slug, articulo: PREFIX + article.slug }))
  );
}

type Params = Promise<{ locale: string; ley: string; articulo: string }>;

function find(ley: string, articulo: string) {
  const law = lawOf(ley);
  if (!law || !articulo.startsWith(PREFIX)) return null;
  const articles = articlesOf(law.slug);
  const at = articles.findIndex((a) => a.slug === articulo.slice(PREFIX.length));
  if (at < 0) return null;
  return { law, article: articles[at], previous: articles[at - 1], next: articles[at + 1] };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { ley, articulo } = await params;
  const found = find(ley, articulo);
  if (!found) return {};
  const { law, article } = found;
  const url = `/es${articlePath(law.slug, article.slug)}`;
  const title = `${article.label} ${ofLaw(law)} — LeyMX`;
  return {
    title,
    description: excerpt(article),
    alternates: { canonical: url },
    openGraph: { title, description: excerpt(article), url, locale: "es_MX", type: "article" },
    twitter: { card: "summary_large_image", title, description: excerpt(article) },
  };
}

export default async function ArticlePage({ params }: { params: Params }) {
  const { locale, ley, articulo } = await params;
  setRequestLocale(locale);
  const found = locale === "es" ? find(ley, articulo) : null;
  if (!found) notFound();
  const { law, article, previous, next } = found;

  const [, number = "", suffix = ""] = article.label.match(/^Artículo (\d+)(.*)$/) ?? [];
  const hasNotes = article.blocks.some((b) => b.t === "n");
  const cite = `${article.label}, ${law.name} (última reforma DOF ${dofDate(law.reform)}).`;
  const url = `${SITE_URL}/es${articlePath(law.slug, article.slug)}`;

  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Legislation",
        "@id": url,
        name: `${article.label} — ${law.name}`,
        legislationIdentifier: `${law.code} art. ${number}${suffix}`,
        isPartOf: { "@type": "Legislation", name: law.name, url: `${SITE_URL}/es/leyes/${law.slug}`, sameAs: law.source },
        legislationJurisdiction: "MX",
        legislationLegalForce: "https://schema.org/InForce",
        inLanguage: "es-MX",
        url,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Leyes", item: `${SITE_URL}/es/leyes` },
          { "@type": "ListItem", position: 2, name: law.name, item: `${SITE_URL}/es/leyes/${law.slug}` },
          { "@type": "ListItem", position: 3, name: article.label, item: url },
        ],
      },
    ],
  };

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10 sm:px-8 lg:pt-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />

      <nav aria-label="Ruta" className="crumbs no-print">
        <Link href="/leyes">Leyes</Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <Link href={`/leyes/${law.slug}`}>{law.short}</Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <span aria-current="page">{article.label}</span>
      </nav>

      <article className="mt-8 grid gap-x-14 gap-y-8 lg:mt-12 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <header className="self-start lg:sticky lg:top-24">
          <h1>
            <span className="law-kind block">Artículo</span>
            <span className="mt-1 flex flex-wrap items-baseline gap-x-2.5">
              <span className="art-number">{number}</span>
              {suffix && <span className="font-display text-[1.7rem] leading-none text-[var(--accent)]">{suffix.trim()}</span>}
            </span>
            <span className="sr-only"> {ofLaw(law)}</span>
          </h1>
          <p className="mt-4 text-[15px] leading-snug">
            <Link href={`/leyes/${law.slug}`} className="font-display text-[1.1rem] text-foreground hover:text-[var(--accent)]">
              {law.name}
            </Link>
          </p>
          {article.path.length > 0 && (
            <ul className="mt-3 space-y-1.5 text-[13px] leading-snug text-muted">
              {article.path.map((raw) => {
                const head = heading(raw);
                return (
                  <li key={raw}>
                    {head.kind && <span className="mr-1.5 font-semibold text-foreground">{head.kind.charAt(0) + head.kind.slice(1).toLowerCase()}.</span>}
                    {head.name}
                  </li>
                );
              })}
            </ul>
          )}
          <div className="no-print mt-6 flex flex-wrap gap-2">
            <CopyCite cite={cite} />
            {hasNotes && <NotesToggle />}
          </div>
        </header>

        <div className="min-w-0">
          <ArticleBody blocks={article.blocks} />

          <p className="mt-10 max-w-[68ch] border-t border-[var(--hairline)] pt-5 text-[13px] leading-relaxed text-muted">
            Texto vigente de la ley, con su última reforma publicada en el Diario Oficial de la Federación el {longDate(law.reform)};
            consultado el {longDate(fetched)}.{" "}
            <a href={law.source} rel="noopener" className="underline decoration-[var(--accent)] underline-offset-4 hover:text-foreground">
              Documento oficial de la Cámara de Diputados
            </a>
            . Esta página es de consulta y no constituye asesoría jurídica.
          </p>

          <nav aria-label="Artículos vecinos" className="no-print mt-8 grid max-w-[68ch] grid-cols-2 gap-3">
            {previous ? (
              <Link href={articlePath(law.slug, previous.slug)} className="tool-btn justify-start !rounded-xl !px-4 !py-3">
                <ArrowLeft className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{previous.label}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={articlePath(law.slug, next.slug)} className="tool-btn justify-end !rounded-xl !px-4 !py-3">
                <span className="truncate">{next.label}</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden />
              </Link>
            )}
          </nav>

          <div className="no-print mt-14">
            <GetApp
              place="articulo"
              title="¿Dudas sobre este artículo?"
              lead="En la app LeyMX le preguntas al asistente con tus palabras y te responde citando el artículo, sin enviar nada a internet."
            />
          </div>
        </div>
      </article>
    </div>
  );
}
