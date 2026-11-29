// Local calendar dates as "YYYY-MM-DD" (not UTC, so Dhaka midnight does not shift the day).
export function todayLocal(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return todayLocal(new Date(y, m - 1, d + days));
}

/** "YYYY-MM-DD" -> Date at local midnight. */
export function parseDay(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}
