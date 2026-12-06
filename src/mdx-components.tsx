/**
 * @file src/mdx-components.tsx
 * @desc Required by @next/mdx at this path: hands MDX pages their styled elements.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { MDXComponents } from "mdx/types";
import { MDX_COMPONENTS } from "@/components/layout/mdx";

/**
 * Next calls this for every MDX page.
 * @returns the styled element map
 */
export const useMDXComponents = (): MDXComponents => MDX_COMPONENTS;
