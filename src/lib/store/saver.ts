/**
 * @file src/lib/store/saver.ts
 * @desc Debounced writer for saved resumes: coalesces edits, flushes on demand, reports failures.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/** Options for {@link createSaver}. */
export interface SaverOptions<T extends { id: string }> {
  /** Writes one record. A rejection counts as a failed save. */
  save: (record: T) => Promise<unknown>;
  /** Milliseconds to wait after the last edit before writing. */
  delay: number;
  /** Called after each write with whether it succeeded. */
  onResult: (ok: boolean) => void;
}

/**
 * Creates a saver that holds at most one waiting record and writes it after `delay` ms of quiet.
 * @returns `queue` to add an edit, `flush` to write the waiting edit now, `drop` to discard it by id.
 */
export const createSaver = <T extends { id: string }>({
  save,
  delay,
  onResult,
}: SaverOptions<T>) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: T | null = null;

  /** Writes the edit that is still waiting, if any. */
  const flush = () => {
    clearTimeout(timer);
    const record = pending;
    pending = null;
    if (record)
      save(record)
        .then(() => onResult(true))
        .catch(() => onResult(false));
  };

  /** Queues an edit; `immediate` writes it now. */
  const queue = (record: T, immediate = false) => {
    // An edit to another resume that is still waiting is written first, not dropped.
    if (pending && pending.id !== record.id) flush();
    clearTimeout(timer);
    pending = record;
    if (immediate) flush();
    else timer = setTimeout(flush, delay);
  };

  /** Discards the waiting edit for `id` so it cannot bring a deleted resume back. */
  const drop = (id: string) => {
    if (pending?.id !== id) return;
    clearTimeout(timer);
    pending = null;
  };

  return { queue, flush, drop };
};
