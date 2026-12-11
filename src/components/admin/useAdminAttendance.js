import { useEffect, useRef, useState } from 'react';
import * as attendanceApi from '../../api/attendanceApi';
import { useLiveWorkingTime } from '../../utils/workingHours';

export default function useAdminAttendance({ user, token, selectedDate }) {
  const [adminAttendance, setAdminAttendance] = useState({ checkIn: null, checkOut: null, workingHours: null });
  const [adminAttendanceHistory, setAdminAttendanceHistory] = useState([]);
  const [adminAttendanceLoading, setAdminAttendanceLoading] = useState(true);
  const loadedAttendanceDate = useRef('');
  const [adminAttendanceMessage, setAdminAttendanceMessage] = useState('');
  const live = useLiveWorkingTime(adminAttendance);

  const loadAdminAttendance = async () => {
    const shouldShowLoading = loadedAttendanceDate.current !== selectedDate;
    if (shouldShowLoading) setAdminAttendanceLoading(true);
    try {
      setAdminAttendance(await attendanceApi.getAttendanceStatus(token, user.id, selectedDate));
      setAdminAttendanceHistory(await attendanceApi.getAttendanceHistory(token, user.id));
      loadedAttendanceDate.current = selectedDate;
    } catch (error) {
      setAdminAttendance({ checkIn: null, checkOut: null, workingHours: null });
      setAdminAttendanceHistory([]);
    } finally {
      if (shouldShowLoading) setAdminAttendanceLoading(false);
    }
  };

  useEffect(() => {
    loadAdminAttendance();
    const timer = window.setInterval(loadAdminAttendance, 60_000);
    return () => window.clearInterval(timer);
  }, [user.id, token, selectedDate]);

  const handleAdminCheckIn = async () => {
    setAdminAttendanceLoading(true);
    try {
      const data = await attendanceApi.checkIn(token);
      setAdminAttendance(data.data);
      setAdminAttendanceHistory(await attendanceApi.getAttendanceHistory(token, user.id));
      setAdminAttendanceMessage('Check-in recorded successfully.');
    } catch (error) {
      setAdminAttendanceMessage(error.message || 'Check-in failed.');
    } finally {
      setAdminAttendanceLoading(false);
    }
  };

  const handleAdminCheckOut = async () => {
    setAdminAttendanceLoading(true);
    try {
      const data = await attendanceApi.checkOut(token);
      setAdminAttendance(data.data);
      setAdminAttendanceHistory(await attendanceApi.getAttendanceHistory(token, user.id));
      setAdminAttendanceMessage('Check-out recorded successfully.');
    } catch (error) {
      setAdminAttendanceMessage(error.message || 'Check-out failed.');
    } finally {
      setAdminAttendanceLoading(false);
    }
  };

  return {
    adminAttendance,
    adminAttendanceHistory,
    adminAttendanceLoading,
    adminAttendanceMessage,
    live,
    handleAdminCheckIn,
    handleAdminCheckOut
  };
}