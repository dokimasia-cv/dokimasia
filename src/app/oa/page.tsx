import type { Metadata } from "next";
import { BriefList } from "@/components/oa/brief-list";
import { Panel } from "@/components/panel";
import { pageMeta, ROUTES } from "@/lib/seo";

export const metadata: Metadata = pageMeta(ROUTES.oa);

const RULES = [
  {
    name: "you decide",
    text: "Every step asks for your answer first. Nothing is revealed until you have written one.",
  },
  {
    name: "it reveals",
    text: "What the brief leaves open, a scope to compare with yours, and the trade-offs of every option.",
  },
  {
    name: "no solutions",
    text: "It never writes the code or picks the answer. No option is marked correct.",
  },
  { name: "practice only", text: "Do not use it for help during a real assessment." },
  { name: "private", text: "Everything you write stays in this browser." },
];

const STEPS = [
  { name: "brief", text: "Read it twice." },
  { name: "clarify", text: "List what it leaves open, then compare with our list." },
  { name: "scope", text: "Sort every feature into must, should or cut against the clock." },
  { name: "decisions", text: "Pick an option, justify it, then see what each one costs." },
  { name: "build", text: "On your own, in your editor, with a timer and a plan." },
  { name: "review", text: "A weighted checklist, the common traps, a repo check." },
  { name: "explain", text: "The questions you get when asked to walk through your code." },
];

export default function OaPage() {
  // Beside the intro on wide screens, after the briefs on narrow ones.
  const steps = (
    <Panel title="a session, step by step">
      <ol className="space-y-g2">
        {STEPS.map((s, i) => (
          <li key={s.name} className="grid grid-cols-[2ch_minmax(0,1fr)] gap-x-g3">
            <span className="text-muted tabular-nums" aria-hidden="true">
              {i + 1}
            </span>
            <span>
              {s.name}
              <span className="block text-muted text-xs">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </Panel>
  );
  return (
    <main className="mx-auto max-w-6xl px-g4 pt-g5 pb-g5 sm:pt-g5">
      <div className="grid gap-x-g7 gap-y-g5 py-g4 sm:py-g6 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
        <div>
          <h1 className="max-w-[24ch] font-semibold text-xl tracking-tight sm:text-2xl">
            Practice for take-home assessments.
          </h1>
          <p className="mt-g4 max-w-prose text-muted leading-relaxed">
            Pick a brief, or paste your own. You commit to your decisions in writing and justify
            them. Then the app shows the trade-offs and the questions an interviewer would ask next.
          </p>
          <dl className="mt-g5 max-w-prose border-line border-t">
            {RULES.map((r) => (
              <div
                key={r.name}
                className="grid gap-x-g4 border-line border-b py-g3 sm:grid-cols-[14ch_minmax(0,1fr)]"
              >
                <dt>{r.name}</dt>
                <dd className="text-muted">{r.text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="hidden self-start lg:block">{steps}</div>
      </div>
      <BriefList />
      <div className="mt-g5 lg:hidden">{steps}</div>
    </main>
  );
}
