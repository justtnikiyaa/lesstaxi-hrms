export interface AttendanceSession {
  id: string;
  checkIn: string;
  checkOut: string | null;
  durationMinutes: number;
}

export interface AttendanceDay {
  id: string | null;
  date: string;
  isCheckedIn: boolean;
  activeSession: {
    id: string;
    checkIn: string;
  } | null;
  sessions: AttendanceSession[];
  totalMinutes: number;
  totalHours: number;
}

export interface TodayAttendanceData {
  attendance: AttendanceDay;
}

export interface AttendanceActionData {
  message: string;
  session: AttendanceSession;
  attendance: AttendanceDay;
}

export interface AttendanceHistorySummary {
  totalDays: number;
  totalMinutes: number;
  totalHours: number;
}

export interface AttendanceHistoryData {
  records: AttendanceDay[];
  summary: AttendanceHistorySummary;
}
