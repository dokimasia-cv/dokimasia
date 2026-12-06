/**
 * @file src/components/features/behavioral/practice.tsx
 * @desc The behavioral interview tab: practice questions by level and theme, past answers, and a
 *       story library with coverage per theme.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import { FindingList } from "@/components/features/grade/findings";
import { ScoreLine } from "@/components/features/grade/score-line";
import {
  Alert,
  Badge,
  Button,
  Check,
  Confirm,
  Empty,
  Field,
  HINT,
  Input,
  LINK,
  Panel,
  Segmented,
  Select,
  Textarea,
} from "@/components/ui";
import { useRevealFocus } from "@/hooks/use-reveal-focus";
import { Link } from "@/i18n/navigation";
import { type AnswerCheck, answerWords, checkAnswer, WPM } from "@/lib/behavioral/check";
import {
  LEVELS,
  type Level,
  QUESTIONS,
  SOURCES,
  THEMES,
  type ThemeId,
  themeOf,
} from "@/lib/behavioral/questions";
import { draftFrom, newStory, STAR, type Story, storyIdeas } from "@/lib/behavioral/stories";
import { useBehavioral } from "@/lib/behavioral/use-behavioral";
import { useLibrary } from "@/lib/store/use-library";
import { cx } from "@/lib/utils/cx";

const VIEWS = ["practice", "stories"] as const;
type View = (typeof VIEWS)[number];
/**
 * Look up a question source by id.
 * @param id - source id from a question
 * @returns the matching source, or undefined when none matches
 */
const sourceOf = (id: string) => SOURCES.find((s) => s.id === id);
/**
 * Format a number of seconds as m:ss for the answer timer.
 * @param s - elapsed seconds
 * @returns the time as text, with seconds zero-padded
 */
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/**
 * Renders the behavioral tab with a switch between practice, past answers and the story library.
 */
export const Behavioral = () => {
  const data = useBehavioral();
  const [view, setView] = useState<View>("practice");
  return (
    <div>
      <Segmented
        name="view"
        legend="View"
        options={VIEWS}
        value={view}
        onChange={setView}
        className="max-w-sm"
      />
      {data.error && (
        <Alert className="mt-g4">
          Could not use this browser&apos;s storage (IndexedDB). Everything works, but nothing is
          kept once this tab closes.
        </Alert>
      )}
      <div className="mt-g5">
        {view === "practice" ? <Practice data={data} /> : <Stories data={data} />}
      </div>
    </div>
  );
};

type Data = ReturnType<typeof useBehavioral>;

/**
 * Renders the practice view: a question picker filtered by level and theme, a timed answer box and
 * the past answers for that question.
 * @param props - the saved behavioral data
 */
