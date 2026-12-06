"use client";

// The few pieces the take-home pages need on top of components/ui.tsx:
// checkbox and radio rows, the locked placeholder and the reveal focus hook.
import { type ReactNode, useEffect, useRef } from "react";
import { rate } from "@/components/scores";
import { Badge, Button, cx, Meter } from "@/components/ui";

const BOX =
  "mt-g1 size-4 shrink-0 cursor-pointer accent-[var(--fg)] disabled:cursor-not-allowed sm:mt-0.5";

export function Check({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="grid cursor-pointer grid-cols-[1.25rem_minmax(0,1fr)] gap-x-g2 py-g2 sm:py-0.5">
      <input
        type="checkbox"
        className={BOX}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="min-w-0 break-words">{children}</span>
    </label>
  );
}

// One option of a radio group, as a bordered row. Wrap the group in a fieldset.
export function RadioRow({
  name,
  checked,
  disabled,
  onChange,
  children,
}: {
  name: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  children: ReactNode;
}) {
  return (
    <label
      className={cx(
        "grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-g2 border px-g3 py-g2 transition-colors duration-100",
        checked ? "border-fg bg-surface" : "border-line",
        disabled ? !checked && "text-muted" : "cursor-pointer hover:border-fg",
      )}
    >
      <input
        type="radio"
        className={BOX}
        name={name}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
      />
      <span className="min-w-0 break-words">{children}</span>
    </label>
  );
}

// Radio group drawn as one row of cells. The native inputs keep arrow-key behaviour.
export function Segmented<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  className,
}: {
  name: string;
  legend: string;
  options: readonly T[];
  value?: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <fieldset className={cx("flex min-w-0", className)}>
      <legend className="sr-only">{legend}</legend>
      {options.map((o) => (
        <label
          key={o}
          className={cx(
            "-ml-px flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-g1 whitespace-nowrap border px-g3 transition-colors duration-100 first:ml-0 has-[:focus-visible]:z-[2] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent has-[:focus-visible]:outline-offset-2 sm:min-h-8",
            value === o
              ? "z-[1] border-fg bg-fg text-bg"
              : "border-edge text-muted hover:border-fg hover:text-fg",
          )}
        >
          <input
            type="radio"
            className="sr-only"
            name={name}
            checked={value === o}
            onChange={() => onChange(o)}
          />
          {o}
        </label>
      ))}
    </fieldset>
  );
}

export function Bullets({ items, className }: { items: string[]; className?: string }) {
  return (
    <ul className={cx("space-y-g2", className)}>
      {items.map((x) => (
        <li key={x} className="grid grid-cols-[2ch_minmax(0,1fr)]">
          <span className="text-muted" aria-hidden="true">
            ·
          </span>
          <span className="min-w-0 break-words">{x}</span>
        </li>
      ))}
    </ul>
  );
}

// Heading at the top of every step. The tab panel around it takes focus on a step change.
export function StepHead({
  n,
  total,
  title,
  children,
}: {
  n: number;
  total: number;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-g5">
      <h2 className="font-semibold">
        <span className="font-normal text-muted">
          step {n} of {total} ·{" "}
        </span>
        {title}
      </h2>
      {children && <p className="mt-g2 max-w-prose text-muted leading-relaxed">{children}</p>}
    </div>
  );
}

// What stands in for a reveal until the user has committed an answer.
export function Locked({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cx(
        "flex flex-wrap items-baseline gap-x-g3 gap-y-g1 border border-edge border-dashed px-g3 py-g2 text-muted",
        className,
      )}
    >
      <Badge>locked</Badge>
      <span className="min-w-0 flex-1 basis-48">{children}</span>
    </div>
  );
}

export function RevealedMark({ children }: { children: ReactNode }) {
  return (
    <p className="flex flex-wrap items-center gap-x-g2 gap-y-g1 text-muted text-xs">
      <Badge tone="good">revealed</Badge>
      {children}
    </p>
  );
}

// Moves focus to the returned ref when `open` turns true after the first render,
// so a reveal is announced and the keyboard lands on it. A reload leaves focus alone.
export function useRevealFocus<T extends HTMLElement>(open: boolean) {
  const ref = useRef<T>(null);
  const was = useRef(open);
  useEffect(() => {
    if (open && !was.current) ref.current?.focus();
    was.current = open;
  }, [open]);
  return ref;
}

// A 0 to 100 score the way the resume scores show one: number, word, meter.
export function ScoreLine({
  label,
  score,
  hint,
}: {
  label: string;
  score: number;
  hint?: ReactNode;
}) {
  const r = rate(label, score);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-g3">
        <p className="min-w-0">
          {label}
          {hint && <span className="block text-muted text-xs">{hint}</span>}
        </p>
        <p className="flex shrink-0 items-baseline gap-g2">
          <span className="font-semibold text-lg tabular-nums">{score}</span>
          <span className="sr-only">out of 100,</span>
          <Badge tone={r.tone} className="min-w-[6ch] justify-center">
            {r.word}
          </Badge>
        </p>
      </div>
      <Meter className="mt-g2" value={score} tone={r.tone} label={`${label} score`} />
    </div>
  );
}

// Inline confirmation, the same shape as the resume delete.
export function Confirm({
  label,
  action,
  onConfirm,
  onCancel,
  children,
}: {
  label: string;
  action: string;
  onConfirm: () => void;
  onCancel: () => void;
  children: ReactNode;
}) {
  return (
    <div
      role="alertdialog"
      aria-label={label}
      className="flex animate-enter flex-wrap items-center gap-x-g4 gap-y-g2 border border-bad px-g3 py-g2"
      onKeyDown={(e) => {
        if (e.key === "Escape") onCancel();
      }}
    >
      <p className="min-w-0 flex-1 basis-56 break-words">{children}</p>
      <div className="flex gap-g2">
        <Button variant="danger" autoFocus onClick={onConfirm}>
          {action}
        </Button>
        <Button onClick={onCancel}>cancel</Button>
      </div>
    </div>
  );
}
