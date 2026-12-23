import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Users, Clock, ShieldCheck } from 'lucide-react';
import { auditoriumApi } from '../../api/endpoints';
import { extractErrorMessage, formatCurrency, toDateKey } from '../../utils/formatters';
import AvailabilityCalendar from '../../components/venues/AvailabilityCalendar';
import VenueImage from '../../components/ui/VenueImage';
import { ErrorState, LoadingScreen } from '../../components/ui/Feedback';
import Button from '../../components/ui/Button';

export default function AvailabilityPage() {
  const [venues, setVenues] = useState([]);
  const [selectedVenueId, setSelectedVenueId] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadVenues = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await auditoriumApi.getAll();
      const list = res?.auditoriums || [];
      setVenues(list);
      if (list.length > 0) setSelectedVenueId(list[0]._id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load auditoriums.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVenues();
  }, []);

  const selectedVenue = venues.find((v) => v._id === selectedVenueId) || null;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
          Availability calendar
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[var(--ink-secondary)]">
          Pick a campus auditorium to inspect reserved time windows across the month. Requester identities remain private.
        </p>
      </div>

      {loading ? (
        <LoadingScreen label="Loading campus schedule..." />
      ) : error ? (
        <ErrorState title="Could not load availability" message={error} onRetry={loadVenues} />
      ) : venues.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-6 py-12 text-center">
          <p className="text-sm text-[var(--ink-secondary)]">
            No auditoriums are available to inspect right now.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Venue Selector Tabs */}
          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Select auditorium schedule"
          >
            {venues.map((v) => {
              const active = v._id === selectedVenueId;
              return (
                <button
                  key={v._id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedVenueId(v._id)}
                  className={`rounded-lg border px-3.5 py-2 text-left text-sm font-medium transition-colors ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span>{v.name}</span>
                  <span
                    className={`font-mono-num ml-2 text-xs ${
                      active ? 'text-white/80' : 'text-[var(--ink-tertiary)]'
                    }`}
                  >
                    {v.capacity}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedVenue && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <AvailabilityCalendar
                  auditoriumId={selectedVenue._id}
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                />
              </div>

              {/* Selected Venue Quick-Action Sidebar */}
              <aside className="lg:col-span-4">
                <div className="sticky top-24 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
                  <VenueImage
                    src={Array.isArray(selectedVenue.images) ? selectedVenue.images[0] : null}
                    alt={selectedVenue.name}
                    aspect="aspect-[16/10]"
                  />
                  <div className="space-y-4 p-5">
                    <div>
                      <h2 className="text-lg font-bold text-[var(--ink-primary)]">
                        {selectedVenue.name}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-sm text-[var(--ink-secondary)]">
                        {selectedVenue.description}
                      </p>
                    </div>

                    <dl className="grid grid-cols-2 gap-3 rounded-lg bg-[var(--surface-canvas)] p-3 text-sm">
                      <div>
                        <dt className="text-xs text-[var(--ink-tertiary)]">Capacity</dt>
                        <dd className="font-mono-num mt-0.5 inline-flex items-center gap-1 font-semibold text-[var(--ink-primary)]">
                          <Users className="h-3.5 w-3.5 text-[var(--ink-tertiary)]" aria-hidden="true" />
                          {Number(selectedVenue.capacity || 0).toLocaleString('en-IN')}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[var(--ink-tertiary)]">Hourly rate</dt>
                        <dd className="font-mono-num mt-0.5 font-semibold text-[var(--accent-primary)]">
                          {formatCurrency(selectedVenue.basePrice)}/hr
                        </dd>
                      </div>
                    </dl>

                    <div className="space-y-1.5 text-xs text-[var(--ink-secondary)]">
                      <p className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-secondary)]" aria-hidden="true" />
                        Server-verified overlap protection
                      </p>
                      <p className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                        12-hour payment hold once approved
                      </p>
                    </div>

                    <Link
                      to={`/auditoriums/${selectedVenue._id}${
                        selectedDate ? `?date=${encodeURIComponent(selectedDate)}` : ''
                      }`}
                      className="block"
                    >
                      <Button variant="primary" size="lg" className="w-full">
                        Request selected date
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
