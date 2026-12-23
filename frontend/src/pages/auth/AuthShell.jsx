import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, CalendarCheck2, FileText } from 'lucide-react';
import BrandMark from '../../components/ui/BrandMark';
import ThemeToggle from '../../components/ui/ThemeToggle';

const FEATURES = [
  { icon: CalendarCheck2, text: 'Dedicated availability calendar on every venue page' },
  { icon: ShieldCheck, text: 'Server-side overlap locking and 12-hour payment holds' },
  { icon: FileText, text: 'Instant PDF receipts for confirmed bookings' },
];

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-[var(--surface-canvas)] text-[var(--ink-primary)] lg:grid-cols-12">
      {/* Left Brand Panel with Subtle Mesh Glow & Dot Grid */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#1e1b4b] p-10 text-white lg:col-span-5 lg:flex xl:p-12">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -left-20 -top-20 h-96 w-96 rounded-full bg-[#5143D9]/55 blur-3xl" />
          <div className="absolute -bottom-24 -right-16 h-96 w-96 rounded-full bg-[#0F8A82]/35 blur-3xl" />
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
            }}
          />
        </div>

        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2.5 focus-visible:outline-2" aria-label="AuditoReserve home">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <circle cx="16" cy="16" r="16" fill="rgba(255,255,255,0.16)" />
              <path
                d="M9 22V14.5C9 10.3579 12.134 7 16 7C19.866 7 23 10.3579 23 14.5V22"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path
                d="M12.5 22V15.8C12.5 13.7013 14.067 12 16 12C17.933 12 19.5 13.7013 19.5 15.8V22"
                stroke="#FFFFFF"
                strokeWidth="1.7"
                strokeOpacity="0.72"
                strokeLinecap="round"
              />
              <path d="M7.5 22H24.5" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" />
              <circle cx="16" cy="17.2" r="1.6" fill="#A5B4FC" />
            </svg>
            <span className="text-[19px] font-bold tracking-tight text-white">AuditoReserve</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <motion.h2
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="text-3xl font-bold leading-tight tracking-tight text-white"
          >
            Find and book campus auditoriums in minutes.
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="text-sm leading-relaxed text-white/80"
          >
            One platform for students to discover halls and track approvals, and for administrators to manage bookings and venues smoothly.
          </motion.p>
          <ul className="space-y-3 pt-2 text-sm text-white/95">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <motion.li
                  key={feat.text}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.38, delay: 0.14 + idx * 0.07, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center gap-3"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/12 text-[#A5B4FC] backdrop-blur-sm">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>{feat.text}</span>
                </motion.li>
              );
            })}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-white/55">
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
              className="text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)] sm:text-sm"
            >
              Browse venues
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[420px]"
          >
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

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-sm)] sm:p-7">
              {children}
            </div>

            {footer && (
              <div className="mt-5 text-center text-sm text-[var(--ink-secondary)]">{footer}</div>
            )}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
