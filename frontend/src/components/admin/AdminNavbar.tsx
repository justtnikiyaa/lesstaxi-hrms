'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, FileBarChart2, Menu, ShieldCheck, UserPlus, Users, X } from 'lucide-react';
import { LegalFooter } from '@/components/LegalFooter';
import { LogoutButton } from '@/components/LogoutButton';
import type { AuthUser } from '@/types/auth';

interface AdminNavbarProps {
  user: AuthUser;
  children: ReactNode;
}

const BASE_NAV_ITEMS = [
  {
    href: '/admin/dashboard',
    label: 'Employees',
    icon: Users,
    matches: (pathname: string) =>
      pathname === '/admin/dashboard' ||
      (pathname.startsWith('/admin/employees') && pathname !== '/admin/employees/new'),
  },
  {
    href: '/admin/employees/new',
    label: 'Add Employee',
    icon: UserPlus,
    matches: (pathname: string) => pathname === '/admin/employees/new',
  },
  {
    href: '/admin/reports',
    label: 'Attendance Reports',
    icon: FileBarChart2,
    matches: (pathname: string) => pathname.startsWith('/admin/reports'),
  },
];

const SUPER_ADMIN_NAV_ITEM = {
  href: '/admin/admins',
  label: 'Admins',
  icon: ShieldCheck,
  matches: (pathname: string) => pathname.startsWith('/admin/admins'),
};

export function AdminNavbar({ user, children }: AdminNavbarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isSuperAdmin = user.role === 'super_admin';
  const navItems = isSuperAdmin ? [...BASE_NAV_ITEMS, SUPER_ADMIN_NAV_ITEM] : BASE_NAV_ITEMS;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Brand + Desktop Nav */}
          <div className="flex items-center gap-6">
            <Link
              href="/admin/dashboard"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold tracking-widest text-amber-700 uppercase">
                  LessTaxi
                </p>
                <p className="text-sm font-bold text-slate-900">Admin Portal</p>
              </div>
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Admin navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = item.matches(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      active
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Desktop User Info + Logout */}
          <div className="hidden items-center gap-3 md:flex">
            <div className="text-right">
              <p className="text-sm font-semibold text-slate-900">{user.fullName}</p>
              <p className="text-xs text-slate-500">
                <span className={isSuperAdmin ? 'font-semibold text-amber-700' : ''}>
                  {isSuperAdmin ? 'Super Admin' : 'Administrator'}
                </span>{' '}
                &middot;{' '}
                <span className="font-mono font-medium text-slate-600">{user.employeeId}</span>
              </p>
            </div>
            <LogoutButton />
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            <span>Menu</span>
          </button>
        </div>

        {/* Mobile Dropdown Nav */}
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
            <nav className="space-y-1" aria-label="Mobile admin navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = item.matches(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{user.fullName}</p>
                <p className="truncate text-xs text-slate-500">
                  <span className={isSuperAdmin ? 'font-semibold text-amber-700' : ''}>
                    {isSuperAdmin ? 'Super Admin' : 'Administrator'}
                  </span>{' '}
                  &middot; {user.employeeId}
                </p>
              </div>
              <LogoutButton />
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      <LegalFooter />
    </div>
  );
}
