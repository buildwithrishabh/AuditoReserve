import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import BrandMark from '../../components/ui/BrandMark';
import ThemeToggle from '../../components/ui/ThemeToggle';

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* Subtle Ambient Background: Radial Glow + Faint Masked Dot Grid */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="bg-dot-grid absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_75%)]" />
        <div className="absolute left-1/2 top-0 h-[440px] w-[720px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-indigo-500/12 blur-3xl dark:bg-indigo-500/18" />
        <div className="absolute bottom-0 right-1/4 h-[340px] w-[520px] translate-y-1/3 rounded-full bg-teal-500/8 blur-3xl dark:bg-teal-500/12" />
      </div>

      {/* Minimal Top-Right Corner Bar */}
      <header className="relative z-20 flex h-16 w-full items-center justify-end px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Link
            to="/auditoriums"
            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] sm:text-sm"
          >
            Browse venues
          </Link>
          <ThemeToggle />
        </div>
      </header>

      {/* Single Centered Auth Layout */}
      <main className="relative z-10 flex flex-1 items-center justify-center p-4 pb-12 sm:p-6">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="flex w-full max-w-[420px] flex-col items-center"
        >
          {/* Crisp AuditoReserve Logo + Wordmark Centered Above Card */}
          <Link
            to="/"
            className="mb-6 inline-flex items-center rounded-xl focus-visible:outline-2"
            aria-label="AuditoReserve home"
          >
            <BrandMark />
          </Link>

          {/* Elevated Centered Auth Card */}
          <div className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-xl shadow-slate-900/[0.06] dark:shadow-black/40 sm:p-8">
            <div className="mb-6 text-center">
              <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {subtitle}
                </p>
              )}
            </div>

            {children}
          </div>

          {footer && (
            <div className="mt-6 text-center text-sm text-[var(--ink-secondary)]">{footer}</div>
          )}

          <p className="mt-6 text-center text-xs text-[var(--ink-tertiary)]">
            © {new Date().getFullYear()} AuditoReserve · Campus Facilities Management
          </p>
        </motion.div>
      </main>
    </div>
  );
}
