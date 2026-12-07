/**
 * @file src/components/features/editor/fields.tsx
 * @desc Form field building blocks: text, date, area and list inputs, the notes shown beside a
 *       field, and bind() to tie a field to one key of an entry.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { type ReactNode, useId, useState } from "react";
import { Button, Input, LABEL, Textarea } from "@/components/ui";
import { useT } from "@/i18n/client";
import type { Msg } from "@/i18n/msg";
import { readDate } from "@/lib/edit/dates";
import { getFix } from "@/lib/edit/fixes";
import { checkDate } from "@/lib/edit/validate";
import { cx } from "@/lib/utils/cx";
import { keyed } from "@/lib/utils/keys";
import { useHelp } from "./context";
import { focusSoon } from "./jump";

// Square icon button: quiet until hovered, 40px on touch screens. aria-disabled keeps focus where `disabled` drops it.
const ICON =
  "inline-flex min-h-10 min-w-10 cursor-pointer select-none items-center justify-center border border-transparent text-xs text-muted transition-colors duration-100 hover:border-edge hover:text-fg aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:border-transparent aria-disabled:hover:text-muted sm:min-h-6 sm:min-w-6";
const TONE = { good: "text-good", bad: "text-bad", warn: "text-warn", muted: "text-muted" };
export const WIDE = "sm:col-span-2";
// Grader findings that repeat what a field check (email, phone, link) already says.
const SAME = new Set(["email-syntax", "phone-format", "url-http", "url-malformed"]);

/**
 * Renders a small icon button with an accessible label. It uses aria-disabled so focus stays put
 * when it switches off.
 * @param props - label, disabled state, click handler, icon and optional data-act value
 */
export const IconButton = ({
  label,
  off,
  onClick,
  children,
  act,
}: {
  label: string;
  off?: boolean;
  onClick: () => void;
  children: ReactNode;
  act?: string;
}) => {
  return (
    <button
      type="button"
      className={ICON}
      aria-label={label}
      title={label}
      aria-disabled={off || undefined}
      data-act={act}
      onClick={() => !off && onClick()}
    >
      <span aria-hidden="true">{children}</span>
    </button>
  );
};

/**
 * Renders a problem with what was typed, found by the field itself, in the same line shape as a
 * finding with "!" for the mark.
 * @param props - the element id and the message
 */
const Problem = ({ id, children }: { id: string; children: ReactNode }) => {
  return (
    <p id={id} className="grid grid-cols-[4ch_minmax(0,1fr)] gap-x-g2 text-warn text-xs">
      <span aria-hidden="true" className="text-right">
        !
      </span>
      <span>{children}</span>
    </p>
  );
};

/**
 * Renders the grader findings for one path in the grade tab's language: the points, the message,
 * and the fix when one exists. Ids in `skip` are already shown another way. `focus` is where the
 * keyboard goes once a fix removes the button.
 * @param props - the path, ids to skip, the focus path and a class name
 */
