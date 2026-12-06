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
  const f = bind(p, path, put);
  return (
    <>
      <Text {...f("network")} label="network" placeholder="GitHub" />
      <Text
        label="link"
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
        <Panel title="contact">
          <div className="grid gap-x-g3 gap-y-g3 sm:grid-cols-2" data-path="basics">
            <Text label="name" autoComplete="name" {...f("name")} />
            <Text label="headline" {...f("label")} placeholder="Backend Engineer" />
            <Text
              label="email"
              type="email"
              autoComplete="email"
              {...f("email")}
              check={checkEmail}
            />
            <Text label="phone" type="tel" autoComplete="tel" {...f("phone")} check={checkPhone} />
            <Text label="website" type="url" autoComplete="url" {...f("url")} check={checkUrl} />
            <Text
              label="location"
              value={b.location?.address ?? b.location?.city}
              path="basics.location"
              placeholder="City, region or country"
              onChange={(address) =>
                f("location").onChange(address ? { ...b.location, address } : undefined)
              }
            />
            <Area label="summary (optional)" {...f("summary")} />
            <List
              label="bold keywords, bolded wherever they appear"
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
          title="profiles"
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
