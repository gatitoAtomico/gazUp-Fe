// Shared helpers for showing cylinder gas levels consistently across the UI.

// The status groups the backend sorts readings into (GET /devices/readings)
export type LevelStatus = 'critical' | 'warning' | 'ok';

// Order the categories are shown in
export const STATUSES: LevelStatus[] = ['critical', 'warning', 'ok'];

export const STATUS_META: Record<LevelStatus, { label: string; title: string; color: string; tag: string }> = {
  critical: { label: 'Refill now', title: 'Critical', color: '#ef4444', tag: 'error' },
  warning: { label: 'Low', title: 'Warning', color: '#f59e0b', tag: 'warning' },
  ok: { label: 'Good', title: 'OK', color: '#10b981', tag: 'success' },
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
