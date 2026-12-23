import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';

/**
 * Custom accessible animated popover dropdown.
 * Supports ArrowUp/ArrowDown/Home/End/Enter/Escape, click-outside closing,
 * and rich option rows (thumbnail, subtitle, right-aligned meta).
 */
export default function CustomDropdown({
  label,
  value,
  options = [],
  onChange,
  placeholder = 'Select an option',
  icon: Icon,
  disabled = false,
  className = '',
  buttonClassName = '',
  menuAlign = 'left',
  compact = false,
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef(null);
  const listRef = useRef(null);
  const labelId = useId();
  const listboxId = useId();

  const selectedOption = options.find((opt) => opt.value === value) || null;

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const idx = options.findIndex((o) => o.value === value);
      setActiveIndex(idx >= 0 ? idx : 0);
    }
  }, [open, options, value]);

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % Math.max(1, options.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + Math.max(1, options.length)) % Math.max(1, options.length));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(Math.max(0, options.length - 1));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const target = options[activeIndex];
      if (target) {
        onChange?.(target.value);
        setOpen(false);
      }
    }
  };

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      {label && !compact && (
        <span id={labelId} className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
          {label}
        </span>
      )}
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={label ? labelId : undefined}
        aria-controls={listboxId}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`group flex w-full items-center justify-between gap-2 rounded-xl text-left transition-[background-color,border-color,color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] disabled:opacity-55 ${
          compact
            ? 'px-2.5 py-1.5 hover:bg-[var(--surface-subtle)]/70'
            : 'h-10 border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 hover:border-[var(--accent-primary-border)]'
        } ${buttonClassName}`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {Icon && (
            <Icon className="h-4 w-4 shrink-0 text-[var(--accent-primary-text)]" strokeWidth={1.75} aria-hidden="true" />
          )}
          <span className="min-w-0 flex-1">
            {label && compact && (
              <span id={labelId} className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-tertiary)]">
                {label}
              </span>
            )}
            <span
              className={`block truncate text-sm ${
                selectedOption
                  ? 'font-semibold text-[var(--ink-primary)]'
                  : 'font-medium text-[var(--ink-tertiary)]'
              }`}
            >
              {selectedOption ? selectedOption.label : placeholder}
            </span>
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--ink-tertiary)] transition-transform duration-150 ${
            open ? 'rotate-180 text-[var(--accent-primary-text)]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={listboxId}
          ref={listRef}
          role="listbox"
          className={`animate-fade-in absolute z-50 mt-2 max-h-72 min-w-full max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-1.5 shadow-[var(--shadow-lg)] ${
            menuAlign === 'right' ? 'right-0 w-full sm:w-max sm:min-w-[220px]' : 'left-0 w-full sm:min-w-[240px]'
          }`}
        >
          {options.length === 0 ? (
            <p className="px-3 py-4 text-center text-xs text-[var(--ink-tertiary)]">
              No options available
            </p>
          ) : (
            options.map((option, idx) => {
              const isSelected = option.value === value;
              const isActive = idx === activeIndex;
              const OptIcon = option.icon;

              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onChange?.(option.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                    isSelected
                      ? 'bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]'
                      : isActive
                      ? 'bg-[var(--surface-subtle)] text-[var(--ink-primary)]'
                      : 'text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  {option.thumbnail ? (
                    <img
                      src={option.thumbnail}
                      alt=""
                      className="h-9 w-11 shrink-0 rounded-lg object-cover border border-[var(--border-subtle)]"
                    />
                  ) : OptIcon ? (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                      <OptIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  ) : null}

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{option.label}</span>
                    {option.description && (
                      <span className="block truncate text-xs text-[var(--ink-tertiary)]">
                        {option.description}
                      </span>
                    )}
                  </span>

                  {option.meta && (
                    <span className="font-mono-num shrink-0 text-xs font-semibold text-[var(--ink-secondary)]">
                      {option.meta}
                    </span>
                  )}

                  {isSelected && (
                    <Check className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
