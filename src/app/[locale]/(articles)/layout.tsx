/**
 * @file src/app/(articles)/layout.tsx
 * @desc Shared frame for every page in the (articles) group.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { ArticleShell } from "@/components/layout/shells";

/**
 * Wraps each page of the group in its frame. The group adds nothing to the URL.
 */
const Layout = ({ children }: LayoutProps<"/">) => <ArticleShell>{children}</ArticleShell>;

export default Layout;
