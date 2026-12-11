function zonedParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date);
  return Object.fromEntries(parts.filter((part) => part.type !== 'literal').map((part) => [part.type, Number(part.value)]));
}

function localDateKey(date = new Date(), timeZone) {
  const parts = timeZone ? zonedParts(date, timeZone) : {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate()
  };
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

function today(timeZone) {
  return localDateKey(new Date(), timeZone);
}

function isSundayDate(dateKey) {
  if (!dateKey) return false;
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return !Number.isNaN(date.getTime()) && date.getUTCDay() === 0;
}

function timeString(date, timeZone) {
  if (!timeZone) return date.toTimeString().slice(0, 8);
  const parts = zonedParts(date, timeZone);
  return `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}:${String(parts.second).padStart(2, '0')}`;
}

function addDateDays(dateKey, days) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function zonedDateTime(dateKey, time, timeZone) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const [hour, minute, second = 0] = String(time).split(':').map(Number);
  const target = Date.UTC(year, month - 1, day, hour, minute, second);
  let timestamp = target;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = zonedParts(new Date(timestamp), timeZone);
    const represented = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
    const adjusted = timestamp + (target - represented);
    if (adjusted === timestamp) break;
    timestamp = adjusted;
  }
  return new Date(timestamp);
}

function checkoutDeadline(date, shiftStartTime, shiftEndTime, timeZone) {
  if (!shiftEndTime) return null;
  const shiftEnd = String(shiftEndTime).slice(0, 8);
  const shiftStart = String(shiftStartTime || '00:00:00').slice(0, 8);
  const deadlineDate = shiftEnd <= shiftStart ? addDateDays(date, 1) : date;
  const deadline = timeZone
    ? zonedDateTime(deadlineDate, shiftEnd, timeZone)
    : new Date(`${deadlineDate}T${shiftEnd}`);
  deadline.setTime(deadline.getTime() + 2 * 60 * 60 * 1000);
  return deadline;
}

function elapsedSeconds(start, end) {
  const sessionStart = new Date(start);
  const sessionEnd = new Date(end);
  if (Number.isNaN(sessionStart.getTime()) || Number.isNaN(sessionEnd.getTime()) || sessionEnd <= sessionStart) {
    return 0;
  }
  return Math.max(0, Math.floor((sessionEnd.getTime() - sessionStart.getTime()) / 1000));
}

function formatWorkingHours(seconds) {
  const safeSeconds = Math.max(0, Number(seconds) || 0);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
}

function sessionWorkingSeconds(row, now = new Date()) {
  if (!row || !row.rawCheckIn) return 0;
  if (row.rawCheckOut) return elapsedSeconds(row.rawCheckIn, row.rawCheckOut);
  if (!row.checkOut) return elapsedSeconds(row.rawCheckIn, now);
  return 0;
}

function summarizeSessions(rows, now = new Date()) {
  if (!rows || rows.length === 0) {
    return {
      checkIn: null,
      checkOut: null,
      workingHours: null,
      workingSeconds: 0,
      completedWorkingSeconds: 0,
      activeSessionStartedAt: null,
      sessionCount: 0,
      status: null
    };
  }

  const active= rows.find((row) => row.rawCheckIn && !row.checkOut);
  const completedWorkingSeconds = rows.reduce(
    (total, row) => total + (row.rawCheckOut ? elapsedSeconds(row.rawCheckIn, row.rawCheckOut) : 0),
    0
  );
  const sessionCount = rows.filter((row) => row.rawCheckIn || row.checkIn || row.checkOut).length;
  const workingSeconds = completedWorkingSeconds + (active ? elapsedSeconds(active.rawCheckIn, now) : 0);
  const late = rows.some((row) => row.status === 'Late');
  const present = rows.some((row) => row.checkIn);

  return {
    checkIn: active ? active.checkIn : rows[0].checkIn,
    checkOut: active ? null : rows[rows.length - 1].checkOut,
    workingHours: formatWorkingHours(workingSeconds),
    workingSeconds,
    completedWorkingSeconds,
    activeSessionStartedAt: active ? new Date(active.rawCheckIn).toISOString() : null,
    sessionCount,
    status: present ? (late ? 'Late' : 'Present') : 'Absent'
  };
}

module.exports = {
  localDateKey,
  today,
  isSundayDate,
  timeString,
  addDateDays,
  zonedDateTime,
  checkoutDeadline,
  elapsedSeconds,
  formatWorkingHours,
  sessionWorkingSeconds,
  summarizeSessions
};
