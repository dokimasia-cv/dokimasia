/**
 * @file src/components/features/editor/basics.tsx
 * @desc The contact panel and the list of profile links at the top of the form.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { memo, useCallback } from "react";
import { Panel } from "@/components/ui";
import { useT } from "@/i18n/client";
import { checkEmail, checkPhone, checkUrl } from "@/lib/edit/validate";
import type { Basics, Profile } from "@/lib/resume/types";
import { Entries } from "./entries";
import { Area, type BodyProps, bind, List, type SetList, Text } from "./fields";
import type { Update } from "./use-history";

/**
 * Renders the body of a profile entry (network and link).
 * @param props - the entry, path and updater
 */
const ProfileBody = ({ item: p, path, put }: BodyProps<Profile>) => {
  const tf = useT("editor", "fields");
  const f = bind(p, path, put);
  return (
    <>
      <Text {...f("network")} label={tf("network")} placeholder={tf("github")} />
      <Text
        label={tf("link")}
        type="url"
        value={p.url}
        path={`${path}.url`}
        check={checkUrl}
        onChange={(url) =>
          put((x) => ({ ...x, url, username: url?.split("/").filter(Boolean).pop() }))
        }
      />
    </>
  );
};

/**
 * Label a profile by its network, falling back to its link.
 * @param p - the profile
 * @returns the label
 */
const profileLabel = (p: Profile) => p.network ?? p.url ?? "";
/**
 * Show a profile's link as the sub line when the network is the label.
 * @param p - the profile
 * @returns the link, or an empty string
 */
const profileSub = (p: Profile) => (p.network ? (p.url ?? "") : "");

/**
 * Renders the basics panel: name, contact details, location, summary and profiles. Memoised so
 * typing elsewhere does not redraw it.
 * @param props - the basics, fields to emphasise and the updater
 */
export const BasicsFields = memo(
  ({ basics: b, emphasis, update }: { basics: Basics; emphasis?: string[]; update: Update }) => {
    const tf = useT("editor", "fields");
    const te = useT("editor");
    const f = bind(b, "basics", (fn, step) =>
      update((r) => ({ ...r, basics: fn(r.basics) }), step),
    );
    const setProfiles = useCallback<SetList<Profile>>(
      (fn, step) =>
        update((r) => {
          const next = fn(r.basics.profiles ?? []);
          return { ...r, basics: { ...r.basics, profiles: next.length ? next : undefined } };
        }, step),
      [update],
    );
    return (
      <>
        <Panel title={te("sections.contact")}>
          <div className="grid gap-x-g3 gap-y-g3 sm:grid-cols-2" data-path="basics">
            <Text label={tf("name")} autoComplete="name" {...f("name")} />
            <Text label={tf("headline")} {...f("label")} placeholder={tf("backendEngineer")} />
            <Text
              label={tf("email")}
              type="email"
              autoComplete="email"
              {...f("email")}
              check={checkEmail}
            />
            <Text
              label={tf("phone")}
              type="tel"
              autoComplete="tel"
              {...f("phone")}
              check={checkPhone}
            />
            <Text
              label={tf("website")}
              type="url"
              autoComplete="url"
              {...f("url")}
              check={checkUrl}
            />
            <Text
              label={tf("location")}
              value={b.location?.address ?? b.location?.city}
              path="basics.location"
              placeholder={tf("cityRegionOrCountry")}
              onChange={(address) =>
                f("location").onChange(address ? { ...b.location, address } : undefined)
              }
            />
            <Area label={tf("summaryOptional")} {...f("summary")} />
            <List
              label={tf("boldKeywordsBoldedWherever")}
              value={emphasis}
              path="meta.dokimasia.emphasis"
              onChange={(next) =>
                update((r) => ({
                  ...r,
                  meta: { ...r.meta, dokimasia: { ...r.meta?.dokimasia, emphasis: next } },
                }))
              }
            />
          </div>
        </Panel>
        <Entries<Profile>
          title={te("sections.profiles")}
          noun="profile"
          path="basics.profiles"
          items={b.profiles}
          setList={setProfiles}
          label={profileLabel}
          sub={profileSub}
          Body={ProfileBody}
        />
      </>
    );
  },
);
