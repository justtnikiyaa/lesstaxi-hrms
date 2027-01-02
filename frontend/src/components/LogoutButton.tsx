'use client';

import { useState } from 'react';
import { Loader2, LogOut } from 'lucide-react';

interface LogoutButtonProps {
  className?: string;
}

export function LogoutButton({ className }: LogoutButtonProps) {
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogout() {
    setIsLoading(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Proceed to login even if network request fails.
    }
    // Hard navigation clears Next.js client router cache and preserved layout state
    // so switching accounts never carries over stale UI or loading states.
    window.location.assign('/login');
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isLoading}
      className={
        className ??
        'inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60'
      }
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
      <span>{isLoading ? 'Signing out...' : 'Sign out'}</span>
    </button>
  );
}
