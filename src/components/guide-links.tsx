import { GUIDES, guideUrl } from "@/data/guides";
import type { RuleGroup } from "@/lib/grade/rules";

// "Further reading" for a rule group: JSON Resume's guides on the same topic.
export function GuideLinks({ group, className }: { group: RuleGroup; className?: string }) {
  const guides = GUIDES[group];
  if (!guides?.length) return null;
  return (
    <p className={className ?? "mt-g2 text-muted text-xs"}>
      JSON Resume guides:{" "}
      {guides.map((g, i) => (
        <span key={g.slug}>
          {i > 0 && ", "}
          <a
            href={guideUrl(g)}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2"
          >
            {g.title}
          </a>
        </span>
      ))}
    </p>
  );
}
