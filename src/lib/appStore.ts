import type { Locale } from "@/i18n/routing";

/** LeyMX on the App Store. The price is left to the listing. */
export const appId = "6786532390";

/**
 * Apple campaign link: `?pt=<provider token>&ct=<campaign>&mt=8`.
 * One campaign for the whole site, because Apple hides any figure under 5; the place of the click
 * travels in the analytics event instead. The provider token is made once in App Store Connect
 * (Analytics → Campaigns) and cannot be invented: while it is empty the link carries no campaign.
 * After a change, run `python3 scripts/qr.py`.
 */
export const providerToken = "127989938"; // the account's provider number in App Store Connect (campaign links)
export const campaign = "leymxweb";

const storefront: Record<Locale, string> = { en: "us", es: "mx", fr: "fr" };

export function storeLink(locale: Locale): string {
  const base = `https://apps.apple.com/${storefront[locale]}/app/id${appId}`;
  return providerToken ? `${base}?pt=${providerToken}&ct=${campaign}&mt=8` : base;
}
