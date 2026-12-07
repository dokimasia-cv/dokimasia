/**
 * @file src/components/ui/icon.tsx
 * @desc Icon drawn from an SVG file in public/icons with a CSS mask, so it takes the text colour.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { BASE_PATH } from "@/const/site";
import { cx } from "@/lib/utils/cx";

/** Icons in public/icons. Add a file there before adding its name here. */
export type IconName = "github" | "language";

/** Props of Icon. */
type IconProps = { name: IconName; className?: string };

/**
 * Decorative icon in the current text colour. Hidden from screen readers:
 * give the link or button around it its own accessible name.
 */
export const Icon = ({ name, className }: IconProps) => (
  <span
    aria-hidden="true"
    className={cx("inline-block size-4 shrink-0 bg-current", className)}
    style={{
      maskImage: `url(${BASE_PATH}/icons/${name}.svg)`,
      maskSize: "contain",
      maskRepeat: "no-repeat",
      maskPosition: "center",
    }}
  />
);
