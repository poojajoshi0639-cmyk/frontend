import { useEffect, useState } from 'react';
import * as attendanceApi from './api/attendanceApi';
import * as leaveApi from './api/leaveApi';

export default function useAppNotifications(user) {
  const [regularizationNotifications, setRegularizationNotifications] = useState({ requesterUnread: 0, reviewPending: 0 });
  const [leaveNotifications, setLeaveNotifications] = useState({ requesterUnread: 0, reviewPending: 0 });

  useEffect(() => {
    if (!user?.token) {
      setRegularizationNotifications({ requesterUnread: 0, reviewPending: 0 });
      setLeaveNotifications({ requesterUnread: 0, reviewPending: 0 });
      return undefined;
    }
    let active = true;
    const refreshNotifications = async () => {
      try {
        const [regularizationCounts, leaveCounts] = await Promise.all([
          attendanceApi.getRegularizationNotifications(user.token),
          leaveApi.getLeaveNotifications(user.token)
        ]);
        if (active) {
          setRegularizationNotifications(regularizationCounts);
          setLeaveNotifications(leaveCounts);
        }
      } catch (error) {
        if (active) {
          setRegularizationNotifications({ requesterUnread: 0, reviewPending: 0 });
          setLeaveNotifications({ requesterUnread: 0, reviewPending: 0 });
        }
      }
    };
    refreshNotifications();
    const timer = window.setInterval(refreshNotifications, 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user?.id, user?.token]);

  return { regularizationNotifications, leaveNotifications };
}