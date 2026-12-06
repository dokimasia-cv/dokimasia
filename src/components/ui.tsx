// Shared UI primitives. No hooks in this file, so both server and client
// components can import it; the stateful pieces live in toast.tsx.
import type { ComponentProps, KeyboardEvent, ReactNode } from "react";

export { ToastProvider, useToast } from "./toast";

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

// Class-name constants, for places that need the look on their own element.
// Controls are 40px tall on touch screens and 32px from the sm breakpoint.
const CONTROL = "min-h-10 sm:min-h-8";
// Fields get a fixed height too, so a select and an input in one row line up in every browser.
const FIELD_H = "h-10 sm:h-8";
export const BUTTON = `inline-flex ${CONTROL} cursor-pointer select-none items-center justify-center gap-g2 whitespace-nowrap border border-edge bg-bg px-g3 text-sm text-fg transition-colors duration-100 hover:border-fg hover:bg-surface active:bg-line disabled:cursor-not-allowed disabled:opacity-45 aria-disabled:cursor-not-allowed aria-disabled:opacity-45`;
export const BUTTON_PRIMARY = `inline-flex ${CONTROL} cursor-pointer select-none items-center justify-center gap-g2 whitespace-nowrap border border-fg bg-fg px-g3 text-sm text-bg transition-opacity duration-100 hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-45`;
export const BUTTON_GHOST = `inline-flex ${CONTROL} cursor-pointer select-none items-center justify-center gap-g2 whitespace-nowrap border border-transparent px-g2 text-sm text-muted transition-colors duration-100 hover:border-line hover:text-fg disabled:cursor-not-allowed disabled:opacity-45`;
export const BUTTON_DANGER = `inline-flex ${CONTROL} cursor-pointer select-none items-center justify-center gap-g2 whitespace-nowrap border border-bad bg-bg px-g3 text-sm text-bad transition-colors duration-100 hover:bg-bad hover:text-bg disabled:cursor-not-allowed disabled:opacity-45`;
export const BUTTON_SMALL =
  "inline-flex min-h-10 min-w-10 cursor-pointer select-none items-center justify-center gap-g1 whitespace-nowrap border border-edge bg-bg px-g2 text-xs text-fg transition-colors duration-100 hover:border-fg hover:bg-surface disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-6 sm:min-w-0";
// 16px text on touch screens stops iOS zooming into focused fields.
export const INPUT = `${CONTROL} ${FIELD_H} w-full min-w-0 border border-edge bg-field px-g2 text-base text-fg placeholder:text-muted hover:border-fg sm:text-sm`;
export const SELECT = `select ${CONTROL} ${FIELD_H} min-w-0 max-w-full cursor-pointer appearance-none rounded-none border border-edge bg-field pl-g2 pr-g5 text-base text-fg hover:border-fg sm:text-sm`;
export const TEXTAREA =
  "w-full min-w-0 border border-edge bg-field p-g2 text-base leading-relaxed text-fg placeholder:text-muted hover:border-fg sm:text-sm";
export const LABEL = "text-xs text-muted";
export const HINT = "max-w-prose text-xs text-muted";
export const LINK = "text-accent underline decoration-1 underline-offset-2 hover:decoration-2";
export const ERROR = "border border-bad bg-bad/10 px-g3 py-g2 text-bad";

type Variant = "default" | "primary" | "ghost" | "danger" | "small";
const VARIANTS: Record<Variant, string> = {
  default: BUTTON,
  primary: BUTTON_PRIMARY,
  ghost: BUTTON_GHOST,
  danger: BUTTON_DANGER,
  small: BUTTON_SMALL,
};

export function Button({
  variant = "default",
  busy,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ComponentProps<"button"> & { variant?: Variant; busy?: boolean }) {
  return (
    <button
      type={type}
      className={cx(VARIANTS[variant], className)}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...rest}
    >
      {busy && <Spinner />}
      {children}
    </button>
  );
}

// A button that opens the file chooser. The input stays in the label so the
// whole control is one focus stop.
export function FileButton({
  accept,
  onFile,
  busy,
  variant = "default",
  className,
  children,
}: {
  accept: string;
  onFile: (file: File | undefined) => void;
  busy?: boolean;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label
      className={cx(
        VARIANTS[variant],
        "focus-within:outline-2 focus-within:outline-accent focus-within:outline-offset-2",
        busy && "pointer-events-none opacity-45",
        className,
      )}
    >
      <input
        type="file"
        accept={accept}
        className="sr-only"
        disabled={busy}
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {busy && <Spinner />}
      {children}
    </label>
  );
}

export function Input({ className, ...rest }: ComponentProps<"input">) {
  return <input className={cx(INPUT, className)} {...rest} />;
}

export function Select({ className, ...rest }: ComponentProps<"select">) {
  return <select className={cx(SELECT, className)} {...rest} />;
}

export function Textarea({ className, ...rest }: ComponentProps<"textarea">) {
  return <textarea className={cx(TEXTAREA, className)} {...rest} />;
}

