let lastTimestampMs = 0;
let sameMsSequence = 0;

/**
 * Generates a unique, chronologically sortable timestamp-based ID.
 * Format: <PREFIX>-YYYYMMDDHHmmssSSS (appends -<seq> if invoked multiple times in the same millisecond).
 */
export const generateTimestampId = (prefix: string): string => {
  const nowMs = Date.now();
  if (nowMs === lastTimestampMs) {
    sameMsSequence += 1;
  } else {
    lastTimestampMs = nowMs;
    sameMsSequence = 0;
  }

  const d = new Date(nowMs);
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  const seqSuffix = sameMsSequence > 0 ? `-${sameMsSequence}` : '';

  return `${prefix}-${y}${mo}${da}${hh}${mi}${ss}${ms}${seqSuffix}`;
};
