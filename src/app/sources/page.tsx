import Link from "next/link";
import { GROUPS } from "@/components/rules";
import { cite, STUDIES, type Study } from "@/data/studies";
import { RULES } from "@/lib/grade";
import type { RuleGroup } from "@/lib/grade/rules";

export const metadata = { title: "Sources · Dokimasia", description: "The peer-reviewed studies behind Dokimasia's grading weights." };

const groupOf = new Map(RULES.map((r) => [r.meta.id, r.meta.group]));
const titleOf = new Map(RULES.map((r) => [r.meta.id, r.meta.title]));

// File each study under the topic of the first rule it backs.
function byGroup(): [RuleGroup, string, Study[]][] {
  return GROUPS.map(([g, label]) => [g, label, STUDIES.filter((s) => groupOf.get(s.rules[0]) === g).sort((a, b) => b.year - a.year)] as [RuleGroup, string, Study[]]).filter(([, , list]) => list.length);
}

export default function Sources() {
  const groups = byGroup();
  return (
    <>
      <h1 className="text-xl font-semibold tracking-tight">Sources</h1>
      <p className="mt-3 leading-relaxed">
        {STUDIES.length} peer-reviewed studies set the weights of the grading rules. Each DOI was checked. Most studies looked at entry-level
        clerical, sales or graduate jobs, not software roles, so every entry says who was studied.
      </p>
      <nav aria-label="Topics" className="mt-6 flex flex-wrap gap-2 text-xs">
        {groups.map(([g, label, list]) => (
          <a key={g} href={`#${g}`} className="border border-line px-2 py-1 hover:text-fg">
            {label} <span className="tabular-nums text-muted">{list.length}</span>
          </a>
        ))}
      </nav>
      {groups.map(([g, label, list]) => (
        <section key={g} id={g} className="mt-10 scroll-mt-6">
          <h2 className="border-t border-line pt-4 text-base font-semibold">{label}</h2>
          <ol className="mt-4 divide-y divide-line">
            {list.map((s) => (
              <li key={s.id} id={s.id} className="scroll-mt-6 py-5 first:pt-0 target:bg-surface">
                <a href={`https://doi.org/${s.doi}`} target="_blank" rel="noreferrer" className="font-medium leading-snug underline-offset-2 hover:underline">
                  {s.title}
                </a>
                <p className="mt-1 text-xs text-muted">
                  {cite(s)} · <i>{s.venue}</i>
                </p>
                <p className="mt-2 text-sm leading-relaxed">{s.finding}</p>
                <p className="mt-2 text-xs text-muted">Studied: {s.population}</p>
                <ul className="mt-2 flex flex-wrap gap-1.5 text-xs" aria-label="Rules it backs">
                  {s.rules.map((r) => (
                    <li key={r} className="border border-line px-1.5 py-0.5">{titleOf.get(r) ?? r}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      ))}
      <p className="mt-12 text-xs text-muted">
        Rules with no study here rest on practitioner guides or parser behaviour; the <Link href="/" className="underline">grading panel</Link> names their source.
      </p>
    </>
  );
}
