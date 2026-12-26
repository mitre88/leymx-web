# LeyMX — product website

The marketing site for **LeyMX**, an iPhone app that puts Mexican federal law in your
pocket: full-text search across 8 federal laws (7,878 articles), a serif reader built for
long statutes, and an on-device assistant that answers questions and cites the article —
all working fully offline.

This repository contains the public website: the landing page plus the Privacy Policy,
Support, and Terms of Use pages, in English, Spanish, and French, with light and dark themes.

## Free laws on the web

`/es/leyes` gives away four complete laws (the ones the app marks as free): the Constitution, the Federal Civil
Code, the Federal Penal Code and the Federal Labour Law. One page per article, an index per law, and a search
that runs in the browser. Every page offers the app (official badge and QR code). The pages are Spanish only;
`/leyes` and `/fr/leyes` redirect there.

```bash
npm run laws     # re-read the official Word files and rebuild src/data/laws, public/indice and the QR codes
npm run check    # types + checks of the law data and the store link
npm run check:build   # builds and confirms that every article became a static page
```

- `scripts/ingest.py` reads the Word files of the Cámara de Diputados (`LeyesBiblio/doc/<CODE>.doc`, macOS
  `textutil`), cuts them into articles and stops the build when the cut looks wrong. The text is copied as
  published. Run it after a reform; the date of the last one is shown on every page.
- `src/lib/appStore.ts` holds the App Store link. Its `providerToken` (App Store Connect → Analytics →
  Campaigns) turns the link into a campaign link; run `python3 scripts/qr.py` after changing it.
- Clicks on the badge are recorded as the `store_click` event of Vercel Web Analytics, with the place.

## Stack

- **Next.js 16** (App Router, TypeScript)
- **Tailwind CSS 4**
- **next-intl** for localization (en · es · fr)
- **next-themes** for light/dark
- **Framer Motion** for motion
- Deployed on **Vercel**

## Design language — "ink & brass"

A deep ink/navy ground with a warm brass accent. Refined, judicial, and trustworthy, using
an editorial serif (Fraunces) for display type and San Francisco for the interface — the same
restraint as the app itself.

## Development

```bash
npm install
npm run dev      # http://localhost:3000
```

```bash
npm run build    # production build
npm run start    # serve the production build
```

## Structure

```
src/
├─ app/[locale]/        landing, privacy, support, terms
├─ components/          UI (header, footer, device frame, Teco mascot, …)
├─ i18n/                locale routing + request config
└─ messages/            en.json · es.json · fr.json
```

The app's legal library is sourced from public-domain Mexican federal law texts published by
the Cámara de Diputados.
