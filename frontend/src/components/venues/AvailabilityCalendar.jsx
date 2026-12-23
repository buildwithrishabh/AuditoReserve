import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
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
  }, [auditoriumId, monthKey, refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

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
      className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-sm)]"
      aria-busy={loading}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]">
            <CalendarDays className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-[var(--ink-primary)]">
                {currentMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
              </h3>
              <span className="font-mono-num rounded-full border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink-secondary)]">
                {loading
                  ? 'Syncing…'
                  : `${bookings.length} reserved`}
              </span>
            </div>
            <p className="text-xs text-[var(--ink-tertiary)]">
              Select any date to inspect reserved windows
            </p>
          </div>
        </div>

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
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--ink-secondary)] transition-all hover:border-[var(--accent-primary-border)] hover:bg-[var(--accent-primary-subtle)] hover:text-[var(--accent-primary)] active:scale-95"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--ink-secondary)] transition-all hover:border-[var(--accent-primary-border)] hover:bg-[var(--accent-primary-subtle)] hover:text-[var(--accent-primary)] active:scale-95"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]/60 px-5 py-2.5 text-xs font-medium text-[var(--ink-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)]" />
          Open
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-secondary)]" />
          Has reserved slot(s)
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

      {/* Grid with smooth month transition */}
      <div className="overflow-hidden p-4 sm:p-5">
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-xl border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-cancelled-ink)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
          {WEEKDAYS.map((day) => (
            <div key={day} className="pb-2 text-xs font-semibold text-[var(--ink-tertiary)]">
              {day}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={monthKey}
            initial={{ opacity: 0, x: direction * 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -18 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center"
          >
            {calendarCells.map((cell) => {
              if (cell.empty) {
                return <div key={cell.key} className="h-11 sm:h-12" aria-hidden="true" />;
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
                      : ', open'
                  }${isToday ? ', today' : ''}`}
                  className={`relative flex h-11 sm:h-12 flex-col items-center justify-center rounded-xl text-xs sm:text-sm font-semibold transition-all duration-150 ${
                    isSelected
                      ? 'bg-[var(--accent-primary)] text-white shadow-[0_6px_18px_rgba(79,70,229,0.32)]'
                      : isToday
                      ? 'bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] ring-2 ring-inset ring-[var(--accent-primary)]/60'
                      : isPast
                      ? 'cursor-not-allowed text-[var(--ink-tertiary)] opacity-70 line-through decoration-[var(--border-strong)]'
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
      </div>

      {/* Selected Day Schedule Panel */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)]/70 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold text-[var(--ink-primary)]">
            {selectedDate ? `Schedule for ${formatDate(selectedDate)}` : 'Pick a date to see availability'}
          </p>
          {selectedDate && activeDaySlots.length > 0 && (
            <span className="font-mono-num rounded-full bg-[var(--accent-secondary-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-secondary)]">
              {activeDaySlots.length} reserved slot{activeDaySlots.length > 1 ? 's' : ''}
            </span>
          )}
        </div>

        {selectedDate && (
          activeDaySlots.length === 0 ? (
            <div className="mt-3 flex items-start gap-3 rounded-xl border border-[var(--status-confirmed-border)] bg-[var(--status-confirmed-bg)] px-4 py-3">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-confirmed-ink)]"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-[var(--status-confirmed-ink)]">
                  Open all day
                </p>
                <p className="text-xs text-[var(--ink-secondary)]">
                  No approved or confirmed bookings on this date — all standard hours are available.
                </p>
              </div>
            </div>
          ) : (
            <ul className="mt-3 space-y-2">
              {activeDaySlots.map((slot, idx) => (
                <li
                  key={slot._id || idx}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-3 text-sm"
                >
                  <span className="inline-flex items-center gap-2 font-mono-num font-semibold text-[var(--ink-primary)]">
                    <Clock className="h-4 w-4 text-[var(--accent-secondary)]" aria-hidden="true" />
                    {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      slot.status === 'confirmed'
                        ? 'bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)]'
                        : 'bg-[var(--status-approved-bg)] text-[var(--status-approved-ink)]'
                    }`}
                  >
                    {slot.status === 'confirmed' ? 'Confirmed' : 'Approved hold'}
                  </span>
                </li>
              ))}
            </ul>
          )
        )}

        <p className="mt-3 text-xs leading-snug text-[var(--ink-tertiary)]">
          For privacy, requester details are hidden. Final availability is verified server-side on submission.
        </p>
      </div>
    </div>
  );
}
