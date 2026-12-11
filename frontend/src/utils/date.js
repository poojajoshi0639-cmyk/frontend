export function localDateKey(date = new Date(), timeZone) {
  const parts = timeZone
    ? new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(date)
      .reduce((values, part) => ({ ...values, [part.type]: part.value }), {})
    : { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
  const { year, month, day } = parts;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function formatTime12Hour(value) {
  if (!value) return '--';
  if (/^\d{4}-\d{2}-\d{2}T/.test(String(value))) {
    const timestamp = new Date(value);
    if (!Number.isNaN(timestamp.getTime())) {
      return timestamp.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    }
  }
  const match = String(value).trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (!match) return String(value);

  let hours = Number(match[1]);
  const minutes = match[2];
  const period = match[3]?.toUpperCase();
  if (period) hours = (hours % 12) + (period === 'PM' ? 12 : 0);
  const displayHours = (hours % 12) || 12;
  return `${displayHours}:${minutes} ${hours >= 12 ? 'PM' : 'AM'}`;
}
