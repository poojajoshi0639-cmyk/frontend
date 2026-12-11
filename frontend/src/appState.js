export const emptyAttendance = { checkIn: null, checkOut: null, workingHours: null, status: null };

export function getStoredUser() {
  try {
    return JSON.parse(window.localStorage.getItem('attendance-user') || 'null');
  } catch (error) {
    window.localStorage.removeItem('attendance-user');
    return null;
  }
}