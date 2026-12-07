/**
 * @file src/components/features/grade/ats-view.tsx
 * @desc What an applicant tracking system fills in from a resume, and for an uploaded PDF the text
 *       in the order it is read.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useState } from "react";
import { Alert, Button, HINT } from "@/components/ui";
import { useT } from "@/i18n/client";
import { atsFields, naiveOrder, type ReadLine, readingOrder } from "@/lib/parse/ats-view";
import type { Resume } from "@/lib/resume/types";
import { cx } from "@/lib/utils/cx";
import { keyed } from "@/lib/utils/keys";

/**
 * Renders the fields a tracking system would extract, the blanks it would be left with, and the
 * PDF's reading order.
 * @param props - the resume and the uploaded original, if kept
 */
export const AtsView = ({ resume, original }: { resume: Resume; original?: Blob }) => {
  const [read, setRead] = useState<{ lines: ReadLine[]; naive: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [naive, setNaive] = useState(false);
  const t = useT("grade", "ats");
  const tg = useT("grade");
  const groups = atsFields(resume);
  const title = (g: (typeof groups)[number]) => g.name ?? t(`groups.${g.kind}`);
  const blanks = groups.flatMap((g) =>
    g.fields
      .filter((f) => !f.value && f.id !== "phone")
      .map((f) => t("blankItem", { group: title(g), field: t.dynamic(`fields.${f.id}`) })),
  );

  const readPdf = async () => {
    if (!original) return;
    setBusy(true);
    setError("");
    try {
      const { extractPdf } = await import("@/lib/pdf/extract");
      const doc = await extractPdf(await original.arrayBuffer());
      setRead({ lines: readingOrder(doc, resume), naive: naiveOrder(doc) });
    } catch (e) {
      setError(t("readError", { error: e instanceof Error ? e.message : String(e) }));
    } finally {
      setBusy(false);
    }
  };

  const dropped = read?.lines.filter((l) => !l.kept).length ?? 0;
  return (
    <div className="space-y-g4">
      <p className={HINT}>{t("about")}</p>
      {blanks.length > 0 && (
        <p className="text-sm">
          <span className="text-warn">{t("blank", { n: blanks.length })}</span>{" "}
          <span className="text-muted">{blanks.join(", ")}</span>
        </p>
      )}
      <details>
        <summary className="disclosure flex min-h-10 items-center sm:min-h-0">
          {t("form", { n: groups.length })}
        </summary>
        <div className="mt-g3 space-y-g4">
          {keyed(groups, (g) => `${g.kind}:${g.name ?? ""}`).map(({ key, item: g }) => (
            <div key={key}>
              <h3 className="font-semibold text-xs">{title(g)}</h3>
              <dl className="mt-g1 border-line border-t text-sm">
                {g.fields.map((f) => (
                  <div
                    key={f.id}
                    className="grid grid-cols-[14ch_minmax(0,1fr)] gap-x-g3 border-line border-b py-g1"
                  >
                    <dt className="text-muted">{t.dynamic(`fields.${f.id}`)}</dt>
                    <dd
                      className={cx(
                        "whitespace-pre-line break-words",
                        !f.value && "text-muted italic",
                      )}
                    >
                      {f.value ? tg.msg(f.value) : t("empty")}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </details>
      {original && !read && (
        <Button busy={busy} onClick={() => void readPdf()}>
          {t("showText")}
        </Button>
      )}
      <Alert>{error}</Alert>
      {read && (
        <div>
          <fieldset
            aria-label={t("order")}
            className="flex min-w-0 flex-wrap items-center gap-g1 text-xs"
          >
            {[false, true].map((n) => (
              <button
                key={String(n)}
                type="button"
                aria-pressed={naive === n}
                onClick={() => setNaive(n)}
                className={cx(
                  "min-h-10 cursor-pointer border px-g3 sm:min-h-7",
                  naive === n
                    ? "border-fg bg-fg text-bg"
                    : "border-line text-muted hover:border-fg hover:text-fg",
                )}
              >
                {n ? t("straight") : t("columns")}
              </button>
            ))}
          </fieldset>
          <p className={cx(HINT, "mt-g2")}>
            {naive ? t("naiveNote") : dropped ? t("dropped", { n: dropped }) : t("allKept")}
          </p>
          <pre className="mt-g2 max-h-96 overflow-auto whitespace-pre-wrap border border-line p-g2 text-xs leading-normal">
            {naive
              ? read.naive.join("\n")
              : keyed(read.lines, (l) => `${l.page}:${l.text}`).map(({ key, item: l }) => (
                  <span key={key} className={cx("block", !l.kept && "text-bad line-through")}>
                    {l.text}
                    {!l.kept && <span className="sr-only">{t("droppedMark")}</span>}
                  </span>
                ))}
          </pre>
        </div>
      )}
    </div>
  );
};
