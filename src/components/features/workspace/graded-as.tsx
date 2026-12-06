/**
 * @file src/components/features/workspace/graded-as.tsx
 * @desc Panel of grading options: region, document type and career stage.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { Field, Loading, Panel, Select } from "@/components/ui";
import { REGIONS } from "@/lib/grade/region";
import { STAGE_KEYS, STAGES } from "@/lib/grade/stage";
import type { DocType, Region, Stage } from "@/lib/resume/types";

/** Props of GradedAs. */
type GradedAsProps = {
  region: Region;
  docType: DocType;
  /** Chosen stage, or undefined for auto. */
  stage?: Stage;
  /** Stage the grader detected, shown on the auto option. */
  detected: Stage;
  /** Spell check state: loaded, failed, or still loading. */
  spell: "ready" | "failed" | "loading";
  /** Saves a change to the resume's grading options. */
  onChange: (patch: { region?: string; docType?: string; stage?: string }) => void;
};

/**
 * Options that change how the resume is graded, with the spell-check status under them.
 */
export const GradedAs = ({ region, docType, stage, detected, spell, onChange }: GradedAsProps) => (
  <Panel title="graded as">
    <div className="grid gap-g3 sm:grid-cols-3 lg:grid-cols-1">
      <Field label="region">
        <Select value={region} onChange={(e) => onChange({ region: e.target.value })}>
          {Object.entries(REGIONS).map(([key, r]) => (
            <option key={key} value={key}>
              {r.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="document type">
        <Select value={docType} onChange={(e) => onChange({ docType: e.target.value })}>
          <option value="resume">resume</option>
          <option value="cv">cv</option>
        </Select>
      </Field>
      <Field label="career stage">
        <Select
          value={stage ?? "auto"}
          onChange={(e) =>
            onChange({ stage: e.target.value === "auto" ? undefined : e.target.value })
          }
        >
          <option value="auto">auto ({STAGES[detected].toLowerCase()})</option>
          {STAGE_KEYS.map((key) => (
            <option key={key} value={key}>
              {STAGES[key].toLowerCase()}
            </option>
          ))}
        </Select>
      </Field>
    </div>
    {spell === "failed" && (
      <p className="mt-g3 text-muted text-xs">
        Spell check didn&apos;t load, so spelling isn&apos;t graded.
      </p>
    )}
    {spell === "loading" && <Loading className="mt-g3 text-xs">loading spell check</Loading>}
  </Panel>
);
