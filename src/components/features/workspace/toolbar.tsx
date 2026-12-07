/**
 * @file src/components/features/workspace/toolbar.tsx
 * @desc Row above the tabs: pick a resume, rename it, and its actions.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */
"use client";

import { Button, Field, FileButton, Input, MENU_ITEM, Menu, Select } from "@/components/ui";
import { RESUME_ACCEPT } from "@/const/workspace";
import { useT } from "@/i18n/client";
import type { SavedResume } from "@/lib/store/db";
import { cx } from "@/lib/utils/cx";

/** Props of Toolbar. */
type ToolbarProps = {
  record: SavedResume;
  items: SavedResume[];
  busy: boolean;
  sharing: boolean;
  confirmingDelete: boolean;
  onSelect: (id: string) => void;
  onRename: (name: string) => void;
  onFile: (file: File | undefined) => void;
  onNew: () => void;
  onDuplicate: () => void;
  onShare: () => void;
  onDelete: () => void;
};

/**
 * Resume picker, name field and actions. From md the actions are buttons;
 * below md they fold into an "actions" menu.
 */
export const Toolbar = ({
  record,
  items,
  busy,
  sharing,
  confirmingDelete,
  onSelect,
  onRename,
  onFile,
  onNew,
  onDuplicate,
  onShare,
  onDelete,
}: ToolbarProps) => {
  const t = useT("workspace", "toolbar");
  return (
    <div className="flex flex-wrap items-end gap-x-g3 gap-y-g2">
      <Field label={t("resume")} className="w-full sm:w-60">
        <Select value={record.id} onChange={(e) => onSelect(e.target.value)}>
          {items.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t("name")} className="flex-1 basis-40">
        <Input value={record.name} onChange={(e) => onRename(e.target.value)} />
      </Field>
      <div className="hidden gap-g2 md:flex">
        <FileButton accept={RESUME_ACCEPT} onFile={onFile} busy={busy}>
          {t("upload")}
        </FileButton>
        <Button onClick={onNew}>{t("new")}</Button>
        <Button onClick={onDuplicate}>{t("duplicate")}</Button>
        <Button onClick={onShare} aria-expanded={sharing}>
          {t("share")}
        </Button>
        <Button onClick={onDelete} aria-expanded={confirmingDelete}>
          {t("delete")}
        </Button>
      </div>
      <Menu
        label={
          <>
            {t("actions")} <span aria-hidden="true">▾</span>
          </>
        }
        className="md:hidden"
      >
        <label className={cx(MENU_ITEM, "focus-within:bg-surface")} data-menu-item>
          <input
            type="file"
            accept={RESUME_ACCEPT}
            className="sr-only"
            onChange={(e) => {
              onFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {t("upload")}
        </label>
        <button type="button" className={MENU_ITEM} data-menu-item onClick={onNew}>
          {t("new")}
        </button>
        <button type="button" className={MENU_ITEM} data-menu-item onClick={onDuplicate}>
          {t("duplicate")}
        </button>
        <button type="button" className={MENU_ITEM} data-menu-item onClick={onShare}>
          {t("share")}
        </button>
        <button
          type="button"
          className={cx(MENU_ITEM, "text-bad")}
          data-menu-item
          onClick={onDelete}
        >
          {t("delete")}
        </button>
      </Menu>
    </div>
  );
};
