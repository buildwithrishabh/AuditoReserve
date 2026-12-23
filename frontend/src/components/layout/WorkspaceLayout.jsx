import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  CalendarDays,
  Bell,
  UserCircle2,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  ClipboardList,
  PlusCircle,
  CalendarSearch,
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

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-4">
        <Link
          to="/"
          className="min-w-0 rounded-lg focus-visible:outline-2"
          onClick={() => setMobileOpen(false)}
        >
          <BrandMark compact={!isMobile && collapsed} />
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="hidden rounded-lg p-1.5 text-[var(--ink-tertiary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] lg:inline-flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label={`${roleLabel} navigation`}>
        {navGroups.map((group) => (
          <div key={group.label} className="space-y-1">
            {(isMobile || !collapsed) && (
              <p className="mb-1.5 px-3 text-xs font-medium text-[var(--ink-tertiary)]">
                {group.label}
              </p>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/admin/auditoriums'}
                  onClick={() => setMobileOpen(false)}
                  title={!isMobile && collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] font-semibold'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                    } ${!isMobile && collapsed ? 'justify-center px-0' : ''}`
                  }
                >
                  <div className="relative shrink-0">
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    {item.showBadge && unreadCount > 0 && !isMobile && collapsed && (
                      <span
                        className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[var(--accent-primary)]"
                        aria-label={`${unreadCount} unread notifications`}
                      />
                    )}
                  </div>
                  {(isMobile || !collapsed) && (
                    <>
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.showBadge && unreadCount > 0 && (
                        <span className="font-mono-num rounded-md bg-[var(--accent-primary)] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white">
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

        <div className="border-t border-[var(--border-subtle)] pt-4">
          <Link
            to="/availability"
            onClick={() => setMobileOpen(false)}
            title={!isMobile && collapsed ? 'Public calendar' : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-[var(--ink-tertiary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] ${
              !isMobile && collapsed ? 'justify-center px-0' : ''
            }`}
          >
            <CalendarSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
            {(isMobile || !collapsed) && <span className="truncate">Public calendar</span>}
          </Link>
        </div>
      </nav>

      <div className="border-t border-[var(--border-subtle)] p-3">
        <div
          className={`flex items-center gap-2.5 rounded-lg p-1.5 ${
            !isMobile && collapsed ? 'justify-center' : ''
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary-subtle)] text-xs font-bold text-[var(--accent-primary)]">
            {getInitials(user?.name)}
          </div>
          {(isMobile || !collapsed) && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">{user?.name || 'Account'}</p>
              <p className="truncate text-xs text-[var(--ink-tertiary)]">{roleLabel}</p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          title={!isMobile && collapsed ? 'Sign out' : undefined}
          className={`mt-1.5 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--status-cancelled-bg)] hover:text-[var(--status-cancelled-ink)] ${
            !isMobile && collapsed ? 'justify-center px-0' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {(isMobile || !collapsed) && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <a
        href="#workspace-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-lg focus:bg-[var(--accent-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <aside
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-[var(--border-subtle)] bg-[var(--surface-elevated)] transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Workspace navigation">
          <div className="fixed inset-0 bg-[var(--overlay-backdrop)]" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-lg)]">
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)]/92 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] lg:hidden"
              aria-label="Open navigation drawer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="hidden items-center gap-2 text-xs font-medium text-[var(--ink-secondary)] sm:flex">
              <span
                className={`h-2 w-2 rounded-full ${connected ? 'bg-[var(--accent-secondary)]' : 'bg-[var(--border-strong)]'}`}
                aria-hidden="true"
              />
              <span>{connected ? 'Live updates connected' : 'Standard refresh mode'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={role === 'admin' ? '/admin/notifications' : '/student/notifications'}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
              aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="font-mono-num absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main id="workspace-main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
