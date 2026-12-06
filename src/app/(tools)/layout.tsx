/**
 * @file src/app/(tools)/layout.tsx
 * @desc Shared frame for every page in the (tools) group.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { ToolShell } from "@/components/layout/shells";

/**
 * Wraps each page of the group in its frame. The group adds nothing to the URL.
 */
const Layout = ({ children }: LayoutProps<"/">) => <ToolShell>{children}</ToolShell>;

export default Layout;
