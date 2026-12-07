/**
 * @file src/components/features/oa/stages-scope.tsx
 * @desc The scope step: sort each feature into must, should or cut against the time budget, then
 *       compare the split with ours.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { Badge, Button, HINT, Input, Meter, Panel, Segmented } from "@/components/ui";
import { useRevealFocus } from "@/hooks/use-reveal-focus";
import { useT } from "@/i18n/client";
import { CUSTOM_ID } from "@/lib/oa/custom";
import { scopeDiff, scopeTotals } from "@/lib/oa/score";
import { type Attempt, type Brief, type ScopeChoice, TIERS } from "@/lib/oa/types";
import { cx } from "@/lib/utils/cx";
import { plural } from "@/lib/utils/text";
import { Locked, REGION, RevealedMark, type StageProps, useHours } from "./parts";

type Totals = ReturnType<typeof scopeTotals>;
type Feature = Brief["scope"][number];
type FeaturePatch = { feature?: string; hours?: number };

/**
 * Renders the must hours against the budget, with a badge for whether they fit.
 * @param props.totals - the scope totals
 */
const BudgetLine = ({ totals }: { totals: Totals }) => {
  const t = useT("oa", "scope");
  const hours = useHours();
  return (
    <>
      <span className="text-sm">
        {t("mustOf", { must: +totals.must.toFixed(2), budget: hours(totals.budget) })}
      </span>
      <Badge tone={totals.over ? "bad" : "good"}>
        {totals.over ? t("overBy", { hours: hours(totals.over) }) : t("fits")}
      </Badge>
    </>
  );
};

/**
 * Renders a meter of the must hours filling the budget.
 * @param props.totals - the scope totals
 * @param props.className - classes for placement
 */
const BudgetMeter = ({ totals, className }: { totals: Totals; className: string }) => {
  const t = useT("oa", "scope");
  return (
    <Meter
      className={className}
      value={Math.min(totals.must, totals.budget)}
      max={totals.budget || 1}
      tone={totals.over ? "bad" : "good"}
      label={t("mustHoursAgainstThe")}
    />
  );
};

/**
 * Renders one feature row: its name and estimate (editable on a pasted brief), the tier picker,
 * the reason, and our tier once revealed.
 * @param props - the feature, its position, the user's choice and the change handlers
 */
const ScopeRow = ({
  item: s,
  index,
  choice,
  custom,
  revealed,
  onChoice,
  onFeature,
  onRemove,
}: {
  item: Feature;
  index: number;
  choice?: ScopeChoice;
  custom: boolean;
  revealed: boolean;
  onChoice: (patch: Partial<ScopeChoice>) => void;
  onFeature: (patch: FeaturePatch) => void;
  onRemove: () => void;
}) => {
  const t = useT("oa", "scope");
  const to = useT("oa");
  const hours = useHours();
  const same = choice?.tier === s.tier;
  const name = s.feature || t("feature", { n: index + 1 });
  const needsWhy = choice?.tier === "cut" && !choice.why.trim();
  return (
    <li className="space-y-g2 py-g4">
      <div className="grid items-center gap-x-g4 gap-y-g2 sm:grid-cols-[minmax(0,1fr)_15rem]">
        {custom ? (
          <div className="flex items-center gap-g2">
            <Input
              aria-label={t("featureLabel", { n: index + 1 })}
              placeholder={t("featureTheBriefAsks")}
              value={s.feature}
              onChange={(e) => onFeature({ feature: e.target.value })}
            />
            <label className="flex shrink-0 items-center gap-g1">
              <Input
                aria-label={t("hoursFor", { name })}
                type="number"
                inputMode="decimal"
                min={0}
                step={0.25}
                className="w-16! tabular-nums"
                value={s.hours}
                onChange={(e) => onFeature({ hours: Math.max(0, Number(e.target.value) || 0) })}
              />
              <span className="text-muted">h</span>
            </label>
          </div>
        ) : (
          <p className="min-w-0 break-words">
            {s.feature}{" "}
            <span className="whitespace-nowrap text-muted tabular-nums">~{hours(s.hours)}</span>
          </p>
        )}
        <Segmented
          name={`tier-${s.id}`}
          legend={t("tierFor", { name })}
          options={TIERS}
          label={(o) => to(`tiers.${o}`)}
          value={choice?.tier}
          onChange={(tier) => onChoice({ tier })}
        />
      </div>
      <div className="flex gap-g2">
        <Input
          aria-label={t("whyFor", { name })}
          aria-required={choice?.tier === "cut"}
          aria-invalid={needsWhy || undefined}
          className={cx(needsWhy && "border-warn!")}
          placeholder={choice?.tier === "cut" ? t("whyCutItRequired") : t("oneLineWhy")}
          value={choice?.why ?? ""}
          onChange={(e) => onChoice({ why: e.target.value })}
        />
        {custom && (
          <Button
            variant="ghost"
            className="shrink-0"
            aria-label={t("remove", { name })}
            onClick={onRemove}
          >
            <span aria-hidden="true">✕</span>
          </Button>
        )}
      </div>
      {revealed && (
        <p className="grid grid-cols-[9ch_minmax(0,1fr)] gap-x-g3 pt-g1">
          <span>
            <Badge tone={same ? "good" : "warn"}>{same ? t("same") : t("differs")}</Badge>
          </span>
          <span className="max-w-prose">
            {t("ourTake")} <span className="font-semibold">{s.tier}</span>
            <span className="mt-0.5 block border-edge border-l pl-g2 text-muted text-xs">
              {s.why}
            </span>
          </span>
        </p>
      )}
    </li>
  );
};

