import type { GradeResult } from "@/lib/grade";

const ROWS = [
  { key: "ats", label: "ats", hint: "parseability" },
  { key: "professionalism", label: "pro", hint: "professionalism" },
  { key: "personality", label: "personality", hint: "who you are" },
  { key: "hirability", label: "hirability", hint: "phone-screen odds" },
  { key: "larp", label: "larp", hint: "lower is better" },
  { key: "match", label: "match", hint: "fit for the job" },
] as const;

function tone(key: string, score: number): string {
  const good = key === "larp" ? score <= 20 : score >= 75;
  const bad = key === "larp" ? score >= 45 : score < 50;
  return good ? "text-good" : bad ? "text-bad" : "text-fg";
}

export function Scores({ result }: { result: GradeResult }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-6">
      {ROWS.map(({ key, label, hint }) => {
        const s = result[key];
        if (key === "match" && !s) return null;
        return (
          <div key={key}>
            <dt className="text-muted">{label}</dt>
            <dd className={`text-2xl tabular-nums ${s ? tone(key, s.score) : "text-muted"}`}>{s ? s.score : "n/a"}</dd>
            <dd className="text-xs text-muted">{s ? hint : "pdf only"}</dd>
          </div>
        );
      })}
    </dl>
  );
}
