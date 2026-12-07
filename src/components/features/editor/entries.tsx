/**
 * @file src/components/features/editor/entries.tsx
 * @desc A list of resume entries as collapsible rows, with add, move, remove and undo, and keys
 *       that follow an entry through reorders and edits.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { type ComponentType, memo, useCallback, useEffect, useId, useState } from "react";
import { Badge, Button, LABEL, Panel, useToast } from "@/components/ui";
import type { Translator } from "@/i18n/client";
import { useT } from "@/i18n/client";
import type { Messages } from "@/i18n/types";
import { cx } from "@/lib/utils/cx";
import { useHelp } from "./context";
import { type BodyProps, IconButton, Notes, type SetList, WIDE } from "./fields";
import { focusSoon, jumpsInto, onJump } from "./jump";

/** The editor translator, handed to sub-line helpers. */
type EditorT = Translator<Messages["editor"]>;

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
  sub?: (item: T, t: EditorT) => string;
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
  const t = useT("editor");
  const id = useId();
  const name = label(item);
  const detail = sub?.(item, t);
  const nounName = t.dynamic(`nouns.${noun}.name`);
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
  const what = name
    ? t("entry.whatNamed", { noun: nounName, n: index + 1, name })
    : t("entry.what", { noun: nounName, n: index + 1 });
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
              {name || t.dynamic(`nouns.${noun}.new`)}
            </span>
            {detail && <span className="block truncate text-muted text-xs">{detail}</span>}
          </span>
          {notes > 0 && (
            <Badge tone="warn" className="shrink-0">
              {t("entry.notes", { n: notes })}
            </Badge>
          )}
        </button>
        {count > 1 && (
          <>
            <IconButton
              act="up"
              label={t("entry.moveUp", { what })}
              off={index === 0}
              onClick={() => move(-1)}
            >
              ↑
            </IconButton>
            <IconButton
              act="down"
              label={t("entry.moveDown", { what })}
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
              onClick={() => onRemove(index, name || nounName)}
            >
              {t.dynamic(`nouns.${noun}.remove`)}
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
  /** Key of the entry's noun under "nouns" in editor.json: "role", "project". */
  noun: string;
  /** Path of the list in the resume: "work", "work[0].engagements". */
  path: string;
  items?: T[];
  setList: SetList<T>;
  label: (item: T) => string;
  /** Second line of a collapsed entry: dates, counts. */
  sub?: (item: T, t: EditorT) => string;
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
  const t = useT("editor");
  const list = items ?? (NONE as T[]);
  const keys = useKeys(list);
  const add = () => {
    setList((l) => [...l, {} as T], true);
    focusSoon([`[data-path="${path}[${list.length}]"] fieldset :is(input, textarea)`]);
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
      toast(t("entry.removed", { name }));
    },
    [setList, path, toast, t],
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
        {t.dynamic(`nouns.${noun}.add`)}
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
