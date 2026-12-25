import { useEffect, useState } from 'react';

const STEP_INTERVAL_MS = 2600;

export default function HowItWorksTimeline({ steps = [] }) {
  const [activeStep, setActiveStep] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const count = steps.length;
  const maxIndex = Math.max(1, count - 1);
  const progressRatio = count > 1 ? activeStep / maxIndex : 0;

  useEffect(() => {
    if (isPaused || count <= 1) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev >= maxIndex ? 0 : prev + 1));
    }, STEP_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [isPaused, count, maxIndex]);

  return (
    <div
      className="relative mt-12"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Desktop horizontal base track (stops cleanly at center of Step 04) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-6 right-[calc(25%-1.5rem)] top-[23px] hidden h-[2px] rounded-full bg-[var(--border-strong)] lg:block"
      >
        {/* Filled animated progress line */}
        <div
          className="relative h-full rounded-full bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)] transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ width: `${progressRatio * 100}%` }}
        >
          {/* Glowing leading node riding the tip of the line */}
          <span className="absolute -right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-[var(--accent-primary)] shadow-[0_0_0_4px_var(--accent-primary-subtle)] ring-2 ring-[var(--surface-canvas)]" />
        </div>
      </div>

      {/* Mobile vertical base track */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 left-[23px] top-6 w-[2px] rounded-full bg-[var(--border-strong)] lg:hidden"
      >
        <div
          className="relative w-full rounded-full bg-gradient-to-b from-[var(--accent-primary)] to-[var(--accent-secondary)] transition-[height] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ height: `${progressRatio * 100}%` }}
        >
          <span className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-[var(--accent-primary)] shadow-[0_0_0_4px_var(--accent-primary-subtle)] ring-2 ring-[var(--surface-canvas)]" />
        </div>
      </div>

      <ol className="grid grid-cols-1 gap-6 lg:grid-cols-4 lg:gap-8">
        {steps.map((item, idx) => {
          const Icon = item.icon;
          const isActive = idx === activeStep;
          const isCompleted = idx < activeStep;

          return (
            <li
              key={item.step}
              onMouseEnter={() => setActiveStep(idx)}
              onFocus={() => {
                setIsPaused(true);
                setActiveStep(idx);
              }}
              onBlur={() => setIsPaused(false)}
              onClick={() => setActiveStep(idx)}
              tabIndex={0}
              className="group relative flex cursor-pointer items-start gap-4 rounded-2xl p-2 -m-2 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] lg:flex-col lg:gap-5"
            >
              {/* Icon Badge with Active / Completed / Upcoming states */}
              <div
                className={`relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive
                    ? 'scale-110 border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white shadow-[0_0_0_6px_var(--accent-primary-subtle),var(--shadow-md)]'
                    : isCompleted
                    ? 'border-[var(--accent-primary-border)] bg-[var(--accent-primary-subtle)] text-[var(--accent-primary-text)] shadow-[var(--shadow-xs)]'
                    : 'border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--ink-tertiary)] group-hover:border-[var(--accent-primary-border)] group-hover:text-[var(--accent-primary-text)]'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={1.85} aria-hidden="true" />
              </div>

              {/* Step Copy */}
              <div
                className={`min-w-0 pt-0.5 transition-all duration-300 lg:pt-0 ${
                  isActive ? 'lg:translate-y-0 opacity-100' : 'opacity-80 group-hover:opacity-100'
                }`}
              >
                <span
                  className={`font-mono-num inline-flex items-center gap-1.5 text-xs font-bold tracking-wide transition-colors duration-300 ${
                    isActive || isCompleted
                      ? 'text-[var(--accent-primary-text)]'
                      : 'text-[var(--ink-tertiary)]'
                  }`}
                >
                  Step {item.step}
                </span>
                <h3
                  className={`mt-1.5 text-base font-bold transition-colors duration-300 ${
                    isActive ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-primary)]/90'
                  }`}
                >
                  {item.title}
                </h3>
                <p className="mt-1.5 max-w-[30ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {item.description}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
