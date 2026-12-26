import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { articlePath, articlesOf, laws } from "@/lib/laws";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://leymx.vercel.app";

const PATHS = ["", "/privacy", "/support", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  for (const path of PATHS) {
    const languages = Object.fromEntries(
      routing.locales.map((l) => [
        l,
        `${SITE_URL}${l === routing.defaultLocale ? "" : `/${l}`}${path}`,
      ])
    );

    entries.push({
      url: `${SITE_URL}${path || "/"}`,
      lastModified: new Date(),
      changeFrequency: path === "" ? "weekly" : "monthly",
      priority: path === "" ? 1 : 0.6,
      alternates: { languages },
    });
  }

  // The law pages, in Spanish only: the index, each law and each article.
  entries.push({ url: `${SITE_URL}/es/leyes`, changeFrequency: "monthly", priority: 0.9 });
  for (const law of laws) {
    const lastModified = new Date(`${law.reform}T00:00:00Z`);
    entries.push({ url: `${SITE_URL}/es/leyes/${law.slug}`, lastModified, changeFrequency: "monthly", priority: 0.8 });
    for (const article of articlesOf(law.slug)) {
      entries.push({ url: `${SITE_URL}/es${articlePath(law.slug, article.slug)}`, lastModified, changeFrequency: "yearly", priority: 0.5 });
    }
  }

  return entries;
}
