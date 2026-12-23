import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { bookingApi } from '../../api/endpoints';
import {
  extractErrorMessage,
  formatDate,
  formatTime12h,
  toDateKey,
  toMonthKey,
} from '../../utils/formatters';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function AvailabilityCalendar({
  auditoriumId,
  selectedDate,
  onSelectDate,
  onBookingsLoaded,
  refreshKey = 0,
}) {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const base = selectedDate ? new Date(selectedDate) : new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [direction, setDirection] = useState(1);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const monthKey = toMonthKey(currentMonth);

  useEffect(() => {
    if (!auditoriumId || !monthKey) return;
    let active = true;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await bookingApi.getCalendar(auditoriumId, monthKey);
        if (!active) return;
        const list = res?.bookings || [];
        setBookings(list);
        onBookingsLoaded?.(list);
      } catch (err) {
        if (!active) return;
        setError(extractErrorMessage(err, 'Could not load slot availability for this month.'));
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [auditoriumId, monthKey, refreshKey, retryCount]); // eslint-disable-line react-hooks/exhaustive-deps

  const bookingsByDay = useMemo(() => {
    const map = {};
    for (const item of bookings) {
      const key = toDateKey(item.bookingDate);
      if (!key) continue;
      if (!map[key]) map[key] = [];
      map[key].push(item);
    }
    return map;
  }, [bookings]);

  const calendarCells = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < firstDayIndex; i += 1) {
      cells.push({ empty: true, key: `empty-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dateObj = new Date(year, month, d);
      const dateKey = toDateKey(dateObj);
      cells.push({
        empty: false,
        day: d,
        dateObj,
        dateKey,
        slots: bookingsByDay[dateKey] || [],
      });
    }
    return cells;
  }, [currentMonth, bookingsByDay]);

  const todayKey = toDateKey(new Date());
  const activeDaySlots = selectedDate ? bookingsByDay[selectedDate] || [] : [];

  const goPrevMonth = () => {
    setDirection(-1);
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const goNextMonth = () => {
    setDirection(1);
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const goToday = () => {
    const now = new Date();
    setDirection(now >= currentMonth ? 1 : -1);
    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    onSelectDate?.(toDateKey(now));
  };

  return (
    <div
      className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)]"
      aria-busy={loading}
    >
      {/* Simplified Header: Month/Year + Today + Prev/Next only */}
      <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
        <h3 className="text-base font-bold tracking-tight text-[var(--ink-primary)] sm:text-lg">
          {currentMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
        </h3>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goToday}
            className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent-primary-border)] hover:text-[var(--accent-primary)]"
          >
            Today
          </button>
          <button
            type="button"
            onClick={goPrevMonth}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="overflow-hidden border-t border-[var(--border-subtle)] px-4 pb-5 pt-4 sm:px-6">
        {error && (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-cancelled-ink)]"
          >
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{error}</span>
            </span>
            <button
              type="button"
              onClick={() => setRetryCount((c) => c + 1)}
              className="rounded-lg border border-[var(--status-cancelled-border)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--status-cancelled-ink)] transition-colors hover:bg-[var(--status-cancelled-bg)]"
            >
              Retry
            </button>
          </div>
        )}

        <div className="grid grid-cols-7 gap-1 text-center sm:gap-2">
          {WEEKDAYS.map((day) => (
            <div key={day} className="pb-2 text-xs font-semibold text-[var(--ink-tertiary)]">
              {day}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={monthKey}
            initial={{ opacity: 0, x: direction * 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -14 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-7 gap-1 text-center sm:gap-2"
          >
            {calendarCells.map((cell) => {
              if (cell.empty) {
                return <div key={cell.key} className="h-10 sm:h-12" aria-hidden="true" />;
              }

              const isPast = cell.dateKey < todayKey;
              const isToday = cell.dateKey === todayKey;
              const isSelected = cell.dateKey === selectedDate;
              const hasReservations = cell.slots.length > 0;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  disabled={isPast}
                  aria-disabled={isPast}
                  onClick={() => {
                    if (!isPast) onSelectDate?.(cell.dateKey);
                  }}
                  aria-pressed={isSelected}
                  aria-label={`${formatDate(cell.dateObj)}${
                    isPast
                      ? ', past date (unavailable)'
                      : hasReservations
                      ? `, ${cell.slots.length} reserved slot${cell.slots.length > 1 ? 's' : ''}`
                      : ', available'
                  }${isToday ? ', today' : ''}`}
                  className={`relative flex h-10 flex-col items-center justify-center rounded-xl text-xs font-semibold transition-all duration-150 sm:h-12 sm:text-sm ${
                    isSelected
                      ? 'bg-[var(--accent-primary)] text-white shadow-[0_6px_16px_rgba(79,70,229,0.28)]'
                      : isToday
                      ? 'bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] ring-1 ring-inset ring-[var(--accent-primary)]'
                      : isPast
                      ? 'cursor-not-allowed text-[var(--ink-tertiary)] opacity-55'
                      : hasReservations
                      ? 'bg-[var(--accent-secondary-subtle)] text-[var(--ink-primary)] hover:ring-1 hover:ring-[var(--accent-secondary)]'
                      : 'text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <span className="font-mono-num leading-none">{cell.day}</span>
                  {hasReservations && (
                    <span
                      className={`mt-1 h-1.5 w-1.5 rounded-full ${
                        isSelected ? 'bg-white' : 'bg-[var(--accent-secondary)]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>

        {/* Minimal Legend */}
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--border-subtle)] pt-3.5 text-xs text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)]" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-secondary)]" />
            Reserved
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)]" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-[var(--accent-primary)] bg-transparent" />
            Today
          </span>
        </div>
      </div>

      {/* Selected Date Status Strip */}
      {selectedDate && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)]/70 px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-[var(--ink-primary)]">
              {formatDate(selectedDate)}
            </p>
            {activeDaySlots.length === 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-confirmed-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--status-confirmed-ink)]">
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                Open all day
              </span>
            ) : (
              <span className="font-mono-num rounded-full bg-[var(--accent-secondary-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-secondary)]">
                {activeDaySlots.length} reserved
              </span>
            )}
          </div>

          {activeDaySlots.length > 0 && (
            <ul className="mt-3 space-y-2">
              {activeDaySlots.map((slot, idx) => (
                <li
                  key={slot._id || idx}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-sm"
                >
                  <span className="inline-flex items-center gap-2 font-mono-num font-semibold text-[var(--ink-primary)]">
                    <Clock className="h-4 w-4 text-[var(--accent-secondary)]" strokeWidth={1.75} aria-hidden="true" />
                    {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      slot.status === 'confirmed'
                        ? 'bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)]'
                        : 'bg-[var(--status-approved-bg)] text-[var(--status-approved-ink)]'
                    }`}
                  >
                    {slot.status === 'confirmed' ? 'Confirmed' : 'Hold'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
