/**
 * @file src/components/features/workspace/graded-as.tsx
 * @desc Panel of grading options: region, document type, career stage, field and language.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { Field, Loading, Panel, Select } from "@/components/ui";
import { useT } from "@/i18n/client";
import { FIELD_KEYS, type Field as GradeField } from "@/lib/grade/field";
import { REGIONS } from "@/lib/grade/region";
import { STAGE_KEYS } from "@/lib/grade/stage";
import { LANGUAGES, type ResumeLanguage } from "@/lib/lang";
import type { DocType, Region, Stage } from "@/lib/resume/types";

/** Props of GradedAs. */
type GradedAsProps = {
  region: Region;
  docType: DocType;
  /** Chosen stage, or undefined for auto. */
  stage?: Stage;
  /** Stage the grader detected, shown on the auto option. */
  detected: Stage;
  /** Chosen field, or undefined for auto. */
  field?: GradeField;
  /** Field the grader detected, shown on the auto option. */
  detectedField: GradeField;
  /** Chosen language, or undefined for auto. */
  language?: ResumeLanguage;
  /** Language the grader read the resume as, shown on the auto option. */
  detectedLanguage: ResumeLanguage;
  /** Spell check state: loaded, failed, or still loading. */
  spell: "ready" | "failed" | "loading";
  /** Saves a change to the resume's grading options. */
  onChange: (patch: {
    region?: string;
    docType?: string;
    stage?: string;
    field?: string;
    language?: string;
  }) => void;
};

/**
 * Options that change how the resume is graded, with the spell-check status under them.
 */
export const GradedAs = ({
  region,
  docType,
  stage,
  detected,
  field,
  detectedField,
  language,
  detectedLanguage,
  spell,
  onChange,
}: GradedAsProps) => {
  const t = useT("workspace", "gradedAs");
  const tc = useT("common");
  const tr = useT("rules", "language");
  return (
    <Panel title={t("title")}>
      <div className="grid gap-g3 sm:grid-cols-2 lg:grid-cols-5">
        <Field label={t("region")}>
          <Select value={region} onChange={(e) => onChange({ region: e.target.value })}>
            {Object.keys(REGIONS).map((key) => (
              <option key={key} value={key}>
                {tc.dynamic(`regions.${key}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("docType")}>
          <Select value={docType} onChange={(e) => onChange({ docType: e.target.value })}>
            <option value="resume">{tc("docTypes.resume")}</option>
            <option value="cv">{tc("docTypes.cv")}</option>
          </Select>
        </Field>
        <Field label={t("stage")}>
          <Select
            value={stage ?? "auto"}
            onChange={(e) =>
              onChange({ stage: e.target.value === "auto" ? undefined : e.target.value })
            }
          >
            <option value="auto">{t("auto", { stage: tc(`stages.${detected}`) })}</option>
            {STAGE_KEYS.map((key) => (
              <option key={key} value={key}>
                {tc(`stages.${key}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("field")}>
          <Select
            value={field ?? "auto"}
            onChange={(e) =>
              onChange({ field: e.target.value === "auto" ? undefined : e.target.value })
            }
          >
            <option value="auto">{t("auto", { stage: tc(`fields.${detectedField}`) })}</option>
            {FIELD_KEYS.map((key) => (
              <option key={key} value={key}>
                {tc(`fields.${key}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("language")}>
          <Select
            value={language ?? "auto"}
            onChange={(e) =>
              onChange({ language: e.target.value === "auto" ? undefined : e.target.value })
            }
          >
            <option value="auto">
              {t("auto", { stage: tr.dynamic(`names.${detectedLanguage}`) })}
            </option>
            {LANGUAGES.map((key) => (
              <option key={key} value={key}>
                {tr.dynamic(`names.${key}`)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      {(language ?? detectedLanguage) !== "en" && (
        <p className="mt-g3 text-muted text-xs">{t("languageNote")}</p>
      )}
      {spell === "failed" && <p className="mt-g3 text-muted text-xs">{t("spellFailed")}</p>}
      {spell === "loading" && <Loading className="mt-g3 text-xs">{t("spellLoading")}</Loading>}
    </Panel>
  );
};
