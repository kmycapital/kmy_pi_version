// Time display utilities for the KMY Capital calendar
// Handles UTC → local time conversion in the browser

/**
 * Convert a UTC ISO string to a display string showing both UTC and local time.
 * e.g. "13:30 UTC / 09:30 ET" (browser auto-detects timezone)
 */
export function formatEventTime(timeUtc: string | null | undefined, fallback: string): {
  utc: string;
  local: string;
  combined: string;
} {
  if (!timeUtc) {
    return { utc: fallback, local: '', combined: fallback };
  }

  try {
    const dt = new Date(timeUtc);
    if (isNaN(dt.getTime())) {
      return { utc: fallback, local: '', combined: fallback };
    }

    // UTC time string
    const utcStr = dt.toLocaleTimeString('en-US', {
      timeZone: 'UTC',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }) + ' UTC';

    // Local browser time
    const localStr = dt.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZoneName: 'short',
    });

    return {
      utc: utcStr,
      local: localStr,
      combined: `${utcStr} / ${localStr}`,
    };
  } catch {
    return { utc: fallback, local: '', combined: fallback };
  }
}

/**
 * Format a date string with day of week
 * e.g. "Monday, May 19, 2026"
 */
export function formatEventDate(dateStr: string): string {
  try {
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
  } catch {
    return dateStr;
  }
}

/**
 * Get relative time label
 * e.g. "Today", "Tomorrow", "In 3 days", "2 days ago"
 */
export function getRelativeTimeLabel(dateStr: string): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const event = new Date(dateStr + 'T00:00:00');
  const diffDays = Math.round((event.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';
  if (diffDays > 0 && diffDays <= 7) return `In ${diffDays} days`;
  if (diffDays < 0 && diffDays >= -7) return `${Math.abs(diffDays)} days ago`;
  return '';
}
