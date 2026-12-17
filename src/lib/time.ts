// Rwanda is UTC+2 all year, with no daylight saving. Reports such as "today"
// follow Kigali's clock, wherever the server happens to run.
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const KIGALI_OFFSET = 2 * HOUR;

// The start of today in Kigali, as a timestamp.
export const startOfKigaliDay = (nowMs: number) =>
  Math.floor((nowMs + KIGALI_OFFSET) / DAY) * DAY - KIGALI_OFFSET;

const zone = 'Africa/Kigali';

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    timeZone: zone,
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    timeZone: zone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

// "5 min ago", "3 h ago", "2 days ago". Takes the current time as an argument
// so the result depends only on its inputs.
export function timeAgo(iso: string, nowMs: number) {
  const minutes = Math.max(0, Math.floor((nowMs - Date.parse(iso)) / 60_000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}
