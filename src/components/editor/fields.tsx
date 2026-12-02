"use client";

import { memo, useCallback, useId, useState, type ComponentType } from "react";
import { readDate } from "@/lib/edit/dates";
import { getFix } from "@/lib/edit/fixes";
import { checkDate } from "@/lib/edit/validate";
import { useHelp } from "./context";

export const INPUT = "mt-1 w-full border border-edge bg-field px-2 py-1.5 outline-none focus:border-accent focus-visible:ring-1 focus-visible:ring-accent";
export const SMALL = "border border-line px-2 text-xs hover:border-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-30";

// Grader findings for one path, each with its fix when one exists. Ids in `skip` are already shown another way.
export function Notes({ path, skip }: { path: string; skip?: ReadonlySet<string> }) {
  const help = useHelp();
  const findings = help.at(path).filter((f) => !skip?.has(f.id));
  if (!findings.length) return null;
  return (
    <ul className="mt-1 space-y-0.5 text-xs">
      {findings.map((f, i) => (
        <li key={`${f.id}-${i}`} className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-warn"><span aria-hidden="true">! </span><span className="sr-only">issue: </span>{f.message}</span>
          {f.fix && getFix(f.fix) && (
            <button type="button" className={SMALL} onClick={() => help.fix(f.fix!, f.paths)}>fix: {getFix(f.fix)!.title}</button>
          )}
        </li>
      ))}
    </ul>
  );
}

type FieldProps = {
  label: string;
  value?: string;
  onChange: (v: string | undefined) => void;
  wide?: boolean;
  /** Where this value lives in the resume, to show findings beside it. */
  path?: string;
  /** Returns the problem with the value, or undefined. Shown inline; never blocks typing. */
  check?: (v: string) => string | undefined;
  type?: string;
};

export function Field({ label, value, onChange, wide, path, check, type }: FieldProps) {
  const id = useId();
  const problem = value && check ? check(value) : undefined;
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="text-muted">{label}</span>
      <input className={INPUT} type={type} value={value ?? ""} aria-invalid={problem ? true : undefined} aria-describedby={problem ? id : undefined} onChange={(e) => onChange(e.target.value || undefined)} />
      {problem && <span id={id} className="mt-0.5 block text-xs text-warn"><span aria-hidden="true">! </span>{problem}</span>}
      {path && <Notes path={path} />}
    </label>
  );
}

// Accepts "Mar 2024", "03/2024", "2024" or "present" and stores YYYY-MM when the field loses focus.
export function DateField({ label, value, onChange, path }: { label: string; value?: string; onChange: (v: string | undefined) => void; path?: string }) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? value ?? "";
  const problem = shown ? checkDate(shown) : undefined;
  return (
    <label className="block">
      <span className="text-muted">{label}</span>
      <input
        className={INPUT}
        value={shown}
        placeholder="2024-03"
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem ? id : undefined}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft === null) return;
          const read = readDate(draft);
          // An unreadable date is kept as typed so nothing is lost; the note stays until it is fixed.
          onChange(read.ok ? read.value : draft || undefined);
          setDraft(null);
        }}
      />
      {problem && <span id={id} className="mt-0.5 block text-xs text-warn"><span aria-hidden="true">! </span>{problem}</span>}
      {path && <Notes path={path} />}
    </label>
  );
}

export function Area({ label, value, onChange, rows = 3, path }: { label: string; value?: string; onChange: (v: string | undefined) => void; rows?: number; path?: string }) {
  return (
    <label className="block sm:col-span-2">
      <span className="text-muted">{label}</span>
      <textarea className={INPUT} rows={rows} value={value ?? ""} onChange={(e) => onChange(e.target.value || undefined)} />
      {path && <Notes path={path} />}
    </label>
  );
}

// Comma separated.
export function List({ label, value, onChange, path }: { label: string; value?: string[]; onChange: (v: string[] | undefined) => void; path?: string }) {
  return (
    <label className="block sm:col-span-2">
      <span className="text-muted">{label} (comma separated)</span>
      <input
        className={INPUT}
        value={(value ?? []).join(", ")}
        onChange={(e) => {
          const items = e.target.value.split(",").map((s) => s.trimStart());
          onChange(items.some((s) => s.trim()) ? items : undefined);
        }}
      />
      {path && <Notes path={path} />}
    </label>
  );
}

export type SetList<T> = (fn: (list: T[]) => T[]) => void;
export type BodyProps<T> = { item: T; path: string; put: (fn: (item: T) => T) => void };

type RowProps<T> = { item: T; index: number; count: number; path: string; noun: string; setList: SetList<T>; label: (item: T) => string; Body: ComponentType<BodyProps<T>> };

function RowInner<T>({ item, index, count, path, noun, setList, label, Body }: RowProps<T>) {
  const help = useHelp();
  const name = label(item);
  // Open state lives here so typing a title does not collapse the entry.
  const [open, setOpen] = useState(() => !name);
  const put = useCallback((fn: (item: T) => T) => setList((list) => list.map((x, j) => (j === index ? fn(x) : x))), [index, setList]);
  const move = (d: number) => setList((list) => {
    const next = [...list];
    [next[index], next[index + d]] = [next[index + d], next[index]];
    return next;
  });
  const notes = help.under(path);
  const what = `${noun} ${index + 1}${name ? `, ${name}` : ""}`;
  return (
    <details className="border border-line p-2" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="flex cursor-pointer items-center justify-between gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
        <span className="truncate">
          {name || "(new)"}
          {notes > 0 && <span className="ml-2 text-xs text-warn">{notes} {notes === 1 ? "note" : "notes"}</span>}
        </span>
        <span className="flex shrink-0 gap-1" onClick={(e) => e.preventDefault()}>
          <button type="button" className={SMALL} disabled={index === 0} onClick={() => move(-1)} aria-label={`move ${what} up`}>↑</button>
          <button type="button" className={SMALL} disabled={index === count - 1} onClick={() => move(1)} aria-label={`move ${what} down`}>↓</button>
          <button type="button" className={SMALL} onClick={() => setList((list) => list.filter((_, j) => j !== index))} aria-label={`remove ${what}`}>✕</button>
        </span>
      </summary>
      {open && (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <div className="sm:col-span-2 empty:hidden"><Notes path={path} /></div>
          <Body item={item} path={path} put={put} />
        </div>
      )}
    </details>
  );
}

const Row = memo(RowInner) as typeof RowInner;

type EntriesProps<T> = {
  title: string;
  /** Singular name for labels: "role", "project". */
  noun: string;
  /** Path of the list in the resume: "work", "work[0].engagements". */
  path: string;
  items?: T[];
  setList: SetList<T>;
  label: (item: T) => string;
  Body: ComponentType<BodyProps<T>>;
  heading?: "h3" | "h4";
};

function EntriesInner<T>({ title, noun, path, items, setList, label, Body, heading: Heading = "h3" }: EntriesProps<T>) {
  const list = items ?? [];
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <Heading className="font-bold">{title}</Heading>
        <button type="button" className={SMALL} onClick={() => setList((l) => [...l, {} as T])} aria-label={`add ${noun}`}>+ add</button>
      </div>
      <Notes path={path} />
      {list.map((item, i) => (
        <Row key={i} item={item} index={i} count={list.length} path={`${path}[${i}]`} noun={noun} setList={setList} label={label} Body={Body} />
      ))}
    </section>
  );
}

// Memoised: a section re-renders only when its own list changes.
export const Entries = memo(EntriesInner) as typeof EntriesInner;
