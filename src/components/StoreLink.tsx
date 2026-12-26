"use client";

import { track } from "@vercel/analytics";
import type { ReactNode } from "react";

/** A link to the App Store listing that records where on the site it was pressed. */
export function StoreLink({
  href,
  place,
  className,
  children,
  label,
}: {
  href: string;
  place: string;
  className?: string;
  children: ReactNode;
  label?: string;
}) {
  return (
    <a
      href={href}
      className={className}
      aria-label={label}
      rel="noopener"
      onClick={() => track("store_click", { place })}
    >
      {children}
    </a>
  );
}
