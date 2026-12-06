/**
 * @file src/lib/utils/keys.ts
 * @desc React list keys built from item content instead of the array index, so a row keeps its
 *       key when items before it change.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/**
 * Pair each item with a key made from its content. A repeat of the same content gets a count
 * suffix, so keys stay unique without falling back to the position.
 * @param items - the list to render
 * @param id - the content that identifies one item
 * @returns each item with its key and position, in the original order
 */
export const keyed = <T>(
  items: readonly T[],
  id: (item: T) => string,
): { key: string; item: T; index: number }[] => {
  const seen = new Map<string, number>();
  return items.map((item, index) => {
    const base = id(item);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return { key: n ? `${base}#${n}` : base, item, index };
  });
};
