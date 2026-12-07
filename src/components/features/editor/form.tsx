/**
 * @file src/components/features/editor/form.tsx
 * @desc The resume form: basics, then every list section, then the controls for adding sections and
 *       setting their print order.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { memo, useCallback } from "react";
import { Button, HINT, LABEL, Panel } from "@/components/ui";
import type { Translator } from "@/i18n/client";
import { useT } from "@/i18n/client";
import type { Messages } from "@/i18n/types";
import { type Resume, SECTIONS, type SectionKey } from "@/lib/resume/types";
import { sectionOrder } from "@/lib/resume/validate";
import { BasicsFields } from "./basics";
import { SECTION_PROPS } from "./bodies";
import { Entries } from "./entries";
import { type BodyProps, IconButton, Notes, type SetList } from "./fields";
import { focusSoon } from "./jump";
import type { Update } from "./use-history";

/**
 * Build a stable setter for one top-level list. An emptied list is stored as undefined.
 * @param update - the form's resume updater
 * @param key - the section to edit
 * @returns a function that applies a list change as one edit
 */
const useList = <K extends SectionKey>(
  update: Update,
  key: K,
): SetList<NonNullable<Resume[K]>[number]> => {
  return useCallback(
    (fn, step) =>
      update((r) => {
        const next = fn((r[key] ?? []) as never[]);
        return { ...r, [key]: next.length ? next : undefined };
      }, step),
    [update, key],
  );
};

// Always in the form. The rest appear once they have an entry, and are offered under "more sections" until then.
const CORE: readonly SectionKey[] = ["work", "projects", "skills", "education"];

/**
 * Renders the control for the order sections print in. The form itself keeps a fixed order so
 * fields do not jump around.
 * @param props - the used sections in print order, space separated, and the updater
 */
const SectionOrder = memo(
  ({
    used,
    update,
  }: {
    /** Sections that have entries, in print order, space separated. */ used: string;
    update: Update;
  }) => {
    const t = useT("editor");
    const shown = used.split(" ").filter(Boolean) as SectionKey[];
    if (shown.length < 2) return null;
    const move = (key: SectionKey, d: number) => {
      update((r) => {
        const all = sectionOrder(r);
        const present = all.filter((k) => r[k]?.length);
        const swap = present[present.indexOf(key) + d];
        if (!swap) return r;
        const next = [...all];
        const [i, j] = [next.indexOf(key), next.indexOf(swap)];
        [next[i], next[j]] = [next[j], next[i]];
        return {
          ...r,
          meta: { ...r.meta, dokimasia: { ...r.meta?.dokimasia, sectionOrder: next } },
        };
      }, true);
      focusSoon([`[data-order="${key}"] [data-act="${d < 0 ? "up" : "down"}"]`]);
    };
    return (
      <Panel title={t("order.title")}>
        <div data-path="meta.dokimasia.sectionOrder" className="space-y-g2">
          <p className={HINT}>{t("order.hint")}</p>
          <Notes path="meta.dokimasia.sectionOrder" />
          <ol className="flex flex-wrap gap-g2">
            {shown.map((key, i) => (
              <li key={key} data-order={key} className="flex items-center border border-line pl-g2">
                <span className="mr-g1">
                  <span className="text-muted tabular-nums">{i + 1}</span> {t(`sections.${key}`)}
                </span>
                <IconButton
                  act="up"
                  label={t("order.earlier", { section: t(`sections.${key}`) })}
                  off={i === 0}
                  onClick={() => move(key, -1)}
                >
                  ←
                </IconButton>
                <IconButton
                  act="down"
                  label={t("order.later", { section: t(`sections.${key}`) })}
                  off={i === shown.length - 1}
                  onClick={() => move(key, 1)}
                >
                  →
                </IconButton>
              </li>
            ))}
          </ol>
        </div>
      </Panel>
    );
  },
);

/**
 * Renders sections with no entries yet as one row of add buttons, so six empty panels do not pad
 * the form.
 * @param props - the unused section keys, space separated, and the updater
 */
const MoreSections = memo(
  ({ unused, update }: { /** Space separated. */ unused: string; update: Update }) => {
    const t = useT("editor");
    const keys = unused.split(" ").filter(Boolean) as SectionKey[];
    if (!keys.length) return null;
    return (
      <Panel title={t("more.title")}>
        <p className={LABEL}>{t("more.hint")}</p>
        <div className="mt-g2 flex flex-wrap gap-g2">
          {keys.map((key) => (
            <Button
              key={key}
              data-add={key}
              onClick={() => {
                update((r) => ({ ...r, [key]: [{}] }), true);
                focusSoon([`[data-path="${key}[0]"] fieldset :is(input, textarea)`]);
              }}
            >
              {t("more.add", { section: t(`sections.${key}`) })}
            </Button>
          ))}
        </div>
      </Panel>
    );
  },
);

/**
 * Renders the panel for one list section, picking the right body component for its key.
 * @param props - the section key, the resume and the updater
 */
const Section = <K extends SectionKey>({
  id,
  resume,
  update,
}: {
  id: K;
  resume: Resume;
  update: Update;
}) => {
  type Item = NonNullable<Resume[K]>[number];
  const t = useT("editor");
  const p = SECTION_PROPS[id] as unknown as {
    noun: string;
    label: (x: Item) => string;
    sub: (x: Item, t: Translator<Messages["editor"]>) => string;
    Body: React.ComponentType<BodyProps<Item>>;
  };
  return (
    <Entries<Item>
      title={t(`sections.${id}`)}
      noun={p.noun}
      path={id}
      items={resume[id] as Item[] | undefined}
      setList={useList(update, id)}
      label={p.label}
      sub={p.sub}
      Body={p.Body}
    />
  );
};

/**
 * Renders the whole form: basics, the core sections, any other section that has entries, and the
 * print order controls.
 * @param props - the resume and the updater
 */
export const ResumeForm = ({ resume, update }: { resume: Resume; update: Update }) => {
  const has = (k: SectionKey) => !!resume[k]?.length;
  const shown = SECTIONS.filter((k) => CORE.includes(k) || has(k));
  return (
    <div className="min-w-0 space-y-g5">
      <BasicsFields
        basics={resume.basics}
        emphasis={resume.meta?.dokimasia?.emphasis}
        update={update}
      />
      {[...CORE, ...shown.filter((k) => !CORE.includes(k))].map((k) => (
        <Section key={k} id={k} resume={resume} update={update} />
      ))}
      <MoreSections unused={SECTIONS.filter((k) => !shown.includes(k)).join(" ")} update={update} />
      <SectionOrder used={sectionOrder(resume).filter(has).join(" ")} update={update} />
    </div>
  );
};
