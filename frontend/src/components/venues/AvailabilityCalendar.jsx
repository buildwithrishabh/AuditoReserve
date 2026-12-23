import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';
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
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const goNextMonth = () => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const goToday = () => {
    const now = new Date();
    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    onSelectDate?.(toDateKey(now));
  };

  return (
    <div
      className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]"
      aria-busy={loading}
    >
      {/* Calendar Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-[var(--ink-primary)] sm:text-base">
              {currentMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </h3>
            <p className="text-[11px] text-[var(--ink-tertiary)]">
              {loading ? 'Updating schedule…' : `${bookings.length} reserved slot${bookings.length === 1 ? '' : 's'} this month`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goToday}
            className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
          >
            Today
          </button>
          <button
            type="button"
            onClick={goPrevMonth}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]/55 px-4 py-2.5 text-xs text-[var(--ink-secondary)] sm:px-5">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-[var(--border-strong)] bg-[var(--surface-elevated)]" />
          Open
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--accent-secondary)]" />
          Has reserved slot(s)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--accent-primary)]" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-[var(--accent-primary)] bg-[var(--accent-primary-subtle)]" />
          Today
        </span>
      </div>

      <div className="p-4 sm:p-5">
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-lg border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] px-3 py-2 text-xs text-[var(--status-cancelled-ink)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
          {WEEKDAYS.map((day) => (
            <div key={day} className="pb-2 text-xs font-medium text-[var(--ink-tertiary)]">
              {day}
            </div>
          ))}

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
                disabled={isPast && !onSelectDate}
                onClick={() => onSelectDate?.(cell.dateKey)}
                aria-pressed={isSelected}
                aria-label={`${formatDate(cell.dateObj)}${
                  hasReservations
                    ? `, ${cell.slots.length} reserved slot${cell.slots.length > 1 ? 's' : ''}`
                    : ', open'
                }${isToday ? ', today' : ''}`}
                className={`relative flex h-10 sm:h-12 flex-col items-center justify-center rounded-lg border text-xs sm:text-sm font-medium transition-all duration-150 ${
                  isSelected
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white shadow-[var(--shadow-xs)]'
                    : isToday
                    ? 'border-[var(--accent-primary-border)] bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]'
                    : isPast
                    ? 'border-transparent bg-transparent text-[var(--ink-tertiary)]/55 hover:bg-[var(--surface-subtle)]'
                    : hasReservations
                    ? 'border-[var(--accent-secondary-border)] bg-[var(--accent-secondary-subtle)]/70 text-[var(--ink-primary)] hover:border-[var(--accent-secondary)]'
                    : 'border-transparent bg-[var(--surface-canvas)]/70 text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]'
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
        </div>
      </div>

      {/* Selected Day Panel */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)]/55 px-4 py-4 sm:px-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[var(--ink-primary)]">
            {selectedDate ? `Schedule for ${formatDate(selectedDate)}` : 'Select a date to view reserved windows'}
          </p>
          {selectedDate && activeDaySlots.length > 0 && (
            <span className="font-mono-num rounded-md bg-[var(--accent-secondary-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-secondary)]">
              {activeDaySlots.length} reserved
            </span>
          )}
        </div>

        {selectedDate && (
          activeDaySlots.length === 0 ? (
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-[var(--status-confirmed-ink)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              No approved or confirmed bookings on this date. All standard hours are open.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {activeDaySlots.map((slot, idx) => (
                <li
                  key={slot._id || idx}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-sm"
                >
                  <span className="inline-flex items-center gap-2 font-mono-num font-medium text-[var(--ink-primary)]">
                    <Clock className="h-3.5 w-3.5 text-[var(--accent-secondary)]" aria-hidden="true" />
                    {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-medium ${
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

        <p className="mt-3 text-[11px] leading-snug text-[var(--ink-tertiary)]">
          For privacy, requester details are hidden. Final availability is verified server-side on submission.
        </p>
      </div>
    </div>
  );
}
