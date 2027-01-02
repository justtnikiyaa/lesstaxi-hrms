export interface SalaryBreakdown {
  currency: string;
  hourlyRate: number;
  overtimeMultiplier: number;
  regularPay: number;
  overtimePay: number;
  grossPay: number;
}

export interface PayrollTotals {
  currency: string;
  overtimeMultiplier: number;
  regularPay: number;
  overtimePay: number;
  grossPay: number;
}

export interface ReportEmployee {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  department: string;
  designation: string;
  hourlyRate: number;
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
  salary: SalaryBreakdown;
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
  salary: SalaryBreakdown;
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
  payroll: PayrollTotals;
}

export interface AllEmployeesReportSummaryData {
  period: ReportPeriod;
  standardDailyHours: number;
  employees: AllEmployeesSummaryRow[];
  totals: AllEmployeesTotals;
}

export interface DashboardDailyTrend {
  date: string;
  label: string;
  employeesPresent: number;
  regularHours: number;
  overtimeHours: number;
  totalHours: number;
}

export interface AdminDashboardStatsData {
  todayDate: string;
  period: ReportPeriod;
  workforce: {
    totalEmployees: number;
    activeEmployees: number;
    inactiveEmployees: number;
    pendingPasswordReset: number;
  };
  today: {
    presentToday: number;
    checkedInNow: number;
  };
  month: {
    totalHours: number;
    regularHours: number;
    overtimeHours: number;
    totalSessions: number;
    payroll: PayrollTotals;
  };
  last7Days: DashboardDailyTrend[];
}
