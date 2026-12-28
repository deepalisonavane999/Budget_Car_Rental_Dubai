const prefixState = new Map<string, { lastMs: number; seq: number }>();

/**
 * Generates a unique, chronologically sortable timestamp-based ID per prefix.
 * Format: <PREFIX>-YYYYMMDDHHmmssSSS (appends -<seq> only if the same prefix is generated twice in the same millisecond).
 */
export const generateTimestampId = (prefix: string): string => {
  const nowMs = Date.now();
  const prev = prefixState.get(prefix);
  let seq = 0;

  if (prev && prev.lastMs === nowMs) {
    seq = prev.seq + 1;
  }
  prefixState.set(prefix, { lastMs: nowMs, seq });

  const d = new Date(nowMs);
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  const seqSuffix = seq > 0 ? `-${seq}` : '';

  return `${prefix}-${y}${mo}${da}${hh}${mi}${ss}${ms}${seqSuffix}`;
};
