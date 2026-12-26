import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { GetApp } from "@/components/laws/GetApp";
import { LawSearch } from "@/components/laws/LawSearch";
import { fetched, laws, longDate } from "@/lib/laws";

// The law pages exist in Spanish only; /leyes and /fr/leyes are sent here by next.config.ts.
export function generateStaticParams() {
  return [{ locale: "es" }];
}

const total = laws.reduce((sum, law) => sum + law.articles, 0);

export const metadata: Metadata = {
  title: "Leyes federales de México, gratis y por artículo — LeyMX",
  description: `Constitución, Código Civil Federal, Código Penal Federal y Ley Federal del Trabajo: ${total.toLocaleString("es-MX")} artículos con su texto vigente, buscador y una página por artículo.`,
  alternates: { canonical: "/es/leyes" },
  openGraph: { title: "Leyes federales de México, artículo por artículo", url: "/es/leyes", locale: "es_MX", type: "website" },
  twitter: { card: "summary_large_image", title: "Leyes federales de México, artículo por artículo" },
};

export default async function Laws({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (locale !== "es") notFound();
  setRequestLocale(locale);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-12 sm:px-8 lg:pt-16">
      <header className="max-w-3xl">
        <p className="law-kind">Texto vigente · sin costo</p>
        <h1 className="t-h2 mt-4 text-balance" style={{ fontSize: "clamp(2.2rem,1.5rem + 3vw,3.6rem)" }}>
          Las leyes federales, artículo por artículo.
        </h1>
        <p className="t-lead mt-5">
          Cuatro leyes completas, con sus {total.toLocaleString("es-MX")} artículos. Léelas, busca en ellas y comparte el artículo exacto.
        </p>
      </header>

      <section aria-label="Buscador" className="mt-10 max-w-3xl">
        <LawSearch
          laws={laws.map(({ slug, short }) => ({ slug, short }))}
          examples={["artículo 123", "aguinaldo", "patria potestad", "legítima defensa"]}
        />
      </section>

      <section aria-labelledby="leyes" className="mt-16">
        <h2 id="leyes" className="t-h3">
          Leyes para consultar
        </h2>
        <ul className="mt-5 border-t border-[var(--hairline)]">
          {laws.map((law) => (
            <li key={law.slug} className="border-b border-[var(--hairline)]">
              <Link
                href={`/leyes/${law.slug}`}
                className="group grid gap-x-8 gap-y-1 py-6 sm:grid-cols-[1fr_auto] sm:items-baseline"
              >
                <span className="font-display text-[1.45rem] leading-snug text-balance transition-colors group-hover:text-[var(--accent)] sm:text-[1.7rem]">
                  {law.name}
                </span>
                <span className="flex items-baseline gap-2 text-sm text-muted sm:justify-end">
                  <span className="tabular-nums text-foreground">{law.articles.toLocaleString("es-MX")} artículos</span>
                  <ArrowUpRight className="size-4 self-center text-[var(--accent)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                </span>
                <span className="text-sm text-muted sm:col-span-2">Última reforma publicada el {longDate(law.reform)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16">
        <GetApp
          place="leyes"
          title="Llévalas en tu iPhone, sin señal"
          lead="La app LeyMX guarda las leyes en el teléfono y suma un asistente que responde tus preguntas citando el artículo."
        />
      </section>

      <p className="mt-12 max-w-3xl text-sm leading-relaxed text-muted">
        Los textos se tomaron el {longDate(fetched)} de las Leyes Federales Vigentes que publica la Cámara de Diputados, y se
        copian tal cual: aquí solo se separan por artículo. No se incluyen los artículos transitorios ni los decretos de
        reforma, que están en el documento oficial de cada ley. El texto oficial es el del Diario Oficial de la Federación.
        LeyMX es una herramienta de consulta y no constituye asesoría jurídica.
      </p>
    </div>
  );
}
