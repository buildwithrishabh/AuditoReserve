import { Component } from 'react';
import * as Sentry from '@sentry/react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import Button from './Button';

const CHUNK_RELOAD_KEY = 'auditoreserve_chunk_reload_at';
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

function isChunkLoadError(error) {
  const message = String(error?.message || error || '');
  return (
    error?.name === 'ChunkLoadError' ||
    /Failed to fetch dynamically imported module/i.test(message) ||
    /Importing a module script failed/i.test(message) ||
    /Loading chunk \d+ failed/i.test(message) ||
    /Unexpected token '<'/i.test(message)
  );
}

/**
 * Catches lazy-route chunk mismatches (common right after a new deploy) and
 * unexpected render errors so users never get stuck on a blank screen.
 */
export default class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    if (!isChunkLoadError(error)) {
      Sentry.captureException(error, {
        extra: { componentStack: errorInfo?.componentStack },
      });
    }
    if (isChunkLoadError(error) && typeof window !== 'undefined') {
      try {
        const lastReload = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
        if (Date.now() - lastReload > CHUNK_RELOAD_COOLDOWN_MS) {
          window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          window.location.reload();
        }
      } catch {
        // Ignore storage errors (private browsing, quota exceeded)
      }
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.assign('/');
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isStaleChunk = isChunkLoadError(this.state.error);

    return (
      <div
        role="alert"
        className="flex min-h-dvh flex-col items-center justify-center bg-[var(--surface-canvas)] px-4 py-16 text-center text-[var(--ink-primary)]"
      >
        <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-8 shadow-[var(--shadow-md)]">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--status-approved-border)] bg-[var(--status-approved-bg)] text-[var(--status-approved-ink)]">
            <AlertTriangle className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--ink-primary)]">
            {isStaleChunk ? 'New version available' : 'Something went wrong'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {isStaleChunk
              ? 'The app was updated since you opened this tab. Reload the page to load the latest version.'
              : 'This page hit an unexpected error while rendering. Reload to try again.'}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Button variant="primary" onClick={this.handleReload} className="rounded-xl">
              <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              Reload page
            </Button>
            <Button variant="secondary" onClick={this.handleGoHome} className="rounded-xl">
              <Home className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              Go home
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
