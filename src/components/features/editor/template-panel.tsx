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
import type { DocType } from "@/lib/resume/types";

type Props = {
  template: Template;
  docType: DocType;
  /** The uploaded PDF, if kept: "start from my upload" reads its layout. */
  original?: Blob;
  onChange: (t: Template) => void;
};

const FONT_NAMES: Record<keyof typeof FONTS, string> = {
  helvetica: "Helvetica (sans)",
  times: "Times (serif)",
  courier: "Courier (mono)",
};

/**
 * Renders the template controls. Every change is checked by parseTemplate, the same check an
 * imported file gets, so the form cannot store a template the renderer or another device would
 * refuse.
 * @param props - the template, document type, the uploaded original and the change handler
 */
export const TemplatePanel = ({ template: t, docType, original, onChange }: Props) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (patch: Partial<Template>) => {
    const next = parseTemplate({
      ...t,
      ...patch,
      id: "custom",
      name: t.id === "custom" ? t.name : `Custom ${t.name}`.slice(0, 60),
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
      setError(`Could not read the uploaded PDF: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <details className="mt-g3 border border-line p-g3">
      <summary className="cursor-pointer text-sm">customize template</summary>
      <p className="mt-g2 max-w-prose text-muted text-xs">
        Changes make a custom template, saved inside this {docType === "cv" ? "CV" : "resume"} so it
        exports the same anywhere.
        {original &&
          ' "Start from my upload" copies the page size, margins, font size and family, and header alignment of the PDF you uploaded. Colours, borders and columns don\'t carry over.'}
      </p>
      {original && (
        <Button className="mt-g2" busy={busy} onClick={() => void fromUpload()}>
          start from my upload
        </Button>
      )}
      <Alert className="mt-g2">{error}</Alert>
      <div className="mt-g3 grid grid-cols-2 gap-g3 sm:grid-cols-4">
        <Field label="body font">
          <Select
            value={t.font.body}
            onChange={(e) =>
              set({ font: { ...t.font, body: e.target.value as Template["font"]["body"] } })
            }
          >
            {Object.entries(FONT_NAMES).map(([id, n]) => (
              <option key={id} value={id}>
                {n}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="heading font">
          <Select
            value={t.font.heading}
            onChange={(e) =>
              set({ font: { ...t.font, heading: e.target.value as Template["font"]["heading"] } })
            }
          >
            {Object.entries(FONT_NAMES).map(([id, n]) => (
              <option key={id} value={id}>
                {n}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="text size (7 to 13 pt)">
          <Input
            type="number"
            min={7}
            max={13}
            step={0.5}
            value={t.font.size}
            onChange={(e) => set({ font: { ...t.font, size: num(e.target.value) } })}
          />
        </Field>
        <Field label="page size">
          <Select
            value={t.page.size}
            onChange={(e) =>
              set({ page: { ...t.page, size: e.target.value as Template["page"]["size"] } })
            }
          >
            <option value="auto">by region</option>
            <option value="LETTER">Letter</option>
            <option value="A4">A4</option>
          </Select>
        </Field>
        <Field label="side margin (12 to 72 pt)">
          <Input
            type="number"
            min={12}
            max={72}
            step={1}
            value={t.page.x}
            onChange={(e) => set({ page: { ...t.page, x: num(e.target.value) } })}
          />
        </Field>
        <Field label="top margin (12 to 72 pt)">
          <Input
            type="number"
            min={12}
            max={72}
            step={1}
            value={t.page.y}
            onChange={(e) => set({ page: { ...t.page, y: num(e.target.value) } })}
          />
        </Field>
        <Field label="accent colour">
          <Input type="color" value={t.accent} onChange={(e) => set({ accent: e.target.value })} />
        </Field>
        <Field label="spacing">
          <Select
            value={t.density}
            onChange={(e) => set({ density: e.target.value as Template["density"] })}
          >
            <option value="normal">normal</option>
            <option value="compact">compact</option>
          </Select>
        </Field>
        <Field label="headings">
          <Select
            value={t.headings.style}
            onChange={(e) =>
              set({
                headings: { ...t.headings, style: e.target.value as Template["headings"]["style"] },
              })
            }
          >
            <option value="rule">bold with a line</option>
            <option value="caps">capitals</option>
            <option value="plain">bold</option>
          </Select>
        </Field>
        <Field label="heading colour">
          <Select
            value={t.headings.color}
            onChange={(e) =>
              set({
                headings: { ...t.headings, color: e.target.value as Template["headings"]["color"] },
              })
            }
          >
            <option value="text">text colour</option>
            <option value="accent">accent</option>
          </Select>
        </Field>
        <Field label="name and contact">
          <Select
            value={t.header}
            onChange={(e) => set({ header: e.target.value as Template["header"] })}
          >
            <option value="center">centred</option>
            <option value="left">left</option>
          </Select>
        </Field>
        <Field label="name size">
          <Select
            value={t.nameSize ?? "normal"}
            onChange={(e) => set({ nameSize: e.target.value as NonNullable<Template["nameSize"]> })}
          >
            <option value="normal">normal</option>
            <option value="large">large</option>
          </Select>
        </Field>
        <Field label="dates">
          <Select
            value={t.dates ?? "right"}
            onChange={(e) => set({ dates: e.target.value as NonNullable<Template["dates"]> })}
          >
            <option value="right">right of the title</option>
            <option value="below">below the title</option>
          </Select>
        </Field>
        <Field label="bullets">
          <Select
            value={t.bullet ?? "dot"}
            onChange={(e) => set({ bullet: e.target.value as NonNullable<Template["bullet"]> })}
          >
            <option value="dot">• dot</option>
            <option value="dash">– dash</option>
            <option value="arrow">› arrow</option>
          </Select>
        </Field>
        <Field label="skills">
          <Select
            value={t.skills ?? "lines"}
            onChange={(e) => set({ skills: e.target.value as NonNullable<Template["skills"]> })}
          >
            <option value="lines">one group per line</option>
            <option value="inline">one paragraph</option>
          </Select>
        </Field>
      </div>
    </details>
  );
};
