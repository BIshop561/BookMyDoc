const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function getLocalDateString(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getNextWorkingDateString(availableDays) {
  if (!Array.isArray(availableDays) || availableDays.length === 0) {
    return getLocalDateString(0);
  }
  for (let offset = 0; offset <= 7; offset += 1) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const dayName = WEEKDAYS[d.getDay()];
    if (availableDays.includes(dayName)) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }
  }
  return getLocalDateString(0);
}
