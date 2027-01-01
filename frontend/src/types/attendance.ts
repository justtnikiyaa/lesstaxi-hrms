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
  standardDailyHours: number;
  totalMinutes: number;
  totalHours: number;
  regularMinutes: number;
  regularHours: number;
  overtimeMinutes: number;
  overtimeHours: number;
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
  standardDailyHours: number;
  totalDays: number;
  totalMinutes: number;
  totalHours: number;
  regularMinutes: number;
  regularHours: number;
  overtimeMinutes: number;
  overtimeHours: number;
}

export interface AttendanceHistoryData {
  records: AttendanceDay[];
  summary: AttendanceHistorySummary;
}
