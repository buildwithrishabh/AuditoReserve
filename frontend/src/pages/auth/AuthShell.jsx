import { Link } from 'react-router-dom';
import BrandMark from '../../components/ui/BrandMark';
import ThemeToggle from '../../components/ui/ThemeToggle';

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <header className="flex h-16 items-center justify-between px-4 sm:px-8">
        <Link to="/" className="rounded-md focus-visible:outline-2" aria-label="AuditoReserve Home">
          <BrandMark />
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-[440px]">
          <div className="mb-6">
            <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">{subtitle}</p>
            )}
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-sm)] sm:p-7">
            {children}
          </div>

          {footer && <div className="mt-5 text-center text-sm text-[var(--ink-secondary)]">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
