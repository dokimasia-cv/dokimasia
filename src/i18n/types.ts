/**
 * @file src/i18n/types.ts
 * @desc Message types taken from the English files, so a key that does not exist fails tsc on
 *       both the server (next-intl) and the client (useT).
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type articles from "../../messages/en/articles.json";
import type ats from "../../messages/en/ats.json";
import type behavioral from "../../messages/en/behavioral.json";
import type certs from "../../messages/en/certs.json";
import type common from "../../messages/en/common.json";
import type compare from "../../messages/en/compare.json";
import type contributors from "../../messages/en/contributors.json";
import type editor from "../../messages/en/editor.json";
import type grade from "../../messages/en/grade.json";
import type home from "../../messages/en/home.json";
import type jobs from "../../messages/en/jobs.json";
import type letter from "../../messages/en/letter.json";
import type oa from "../../messages/en/oa.json";
import type portfolio from "../../messages/en/portfolio.json";
import type review from "../../messages/en/review.json";
import type rules from "../../messages/en/rules.json";
import type seo from "../../messages/en/seo.json";
import type sources from "../../messages/en/sources.json";
import type view from "../../messages/en/view.json";
import type workspace from "../../messages/en/workspace.json";

/** Every namespace's English messages. */
export type Messages = {
  seo: typeof seo;
  ats: typeof ats;
  certs: typeof certs;
  view: typeof view;
  review: typeof review;
  compare: typeof compare;
  jobs: typeof jobs;
  portfolio: typeof portfolio;
  letter: typeof letter;
  behavioral: typeof behavioral;
  oa: typeof oa;
  sources: typeof sources;
  contributors: typeof contributors;
  articles: typeof articles;
  rules: typeof rules;
  editor: typeof editor;
  grade: typeof grade;
  workspace: typeof workspace;
  home: typeof home;
  common: typeof common;
};

/**
 * Dot paths to every message in a tree.
 * @example Paths<{ a: { b: string } }> is "a.b"
 */
export type Paths<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Paths<T[K], `${P}${K}.`>;
}[keyof T & string];

/**
 * Dot paths to every subtree, for scoping useT to part of a namespace.
 */
export type Scopes<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? never : `${P}${K}` | Scopes<T[K], `${P}${K}.`>;
}[keyof T & string];

/**
 * The subtree at a dot path.
 */
export type At<T, P extends string> = P extends `${infer H}.${infer R}`
  ? H extends keyof T
    ? At<T[H], R>
    : never
  : P extends keyof T
    ? T[P]
    : never;
