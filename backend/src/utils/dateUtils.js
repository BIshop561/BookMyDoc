const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function getLocalTodayString() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function parseDateParts(dateStr) {
  if (!dateStr || !DATE_REGEX.test(String(dateStr))) {
    return null;
  }
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  if (
    utc.getUTCFullYear() !== y ||
    utc.getUTCMonth() + 1 !== m ||
    utc.getUTCDate() !== d
  ) {
    return null;
  }
  return {
    year: y,
    month: m,
    day: d,
    dayName: DAYS[utc.getUTCDay()],
  };
}
