'use client';

import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import type { Employee } from '@/types/employee';

interface ReportFilterBarProps {
  employees: Employee[];
  isLoadingEmployees: boolean;
  selectedEmployeeId: string;
  monthValue: string;
  isLoadingReport: boolean;
  isExportingPdf: boolean;
  canExport: boolean;
  onEmployeeChange: (employeeId: string) => void;
  onMonthChange: (monthValue: string) => void;
  onStepMonth: (deltaMonths: number) => void;
  onResetCurrentMonth: () => void;
  onRefresh: () => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
}

export function ReportFilterBar({
  employees,
  isLoadingEmployees,
  selectedEmployeeId,
  monthValue,
  isLoadingReport,
  isExportingPdf,
  canExport,
  onEmployeeChange,
  onMonthChange,
  onStepMonth,
  onResetCurrentMonth,
  onRefresh,
  onExportCsv,
  onExportPdf,
}: ReportFilterBarProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
        {/* Employee Dropdown */}
        <div className="lg:col-span-5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="report-employee-select"
              className="block text-xs font-semibold tracking-wider text-slate-500 uppercase"
            >
              Employee
            </label>
            {isLoadingEmployees && (
              <span className="text-[11px] text-slate-400">Syncing list...</span>
            )}
          </div>
          <select
            id="report-employee-select"
            value={selectedEmployeeId}
            onChange={(e) => onEmployeeChange(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
          >
            <option value="">Select an employee...</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.fullName} ({emp.employeeId}) | {emp.department}
                {!emp.isActive ? ' [Inactive]' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Month Picker with Step Controls */}
        <div className="lg:col-span-4">
          <div className="flex items-center justify-between">
            <label
              htmlFor="report-month-picker"
              className="block text-xs font-semibold tracking-wider text-slate-500 uppercase"
            >
              Month
            </label>
            <button
              type="button"
              onClick={onResetCurrentMonth}
              className="text-[11px] font-medium text-amber-700 transition hover:text-amber-900 hover:underline"
            >
              Current month
            </button>
          </div>
          <div className="mt-1.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onStepMonth(-1)}
              aria-label="Previous month"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="relative flex-1">
              <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="report-month-picker"
                type="month"
                min="2000-01"
                max="2100-12"
                value={monthValue}
                onChange={(e) => onMonthChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => onStepMonth(1)}
              aria-label="Next month"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 lg:col-span-3 lg:justify-end">
          <button
            type="button"
            disabled={!selectedEmployeeId || isLoadingReport}
            onClick={onRefresh}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 lg:flex-none"
          >
            <RefreshCw className={`h-4 w-4 ${isLoadingReport ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            disabled={!canExport}
            onClick={onExportCsv}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 lg:flex-none"
          >
            <Download className="h-4 w-4" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            disabled={!canExport || isExportingPdf}
            onClick={onExportPdf}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 lg:flex-none"
          >
            {isExportingPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4 text-red-600" />
            )}
            <span>PDF</span>
          </button>
        </div>
      </div>
    </section>
  );
}
