import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays, Clock, AlertCircle } from 'lucide-react';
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

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4 sm:p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          <h3 className="font-sans-ui text-sm font-semibold text-[var(--ink-primary)]">
            {currentMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goPrevMonth}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="mb-3 flex flex-wrap items-center gap-4 border-b border-[var(--border-subtle)] pb-3 text-xs text-[var(--ink-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-[var(--border-subtle)] bg-[var(--surface-elevated)]" />
          Open
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--status-confirmed-ink)]" />
          Reserved slot(s)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--accent-primary)]" />
          Selected
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2 rounded-md border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] px-3 py-2 text-xs text-[var(--status-cancelled-ink)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Day labels */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1.5 text-xs font-medium text-[var(--ink-tertiary)]">
            {day}
          </div>
        ))}

        {calendarCells.map((cell) => {
          if (cell.empty) {
            return <div key={cell.key} className="h-11" aria-hidden="true" />;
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
              aria-label={`${formatDate(cell.dateObj)}${hasReservations ? `, ${cell.slots.length} reserved slot${cell.slots.length > 1 ? 's' : ''}` : ', available'}`}
              className={`relative flex h-11 flex-col items-center justify-center rounded-md border text-xs font-medium transition-colors ${
                isSelected
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                  : isToday
                  ? 'border-[var(--accent-primary)]/50 bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]'
                  : isPast
                  ? 'border-transparent bg-transparent text-[var(--ink-tertiary)]/55 hover:bg-[var(--surface-subtle)]'
                  : 'border-transparent bg-[var(--surface-canvas)] text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]'
              }`}
            >
              <span className="font-mono-num">{cell.day}</span>
              {hasReservations && (
                <span
                  className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                    isSelected ? 'bg-[var(--accent-brass)]' : 'bg-[var(--status-confirmed-ink)]'
                  }`}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Day Slot Summary */}
      <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[var(--ink-secondary)]">
            {selectedDate ? `Schedule for ${formatDate(selectedDate)}` : 'Select a date to view reserved times'}
          </p>
          {loading && <span className="text-xs text-[var(--ink-tertiary)]">Refreshing...</span>}
        </div>

        {selectedDate && (
          activeDaySlots.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--status-confirmed-ink)]">
              No approved or confirmed reservations on this date. All standard hours appear open.
            </p>
          ) : (
            <ul className="mt-2.5 space-y-2">
              {activeDaySlots.map((slot, idx) => (
                <li
                  key={slot._id || idx}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70 px-3 py-2 text-sm"
                >
                  <span className="inline-flex items-center gap-2 font-mono-num font-medium text-[var(--ink-primary)]">
                    <Clock className="h-3.5 w-3.5 text-[var(--ink-tertiary)]" aria-hidden="true" />
                    {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                  </span>
                  <span className="text-xs font-medium capitalize text-[var(--ink-secondary)]">
                    {slot.status === 'confirmed' ? 'Confirmed (Locked)' : 'Approved (Held)'}
                  </span>
                </li>
              ))}
            </ul>
          )
        )}
        <p className="mt-3 text-[11px] leading-snug text-[var(--ink-tertiary)]">
          For privacy, only reserved time windows are shown. Final availability is verified server-side on submission.
        </p>
      </div>
    </div>
  );
}
