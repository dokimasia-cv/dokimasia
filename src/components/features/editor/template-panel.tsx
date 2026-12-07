/**
 * @file src/components/features/editor/template-panel.tsx
 * @desc The template controls: fonts, spacing and layout choices that turn the current template
 *       into a custom one.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { type FONTS, parseTemplate, type Template } from "@dokimasia/render";
import { useState } from "react";
import { Alert, Button, Field, Input, Select } from "@/components/ui";
import { useT } from "@/i18n/client";
import type { DocType } from "@/lib/resume/types";

type Props = {
  template: Template;
  docType: DocType;
  /** The uploaded PDF, if kept: "start from my upload" reads its layout. */
  original?: Blob;
  onChange: (t: Template) => void;
};

/** The fonts, in menu order; names are under "template.fonts" in editor.json. */
const FONT_IDS: (keyof typeof FONTS)[] = ["helvetica", "times", "courier"];

/**
 * Renders the template controls. Every change is checked by parseTemplate, the same check an
 * imported file gets, so the form cannot store a template the renderer or another device would
 * refuse.
 * @param props - the template, document type, the uploaded original and the change handler
 */
export const TemplatePanel = ({ template: t, docType, original, onChange }: Props) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const tt = useT("editor", "template");

  const set = (patch: Partial<Template>) => {
    const next = parseTemplate({
      ...t,
      ...patch,
      id: "custom",
      name: t.id === "custom" ? t.name : tt("customName", { name: t.name }).slice(0, 60),
      for: docType,
    });
    if (next) onChange(next);
  };
  const num = (v: string) => (v.trim() === "" ? NaN : Number(v));

  const fromUpload = async () => {
    if (!original) return;
    setBusy(true);
    setError("");
    try {
      const [{ extractPdf }, { templateFromPdf }] = await Promise.all([
        import("@/lib/pdf/extract"),
        import("@/lib/render/from-pdf"),
      ]);
      onChange(templateFromPdf(await extractPdf(await original.arrayBuffer()), docType));
    } catch (e) {
      setError(tt("readError", { error: e instanceof Error ? e.message : String(e) }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <details className="mt-g3 border border-line p-g3">
      <summary className="cursor-pointer text-sm">{tt("summary")}</summary>
      <p className="mt-g2 max-w-prose text-muted text-xs">
        {tt("about", { doc: docType })}
        {original && ` ${tt("aboutUpload")}`}
      </p>
      {original && (
        <Button className="mt-g2" busy={busy} onClick={() => void fromUpload()}>
          {tt("fromUpload")}
        </Button>
      )}
      <Alert className="mt-g2">{error}</Alert>
      <div className="mt-g3 grid grid-cols-2 gap-g3 sm:grid-cols-4">
        <Field label={tt("bodyFont")}>
          <Select
            value={t.font.body}
            onChange={(e) =>
              set({ font: { ...t.font, body: e.target.value as Template["font"]["body"] } })
            }
          >
            {FONT_IDS.map((id) => (
              <option key={id} value={id}>
                {tt(`fonts.${id}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={tt("headingFont")}>
          <Select
            value={t.font.heading}
            onChange={(e) =>
              set({ font: { ...t.font, heading: e.target.value as Template["font"]["heading"] } })
            }
          >
            {FONT_IDS.map((id) => (
              <option key={id} value={id}>
                {tt(`fonts.${id}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={tt("textSize7To")}>
          <Input
            type="number"
            min={7}
            max={13}
            step={0.5}
            value={t.font.size}
            onChange={(e) => set({ font: { ...t.font, size: num(e.target.value) } })}
          />
        </Field>
        <Field label={tt("pageSize")}>
          <Select
            value={t.page.size}
            onChange={(e) =>
              set({ page: { ...t.page, size: e.target.value as Template["page"]["size"] } })
            }
          >
            <option value="auto">{tt("options.byRegion")}</option>
            <option value="LETTER">{tt("options.letter")}</option>
            <option value="A4">A4</option>
          </Select>
        </Field>
        <Field label={tt("sideMargin12To")}>
          <Input
            type="number"
            min={12}
            max={72}
            step={1}
            value={t.page.x}
            onChange={(e) => set({ page: { ...t.page, x: num(e.target.value) } })}
          />
        </Field>
        <Field label={tt("topMargin12To")}>
          <Input
            type="number"
            min={12}
            max={72}
            step={1}
            value={t.page.y}
            onChange={(e) => set({ page: { ...t.page, y: num(e.target.value) } })}
          />
        </Field>
        <Field label={tt("accentColour")}>
          <Input type="color" value={t.accent} onChange={(e) => set({ accent: e.target.value })} />
        </Field>
        <Field label={tt("spacing")}>
          <Select
            value={t.density}
            onChange={(e) => set({ density: e.target.value as Template["density"] })}
          >
            <option value="normal">{tt("options.normal")}</option>
            <option value="compact">{tt("options.compact")}</option>
          </Select>
        </Field>
        <Field label={tt("headings")}>
          <Select
            value={t.headings.style}
            onChange={(e) =>
              set({
                headings: { ...t.headings, style: e.target.value as Template["headings"]["style"] },
              })
            }
          >
            <option value="rule">{tt("options.boldWithALine")}</option>
            <option value="caps">{tt("options.capitals")}</option>
            <option value="plain">{tt("options.bold")}</option>
          </Select>
        </Field>
        <Field label={tt("headingColour")}>
          <Select
            value={t.headings.color}
            onChange={(e) =>
              set({
                headings: { ...t.headings, color: e.target.value as Template["headings"]["color"] },
              })
            }
          >
            <option value="text">{tt("options.textColour")}</option>
            <option value="accent">{tt("options.accent")}</option>
          </Select>
        </Field>
        <Field label={tt("nameAndContact")}>
          <Select
            value={t.header}
            onChange={(e) => set({ header: e.target.value as Template["header"] })}
          >
            <option value="center">{tt("options.centred")}</option>
            <option value="left">{tt("options.left")}</option>
          </Select>
        </Field>
        <Field label={tt("nameSize")}>
          <Select
            value={t.nameSize ?? "normal"}
            onChange={(e) => set({ nameSize: e.target.value as NonNullable<Template["nameSize"]> })}
          >
            <option value="normal">{tt("options.normal")}</option>
            <option value="large">{tt("options.large")}</option>
          </Select>
        </Field>
        <Field label={tt("dates")}>
          <Select
            value={t.dates ?? "right"}
            onChange={(e) => set({ dates: e.target.value as NonNullable<Template["dates"]> })}
          >
            <option value="right">{tt("options.rightOfTheTitle")}</option>
            <option value="below">{tt("options.belowTheTitle")}</option>
          </Select>
        </Field>
        <Field label={tt("bullets")}>
          <Select
            value={t.bullet ?? "dot"}
            onChange={(e) => set({ bullet: e.target.value as NonNullable<Template["bullet"]> })}
          >
            <option value="dot">{tt("options.dot")}</option>
            <option value="dash">{tt("options.dash")}</option>
            <option value="arrow">{tt("options.arrow")}</option>
          </Select>
        </Field>
        <Field label={tt("skills")}>
          <Select
            value={t.skills ?? "lines"}
            onChange={(e) => set({ skills: e.target.value as NonNullable<Template["skills"]> })}
          >
            <option value="lines">{tt("options.oneGroupPerLine")}</option>
            <option value="inline">{tt("options.oneParagraph")}</option>
          </Select>
        </Field>
      </div>
    </details>
  );
};
