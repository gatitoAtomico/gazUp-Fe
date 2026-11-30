// Shared helpers for showing cylinder gas levels consistently across the UI.

export type LevelStatus = 'critical' | 'low' | 'ok';

export const getLevelStatus = (level: number): LevelStatus =>
  level < 20 ? 'critical' : level < 40 ? 'low' : 'ok';

export const STATUS_META: Record<LevelStatus, { label: string; color: string; tag: string }> = {
  critical: { label: 'Refill now', color: '#ef4444', tag: 'error' },
  low: { label: 'Low', color: '#f59e0b', tag: 'warning' },
  ok: { label: 'Good', color: '#10b981', tag: 'success' },
};

const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

// e.g. "30 Nov, 12:05" in the viewer's own time zone.
// Readings are fetched in the browser, so this only runs client-side (no hydration mismatch).
export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso));