export const Notes = ({
  path,
  skip,
  focus = path,
  className,
}: {
  path: string;
  skip?: ReadonlySet<string>;
  focus?: string;
  className?: string;
}) => {
  const help = useHelp();
  const te = useT("editor");
  const notes = help.at(path).filter((n) => !skip?.has(n.f.id));
  if (!notes.length) return null;
  return (
    <ul className={cx("space-y-g1 text-xs", className)} aria-label={te("notes.label")}>
      {keyed(notes, (n) => n.f.id).map(({ key, item: { f, mark, tone, label } }) => {
        const fix = f.fix ? getFix(f.fix) : undefined;
        return (
          <li key={key} className="grid grid-cols-[4ch_minmax(0,1fr)] gap-x-g2">
            <span className={cx("text-right tabular-nums", TONE[tone])}>
              <span aria-hidden="true">{mark}</span>
              <span className="sr-only">{te.msg(label)}:</span>
            </span>
            <span className="min-w-0">
              <span className="block text-muted">{te.msg(f.message)}</span>
              {fix && (
                <Button
                  variant="small"
                  className="whitespace-normal! mt-g1 text-left"
                  onClick={() => {
                    help.fix(fix.id, f.paths);
                    focusSoon([`[data-path="${focus}"]`]);
                  }}
                >
                  {te("notes.fix", { title: te.dynamic(`fixes.${fix.id}`) })}
                </Button>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
};

type FieldProps = {
  label: string;
  value?: string;
  onChange: (v: string | undefined) => void;
  wide?: boolean;
  /** Where this value lives in the resume: findings show beside it and "edit" on the grade tab lands on it. */
  path: string;
  /** Returns the problem with the value, or undefined. Shown inline; never blocks typing. */
  check?: (v: string) => Msg | undefined;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
};

/**
 * Renders a labelled single line input with inline checking and the notes for its path. Checks
 * never block typing.
 * @param props - label, value, change handler, path and optional check, type and placeholder
 */
export const Text = ({
  label,
  value,
  onChange,
  wide,
  path,
  check,
  type,
  autoComplete = "off",
  placeholder,
}: FieldProps) => {
  const id = useId();
  const help = useHelp();
  const te = useT("editor");
  // The grader says the same thing a moment later, with a fix button. Then its line stands in for this one.
  const problem =
    value && check && !help.at(path).some((n) => SAME.has(n.f.id)) ? check(value) : undefined;
  return (
    <div className={cx("flex min-w-0 flex-col gap-g1", wide && WIDE)}>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <Input
        id={id}
        data-path={path}
        type={type}
        inputMode={type === "url" ? "url" : undefined}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value ?? ""}
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem ? `${id}-p` : undefined}
        onChange={(e) => onChange(e.target.value || undefined)}
      />
      {problem && <Problem id={`${id}-p`}>{te.msg(problem)}</Problem>}
      <Notes path={path} />
    </div>
  );
};

/**
 * Renders a date input that accepts "Mar 2024", "03/2024", "2024" or "present" and stores YYYY-MM
 * when the field loses focus.
 * @param props - label, value, change handler, path and whether an empty value means still going
 */
export const DateField = ({
  label,
  value,
  onChange,
  path,
  open,
}: {
  label: string;
  value?: string;
  onChange: (v: string | undefined) => void;
  path: string /** An empty value means "still going", so say so. */;
  open?: boolean;
}) => {
  const id = useId();
  const te = useT("editor");
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? value ?? "";
  const problem = shown ? checkDate(shown) : undefined;
  const commit = () => {
    if (draft === null) return;
    const read = readDate(draft);
    // An unreadable date is kept as typed so nothing is lost; the note stays until it is fixed.
    onChange(read.ok ? read.value : draft || undefined);
    setDraft(null);
  };
  return (
    <div className="flex min-w-0 flex-col gap-g1">
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <Input
        id={id}
        data-path={path}
        // While a date is half typed it is not in the history yet, so the browser's own undo applies.
        data-native-undo={draft === null ? undefined : ""}
        autoComplete="off"
        value={shown}
        placeholder={open ? te("entry.present") : te("datePlaceholder")}
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem ? `${id}-p` : undefined}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
      />
      {problem && <Problem id={`${id}-p`}>{te.msg(problem)}</Problem>}
      <Notes path={path} />
    </div>
  );
};

/**
 * Renders a labelled multi-line input with the notes for its path.
 * @param props - label, value, change handler, row count and path
 */
export const Area = ({
  label,
  value,
  onChange,
  rows = 3,
  path,
}: {
  label: string;
  value?: string;
  onChange: (v: string | undefined) => void;
  rows?: number;
  path: string;
}) => {
  const id = useId();
  const _te = useT("editor");
  return (
    <div className={cx("flex min-w-0 flex-col gap-g1", WIDE)}>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <Textarea
        id={id}
        data-path={path}
        rows={rows}
        style={{ fieldSizing: "content" } as React.CSSProperties}
        className="max-h-60 resize-none"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || undefined)}
      />
      <Notes path={path} />
    </div>
  );
};

/**
 * Renders a comma separated input that stores its items as a string array.
 * @param props - label, value, change handler and path
 */
export const List = ({
  label,
  value,
  onChange,
  path,
}: {
  label: string;
  value?: string[];
  onChange: (v: string[] | undefined) => void;
  path: string;
}) => {
  const id = useId();
  const te = useT("editor");
  return (
    <div className={cx("flex min-w-0 flex-col gap-g1", WIDE)}>
      <label htmlFor={id} className={LABEL}>
        {label} <span aria-hidden="true">·</span> {te("commaSeparated")}
      </label>
      <Input
        id={id}
        data-path={path}
        autoComplete="off"
        value={(value ?? []).join(", ")}
        onChange={(e) => {
          const items = e.target.value.split(",").map((s) => s.trimStart());
          onChange(items.some((s) => s.trim()) ? items : undefined);
        }}
      />
      <Notes path={path} />
    </div>
  );
};

/** `step` makes the change its own undo step. */
export type SetList<T> = (fn: (list: T[]) => T[], step?: boolean) => void;
export type BodyProps<T> = {
  item: T;
  path: string;
  put: (
    fn: (item: T) => T,
    step?: boolean,
  ) => void /** "role 2, Engineer @ Acme": names the entry in labels. */;
  what: string;
};

/**
 * Bind one key of an entry to a field: its value, its path for notes and jumps, and a change
 * handler that writes the key back. Spread the result onto Text, DateField, Area, List or Bullets.
 * @param item - the entry being edited
 * @param path - the entry's path, such as "work[0]"
 * @param put - the entry's updater
 * @returns a function from a key to that field's value, path and change handler
 */
export const bind =
  <T,>(item: T, path: string, put: BodyProps<T>["put"]) =>
  <K extends keyof T & string>(key: K) => ({
    value: item[key],
    path: `${path}.${key}`,
    onChange: (value: T[K], step?: boolean) => put((x) => ({ ...x, [key]: value }), step),
  });
