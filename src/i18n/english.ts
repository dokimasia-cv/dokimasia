/**
 * @file src/i18n/english.ts
 * @desc English text for code that runs outside a page: the CLI and scripts. Pages translate
 *       through next-intl or useT instead.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import articles_ from "../../messages/en/articles.json";
import ats_ from "../../messages/en/ats.json";
import behavioral_ from "../../messages/en/behavioral.json";
import certs_ from "../../messages/en/certs.json";
import common_ from "../../messages/en/common.json";
import compare_ from "../../messages/en/compare.json";
import contributors_ from "../../messages/en/contributors.json";
import editor_ from "../../messages/en/editor.json";
import grade_ from "../../messages/en/grade.json";
import home_ from "../../messages/en/home.json";
import jobs_ from "../../messages/en/jobs.json";
import letter_ from "../../messages/en/letter.json";
import oa_ from "../../messages/en/oa.json";
import portfolio_ from "../../messages/en/portfolio.json";
import review_ from "../../messages/en/review.json";
import rules_ from "../../messages/en/rules.json";
import seo_ from "../../messages/en/seo.json";
import sources_ from "../../messages/en/sources.json";
import view_ from "../../messages/en/view.json";
import workspace_ from "../../messages/en/workspace.json";
import { format } from "./icu";
import type { Namespace } from "./messages";
import { type Msg, resolve } from "./msg";

type Tree = { [key: string]: string | Tree };

/** English messages. Imported one by one so a bundler (the skills plugin build) can include them. */
const EN: Tree = {
  common: common_,
  home: home_,
  workspace: workspace_,
  grade: grade_,
  editor: editor_,
  rules: rules_,
  articles: articles_,
  sources: sources_,
  contributors: contributors_,
  oa: oa_,
  behavioral: behavioral_,
  letter: letter_,
  portfolio: portfolio_,
  jobs: jobs_,
  compare: compare_,
  review: review_,
  view: view_,
  certs: certs_,
  ats: ats_,
  seo: seo_,
} satisfies Record<Namespace, Tree>;

/**
 * Format a message reference in English.
 * @param m - the message reference, its key namespace first, or text left untranslated
 * @returns the English text, or the key when it is missing
 */
export const english = (m: Msg | string): string =>
  typeof m === "string"
    ? m
    : resolve(m, (key, values) => {
        let node: string | Tree | undefined = EN;
        for (const k of key.split(".")) node = typeof node === "object" ? node[k] : undefined;
        return typeof node === "string" ? format(node, values) : key;
      });
