/**
 * @file src/components/features/oa/stages.tsx
 * @desc The first two take-home steps: reading the brief and asking clarifying questions.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { Button, Check, DotList, Field, HINT, LABEL, LINK, Panel, Textarea } from "@/components/ui";
import { useRevealFocus } from "@/hooks/use-reveal-focus";
import { useT } from "@/i18n/client";
import { CUSTOM_ID } from "@/lib/oa/custom";
import { cx } from "@/lib/utils/cx";
import { Locked, REGION, RevealedMark, type StageProps } from "./parts";

const MIN_LINES = 3;
/**
 * Count the lines of a text that have more than a couple of characters.
 * @param s - the text
 * @returns the number of real lines
 */
const lines = (s: string) => s.split("\n").filter((l) => l.trim().length > 2).length;
/**
 * Renders the brief step: the brief's sections, constraints, deliverables, evaluation and AI
 * policy.
 * @param props - the stage props
 */
export const BriefStage = ({ brief }: StageProps) => {
  const t = useT("oa", "stages");
  const custom = brief.id === CUSTOM_ID;
  return (
    <div className="space-y-g5">
      <div
        className={cx("grid items-start gap-g5", !custom && "lg:grid-cols-[minmax(0,1fr)_21rem]")}
      >
        <Panel title={t("theBrief")}>
          <div className="max-w-prose space-y-g5 leading-relaxed">
            {brief.sections.map((s) => (
              <section key={s.heading}>
                <h3 className="font-semibold">{s.heading}</h3>
                {s.body && <p className="mt-g2 whitespace-pre-wrap break-words">{s.body}</p>}
                {s.items && <DotList className="mt-g2" items={s.items} />}
              </section>
            ))}
            {brief.links?.map((l) => (
              <p key={l.href}>
                <a className={LINK} href={l.href} target="_blank" rel="noreferrer">
                  {l.label}
                  <span aria-hidden="true"> ↗</span>
                  <span className="sr-only"> {t("opensInANew")}</span>
                </a>
              </p>
            ))}
          </div>
        </Panel>
        {!custom && (
          <div className="space-y-g5">
            <Panel title={t("constraints")}>
              <DotList items={[t("timeLimit", { time: brief.timeLabel }), ...brief.stack]} />
            </Panel>
            <Panel title={t("deliverables")}>
              <DotList items={brief.deliverables} />
            </Panel>
            <Panel title={t("statedEvaluation")}>
              <DotList items={brief.criteria} />
            </Panel>
            <Panel title={t("aiPolicy")}>
              <p>{brief.aiPolicy}</p>
            </Panel>
          </div>
        )}
      </div>
      <p className={HINT}>{brief.sourcePattern}</p>
    </div>
  );
};

/**
 * Renders the clarify step: the user's assumptions and what the brief leaves open.
 * @param props - the brief, the attempt and the update function
 */
export const ClarifyStage = ({ brief, attempt, update }: StageProps) => {
  const t = useT("oa", "stages");
  const written = lines(attempt.assumptions);
  const open = attempt.assumptionsRevealed;
  const spotted = brief.ambiguities.filter((a) => attempt.spotted[a.id]).length;
  const region = useRevealFocus<HTMLDivElement>(open);
  return (
    <div className="max-w-3xl space-y-g5">
      <Panel title={t("yourAssumptions")}>
        <Field label={t("whatTheBriefLeaves")}>
          <Textarea
            rows={10}
            value={attempt.assumptions}
            aria-describedby="oa-assumptions-count"
            onChange={(e) => update({ assumptions: e.target.value })}
            placeholder={t("theBriefDoesNot")}
          />
        </Field>
        <div className="mt-g3 flex flex-wrap items-center gap-x-g4 gap-y-g2">
          {!open && (
            <Button
              variant="primary"
              disabled={written < MIN_LINES}
              onClick={() => update({ assumptionsRevealed: true })}
            >
              {t("revealOurList")}
            </Button>
          )}
          <p id="oa-assumptions-count" className="text-muted text-xs tabular-nums">
            {t("lines", { n: written })}
            {!open &&
              (written < MIN_LINES ? t("toUnlock", { n: MIN_LINES - written }) : t("readyReveal"))}
          </p>
        </div>
      </Panel>

      <Panel
        title={t("whatWeSeeLeft")}
        aside={
          open ? (
            <span className="tabular-nums" aria-live="polite">
              {t("spottedOfAmbiguitiesSpotted", {
                spotted: spotted,
                ambiguities: brief.ambiguities.length,
              })}
            </span>
          ) : undefined
        }
      >
        {open ? (
          <div ref={region} tabIndex={-1} className={REGION}>
            <RevealedMark>{t("tickTheOnesYou")}</RevealedMark>
            <ul className="mt-g4 divide-y divide-line">
              {brief.ambiguities.map((a) => (
                <li key={a.id} className="py-g4 first:pt-0 last:pb-0">
                  <Check
                    checked={!!attempt.spotted[a.id]}
                    onChange={(v) => update({ spotted: { ...attempt.spotted, [a.id]: v } })}
                  >
                    {a.question}
                  </Check>
                  <dl className="mt-g2 ml-g5 grid max-w-prose gap-x-g4 gap-y-g1 sm:grid-cols-[16ch_minmax(0,1fr)]">
                    <dt className={LABEL}>{t("whyItMatters")}</dt>
                    <dd>{a.why}</dd>
                    <dt className={cx(LABEL, "mt-g2 sm:mt-0")}>{t("strongCandidate")}</dt>
                    <dd>{a.strong}</dd>
                  </dl>
                </li>
              ))}
            </ul>
            <p className={cx(HINT, "mt-g4 border-line border-t pt-g4")}>{t("inARealAssessment")}</p>
          </div>
        ) : (
          <Locked>{t("pluralEachWithWhy", { n: brief.ambiguities.length, min: MIN_LINES })}</Locked>
        )}
      </Panel>
    </div>
  );
};