// Visible label above one control. Wraps it, so no ids are needed.
export function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cx("flex min-w-0 flex-col gap-g1", className)}>
      <span className={LABEL}>{label}</span>
      {children}
      {hint && <span className={HINT}>{hint}</span>}
    </label>
  );
}

export type Tone = "good" | "ok" | "bad" | "warn" | "muted";
const TONE_TEXT: Record<Tone, string> = {
  good: "text-good",
  ok: "text-warn",
  warn: "text-warn",
  bad: "text-bad",
  muted: "text-muted",
};
const TONE_BORDER: Record<Tone, string> = {
  good: "border-good",
  ok: "border-warn",
  warn: "border-warn",
  bad: "border-bad",
  muted: "border-line",
};

export function toneClass(tone: Tone): string {
  return TONE_TEXT[tone];
}

// Small bordered label. The text carries the meaning; colour only backs it up.
export function Badge({
  tone = "muted",
  className,
  children,
  title,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cx(
        "inline-flex items-center whitespace-nowrap border px-g2 text-xs leading-5",
        TONE_TEXT[tone],
        TONE_BORDER[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

// Thin segmented bar for a 0 to 100 value.
export function Meter({
  value,
  max = 100,
  tone = "muted",
  label,
  className,
}: {
  value: number;
  max?: number;
  tone?: Tone;
  label: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={cx("h-2 w-full bg-line/60", className)}
    >
      <div className={cx("meter-fill h-full", TONE_TEXT[tone])} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-g2">
      <span className="spinner" aria-hidden="true" />
      {label}
    </span>
  );
}

// Loading line in the terminal idiom: "| loading saved resumes".
export function Loading({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p role="status" className={cx("text-muted", className)}>
      <Spinner label={undefined} /> {children}
    </p>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx("skeleton h-4", className)} />;
}

export function Alert({ children, className }: { children: ReactNode; className?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className={cx(ERROR, "flex gap-g2", className)}>
      <span aria-hidden="true">✕</span>
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

export function Empty({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("text-muted", className)}>{children}</p>;
}

export type TabItem<T extends string> = { id: T; label: ReactNode };

// Tabs with roving tabindex. Arrow keys, Home and End move and select.
// Pair each tab with <TabPanel idBase={...} id={...}>.
export function Tabs<T extends string>({
  idBase,
  label,
  tabs,
  value,
  onChange,
  className,
  size = "md",
}: {
  idBase: string;
  label: string;
  tabs: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  className?: string;
  size?: "sm" | "md";
}) {
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = tabs.findIndex((t) => t.id === value);
    const next =
      e.key === "ArrowRight"
        ? (i + 1) % tabs.length
        : e.key === "ArrowLeft"
          ? (i - 1 + tabs.length) % tabs.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? tabs.length - 1
              : -1;
    if (next < 0) return;
    e.preventDefault();
    onChange(tabs[next].id);
    const el = e.currentTarget.querySelector<HTMLElement>(
      `#${CSS.escape(`${idBase}-tab-${tabs[next].id}`)}`,
    );
    el?.focus();
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cx("flex overflow-x-auto", className)}
      onKeyDown={onKeyDown}
    >
      {tabs.map((t) => {
        const on = t.id === value;
        return (
          <button
            key={t.id}
            id={`${idBase}-tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={on}
            aria-controls={`${idBase}-panel-${t.id}`}
            tabIndex={on ? 0 : -1}
            className={cx(
              "shrink-0 cursor-pointer whitespace-nowrap transition-colors duration-100 focus-visible:-outline-offset-2",
              size === "md" ? "min-h-10 px-g2 sm:px-g4" : "min-h-10 px-g3 text-xs sm:min-h-8",
              on ? "bg-fg text-bg" : "text-muted hover:bg-surface hover:text-fg",
            )}
            onClick={() => onChange(t.id)}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({
  idBase,
  id,
  className,
  children,
}: {
  idBase: string;
  id: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="tabpanel"
      id={`${idBase}-panel-${id}`}
      aria-labelledby={`${idBase}-tab-${id}`}
      tabIndex={-1}
      className={cx("animate-enter", className)}
    >
      {children}
    </div>
  );
}

// Dropdown built on <details>, for secondary actions on small screens.
// Clicking any button inside closes it.
export function Menu({
  label,
  className,
  children,
}: {
  label: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <details
      className={cx("relative", className)}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("[data-menu-item]"))
          e.currentTarget.removeAttribute("open");
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.currentTarget.removeAttribute("open");
        e.currentTarget.querySelector("summary")?.focus();
      }}
    >
      <summary className={cx(BUTTON, "list-none [&::-webkit-details-marker]:hidden")}>
        {label}
      </summary>
      <div className="absolute right-0 z-20 mt-g1 flex w-48 flex-col border border-edge bg-bg p-g1 shadow-[4px_4px_0_0_var(--line)]">
        {children}
      </div>
    </details>
  );
}

export const MENU_ITEM =
  "flex min-h-10 w-full cursor-pointer items-center gap-g2 px-g3 text-left text-sm hover:bg-surface disabled:opacity-45";