const Practice = ({ data }: { data: Data }) => {
  const [level, setLevel] = useState<Level>("mid");
  const [theme, setTheme] = useState<ThemeId | "any">("any");
  const pool = useMemo(
    () =>
      QUESTIONS.filter((q) => q.levels.includes(level) && (theme === "any" || q.theme === theme)),
    [level, theme],
  );
  const [questionId, setQuestionId] = useState(QUESTIONS[0].id);
  const question = pool.find((q) => q.id === questionId) ?? pool[0];
  const [text, setText] = useState("");
  const [result, setResult] = useState<AnswerCheck | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const resultRef = useRevealFocus<HTMLDivElement>(!!result);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [running]);

  const reset = () => {
    setText("");
    setResult(null);
    setSeconds(0);
    setRunning(false);
  };
  const another = () => {
    const rest = pool.filter((q) => q.id !== question?.id);
    if (rest.length) setQuestionId(rest[Math.floor(Math.random() * rest.length)].id);
    reset();
  };
  const check = () => {
    if (!question) return;
    setRunning(false);
    const r = checkAnswer(text, { theme: question.theme, level });
    setResult(r);
    if (r.words >= 20)
      data.addAnswer({
        id: crypto.randomUUID(),
        questionId: question.id,
        level,
        text,
        score: r.score,
        seconds,
        at: Date.now(),
      });
  };

  const words = answerWords(text).length;
  const matching = data.stories.filter((s) => question && s.themes.includes(question.theme));
  const past = data.answers.filter((a) => a.questionId === question?.id);
  const t = question ? themeOf(question.theme) : null;
  const src = question ? sourceOf(question.source) : null;

  return (
    <div className="grid gap-x-g6 gap-y-g5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-end gap-g3">
          <Segmented
            name="level"
            legend="Level you are interviewing for"
            options={LEVELS}
            value={level}
            onChange={(l) => {
              setLevel(l);
              reset();
            }}
            className="min-w-0 basis-full sm:basis-auto"
          />
          <Field label="theme" className="w-44">
            <Select
              value={theme}
              onChange={(e) => {
                setTheme(e.target.value as ThemeId | "any");
                reset();
              }}
            >
              <option value="any">any</option>
              {THEMES.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </Select>
          </Field>
          <Button onClick={another} disabled={pool.length < 2}>
            another question
          </Button>
        </div>

        {question && t && (
          <>
            <p className="mt-g5 text-lg leading-snug sm:text-xl" aria-live="polite">
              {question.text}
            </p>
            <p className="mt-g2 text-muted text-xs">
              {t.name}
              {question.askedBy.length > 0 && <> · reported at {question.askedBy.join(", ")}</>}
              {src && (
                <>
                  {" "}
                  ·{" "}
                  <a className={LINK} href={src.url} target="_blank" rel="noreferrer">
                    {src.by}
                  </a>
                </>
              )}
            </p>

            {matching.length > 0 && !text && (
              <div className="mt-g4 flex flex-wrap items-center gap-g2 text-sm">
                <span className="text-muted">start from a story:</span>
                {matching.map((s) => (
                  <Button key={s.id} variant="ghost" onClick={() => setText(draftFrom(s))}>
                    {s.title}
                  </Button>
                ))}
              </div>
            )}

            <div className="mt-g4 flex flex-wrap items-center gap-g3">
              <Button onClick={() => setRunning((r) => !r)}>
                {running ? "pause" : seconds ? "resume" : "start timer"}
              </Button>
              <span
                className={cx(
                  "tabular-nums",
                  seconds > 180 ? "text-bad" : seconds >= 120 ? "text-good" : "text-muted",
                )}
                role="timer"
                aria-label="time talking"
              >
                {clock(seconds)}
              </span>
              <span className={HINT}>
                Say it out loud first, then type what you said. Aim for two to three minutes.
              </span>
            </div>

            <Field
              label="your answer"
              className="mt-g4"
              hint={`${words} words · about ${clock(Math.round((words / WPM) * 60))} spoken at ${WPM} words a minute`}
            >
              <Textarea
                rows={12}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setResult(null);
                }}
                placeholder="What happened, what you were on the hook for, what you did, how it ended, what you do differently now."
              />
            </Field>
            <div className="mt-g3 flex gap-g2">
              <Button variant="primary" onClick={check} disabled={words < 20}>
                check answer
              </Button>
              {text && (
                <Button variant="ghost" onClick={reset}>
                  clear
                </Button>
              )}
            </div>

            {result && (
              <div ref={resultRef} tabIndex={-1} className="mt-g5 space-y-g5 outline-none">
                <ScoreLine
                  label="answer"
                  score={result.score}
                  hint="from the checks below; the interviewer's follow-ups matter more"
                />
                <FindingList findings={result.findings} />
                <Panel title="what they listen for">
                  <p className="max-w-prose">{t.listensFor}</p>
                </Panel>
                <Panel title="now answer these out loud">
                  <p className={HINT}>
                    Most of a behavioral round is follow-ups. Meta spends 35 minutes on 5 or 6
                    questions.
                  </p>
                  <ol className="mt-g3 list-decimal space-y-g2 pl-g4">
                    {t.followUps.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ol>
                </Panel>
              </div>
            )}
          </>
        )}
        {!question && (
          <Empty className="mt-g5">
            No question fits that level and theme. Pick another theme.
          </Empty>
        )}
      </div>

      <aside className="min-w-0 space-y-g5 self-start">
        <Panel title="past answers" aside={past.length || undefined}>
          {past.length ? (
            <ul className="space-y-g2">
              {past.map((a) => (
                <li key={a.id} className="flex items-center gap-g2">
                  <span className="tabular-nums">{a.score}</span>
                  <span className="min-w-0 flex-1 truncate text-muted text-xs">
                    {new Date(a.at).toLocaleDateString()} · {a.level}
                    {a.seconds ? ` · ${clock(a.seconds)}` : ""}
                  </span>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setText(a.text);
                      setResult(null);
                    }}
                  >
                    load
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label="Delete this answer"
                    onClick={() => data.removeAnswer(a.id)}
                  >
                    <span aria-hidden="true">✕</span>
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={HINT}>Checked answers to this question are kept here, in this browser.</p>
          )}
        </Panel>
        <Coverage stories={data.stories} />
      </aside>
    </div>
  );
};

/**
 * Renders a panel counting how many saved stories cover each interview theme, so gaps show up.
 * @param props - the saved stories
 */
const Coverage = ({ stories }: { stories: Story[] }) => {
  return (
    <Panel title="story coverage" aside={stories.length || undefined}>
      <ul className="grid grid-cols-2 gap-x-g4 gap-y-g1">
        {THEMES.map((t) => {
          const n = stories.filter((s) => s.themes.includes(t.id)).length;
          return (
            <li key={t.id} className="flex justify-between gap-g2">
              <span className={n ? "" : "text-muted"}>{t.name}</span>
              <Badge tone={n ? "good" : "warn"}>{n || "none"}</Badge>
            </li>
          );
        })}
      </ul>
      <p className={cx(HINT, "mt-g3")}>
        A common rule of thumb is 6 to 8 stories that each cover two or three themes. No study sets
        the number.
      </p>
    </Panel>
  );
};

