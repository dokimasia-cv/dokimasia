/**
 * @file src/components/layout/language-menu.tsx
 * @desc The footer's language menu: an icon button that opens the list of built locales and
 *       links to the same page in each.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import NextLink from "next/link";
import { useState } from "react";
import { Icon } from "@/components/ui";
import { usePageLocale } from "@/i18n/navigation";
import { LOCALE_NAMES, routing } from "@/i18n/routing";
import { usePathname } from "@/i18n/use-pathname";

/**
 * Language picker. A native details element, so it opens without script and closes on a
 * second click.
 * @param props.label - the button's accessible name, from the server
 */
export const LanguageMenu = ({ label }: { label: string }) => {
  const locale = usePageLocale();
  const path = usePathname();
  // Opens toward the side with room: a wrapped footer row can leave the button at the left edge.
  const [left, setLeft] = useState(false);
  return (
    <details
      className="relative"
      onToggle={(e) => setLeft(e.currentTarget.getBoundingClientRect().left < 160)}
    >
      <summary
        className="inline-flex min-h-10 min-w-10 cursor-pointer list-none items-center justify-center gap-g1 px-g2 hover:text-fg sm:min-h-8 sm:min-w-0 [&::-webkit-details-marker]:hidden"
        aria-label={label}
        title={label}
      >
        <Icon name="language" />
        {/* Icon only on phones, where the footer row is full. */}
        <span className="hidden sm:inline">{LOCALE_NAMES[locale] ?? locale}</span>
      </summary>
      <ul
        className={`absolute ${left ? "left-0" : "right-0"} bottom-full z-10 mb-g1 min-w-32 border border-line bg-bg py-g1 shadow-sm`}
      >
        {routing.locales.map((l) => (
          <li key={l}>
            <NextLink
              href={`/${l}${path}`}
              hrefLang={l}
              lang={l}
              aria-current={l === locale ? "true" : undefined}
              className="block px-g3 py-g1 hover:text-fg aria-[current]:font-medium aria-[current]:text-fg"
            >
              {LOCALE_NAMES[l] ?? l}
            </NextLink>
          </li>
        ))}
      </ul>
    </details>
  );
};
