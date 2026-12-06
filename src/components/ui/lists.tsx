/**
 * @file src/components/ui/lists.tsx
 * @desc Dot list and term list: the two list shapes pages repeat.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { ReactNode } from "react";
import { cx } from "@/lib/utils/cx";

/**
 * Plain list with a middle dot before each item.
 * @param props.items - item texts; each must be unique (used as key)
 */
export const DotList = ({ items, className }: { items: string[]; className?: string }) => (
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

/** One row of a TermList: `name` is the key and, unless `term` is given, the term shown. */
export type Term = { name: string; text: ReactNode; term?: ReactNode };

/** Props of TermList. */
type TermListProps = {
  rows: Term[];
  /** Grid column classes; default an 11ch term column beside the text. */
  grid?: string;
  className?: string;
};

/**
 * Definition list drawn as ruled rows: term on the left, muted text on the right.
 */
export const TermList = ({
  rows,
  grid = "grid-cols-[11ch_minmax(0,1fr)]",
  className,
}: TermListProps) => (
  <dl className={cx("border-line border-t", className)}>
    {rows.map((r) => (
      <div key={r.name} className={cx("grid gap-x-g4 border-line border-b py-g3", grid)}>
        <dt>{r.term ?? r.name}</dt>
        <dd className="text-muted">{r.text}</dd>
      </div>
    ))}
  </dl>
);
