export interface ReportEmployee {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  department: string;
  designation: string;
  isActive: boolean;
}

export interface ReportPeriod {
  month: number;
  year: number;
  monthKey: string;
  startDate: string;
  endDate: string;
}

export interface ReportSession {
  id: string;
  checkIn: string;
  checkOut: string | null;
  isOpen: boolean;
  durationMinutes: number | null;
  durationHours: number | null;
}

export interface ReportDailyRecord {
  date: string;
  sessions: ReportSession[];
  hasOpenSession: boolean;
  totalMinutes: number;
  totalHours: number;
}

export interface ReportSummary {
  totalDaysWorked: number;
  totalSessions: number;
  openSessionsCount: number;
  totalMinutes: number;
  totalHours: number;
}

export interface MonthlyAttendanceReportData {
  employee: ReportEmployee;
  period: ReportPeriod;
  dailyRecords: ReportDailyRecord[];
  summary: ReportSummary;
}
