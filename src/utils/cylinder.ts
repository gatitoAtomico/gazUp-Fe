// Shared helpers for showing cylinder gas levels consistently across the UI.

export type LevelStatus = 'critical' | 'low' | 'ok';

export const getLevelStatus = (level: number): LevelStatus =>
  level < 20 ? 'critical' : level < 40 ? 'low' : 'ok';

export const STATUS_META: Record<LevelStatus, { label: string; color: string; tag: string }> = {
  critical: { label: 'Refill now', color: '#ef4444', tag: 'error' },
  low: { label: 'Low', color: '#f59e0b', tag: 'warning' },
  ok: { label: 'Good', color: '#10b981', tag: 'success' },
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Formats in UTC by hand so server and browser render the same text (no hydration mismatch).
export const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${hh}:${mm}`;
};
