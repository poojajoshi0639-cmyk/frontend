import { useEffect, useState } from 'react';

export function formatClock(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const remaining = safe % 60;
  return {
    hours,
    minutes,
    seconds: remaining,
    label: `${hours}h ${minutes}m`,
    clock: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`
  };
}

export function liveWorkingSeconds(attendance, now = Date.now()) {
  const completed = Number(attendance?.completedWorkingSeconds) || 0;
  if (!attendance?.activeSessionStartedAt) {
    return Number(attendance?.workingSeconds) || 0;
  }
  const current = Math.max(0, Math.floor((now - new Date(attendance.activeSessionStartedAt).getTime()) / 1000));
  return completed + current;
}

export function useLiveWorkingTime(attendance) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!attendance?.activeSessionStartedAt) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [attendance?.activeSessionStartedAt]);

  const totalSeconds = liveWorkingSeconds(attendance, now);
  const currentSessionSeconds = attendance?.activeSessionStartedAt
    ? Math.max(0, Math.floor((now - new Date(attendance.activeSessionStartedAt).getTime()) / 1000))
    : 0;

  return {
    totalSeconds,
    currentSessionSeconds,
    display: formatClock(totalSeconds),
    currentDisplay: formatClock(currentSessionSeconds)
  };
}
