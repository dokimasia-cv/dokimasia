/**
 * @file src/lib/render/download.ts
 * @desc Browser helpers for saving a generated file and for turning a name into a safe file
 *       name.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/**
 * Save a blob as a file by clicking a temporary link, then release the object URL.
 * @param data - the file contents
 * @param fileName - the name to save it under
 */
export const download = (data: Blob, fileName: string) => {
  const url = URL.createObjectURL(data);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/**
 * Turn a name into a lowercase file-name stem with underscores, falling back to resume.
 * @param name - the person's name
 * @returns the stem
 */
export const slug = (name?: string): string => {
  return (
    (name ?? "resume")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "") || "resume"
  );
};
