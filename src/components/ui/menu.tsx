/**
 * @file src/components/ui/menu.tsx
 * @desc Dropdown menu built on details, for secondary actions on small screens.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { ReactNode } from "react";
import { cx } from "@/lib/utils/cx";
import { BUTTON } from "./styles";

/** Props of Menu. */
type MenuProps = { label: ReactNode; className?: string; children: ReactNode };

/**
 * Dropdown built on <details>. Clicking any element marked data-menu-item closes it,
 * and Escape closes it and returns focus to the toggle. Style rows with MENU_ITEM.
 */
export const Menu = ({ label, className, children }: MenuProps) => (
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
