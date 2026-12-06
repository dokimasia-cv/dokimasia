/**
 * @file src/components/ui/index.ts
 * @desc Barrel for the UI primitives. Hook-free except toast, so server components can import it.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

export { Badge, type Tone, toneClass } from "./badge";
export { Button, FileButton, type Variant } from "./button";
export { Check, RadioRow, Segmented } from "./choice";
export { Confirm } from "./confirm";
export { Field, Input, Select, Textarea } from "./field";
export { Icon, type IconName } from "./icon";
export { DotList, type Term, TermList } from "./lists";
export { Menu } from "./menu";
export { Meter } from "./meter";
export { Panel } from "./panel";
export { Alert, Empty, Loading, Skeleton, Spinner } from "./status";
export * from "./styles";
export { type TabItem, TabPanel, Tabs } from "./tabs";
export { ToastProvider, useToast } from "./toast";
