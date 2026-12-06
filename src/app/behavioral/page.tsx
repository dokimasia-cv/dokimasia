import type { Metadata } from "next";
import { Behavioral } from "@/components/behavioral/practice";
import { Panel } from "@/components/panel";
import { SOURCES } from "@/lib/behavioral/questions";
import { pageMeta, ROUTES } from "@/lib/seo";

export const metadata: Metadata = pageMeta(ROUTES.behavioral);

const CHECKS = [
  {
    name: "length",
    text: "Two to three minutes spoken, at 140 words a minute. Past that the interviewer can't dig in.",
  },
  {
    name: "I, not we",
    text: 'Interviewers probe for what you did yourself. Mostly "we" hides it.',
  },
  { name: "a result", text: "A number near the end: time, errors, users, money, a date you hit." },
  {
    name: "a real time",
    text: '"I would usually" answers a different question. They want one thing that happened.',
  },
  { name: "learning", text: "Failure and feedback questions ask what you do differently now." },
  { name: "scope", text: "Meta judges level by reach: yourself, a whole team, or several teams." },
];

export default function BehavioralPage() {
  return (
    <main className="mx-auto max-w-6xl px-g4 pt-g5 pb-g5 sm:pt-g5">
      <div className="py-g4 sm:py-g5">
        <h1 className="max-w-[28ch] font-semibold text-xl tracking-tight sm:text-2xl">
          Practice for behavioral interviews.
        </h1>
        <p className="mt-g4 max-w-prose text-muted leading-relaxed">
          &ldquo;Tell me about a time&hellip;&rdquo; questions as software companies ask them. Build
          a few stories from your resume once, answer out loud against a timer, then type it and
          check it. After the check you get the follow-ups an interviewer would ask. Practice with
          feedback raises scores in structured interviews. Nothing leaves your browser.
        </p>
      </div>
      <Behavioral />
      <div className="mt-g6 grid gap-g5 lg:grid-cols-2">
        <Panel title="what the check looks at">
          <dl className="border-line border-t">
            {CHECKS.map((c) => (
              <div
                key={c.name}
                className="grid gap-x-g4 border-line border-b py-g2 sm:grid-cols-[11ch_minmax(0,1fr)]"
              >
                <dt>{c.name}</dt>
                <dd className="text-muted">{c.text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-g3 max-w-prose text-muted text-xs">
            Hedging and blame are flagged without points: no study sets a cut-off. The check reads
            words, not meaning, so a good score is a floor, not a pass.
          </p>
        </Panel>
        <Panel title="sources" aside={SOURCES.length}>
          <ul className="space-y-g3 text-sm">
            {SOURCES.map((s) => (
              <li key={s.id}>
                <a
                  className="underline underline-offset-2"
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {s.title}
                </a>
                <span className="text-muted">
                  {" "}
                  · {s.by}
                  {s.year ? `, ${s.year}` : ""}
                </span>
                <span className="block text-muted text-xs">{s.used}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </main>
  );
}
