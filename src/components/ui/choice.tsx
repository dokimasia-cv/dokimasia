/**
 * @file src/components/ui/choice.tsx
 * @desc Checkbox row, radio row and segmented radio group.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { ReactNode } from "react";
import { cx } from "@/lib/utils/cx";
import { BOX } from "./styles";

/** Props of Check. */
type CheckProps = { checked: boolean; onChange: (v: boolean) => void; children: ReactNode };

/**
 * Checkbox with its label text beside it, the whole row clickable.
 */
export const Check = ({ checked, onChange, children }: CheckProps) => (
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

/** Props of RadioRow. */
type RadioRowProps = {
  /** Group name shared by every row of one group. */
  name: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  children: ReactNode;
};

/**
 * One option of a radio group, drawn as a bordered row. Wrap the group in a fieldset.
 */
export const RadioRow = ({ name, checked, disabled, onChange, children }: RadioRowProps) => (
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

/** Props of Segmented. */
type SegmentedProps<T extends string> = {
  name: string;
  /** Group name read by screen readers. */
  legend: string;
  options: readonly T[];
  /** Text for an option, when it differs from its value. */
  label?: (o: T) => ReactNode;
  value?: T;
  onChange: (v: T) => void;
  className?: string;
};

/**
 * Radio group drawn as one row of cells. The native inputs keep arrow-key behaviour.
 */
export const Segmented = <T extends string>({
  name,
  legend,
  options,
  label = (o) => o,
  value,
  onChange,
  className,
}: SegmentedProps<T>) => (
  <fieldset className={cx("flex min-w-0", className)}>
    <legend className="sr-only">{legend}</legend>
    {options.map((o) => (
      <label
        key={o}
        className={cx(
          "-ml-px flex min-h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-g1 border px-g2 text-center transition-colors duration-100 first:ml-0 has-[:focus-visible]:z-[2] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent has-[:focus-visible]:outline-offset-2 sm:min-h-8 sm:px-g3",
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
        {label(o)}
      </label>
    ))}
  </fieldset>
);