/**
 * Renders our take: locked with a reveal button until every feature is sorted and every cut has a
 * reason, then the rows where the user's split differs, largest effort first.
 * @param props - the brief, the attempt, the totals, what still blocks the reveal and the reveal
 *   handler
 */
const ScopeTake = ({
  brief,
  attempt,
  totals,
  unsorted,
  cutsNoWhy,
  onReveal,
}: {
  brief: Brief;
  attempt: Attempt;
  totals: Totals;
  unsorted: number;
  cutsNoWhy: number;
  onReveal: () => void;
}) => {
  const t = useT("oa", "scope");
  const hours = useHours();
  const revealed = attempt.scopeRevealed;
  const region = useRevealFocus<HTMLDivElement>(revealed);
  const ready = brief.scope.length > 0 && unsorted === 0 && cutsNoWhy === 0;
  if (!revealed)
    return (
      <Panel title={t("ourTake2")}>
        <Locked>{t("ourTierAndReason", { scope: brief.scope.length })}</Locked>
        <div className="mt-g3 flex flex-wrap items-center gap-x-g4 gap-y-g2">
          <Button variant="primary" disabled={!ready} onClick={onReveal}>
            {t("revealOurTake")}
          </Button>
          <p className="text-muted text-xs" aria-live="polite">
            {ready
              ? t("readyToReveal")
              : unsorted
                ? t("leftToSort", { n: unsorted })
                : t("needWhy", { n: cutsNoWhy })}
          </p>
        </div>
      </Panel>
    );
  const diff = scopeDiff(brief.scope, attempt.scope);
  return (
    <Panel title={t("ourTake2")}>
      <div ref={region} tabIndex={-1} className={REGION}>
        <RevealedMark>{t("eachRowNowShows")}</RevealedMark>
        {diff.length ? (
          <>
            <p className="mt-g3 max-w-prose">
              {t("diffOfScopeDiffer", { diff: diff.length, scope: brief.scope.length })}
            </p>
            <ul className="mt-g4 space-y-g3 border-line border-t pt-g3 text-xs">
              {diff.map((d) => (
                <li key={d.item.id}>
                  <span className="text-muted">
                    {t("you")} <span className="font-semibold text-fg">{d.yours}</span> {t("ours")}{" "}
                    <span className="font-semibold text-fg">{d.ours}</span>
                  </span>
                  <span className="block max-w-prose break-words">
                    {d.item.feature}{" "}
                    <span className="whitespace-nowrap text-muted tabular-nums">
                      ~{hours(d.item.hours)}
                    </span>
                  </span>
                  {attempt.scope[d.item.id]?.why.trim() && (
                    <span className="mt-0.5 block break-words border-edge border-l pl-g2 text-muted">
                      {t("youWhy", { why: attempt.scope[d.item.id].why })}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-g3">{t("yourSplitMatchesOurs")}</p>
        )}
        {totals.over > 0 && (
          <p className="mt-g4 max-w-prose text-bad">
            {t("yourMustsAreHours", { hours: hours(totals.over) })}
          </p>
        )}
      </div>
    </Panel>
  );
};

/**
 * Renders the scope step: what to build against the clock, with a budget.
 * @param props - the brief, the attempt and the update function
 */
export const ScopeStage = ({ brief, attempt, update }: StageProps) => {
  const t = useT("oa", "scope");
  const hours = useHours();
  const isCustom = brief.id === CUSTOM_ID;
  const totals = scopeTotals(brief.scope, attempt.scope, brief.timeLimit);
  const setChoice = (id: string, patch: Partial<ScopeChoice>) =>
    update({
      scope: { ...attempt.scope, [id]: { ...(attempt.scope[id] ?? { why: "" }), ...patch } },
    });
  const setFeature = (id: string, patch: FeaturePatch) =>
    update({ customScope: attempt.customScope.map((f) => (f.id === id ? { ...f, ...patch } : f)) });
  const addFeature = () =>
    update({
      customScope: [...attempt.customScope, { id: crypto.randomUUID(), feature: "", hours: 1 }],
    });
  const removeFeature = (id: string) =>
    update({ customScope: attempt.customScope.filter((f) => f.id !== id) });
  const unsorted = brief.scope.filter((s) => !attempt.scope[s.id]?.tier).length;
  const cutsNoWhy = brief.scope.filter(
    (s) => attempt.scope[s.id]?.tier === "cut" && !attempt.scope[s.id]?.why.trim(),
  ).length;
  const revealed = attempt.scopeRevealed && !isCustom;

  return (
    <div className="grid gap-g5 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0 lg:pt-g3">
        <Panel title={t("scopeAgainstTheClock")} className="pb-0! sm:pb-0!">
          <div className="max-w-prose space-y-g2">
            {brief.scopeNote && <p>{brief.scopeNote}</p>}
            <p className="text-muted">
              {t("sortEveryFeatureInto")}
              {brief.timeLimit > 720 && t("theBudgetAssumesAbout")}
            </p>
          </div>

          {brief.scope.length > 0 ? (
            <ul className="mt-g4 divide-y divide-line border-line border-t">
              {brief.scope.map((s, i) => (
                <ScopeRow
                  key={s.id}
                  item={s}
                  index={i}
                  choice={attempt.scope[s.id]}
                  custom={isCustom}
                  revealed={revealed}
                  onChoice={(patch) => setChoice(s.id, patch)}
                  onFeature={(patch) => setFeature(s.id, patch)}
                  onRemove={() => removeFeature(s.id)}
                />
              ))}
            </ul>
          ) : (
            <p className="mt-g4 border-line border-t py-g4 text-muted">{t("noFeaturesYetAdd")}</p>
          )}

          {isCustom && (
            <div className="border-line border-t py-g4">
              <Button onClick={addFeature}>{t("addFeature")}</Button>
            </div>
          )}

          {/* Small screens: pinned to the bottom of the screen while the list is longer than it. Large ones use the side panel. */}
          <div
            className="sticky bottom-0 z-[5] -mx-g4 flex flex-wrap items-center gap-x-g4 gap-y-g1 border-edge border-t bg-bg px-g4 py-g2 text-xs tabular-nums sm:-mx-g4 sm:px-g4 lg:hidden"
            role="status"
            aria-label={t("scopeTotals")}
          >
            <BudgetLine totals={totals} />
            <BudgetMeter totals={totals} className="hidden w-28! sm:block" />
            <span className="hidden text-muted min-[420px]:inline">
              {t("shouldHours", { hours: hours(totals.should) })}
            </span>
            <span className="hidden text-muted min-[480px]:inline">
              {t("cutHours", { hours: hours(totals.cut) })}
            </span>
            {unsorted > 0 && (
              <span className="ml-auto text-muted">
                {t("unsortedToSort", { unsorted: unsorted })}
              </span>
            )}
          </div>
          <div className="hidden h-1 lg:block" />
        </Panel>
      </div>

      <div className="min-w-0 space-y-g5 lg:sticky lg:top-14 lg:max-h-[calc(100vh-4.5rem)] lg:self-start lg:overflow-y-auto lg:pt-g3">
        <Panel title={t("budget")} className="hidden lg:block">
          <div aria-live="polite">
            <p className="flex flex-wrap items-center justify-between gap-g2 tabular-nums">
              <BudgetLine totals={totals} />
            </p>
            <BudgetMeter totals={totals} className="mt-g2" />
            <dl className="mt-g4 grid grid-cols-[minmax(0,1fr)_auto] gap-x-g4 gap-y-g1 border-line border-t pt-g3 tabular-nums">
              <dt className="text-muted">{t("should")}</dt>
              <dd className="text-right">{hours(totals.should)}</dd>
              <dt className="text-muted">{t("cut")}</dt>
              <dd className="text-right">{hours(totals.cut)}</dd>
              <dt className="text-muted">{t("notSortedYet")}</dt>
              <dd className="text-right">{plural(unsorted, "feature")}</dd>
            </dl>
          </div>
        </Panel>

        {isCustom ? (
          <p className={HINT}>{t("listEveryFeatureThe")}</p>
        ) : (
          <ScopeTake
            brief={brief}
            attempt={attempt}
            totals={totals}
            unsorted={unsorted}
            cutsNoWhy={cutsNoWhy}
            onReveal={() => update({ scopeRevealed: true })}
          />
        )}
      </div>
    </div>
  );
};
