/**
 * @file src/components/features/editor/bullets.tsx
 * @desc The bullet list editor: one row per bullet with live coaching on length, openers and verbs.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { Button, LABEL, Textarea } from "@/components/ui";
import { useT } from "@/i18n/client";
import { bulletHints, WORDS_GOOD, WORDS_MAX, WORDS_MIN } from "@/lib/edit/hints";
import { swapOpener } from "@/lib/edit/verbs";
import { wordsFor } from "@/lib/lang";
import { cx } from "@/lib/utils/cx";
import { useHelp } from "./context";
import { IconButton, Notes } from "./fields";

// Shown from the live hints below each row, so the grader's copy of the same finding is not repeated.
const LOCAL = new Set([
  "bullet-length",
  "weak-opener",
  "gerund-opener",
  "passive",
  "first-person",
  "filler",
]);
const MARKER = /^\s*(?:[•●▪◦‣∙·*–-]|\d+[.)])\s+/;

type Focus = { index: number; caret?: number; act?: string };
type Props = {
  label: string;
  /** Names the entry the bullets belong to, so every row has its own accessible name. */
  what: string;
  /** Path of the list: "work[0].highlights". */
  path: string;
  value?: string[];
  /** True when the role is current, which allows present tense and -ing openers. */
  current?: boolean;
  /** `step` makes the change its own undo step. */
  onChange: (next: string[] | undefined, step?: boolean) => void;
};

/**
 * Renders one text row per bullet. Enter adds a bullet, Backspace on an empty one removes it,
 * Alt+Up and Alt+Down reorder, and pasting several lines makes several bullets. The data stays a
 * plain string array.
 * @param props - label, accessible name, path, current values and the change handler
 */
