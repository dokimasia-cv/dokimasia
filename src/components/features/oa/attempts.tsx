/**
 * @file src/components/features/oa/attempts.tsx
 * @desc Saved take-home attempts: their status in words and a list to open or delete them.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { type ReactNode, useRef, useState } from "react";
import { rate } from "@/components/features/grade/rate";
import { Badge, Button, Confirm, Empty } from "@/components/ui";
import { useT } from "@/i18n/client";
import { usePageLocale } from "@/i18n/navigation";
import { STAGES } from "@/lib/oa/attempt";
import type { Attempt } from "@/lib/oa/types";

/**
 * Format when an attempt was started.
 * @param a - the attempt
 * @param locale - the page locale
 * @returns the date and time as text
 */
const attemptDate = (a: Attempt, locale: string) =>
  new Date(a.createdAt).toLocaleString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
/**
 * Tell whether any rubric item has been ticked.
 * @param a - the attempt
 * @returns true once the review has begun
 */
const hasReview = (a: Attempt) => Object.values(a.rubric).some(Boolean);

/**
 * Renders where an attempt stands, in words: "step 3 of 7: scope", and a readiness score once the
 * review has begun.
 * @param props - the attempt
 */
export const AttemptStatus = ({ a }: { a: Attempt }) => {
  const t = useT("oa", "attempts");
  const to = useT("oa");
  const tc = useT("common");
  const stage = Math.min(a.stage, STAGES.length - 1);
  return (
    <>
      <span className="text-muted">
        {t("stage", {
          step: stage + 1,
          total: STAGES.length,
          name: to(`stageNames.${STAGES[stage]}`),
        })}
      </span>
      {hasReview(a) ? (
        <span className="flex items-center gap-g2">
          <span className="text-muted">{t("readiness")}</span>{" "}
          <span className="tabular-nums">{a.readiness}</span>
          <Badge tone={rate("readiness", a.readiness).tone}>
            {tc(`rating.${rate("readiness", a.readiness).word}`)}
          </Badge>
        </span>
      ) : (
        <span className="text-muted">{t("notReviewedYet")}</span>
      )}
    </>
  );
};

/**
 * Renders saved attempts, newest first. `open` draws the control that opens one, and deleting asks
 * first.
 * @param props - the attempts, the current id, title and open functions, the delete handler and the
 *   empty text
 */
export const AttemptList = ({
  items,
  currentId,
  title,
  open,
  onDelete,
  empty,
}: {
  items: Attempt[];
  currentId?: string;
  title?: (a: Attempt) => string;
  open: (a: Attempt, label: string) => ReactNode;
  onDelete: (a: Attempt) => void;
  empty?: string;
}) => {
  const t = useT("oa", "attempts");
  const locale = usePageLocale();
  const [confirm, setConfirm] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  if (!items.length) return <Empty>{empty ?? t("none")}</Empty>;
  return (
    <ul ref={list} tabIndex={-1} className="divide-y divide-line outline-none">
      {items.map((a) => {
        const date = attemptDate(a, locale);
        const name = title ? `${title(a)}, ${date}` : date;
        return (
          <li key={a.id} className="py-g2 first:pt-0 last:pb-0">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-g4">
              <div className="min-w-0">
                <p className="break-words">
                  {title && <span className="mr-[1ch]">{title(a)}</span>}
                  <span className="whitespace-nowrap text-muted tabular-nums">{date}</span>
                </p>
                <p className="flex flex-wrap items-center gap-x-g4 gap-y-g1 text-xs">
                  <AttemptStatus a={a} />
                </p>
              </div>
              <div className="flex items-center gap-g1">
                {a.id === currentId ? (
                  <Badge>{t("openNow")}</Badge>
                ) : (
                  open(a, t("openLabel", { name }))
                )}
                <Button
                  variant="ghost"
                  data-delete={a.id}
                  aria-expanded={confirm === a.id}
                  aria-label={t("deleteLabel", { name })}
                  onClick={() => setConfirm(a.id)}
                >
                  {t("delete")}
                </Button>
              </div>
            </div>
            {confirm === a.id && (
              <div className="mt-g2">
                <Confirm
                  label={t("confirm")}
                  action={t("delete")}
                  onConfirm={() => {
                    setConfirm(null);
                    onDelete(a);
                    list.current?.focus();
                  }}
                  onCancel={() => {
                    setConfirm(null);
                    list.current?.querySelector<HTMLElement>(`[data-delete="${a.id}"]`)?.focus();
                  }}
                >
                  {t("deleteTheAttemptFrom", { date: date })}
                </Confirm>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
};
