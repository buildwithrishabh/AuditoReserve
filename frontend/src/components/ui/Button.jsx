import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] border border-transparent hover:bg-[var(--accent-primary-hover)] active:scale-[0.99]',
  secondary:
    'bg-[var(--surface-elevated)] text-[var(--ink-primary)] border border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] active:scale-[0.99]',
  subtle:
    'bg-[var(--surface-subtle)] text-[var(--ink-primary)] border border-transparent hover:bg-[var(--surface-inset)]',
  ghost:
    'bg-transparent text-[var(--ink-secondary)] border border-transparent hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]',
  danger:
    'bg-[var(--danger-solid)] text-[var(--danger-solid-ink)] border border-transparent hover:bg-[var(--danger-solid-hover)] active:scale-[0.99]',
  dangerOutline:
    'bg-transparent text-[var(--status-cancelled-ink)] border border-[var(--status-cancelled-border)] hover:bg-[var(--status-cancelled-bg)]',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs font-semibold gap-1.5 rounded-lg',
  md: 'h-9.5 px-4 text-sm font-semibold gap-2 rounded-lg',
  lg: 'h-11 px-5 text-sm font-semibold gap-2 rounded-lg',
  icon: 'h-9 w-9 p-0 rounded-lg justify-center',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-[background-color,border-color,color,box-shadow,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--border-focus)] disabled:opacity-55 ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}
