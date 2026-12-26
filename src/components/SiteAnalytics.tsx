"use client";

import { Analytics } from "@vercel/analytics/next";

/** Page views and store clicks, counted without cookies. The query string of an address is never sent. */
export function SiteAnalytics() {
  return <Analytics beforeSend={(event) => ({ ...event, url: event.url.split("?")[0] })} />;
}
