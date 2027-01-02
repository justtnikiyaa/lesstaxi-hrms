import Link from 'next/link';

interface LegalFooterProps {
  compact?: boolean;
}

export function LegalFooter({ compact = false }: LegalFooterProps) {
  return (
    <footer
      className={
        compact
          ? 'mt-6 text-center text-xs text-slate-500'
          : 'border-t border-slate-200 bg-white px-4 py-4 text-xs text-slate-500 sm:px-6'
      }
    >
      <div
        className={
          compact
            ? 'flex flex-col items-center gap-2'
            : 'mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 sm:flex-row'
        }
      >
        <p>&copy; 2027 LessTaxi HRMS. Internal HR &amp; Attendance Portal.</p>
        <nav className="flex items-center gap-4" aria-label="Legal links">
          <Link href="/privacy" className="transition hover:text-slate-900 hover:underline">
            Privacy Policy
          </Link>
          <Link href="/terms" className="transition hover:text-slate-900 hover:underline">
            Terms &amp; Conditions
          </Link>
        </nav>
      </div>
    </footer>
  );
}
