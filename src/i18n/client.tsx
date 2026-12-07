/**
 * @file src/i18n/client.tsx
 * @desc Translations in client components without next-intl's client runtime. A server component
 *       hands a page's namespaces to I18nProvider; useT formats them with the ICU subset in icu.ts.
 *       tests/unit/i18n/icu.test.ts checks the output against next-intl for every English message.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { createContext, Fragment, type ReactNode, useContext, useMemo } from "react";
import { parsed, render, type Values } from "./icu";
import type { Namespace } from "./messages";
import { type Msg, resolve } from "./msg";
import type { At, Messages, Paths, Scopes } from "./types";

type Tree = { [key: string]: string | Tree };

/** The locale and the messages handed down so far. */
const Ctx = createContext<{ locale: string; messages: Record<string, Tree> }>({
  locale: "en",
  messages: {},
});

/**
 * Makes namespaces available to useT below it. Nested providers add to what the outer ones gave.
 * @param props.locale - the page's locale
 * @param props.messages - namespaces to add, keyed by name
 */
export const I18nProvider = ({
  locale,
  messages,
  children,
}: {
  locale: string;
  messages: Record<string, Tree>;
  children: ReactNode;
}) => {
  const parent = useContext(Ctx);
  const value = useMemo(
    () => ({ locale, messages: { ...parent.messages, ...messages } }),
    [locale, messages, parent.messages],
  );
  return <Ctx value={value}>{children}</Ctx>;
};

/**
 * The current locale.
 * @returns the locale code
 */
export const useLocale = (): string => useContext(Ctx).locale;

/** Values for rich messages: tag functions get the rendered children. */
type RichValues = Record<
  string,
  string | number | null | undefined | ((chunks: ReactNode) => ReactNode)
>;

/** A translator for one namespace or a subtree of it. */
export type Translator<T> = {
  (key: Paths<T>, values?: Values): string;
  /** Format with tags, each rendered by the function of the same name. */
  rich: (key: Paths<T>, values?: RichValues) => ReactNode;
  /** Format a key built at runtime, such as a content id. Missing keys return the key. */
  dynamic: (key: string, values?: Values) => string;
  /** Whether a runtime key exists. */
  has: (key: string) => boolean;
  /** Format a message reference produced by library code. Its key starts with the namespace,
   *  which must be provided on the page. */
  msg: (m: Msg | string) => string;
};

/**
 * Look a dot path up in a tree.
 * @param tree - the messages
 * @param path - the dot path
 * @returns the message, or undefined
 */
const lookup = (tree: Tree | undefined, path: string): string | undefined => {
  let node: string | Tree | undefined = tree;
  for (const k of path.split(".")) {
    if (typeof node !== "object") return undefined;
    node = node[k];
  }
  return typeof node === "string" ? node : undefined;
};

/**
 * Build a translator over a tree. Used by useT, and by tests.
 * @param tree - the namespace or subtree
 * @param locale - for plurals and numbers
 * @param where - the namespace path, for the missing-key fallback
 * @param all - every namespace on the page, for message references
 * @returns the translator
 */
export const translator = <T,>(
  tree: Tree | undefined,
  locale: string,
  where: string,
  all: Tree = {},
) => {
  const text = (key: string, values: Values = {}): string => {
    const src = lookup(tree, key);
    if (src === undefined) return `${where}.${key}`;
    return render(parsed(src), values, locale).map(String).join("");
  };
  const t = ((key: string, values?: Values) => text(key, values)) as Translator<T>;
  t.dynamic = text;
  t.has = (key) => lookup(tree, key) !== undefined;
  t.msg = (m) =>
    typeof m === "string"
      ? m
      : resolve(m, (key, values) => {
          const src = lookup(all, key);
          return src === undefined ? key : render(parsed(src), values, locale).map(String).join("");
        });
  t.rich = (key, values = {}) => {
    const src = lookup(tree, key);
    if (src === undefined) return `${where}.${key}`;
    const wrapped: Values = {};
    for (const [k, v] of Object.entries(values)) {
      wrapped[k] =
        typeof v === "function"
          ? (chunks: unknown[]) =>
              (v as (c: ReactNode) => ReactNode)(
                chunks.map((c, i) => <Fragment key={String(i)}>{c as ReactNode}</Fragment>),
              )
          : v;
    }
    return render(parsed(src), wrapped, locale).map((c, i) => (
      <Fragment key={String(i)}>{c as ReactNode}</Fragment>
    ));
  };
  return t;
};

/**
 * Translations for a namespace, or a subtree of one, in a client component.
 * @param scope - `namespace` or `namespace.sub.tree`
 * @returns the translator
 */
export const useT = <N extends Namespace, S extends Scopes<Messages[N]> | "" = "">(
  ns: N,
  sub?: S,
): Translator<S extends "" ? Messages[N] : At<Messages[N], S & string>> => {
  const { locale, messages } = useContext(Ctx);
  return useMemo(() => {
    let tree: Tree | undefined = messages[ns];
    for (const k of sub ? String(sub).split(".") : []) tree = tree?.[k] as Tree | undefined;
    return translator(tree, locale, sub ? `${ns}.${sub}` : ns, messages as Tree);
  }, [messages, locale, ns, sub]);
};
