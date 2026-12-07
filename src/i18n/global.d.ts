/**
 * @file src/i18n/global.d.ts
 * @desc Tells next-intl the shape of the messages, so server translations are
 *       type-checked against the English files.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
import type { Messages } from "./types";

declare module "next-intl" {
  interface AppConfig {
    Messages: Messages;
  }
}
