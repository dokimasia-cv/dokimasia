/**
 * @file src/components/features/editor/fields.tsx
 * @desc Form field building blocks: text, date, area and list inputs, the notes shown beside a
 *       field, and the add, move and remove logic for lists of entries.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import {
  type ComponentType,
  memo,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useState,
} from "react";
import { Badge, Button, Input, LABEL, Panel, Textarea, useToast } from "@/components/ui";
import { readDate } from "@/lib/edit/dates";
import { getFix } from "@/lib/edit/fixes";
import { checkDate } from "@/lib/edit/validate";
import { cx } from "@/lib/utils/cx";
import { keyed } from "@/lib/utils/keys";
import { useHelp } from "./context";
import { focusSoon, jumpsInto, onJump } from "./jump";

// Square icon button: quiet until hovered, 40px on touch screens. aria-disabled keeps focus where `disabled` drops it.
export const ICON =
  "inline-flex min-h-10 min-w-10 cursor-pointer select-none items-center justify-center border border-transparent text-xs text-muted transition-colors duration-100 hover:border-edge hover:text-fg aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:border-transparent aria-disabled:hover:text-muted sm:min-h-6 sm:min-w-6";
const TONE = { good: "text-good", bad: "text-bad", warn: "text-warn", muted: "text-muted" };
const WIDE = "sm:col-span-2";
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
  const notes = help.at(path).filter((n) => !skip?.has(n.f.id));
  if (!notes.length) return null;
  return (
    <ul className={cx("space-y-g1 text-xs", className)} aria-label="findings">
      {keyed(notes, (n) => n.f.id).map(({ key, item: { f, mark, tone, label } }) => {
        const fix = f.fix ? getFix(f.fix) : undefined;
        return (
          <li key={key} className="grid grid-cols-[4ch_minmax(0,1fr)] gap-x-g2">
            <span className={cx("text-right tabular-nums", TONE[tone])}>
              <span aria-hidden="true">{mark}</span>
              <span className="sr-only">{label}:</span>
            </span>
            <span className="min-w-0">
              <span className="block text-muted">{f.message}</span>
              {fix && (
                <Button
                  variant="small"
                  className="whitespace-normal! mt-g1 text-left"
                  onClick={() => {
                    help.fix(fix.id, f.paths);
                    focusSoon([`[data-path="${focus}"]`]);
                  }}
                >
                  fix: {fix.title.replace(/^fix /, "")}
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
  check?: (v: string) => string | undefined;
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
      {problem && <Problem id={`${id}-p`}>{problem}</Problem>}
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
        placeholder={open ? "present" : "2024-03"}
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem ? `${id}-p` : undefined}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
      />
      {problem && <Problem id={`${id}-p`}>{problem}</Problem>}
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
  return (
    <div className={cx("flex min-w-0 flex-col gap-g1", WIDE)}>
      <label htmlFor={id} className={LABEL}>
        {label} <span aria-hidden="true">·</span> comma separated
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

const NONE: never[] = [];
let nextKey = 0;

/**
 * Give React keys to a list whose items carry no id. An item keeps its key when it moves (same
 * object) and when it is edited in place (new object, same index), so an open entry stays open
 * through reorder, undo and fixes.
 * @param list - the current items
 * @returns one key per item, in order
 */
const useKeys = <T,>(list: T[]): string[] => {
  const [prev, setPrev] = useState(() => ({ list, keys: list.map(() => `k${nextKey++}`) }));
  if (prev.list === list) return prev.keys;
  const known = new Map(prev.list.map((x, i) => [x, prev.keys[i]]));
  const used = new Set<string>();
  const keys = list.map((x) => {
    const k = known.get(x);
    if (!k || used.has(k)) return "";
    used.add(k);
    return k;
  });
  list.forEach((_, i) => {
    if (keys[i]) return;
    const k = prev.keys[i];
    keys[i] = k && !used.has(k) ? k : `k${nextKey++}`;
    used.add(keys[i]);
  });
  setPrev({ list, keys });
  return keys;
};

type RowProps<T> = {
  item: T;
  index: number;
  count: number;
  path: string;
  noun: string;
  setList: SetList<T>;
  label: (item: T) => string;
  sub?: (item: T) => string;
  Body: ComponentType<BodyProps<T>>;
  onRemove: (index: number, name: string) => void;
};

/**
 * Renders one entry of a list as a collapsible row with move, remove and body controls.
 * @param props - the item, its index and count, path, list setter, label and sub text functions,
 *   body component and remove handler
 */