/**
 * Renders the story library: saved stories, ideas drawn from the current resume, and the form to
 * add, edit or delete a story.
 * @param props - the saved behavioral data
 */
const Stories = ({ data }: { data: Data }) => {
  const lib = useLibrary();
  const resume = lib.current?.resume;
  const ideas = useMemo(() => (resume ? storyIdeas(resume) : []), [resume]);
  const used = new Set(data.stories.map((s) => s.result));
  const [deleting, setDeleting] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const add = (s: Story) => {
    data.saveStory(s, true);
    setOpen(s.id);
  };

  return (
    <div className="grid gap-x-g6 gap-y-g5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div className="min-w-0 space-y-g4">
        <div className="flex flex-wrap items-center gap-g3">
          <Button variant="primary" onClick={() => add(newStory())}>
            new story
          </Button>
          <span className={HINT}>
            Write each story once in parts. Practice pulls them in as a starting draft.
          </span>
        </div>
        {data.ready && !data.stories.length && (
          <Empty>No stories yet. Start from a resume bullet on the right, or a blank one.</Empty>
        )}
        {data.stories.map((s) => (
          <details
            key={s.id}
            open={open === s.id}
            onToggle={(e) => e.currentTarget.open && setOpen(s.id)}
            className="border border-line"
          >
            <summary className="flex cursor-pointer flex-wrap items-center gap-g2 px-g3 py-g2">
              <span className="min-w-0 flex-1 font-medium">{s.title || "untitled"}</span>
              {s.themes.map((t) => (
                <Badge key={t}>{themeOf(t).name}</Badge>
              ))}
            </summary>
            <div className="space-y-g4 border-line border-t px-g3 py-g4">
              <Field label="title">
                <Input
                  value={s.title}
                  onChange={(e) =>
                    data.saveStory({ ...s, title: e.target.value, updatedAt: Date.now() })
                  }
                />
              </Field>
              {STAR.map((f) => (
                <Field key={f.key} label={f.label} hint={f.hint}>
                  <Textarea
                    rows={f.key === "action" ? 5 : 2}
                    value={s[f.key]}
                    onChange={(e) =>
                      data.saveStory({ ...s, [f.key]: e.target.value, updatedAt: Date.now() })
                    }
                  />
                </Field>
              ))}
              <fieldset>
                <legend className="text-muted text-xs">questions it answers</legend>
                <div className="mt-g1 grid grid-cols-2 sm:grid-cols-3">
                  {THEMES.map((t) => (
                    <Check
                      key={t.id}
                      checked={s.themes.includes(t.id)}
                      onChange={(on) =>
                        data.saveStory({
                          ...s,
                          themes: on ? [...s.themes, t.id] : s.themes.filter((x) => x !== t.id),
                          updatedAt: Date.now(),
                        })
                      }
                    >
                      {t.name}
                    </Check>
                  ))}
                </div>
              </fieldset>
              {deleting === s.id ? (
                <Confirm
                  label="Delete story"
                  action="delete"
                  onConfirm={() => {
                    data.removeStory(s.id);
                    setDeleting(null);
                  }}
                  onCancel={() => setDeleting(null)}
                >
                  Delete &ldquo;{s.title}&rdquo;? This cannot be undone.
                </Confirm>
              ) : (
                <Button variant="ghost" onClick={() => setDeleting(s.id)}>
                  delete story
                </Button>
              )}
            </div>
          </details>
        ))}
      </div>
      <aside className="min-w-0 space-y-g5 self-start">
        <Coverage stories={data.stories} />
        <Panel title="ideas from your resume">
          {!lib.ready ? null : !resume ? (
            <p className={HINT}>
              <Link className={LINK} href="/">
                Open a resume
              </Link>{" "}
              and its strongest bullets show up here as story starters.
            </p>
          ) : ideas.length ? (
            <ul className="space-y-g3">
              {ideas.map((i) => (
                <li key={i.bullet}>
                  <p className="text-muted text-xs">{i.title}</p>
                  <p className="break-words">{i.bullet}</p>
                  <div className="mt-g1 flex flex-wrap items-center gap-g1">
                    {i.themes.slice(0, 3).map((t) => (
                      <Badge key={t}>{themeOf(t).name}</Badge>
                    ))}
                    <Button
                      variant="ghost"
                      className="ml-auto"
                      disabled={used.has(i.bullet)}
                      onClick={() => add(newStory(i))}
                    >
                      {used.has(i.bullet) ? "added" : "add"}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className={HINT}>
              No bullet in &ldquo;{lib.current?.name}&rdquo; reads like a story yet. Bullets with an
              action and a number make the best ones.
            </p>
          )}
        </Panel>
      </aside>
    </div>
  );
};
