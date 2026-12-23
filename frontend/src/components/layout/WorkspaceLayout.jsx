import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Building2,
  CalendarDays,
  Bell,
  UserCircle2,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ClipboardList,
  PlusCircle,
} from 'lucide-react';
import BrandMark from '../ui/BrandMark';
import ThemeToggle from '../ui/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { getInitials } from '../../utils/formatters';

const STUDENT_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { to: '/student/dashboard', label: 'Overview', icon: LayoutDashboard },
      { to: '/student/auditoriums', label: 'Auditoriums', icon: Building2 },
      { to: '/student/my-bookings', label: 'My bookings', icon: CalendarDays },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/student/notifications', label: 'Notifications', icon: Bell, showBadge: true },
      { to: '/student/profile', label: 'Profile & session', icon: UserCircle2 },
    ],
  },
];

const ADMIN_GROUPS = [
  {
    label: 'Operations',
    items: [
      { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
      { to: '/admin/bookings', label: 'Bookings', icon: ClipboardList },
      { to: '/admin/auditoriums', label: 'Auditoriums', icon: Building2 },
      { to: '/admin/auditoriums/new', label: 'Add venue', icon: PlusCircle },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/admin/notifications', label: 'Notifications', icon: Bell, showBadge: true },
      { to: '/admin/profile', label: 'Profile & session', icon: UserCircle2 },
    ],
  },
];

export default function WorkspaceLayout({ role = 'student' }) {
  const { user, logout } = useAuth();
  const { unreadCount, connected } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Prevent background scroll and allow Escape to close mobile drawer
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const navGroups = role === 'admin' ? ADMIN_GROUPS : STUDENT_GROUPS;
  const roleLabel = role === 'admin' ? 'Administrator' : 'Student';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = ({ isMobile = false }) => {
    const isNarrow = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col">
        {/* Top Brand Area — clean centered icon when collapsed, no overlap! */}
        <div
          className={`flex h-16 items-center border-b border-[var(--border-subtle)] ${
            isNarrow ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <Link
            to="/"
            className="min-w-0 rounded-lg focus-visible:outline-2"
            onClick={() => setMobileOpen(false)}
            title="AuditoReserve home"
          >
            <BrandMark compact={isNarrow} />
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav
          className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
          aria-label={`${roleLabel} navigation`}
        >
          {navGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              {!isNarrow && (
                <p className="mb-1.5 px-3 text-xs font-semibold text-[var(--ink-tertiary)]">
                  {group.label}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const exact = item.to === '/admin/auditoriums';
                const isActive = exact
                  ? location.pathname === item.to
                  : location.pathname.startsWith(item.to);

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={exact}
                    onClick={() => setMobileOpen(false)}
                    title={isNarrow ? item.label : undefined}
                    aria-label={isNarrow ? item.label : undefined}
                    className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-[var(--accent-primary-text)] font-semibold'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                    } ${isNarrow ? 'justify-center px-0' : ''}`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={isMobile ? 'workspace-nav-mobile' : `workspace-nav-${role}`}
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 -z-0 rounded-xl bg-[var(--accent-primary-subtle)]"
                      />
                    )}
                    {isActive && !isNarrow && (
                      <span
                        className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[var(--accent-primary)]"
                        aria-hidden="true"
                      />
                    )}

                    <span className="relative z-10 shrink-0">
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                      {item.showBadge && unreadCount > 0 && isNarrow && (
                        <span
                          className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[var(--accent-primary)] ring-2 ring-[var(--surface-elevated)]"
                          aria-label={`${unreadCount} unread notifications`}
                        />
                      )}
                    </span>

                    {!isNarrow && (
                      <>
                        <span className="relative z-10 min-w-0 flex-1 truncate">{item.label}</span>
                        {item.showBadge && unreadCount > 0 && (
                          <span className="font-mono-num relative z-10 rounded-full bg-[var(--accent-primary)] px-2 py-0.5 text-[11px] font-semibold leading-none text-white">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User Footer: Single-Row Profile + Sign-Out Icon Button */}
        <div className="border-t border-[var(--border-subtle)] p-3">
          <div
            className={`flex items-center gap-2 ${
              isNarrow ? 'flex-col' : 'justify-between'
            }`}
          >
            <Link
              to={role === 'admin' ? '/admin/profile' : '/student/profile'}
              title={isNarrow ? `${user?.name || 'Account'} (${roleLabel})` : undefined}
              className={`flex min-w-0 items-center gap-2.5 rounded-xl p-1.5 transition-colors hover:bg-[var(--surface-subtle)] ${
                isNarrow ? 'justify-center' : 'flex-1'
              }`}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-xs font-bold text-white shadow-[var(--shadow-xs)]">
                {getInitials(user?.name)}
              </div>
              {!isNarrow && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                    {user?.name || 'Account'}
                  </p>
                  <p className="truncate text-xs text-[var(--ink-tertiary)]">{roleLabel}</p>
                </div>
              )}
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ink-tertiary)] transition-colors hover:bg-[var(--status-cancelled-bg)] hover:text-[var(--status-cancelled-ink)]"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-dvh bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <a
        href="#workspace-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-xl focus:bg-[var(--accent-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar with Floating Border Collapse Toggle (z-40 sits cleanly above header!) */}
      <aside
        className={`sticky top-0 z-40 hidden h-dvh shrink-0 border-r border-[var(--border-subtle)] bg-[var(--surface-elevated)] transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <SidebarContent />

        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute -right-3.5 top-5 z-50 inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--ink-primary)] shadow-[var(--shadow-sm)] transition-[border-color,color,transform,box-shadow] duration-150 hover:scale-105 hover:border-[var(--accent-primary-border)] hover:text-[var(--accent-primary-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]"
        >
          <ChevronLeft
            className={`h-4 w-4 transition-transform duration-200 ${collapsed ? 'rotate-180' : ''}`}
            strokeWidth={2}
            aria-hidden="true"
          />
        </button>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Workspace navigation">
          <div
            className="fixed inset-0 bg-[var(--overlay-backdrop)] backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-lg)]">
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)]/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] lg:hidden"
              aria-label="Open navigation drawer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* Intentional Status Pill with Tooltip */}
            <div
              title={
                connected
                  ? 'Real-time Socket.IO connection is active for instant booking & payment notifications.'
                  : 'Socket connection unavailable. Updates refresh automatically when you navigate or reload.'
              }
              className={`hidden items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium sm:inline-flex ${
                connected
                  ? 'border-[var(--status-confirmed-border)] bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]'
              }`}
            >
              <span className="relative flex h-2 w-2" aria-hidden="true">
                {connected && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    connected ? 'bg-emerald-500' : 'bg-[var(--accent-primary)]/60'
                  }`}
                />
              </span>
              <span>{connected ? 'Live updates' : 'Auto-sync mode'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={role === 'admin' ? '/admin/notifications' : '/student/notifications'}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
              aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
            >
              <Bell className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="font-mono-num absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 text-[10px] font-bold text-white ring-2 ring-[var(--surface-elevated)]">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main id="workspace-main" className="relative mx-auto w-full max-w-[1600px] flex-1 overflow-x-clip px-4 py-6 sm:px-6 sm:py-8 lg:px-8 xl:px-10 before:pointer-events-none before:absolute before:inset-x-8 before:top-0 before:h-48 before:bg-[radial-gradient(ellipse_at_top,rgba(79,70,229,0.055),transparent_72%)] before:content-[''] dark:before:bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.09),transparent_72%)]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
