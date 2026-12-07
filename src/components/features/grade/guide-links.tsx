/**
 * @file src/components/features/grade/guide-links.tsx
 * @desc Links to JSON Resume's guides for a rule group.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { LINK_QUIET } from "@/components/ui";
import { GUIDES, guideUrl } from "@/data/guides";
import { useT } from "@/i18n/client";
import type { RuleGroup } from "@/lib/grade/rules";

/**
 * Renders "further reading" for a rule group: JSON Resume's guides on the same topic.
 * @param props - the rule group and a class name
 */
export const GuideLinks = ({ group, className }: { group: RuleGroup; className?: string }) => {
  const t = useT("grade");
  const guides = GUIDES[group];
  if (!guides?.length) return null;
  return (
    <p className={className ?? "mt-g2 text-muted text-xs"}>
      {t("guides")}{" "}
      {guides.map((g, i) => (
        <span key={g.slug}>
          {i > 0 && ", "}
          <a href={guideUrl(g)} target="_blank" rel="noopener noreferrer" className={LINK_QUIET}>
            {g.title}
          </a>
        </span>
      ))}
    </p>
  );
};