const RowInner = <T,>({
  item,
  index,
  count,
  path,
  noun,
  setList,
  label,
  sub,
  Body,
  onRemove,
}: RowProps<T>) => {
  const help = useHelp();
  const id = useId();
  const name = label(item);
  const detail = sub?.(item);
  // Open state lives here so typing a title does not collapse the entry.
  const [open, setOpen] = useState(() => !name || jumpsInto(path));
  useEffect(() => onJump(() => jumpsInto(path) && setOpen(true)), [path]);
  const put = useCallback(
    (fn: (item: T) => T, step?: boolean) =>
      setList((list) => list.map((x, j) => (j === index ? fn(x) : x)), step),
    [index, setList],
  );
  const move = (d: number) => {
    setList((list) => {
      const next = [...list];
      [next[index], next[index + d]] = [next[index + d], next[index]];
      return next;
    }, true);
    focusSoon([
      `[data-path="${path.replace(/\[\d+\]$/, `[${index + d}]`)}"] > div > [data-act="${d < 0 ? "up" : "down"}"]`,
    ]);
  };
  const notes = help.under(path);
  const what = `${noun} ${index + 1}${name ? `, ${name}` : ""}`;
  return (
    <li className="min-w-0 border border-line" data-path={path}>
      <div className={cx("flex items-center gap-g1 pr-g1", open && "bg-surface")}>
        <button
          type="button"
          data-focus
          aria-expanded={open}
          aria-controls={id}
          className="flex min-h-10 min-w-0 flex-1 cursor-pointer items-center gap-g2 px-g2 py-g2 text-left hover:bg-surface focus-visible:-outline-offset-2"
          onClick={() => setOpen(!open)}
        >
          <span aria-hidden="true" className="w-[1ch] shrink-0 text-muted">
            {open ? "-" : "+"}
          </span>
          <span className="min-w-0 flex-1">
            <span className={cx("block truncate", !name && "text-muted")}>
              {name || `new ${noun}`}
            </span>
            {detail && <span className="block truncate text-muted text-xs">{detail}</span>}
          </span>
          {notes > 0 && (
            <Badge tone="warn" className="shrink-0">
              {notes} {notes === 1 ? "note" : "notes"}
            </Badge>
          )}
        </button>
        {count > 1 && (
          <>
            <IconButton
              act="up"
              label={`move ${what} up`}
              off={index === 0}
              onClick={() => move(-1)}
            >
              ↑
            </IconButton>
            <IconButton
              act="down"
              label={`move ${what} down`}
              off={index === count - 1}
              onClick={() => move(1)}
            >
              ↓
            </IconButton>
          </>
        )}
      </div>
      {open && (
        <fieldset
          id={id}
          aria-label={what}
          className="grid min-w-0 animate-enter gap-x-g3 gap-y-g3 border-line border-t p-g3 sm:grid-cols-2"
        >
          <Notes path={path} className={WIDE} />
          <Body item={item} path={path} put={put} what={what} />
          <div className={cx("flex justify-end", WIDE)}>
            <Button
              variant="ghost"
              className="text-xs! hover:border-bad hover:text-bad"
              onClick={() => onRemove(index, name)}
            >
              remove {noun}
            </Button>
          </div>
        </fieldset>
      )}
    </li>
  );
};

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
  /** Second line of a collapsed entry: dates, counts. */
  sub?: (item: T) => string;
  Body: ComponentType<BodyProps<T>>;
  /** Sits inside an entry instead of in its own panel. */
  nested?: boolean;
};

/**
 * Renders a section's list of entries with an add button, using RowInner for each. Wrapped in memo
 * as Entries below.
 * @param props - title, noun, path, items, list setter, label and sub text functions and the body
 *   component
 */
const EntriesInner = <T,>({
  title,
  noun,
  path,
  items,
  setList,
  label,
  sub,
  Body,
  nested,
}: EntriesProps<T>) => {
  const toast = useToast();
  const list = items ?? (NONE as T[]);
  const keys = useKeys(list);
  const add = () => {
    setList((l) => [...l, {} as T], true);
    focusSoon([`[data-path="${path}[${list.length}]"] [role="group"] :is(input, textarea)`]);
  };
  const remove = useCallback(
    (index: number, name: string) => {
      setList((l) => l.filter((_, j) => j !== index), true);
      // The entry that takes its place, the one before it, then the add button.
      focusSoon([
        `[data-path="${path}[${index}]"] [data-focus]`,
        `[data-path="${path}[${index - 1}]"] [data-focus]`,
        `[data-add="${path}"]`,
      ]);
      toast(`removed ${name || noun}. undo brings it back`);
    },
    [setList, path, noun, toast],
  );
  const body = (
    <div data-path={path} className="min-w-0 space-y-g2">
      <Notes path={path} />
      {list.length > 0 ? (
        <ol className="space-y-g2">
          {list.map((item, i) => (
            <Row
              key={keys[i]}
              item={item}
              index={i}
              count={list.length}
              path={`${path}[${i}]`}
              noun={noun}
              setList={setList}
              label={label}
              sub={sub}
              Body={Body}
              onRemove={remove}
            />
          ))}
        </ol>
      ) : null}
      <Button variant="small" data-add={path} data-focus className="sm:min-h-7!" onClick={add}>
        + add {noun}
      </Button>
    </div>
  );
  if (nested) {
    return (
      <div className={cx("min-w-0 space-y-g2 border-line border-t pt-g3", WIDE)}>
        <h3 className={LABEL}>{title}</h3>
        {body}
      </div>
    );
  }
  return (
    <Panel
      title={title}
      aside={list.length > 0 ? <span className="tabular-nums">{list.length}</span> : undefined}
    >
      {body}
    </Panel>
  );
};

// Memoised: a section re-renders only when its own list changes.
export const Entries = memo(EntriesInner) as typeof EntriesInner;