export const Bullets = ({ label, what, path, value, current, onChange }: Props) => {
  const t = useT("editor", "bullets");
  const { language } = useHelp();
  const groups = wordsFor(language).swapVerbs;
  const te = useT("editor");
  const list = value ?? [];
  const root = useRef<HTMLFieldSetElement>(null);
  const focus = useRef<Focus | null>(null);
  // The row whose coaching shows: the one last focused. It changes on key focus at once but on a click only when
  // the button comes up, so the lines do not move between pressing and letting go.
  const [hot, setHot] = useState<number | null>(null);
  const pressed = useRef(false);
  const heat = (target: EventTarget) => {
    const li = (target as HTMLElement).closest("li[data-row]");
    if (li && root.current?.contains(li)) setHot(Number(li.getAttribute("data-row")));
  };

  useEffect(() => {
    const want = focus.current;
    if (!want) return;
    focus.current = null;
    const row = root.current?.querySelectorAll<HTMLElement>(":scope > ol > li")[want.index];
    const el = want.act
      ? row?.querySelector<HTMLElement>(`[data-act="${want.act}"]`)
      : row?.querySelector("textarea");
    // Nothing left to land on: the add button is always there.
    (el ?? root.current?.querySelector<HTMLElement>(":scope > [data-focus]"))?.focus();
    if (el instanceof HTMLTextAreaElement && want.caret !== undefined)
      el.setSelectionRange(want.caret, want.caret);
  });

  const commit = (next: string[], at?: Focus, step = true) => {
    focus.current = at ?? null;
    onChange(next.length ? next : undefined, step);
  };
  const remove = (i: number, at: Focus) =>
    commit(
      list.filter((_, j) => j !== i),
      at,
    );
  const move = (i: number, d: number, at: Omit<Focus, "index">) => {
    if (i + d < 0 || i + d >= list.length) return;
    const next = [...list];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    commit(next, { index: i + d, ...at });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>, i: number) => {
    const el = e.currentTarget;
    // keyCode 229 covers browsers that report the composing Enter without isComposing.
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      // Split at the caret: the text after it starts the new bullet.
      const [head, tail] = [list[i].slice(0, el.selectionStart), list[i].slice(el.selectionEnd)];
      commit([...list.slice(0, i), head.trimEnd(), tail.trimStart(), ...list.slice(i + 1)], {
        index: i + 1,
        caret: 0,
      });
    } else if (e.key === "Backspace" && !list[i]) {
      e.preventDefault();
      // Focus goes to the end of the bullet above, or to the one that moves up into first place.
      remove(i, i > 0 ? { index: i - 1, caret: list[i - 1].length } : { index: 0, caret: 0 });
    } else if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      move(i, e.key === "ArrowUp" ? -1 : 1, { caret: el.selectionStart });
    }
  };

  const onPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>, i: number) => {
    const lines = e.clipboardData
      .getData("text")
      .split(/\r?\n/)
      .map((l) => l.replace(MARKER, "").trim())
      .filter(Boolean);
    if (lines.length < 2) return;
    e.preventDefault();
    const el = e.currentTarget;
    const [head, tail] = [list[i].slice(0, el.selectionStart), list[i].slice(el.selectionEnd)];
    const pasted = [head + lines[0], ...lines.slice(1)];
    const caret = pasted[pasted.length - 1].length;
    pasted[pasted.length - 1] += tail;
    commit([...list.slice(0, i), ...pasted, ...list.slice(i + 1)], {
      index: i + pasted.length - 1,
      caret,
    });
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: keyboard users reach the same highlight through onFocus below.
    <fieldset
      ref={root}
      className="min-w-0 space-y-g2 sm:col-span-2"
      aria-label={t("label", { label, what })}
      data-path={path}
      onPointerDown={() => {
        pressed.current = true;
      }}
      onPointerUp={() => {
        pressed.current = false;
      }}
      onClick={(e) => heat(e.target)}
      onFocus={(e) => !pressed.current && heat(e.target)}
    >
      <div className="flex items-baseline justify-between gap-g3">
        <span className={LABEL}>{label}</span>
        {list.length > 0 && (
          <span className="hidden text-muted text-xs sm:inline">{t("keys")}</span>
        )}
      </div>
      <Notes path={path} />
      {list.length > 0 && (
        <ol className="space-y-g3">
          {list.map((text, i) => {
            const h = bulletHints(text, { current, language });
            const n = i + 1;
            const name = t("name", { n, total: list.length, what });
            const long = h.words > WORDS_GOOD && h.words <= WORDS_MAX;
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: rows are controlled inputs; a content key would remount the row on every keystroke.
              <li key={i} data-row={i} className="grid grid-cols-[2ch_minmax(0,1fr)] gap-x-g2">
                <span
                  aria-hidden="true"
                  className="pt-g2 text-right text-muted text-xs tabular-nums"
                >
                  {n}
                </span>
                <div className="min-w-0">
                  <Textarea
                    aria-label={name}
                    data-path={`${path}[${i}]`}
                    className="block resize-none"
                    style={{ fieldSizing: "content" } as React.CSSProperties}
                    rows={Math.max(1, Math.ceil(text.length / 60))}
                    value={text}
                    onChange={(e) =>
                      commit(
                        list.map((x, j) => (j === i ? e.target.value.replace(/\n/g, " ") : x)),
                        undefined,
                        false,
                      )
                    }
                    onKeyDown={(e) => onKeyDown(e, i)}
                    onPaste={(e) => onPaste(e, i)}
                  />
                  <div className="flex flex-wrap items-start justify-end gap-x-g2">
                    <p className="min-w-0 flex-1 basis-full pt-g1 text-muted text-xs sm:basis-0">
                      {text.trim() ? (
                        <>
                          <span className="whitespace-nowrap tabular-nums">
                            {t("words", { n: h.words })}
                          </span>
                          {h.metric ? (
                            <Hint good>{t("number")}</Hint>
                          ) : (
                            h.words >= WORDS_MIN && <Hint>{t("noNumber")}</Hint>
                          )}
                          {h.metric && h.method && <Hint good>{t("saysHow")}</Hint>}
                          {h.strong && <Hint good>{t("actionVerb")}</Hint>}
                          {h.problems.map((p) => (
                            <Hint key={p.key} bad>
                              {te.msg(p)}
                            </Hint>
                          ))}
                          {long && <Hint bad>{t("longLines")}</Hint>}
                        </>
                      ) : (
                        <span>{t("empty")}</span>
                      )}
                    </p>
                    <div className="flex shrink-0">
                      <IconButton
                        act="up"
                        label={t("moveUp", { name })}
                        off={i === 0}
                        onClick={() => move(i, -1, { act: "up" })}
                      >
                        ↑
                      </IconButton>
                      <IconButton
                        act="down"
                        label={t("moveDown", { name })}
                        off={i === list.length - 1}
                        onClick={() => move(i, 1, { act: "down" })}
                      >
                        ↓
                      </IconButton>
                      <IconButton
                        act="remove"
                        label={t("remove", { name })}
                        onClick={() =>
                          remove(i, { index: Math.min(i, list.length - 2), act: "remove" })
                        }
                      >
                        ✕
                      </IconButton>
                    </div>
                  </div>
                  {/* Coaching shows for the row in use only, so a page of bullets stays quiet. */}
                  {hot === i &&
                    text.trim() &&
                    (h.weak || (!h.metric && h.words >= WORDS_MIN) || (h.metric && !h.method)) && (
                      <div className="mt-g1 space-y-g1 border-edge border-l pl-g2 text-muted text-xs">
                        {!h.metric && h.words >= WORDS_MIN && <p>{t("tryShape")}</p>}
                        {h.metric && !h.method && <p>{t("sayHow")}</p>}
                        {/* A language with no swap verbs in its lexicon gets the note without them. */}
                        {h.weak && !groups.length && (
                          <p>{t("swapOther", { weak: h.weak.trim().toLowerCase() })}</p>
                        )}
                        {h.weak && groups.length > 0 && (
                          <details>
                            <summary className="disclosure flex min-h-10 items-center sm:min-h-6">
                              {t("swap", { weak: h.weak.trim().toLowerCase() })}
                            </summary>
                            <div className="mt-g1 space-y-g1">
                              {groups.map((g) => (
                                <div key={g.intent} className="flex flex-wrap items-center gap-g1">
                                  <span className="w-[13ch] shrink-0">
                                    {t.dynamic(`intents.${g.intent}`)}
                                  </span>
                                  {g.verbs.map((v) => (
                                    <Button
                                      key={v}
                                      variant="small"
                                      onClick={() =>
                                        commit(
                                          list.map((x, j) =>
                                            j === i ? swapOpener(x, v, language) : x,
                                          ),
                                          { index: i, caret: v.length },
                                        )
                                      }
                                    >
                                      {v.toLowerCase()}
                                    </Button>
                                  ))}
                                </div>
                              ))}
                              <p>{t("openerOnly")}</p>
                            </div>
                          </details>
                        )}
                      </div>
                    )}
                  <Notes path={`${path}[${i}]`} skip={LOCAL} className="mt-g1" />
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <Button
        variant="small"
        data-focus
        className="sm:min-h-7!"
        onClick={() => commit([...list, ""], { index: list.length })}
      >
        {t("add")}
      </Button>
    </fieldset>
  );
};

/**
 * Renders one token on a bullet's hint line. The mark carries the meaning and colour only backs it
 * up.
 * @param props - whether the token is good or bad, and its content
 */
const Hint = ({
  good,
  bad,
  children,
}: {
  good?: boolean;
  bad?: boolean;
  children: React.ReactNode;
}) => {
  const t = useT("editor", "bullets");
  return (
    <span className={cx(bad && "text-warn")}>
      <span aria-hidden="true" className="text-muted">
        {" "}
        ·{" "}
      </span>
      <span aria-hidden="true">{good ? "+ " : bad ? "! " : ""}</span>
      <span className="sr-only">{good ? t("has") : bad ? t("issue") : ""}</span>
      {children}
    </span>
  );
};
