import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import BrandMark from '../../components/ui/BrandMark';
import ThemeToggle from '../../components/ui/ThemeToggle';

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[26rem] bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,rgba(79,70,229,0.09),transparent_72%)] dark:bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,rgba(99,102,241,0.16),transparent_72%)]" />
      {/* Consistent Minimal Header: Brand Left, Browse Venues + Theme Toggle Right */}
      <header className="relative z-20 mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex shrink-0 items-center rounded-xl focus-visible:outline-2"
          aria-label="AuditoReserve home"
        >
          <BrandMark />
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/auditoriums"
            className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] sm:text-sm"
          >
            Browse venues
          </Link>
          <ThemeToggle />
        </div>
      </header>

      {/* Centered Auth Card */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-12 pt-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="flex w-full max-w-[440px] flex-col items-center"
        >
          <div className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-md)] sm:p-8">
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
            <div className="mt-5 text-center text-sm text-[var(--ink-secondary)]">{footer}</div>
          )}

          <p className="mt-6 text-center text-xs text-[var(--ink-tertiary)]">
            © {new Date().getFullYear()} AuditoReserve · Campus Facilities Management
          </p>
        </motion.div>
      </main>
    </div>
  );
}
