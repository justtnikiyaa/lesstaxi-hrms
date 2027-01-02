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
  regularMinutes: number;
  regularHours: number;
  overtimeMinutes: number;
  overtimeHours: number;
}

export interface ReportSummary {
  standardDailyHours: number;
  totalDaysWorked: number;
  totalSessions: number;
  openSessionsCount: number;
  totalMinutes: number;
  totalHours: number;
  regularMinutes: number;
  regularHours: number;
  overtimeMinutes: number;
  overtimeHours: number;
}

export interface MonthlyAttendanceReportData {
  employee: ReportEmployee;
  period: ReportPeriod;
  dailyRecords: ReportDailyRecord[];
  summary: ReportSummary;
}

export interface AllEmployeesSummaryRow {
  employee: ReportEmployee;
  daysWorked: number;
  totalSessions: number;
  openSessionsCount: number;
  totalMinutes: number;
  totalHours: number;
  regularMinutes: number;
  regularHours: number;
  overtimeMinutes: number;
  overtimeHours: number;
}

export interface AllEmployeesTotals {
  totalEmployees: number;
  employeesWithAttendance: number;
  totalDaysWorked: number;
  totalSessions: number;
  openSessionsCount: number;
  totalMinutes: number;
  totalHours: number;
  regularMinutes: number;
  regularHours: number;
  overtimeMinutes: number;
  overtimeHours: number;
}

export interface AllEmployeesReportSummaryData {
  period: ReportPeriod;
  standardDailyHours: number;
  employees: AllEmployeesSummaryRow[];
  totals: AllEmployeesTotals;
}
