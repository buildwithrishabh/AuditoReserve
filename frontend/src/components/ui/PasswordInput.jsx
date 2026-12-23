import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * Shared accessible password field with independent show/hide toggle.
 */
export default function PasswordInput({
  id: providedId,
  label,
  labelAction,
  required = false,
  error,
  helper,
  showLabel = 'Show password',
  hideLabel = 'Hide password',
  className = '',
  ...props
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const [visible, setVisible] = useState(false);
  const describedBy = error ? `${id}-error` : helper ? `${id}-helper` : undefined;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {(label || labelAction) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <label htmlFor={id} className="block text-sm font-medium text-[var(--ink-primary)]">
              {label}
              {required && (
                <span className="ml-1 text-[var(--status-cancelled-ink)]" aria-hidden="true">
                  *
                </span>
              )}
            </label>
          )}
          {labelAction}
        </div>
      )}

      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`h-10 w-full rounded-lg border bg-[var(--surface-elevated)] pl-3 pr-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] transition-all duration-150 focus:border-[var(--border-focus)] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 ${
            error ? 'border-[var(--status-cancelled-ink)]' : 'border-[var(--border-strong)]'
          }`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? hideLabel : showLabel}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[var(--ink-tertiary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>

      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-[var(--status-cancelled-ink)]">
          {error}
        </p>
      ) : helper ? (
        <p id={`${id}-helper`} className="text-xs text-[var(--ink-tertiary)]">
          {helper}
        </p>
      ) : null}
    </div>
  );
}
