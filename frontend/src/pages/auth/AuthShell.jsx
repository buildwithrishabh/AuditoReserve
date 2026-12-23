import { Link } from 'react-router-dom';
import { ShieldCheck, CalendarCheck2, FileText } from 'lucide-react';
import BrandMark from '../../components/ui/BrandMark';
import ThemeToggle from '../../components/ui/ThemeToggle';

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-[var(--surface-canvas)] text-[var(--ink-primary)] lg:grid-cols-12">
      {/* Left Institutional Panel (Desktop only) */}
      <aside className="relative hidden flex-col justify-between bg-[#14532D] p-10 text-white lg:col-span-5 lg:flex xl:p-12 dark:bg-[#10261B]">
        <div>
          <Link to="/" className="inline-flex items-center gap-2.5 focus-visible:outline-2" aria-label="AuditoReserve home">
            <svg
              width="30"
              height="30"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect width="32" height="32" rx="8" fill="rgba(255,255,255,0.16)" />
              <path
                d="M8 22V14C8 9.58172 11.5817 6 16 6C20.4183 6 24 9.58172 24 14V22"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path
                d="M12 22V15.5C12 13.2909 13.7909 11.5 16 11.5C18.2091 11.5 20 13.2909 20 15.5V22"
                stroke="#FFFFFF"
                strokeWidth="1.75"
                strokeOpacity="0.72"
                strokeLinecap="round"
              />
              <path d="M6.5 22H25.5" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" />
              <circle cx="16" cy="17" r="1.75" fill="#F2C97D" />
            </svg>
            <span className="text-[18px] font-bold tracking-tight text-white">AuditoReserve</span>
          </Link>
        </div>

        <div className="max-w-md space-y-6">
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-white">
            Reserve campus halls with real-time clarity.
          </h2>
          <p className="text-sm leading-relaxed text-white/80">
            One portal for students to request auditoriums and for facilities staff to review conflicts, track payments, and issue receipts.
          </p>
          <ul className="space-y-3 pt-2 text-sm text-white/90">
            <li className="flex items-center gap-3">
              <CalendarCheck2 className="h-4 w-4 shrink-0 text-[#F2C97D]" aria-hidden="true" />
              <span>Dedicated availability calendar on every venue page</span>
            </li>
            <li className="flex items-center gap-3">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#F2C97D]" aria-hidden="true" />
              <span>Server-side overlap locking and 12-hour payment holds</span>
            </li>
            <li className="flex items-center gap-3">
              <FileText className="h-4 w-4 shrink-0 text-[#F2C97D]" aria-hidden="true" />
              <span>Instant PDF receipts for confirmed bookings</span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-white/60">
          © {new Date().getFullYear()} AuditoReserve · Campus Facilities Management
        </p>
      </aside>

      {/* Right Form Column */}
      <div className="flex min-h-screen flex-col lg:col-span-7">
        <header className="flex h-16 items-center justify-between px-4 sm:px-8">
          <Link to="/" className="rounded-lg focus-visible:outline-2 lg:invisible" aria-label="AuditoReserve home">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/auditoriums"
              className="text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] sm:text-sm"
            >
              Browse venues
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <div className="w-full max-w-[420px]">
            <div className="mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {subtitle}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-sm)] sm:p-7">
              {children}
            </div>

            {footer && (
              <div className="mt-5 text-center text-sm text-[var(--ink-secondary)]">{footer}</div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
