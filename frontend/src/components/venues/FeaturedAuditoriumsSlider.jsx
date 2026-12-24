import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import VenueCard from './VenueCard';

const AUTO_SLIDE_INTERVAL_MS = 4500;

function getVisibleCount(width) {
  if (width >= 1024) return 3;
  if (width >= 768) return 2;
  return 1;
}

export default function FeaturedAuditoriumsSlider({ venues = [] }) {
  const [visibleCount, setVisibleCount] = useState(() =>
    typeof window !== 'undefined' ? getVisibleCount(window.innerWidth) : 3
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const shouldSlide = venues.length > 3 || venues.length > visibleCount;
  const maxIndex = Math.max(0, venues.length - visibleCount);

  useEffect(() => {
    const handleResize = () => {
      setVisibleCount(getVisibleCount(window.innerWidth));
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    setActiveIndex((prev) => Math.min(prev, maxIndex));
  }, [maxIndex]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  }, [maxIndex]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  }, [maxIndex]);

  // Auto-advance every 4.5s, pausing on hover/focus or reduced motion
  useEffect(() => {
    if (!shouldSlide || maxIndex === 0 || isPaused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(goNext, AUTO_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [shouldSlide, maxIndex, isPaused, goNext]);

  // When 3 or fewer auditoriums exist, keep the clean balanced static grid
  if (venues.length <= 3) {
    const gridClass =
      venues.length === 1
        ? 'mx-auto grid max-w-lg grid-cols-1 gap-6'
        : venues.length === 2
        ? 'mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2'
        : 'grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3';

    return (
      <div className={gridClass}>
        {venues.map((venue, idx) => (
          <div
            key={venue._id}
            className={
              venues.length === 3 && idx === 0
                ? 'h-full md:col-span-2 lg:col-span-1'
                : 'h-full'
            }
          >
            <VenueCard venue={venue} />
          </div>
        ))}
      </div>
    );
  }

  const gapPx = 24; // matches gap-6
  const totalPages = maxIndex + 1;

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured auditoriums"
    >
      {/* Viewport */}
      <div className="overflow-hidden">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{
            gap: `${gapPx}px`,
            transform: `translateX(calc(-${activeIndex} * ((100% + ${gapPx}px) / ${visibleCount})))`,
          }}
        >
          {venues.map((venue) => (
            <div
              key={venue._id}
              className="shrink-0"
              style={{
                width: `calc((100% - ${(visibleCount - 1) * gapPx}px) / ${visibleCount})`,
              }}
            >
              <VenueCard venue={venue} />
            </div>
          ))}
        </div>
      </div>

      {/* Controls: Prev / Dots / Next */}
      {maxIndex > 0 && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous auditoriums"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--ink-primary)] shadow-[var(--shadow-xs)] transition-colors hover:border-[var(--accent-primary-border)] hover:text-[var(--accent-primary-text)]"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2" role="tablist" aria-label="Slide pagination">
            {Array.from({ length: totalPages }).map((_, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Go to slide ${idx + 1}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 rounded-full transition-all duration-200 ${
                    active
                      ? 'w-6 bg-[var(--accent-primary)]'
                      : 'w-2 bg-[var(--border-strong)] hover:bg-[var(--ink-tertiary)]'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next auditoriums"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--ink-primary)] shadow-[var(--shadow-xs)] transition-colors hover:border-[var(--accent-primary-border)] hover:text-[var(--accent-primary-text)]"
          >
            <ChevronRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
