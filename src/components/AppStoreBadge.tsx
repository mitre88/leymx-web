import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { storeLink } from "@/lib/appStore";
import { StoreLink } from "./StoreLink";

const width: Record<Locale, number> = { en: 119.66407, es: 119.66407, fr: 126.50751 };

/** Apple's own badge, in the language of the page, linked to the listing. */
export async function AppStoreBadge({ place, height = 52 }: { place: string; height?: number }) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("badge");

  return (
    <StoreLink
      href={storeLink(locale)}
      place={place}
      label={t("alt")}
      className="inline-block rounded-[10px] transition-transform duration-200 ease-out hover:-translate-y-0.5"
    >
      <Image
        src={`/app/badge-${locale}.svg`}
        alt={t("alt")}
        width={Math.round((width[locale] / 40) * height)}
        height={height}
        unoptimized
      />
    </StoreLink>
  );
}
