import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Menu, X, LogOut, LayoutDashboard } from 'lucide-react';
import BrandMark from '../ui/BrandMark';
import Button from '../ui/Button';
import ThemeToggle from '../ui/ThemeToggle';
import { useAuth } from '../../context/AuthContext';

const NAV_LINKS = [
  { to: '/auditoriums', label: 'Auditoriums' },
  { to: '/#how-it-works', label: 'How it works', hash: 'how-it-works' },
];

export default function PublicLayout() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Scroll smoothly when arriving with a hash (e.g. /#how-it-works)
  useEffect(() => {
    if (location.pathname === '/' && location.hash === '#how-it-works') {
      const timer = window.setTimeout(() => {
        document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return () => window.clearTimeout(timer);
    }
  }, [location.pathname, location.hash]);

  const handleNavClick = (e, item) => {
    if (item.hash) {
      e.preventDefault();
      setMobileOpen(false);
      if (location.pathname === '/') {
        document.getElementById(item.hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        navigate(`/#${item.hash}`);
      }
    } else {
      setMobileOpen(false);
    }
  };

  const workspacePath = isAdmin ? '/admin/dashboard' : '/student/dashboard';

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-xl focus:bg-[var(--accent-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <header
        className={`sticky top-0 z-40 border-b transition-all duration-300 ${
          scrolled
            ? 'border-[var(--border-subtle)] bg-[var(--surface-elevated)]/80 shadow-[var(--shadow-xs)] backdrop-blur-md'
            : 'border-transparent bg-[var(--surface-canvas)]/70 backdrop-blur-sm'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0 rounded-xl focus-visible:outline-2" aria-label="AuditoReserve home">
            <BrandMark />
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
            {NAV_LINKS.map((item) => {
              const isActive = item.hash
                ? location.pathname === '/' && location.hash === `#${item.hash}`
                : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={(e) => handleNavClick(e, item)}
                  className={`relative rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'text-[var(--accent-primary)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="public-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-[var(--accent-primary-subtle)]"
                    />
                  )}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle />
            {isAuthenticated ? (
              <>
                <Link to={workspacePath}>
                  <Button variant="primary" size="sm" className="rounded-xl">
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    {isAdmin ? 'Admin console' : 'Dashboard'}
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={handleLogout} aria-label="Sign out">
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button
                    variant="primary"
                    size="sm"
                    className="btn-sheen h-9 rounded-xl px-4 shadow-[0_2px_10px_rgba(79,70,229,0.28)] hover:shadow-[0_4px_16px_rgba(79,70,229,0.38)]"
                  >
                    Get started
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--ink-primary)]"
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {NAV_LINKS.map((item) => {
                const isActive = item.hash
                  ? location.pathname === '/' && location.hash === `#${item.hash}`
                  : location.pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={(e) => handleNavClick(e, item)}
                    className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${
                      isActive
                        ? 'bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-4 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-4">
              {isAuthenticated ? (
                <>
                  <p className="px-1 text-xs text-[var(--ink-tertiary)]">
                    Signed in as <span className="font-semibold text-[var(--ink-primary)]">{user?.email}</span>
                  </p>
                  <Link to={workspacePath} onClick={() => setMobileOpen(false)}>
                    <Button className="w-full rounded-xl" variant="primary">
                      Open {isAdmin ? 'admin console' : 'dashboard'}
                    </Button>
                  </Link>
                  <Button className="w-full rounded-xl" variant="secondary" onClick={handleLogout}>
                    Sign out
                  </Button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full rounded-xl" variant="secondary">
                      Sign in
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full rounded-xl" variant="primary">
                      Get started
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1 overflow-x-clip">
        <Outlet />
      </main>

      <footer className="mt-auto border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:items-start">
            <div className="sm:col-span-2 lg:col-span-4">
              <BrandMark />
              <p className="mt-3.5 max-w-sm text-sm leading-relaxed text-[var(--ink-secondary)]">
                Check real-time hall availability, submit booking requests, pay securely online, and download verified PDF receipts for campus events.
              </p>
            </div>

            <div className="lg:col-span-2">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Explore</h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                <li>
                  <Link to="/auditoriums" className="text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-primary)]">
                    Auditoriums
                  </Link>
                </li>
                <li>
                  <Link
                    to="/#how-it-works"
                    onClick={(e) => handleNavClick(e, { to: '/#how-it-works', hash: 'how-it-works' })}
                    className="text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-primary)]"
                  >
                    How it works
                  </Link>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Account</h3>
              <ul className="mt-3.5 space-y-2.5 text-sm">
                <li>
                  <Link to="/login" className="text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-primary)]">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-primary)]">
                    Create account
                  </Link>
                </li>
                <li>
                  <Link to="/forgot-password" className="text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-primary)]">
                    Reset password
                  </Link>
                </li>
              </ul>
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5 shadow-[var(--shadow-xs)]">
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-indigo-500/80 via-violet-500/70 to-indigo-400/50"
                />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
                  Booking policy
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  Students may hold up to 3 pending requests simultaneously. Approved bookings are held for 12 hours while payment is completed.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-2 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--ink-tertiary)] sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} AuditoReserve. Campus auditorium reservations.</p>
            <p>All schedules displayed in local campus time (IST).</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
