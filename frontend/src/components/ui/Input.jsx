import { useId } from 'react';

const baseFieldClass =
  'w-full rounded-lg border bg-[var(--surface-elevated)] text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] transition-colors duration-150 focus:border-[var(--border-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--border-focus)]/18 disabled:opacity-60 disabled:bg-[var(--surface-subtle)]';

export function FieldWrapper({ id, label, required, error, helper, className = '', children }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-[var(--ink-primary)]"
        >
          {label}
          {required && <span className="ml-1 text-[var(--status-cancelled-ink)]" aria-hidden="true">*</span>}
        </label>
      )}
      {children}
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

export function Input({ label, required, error, helper, className = '', id: providedId, ...props }) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const describedBy = error ? `${id}-error` : helper ? `${id}-helper` : undefined;

  return (
    <FieldWrapper id={id} label={label} required={required} error={error} helper={helper} className={className}>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        required={required}
        className={`${baseFieldClass} h-10 px-3 text-sm ${
          error ? 'border-[var(--status-cancelled-ink)]' : 'border-[var(--border-strong)]'
        }`}
        {...props}
      />
    </FieldWrapper>
  );
}

export function Textarea({ label, required, error, helper, className = '', id: providedId, rows = 4, ...props }) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const describedBy = error ? `${id}-error` : helper ? `${id}-helper` : undefined;

  return (
    <FieldWrapper id={id} label={label} required={required} error={error} helper={helper} className={className}>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        required={required}
        className={`${baseFieldClass} p-3 text-sm leading-relaxed ${
          error ? 'border-[var(--status-cancelled-ink)]' : 'border-[var(--border-strong)]'
        }`}
        {...props}
      />
    </FieldWrapper>
  );
}

export function Select({ label, required, error, helper, className = '', id: providedId, children, ...props }) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const describedBy = error ? `${id}-error` : helper ? `${id}-helper` : undefined;

  return (
    <FieldWrapper id={id} label={label} required={required} error={error} helper={helper} className={className}>
      <select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        required={required}
        className={`${baseFieldClass} h-10 px-3 text-sm ${
          error ? 'border-[var(--status-cancelled-ink)]' : 'border-[var(--border-strong)]'
        }`}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  );
}
