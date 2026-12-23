import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Search,
  Users,
  ShieldCheck,
  Clock,
  FileCheck2,
  Building2,
} from 'lucide-react';
import { auditoriumApi } from '../../api/endpoints';
import { extractErrorMessage, formatCurrency, toDateKey } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import VenueCard from '../../components/venues/VenueCard';
import VenueImage from '../../components/ui/VenueImage';
import { ErrorState, VenueCardSkeleton } from '../../components/ui/Feedback';

export default function HomePage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedVenueId, setSelectedVenueId] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return toDateKey(tomorrow);
  });

  const loadVenues = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await auditoriumApi.getAll();
      const list = res?.auditoriums || [];
      setVenues(list);
      if (list.length > 0 && !selectedVenueId) {
        setSelectedVenueId(list[0]._id);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load campus auditoriums right now.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVenues();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFindSlots = (e) => {
    e.preventDefault();
    if (selectedVenueId) {
      const params = selectedDate ? `?date=${encodeURIComponent(selectedDate)}` : '';
      navigate(`/auditoriums/${selectedVenueId}${params}`);
      return;
    }
    navigate('/auditoriums');
  };

  const leadVenue = venues.find((v) => Array.isArray(v.images) && v.images[0]) || venues[0] || null;
  const secondaryVenues = venues.filter((v) => v._id !== leadVenue?._id).slice(0, 2);
  const gridVenues = venues.slice(0, 6);
  const workspacePath = isAdmin ? '/admin/dashboard' : '/student/dashboard';

  return (
    <div>
      {/* Full-Width Real-World Booking Hero */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
            {/* Left column */}
            <div className="lg:col-span-5">
              <h1 className="text-3xl font-bold leading-[1.1] tracking-tight text-[var(--ink-primary)] sm:text-4xl lg:text-[2.95rem]">
                Find and book campus auditoriums.
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)]">
                Pick a hall to view its real-time calendar, submit your event request, and receive verified confirmation receipts after approval.
              </p>

              {/* Inline Venue Finder */}
              <form
                onSubmit={handleFindSlots}
                className="mt-7 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-canvas)] p-3"
              >
                <div className="space-y-2.5">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-2">
                    <label
                      htmlFor="home-venue"
                      className="block text-[11px] font-semibold text-[var(--ink-secondary)]"
                    >
                      Select auditorium
                    </label>
                    <select
                      id="home-venue"
                      value={selectedVenueId}
                      onChange={(e) => setSelectedVenueId(e.target.value)}
                      disabled={loading || venues.length === 0}
                      className="mt-0.5 w-full bg-transparent text-sm font-medium text-[var(--ink-primary)] focus:outline-none"
                    >
                      {venues.length === 0 ? (
                        <option value="">Browse all halls</option>
                      ) : (
                        venues.map((v) => (
                          <option key={v._id} value={v._id}>
                            {v.name} ({v.capacity} seats)
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-2">
                    <label
                      htmlFor="home-date"
                      className="block text-[11px] font-semibold text-[var(--ink-secondary)]"
                    >
                      Preferred date
                    </label>
                    <input
                      id="home-date"
                      type="date"
                      min={toDateKey(new Date())}
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="font-mono-num mt-0.5 w-full bg-transparent text-sm font-medium text-[var(--ink-primary)] focus:outline-none"
                    />
                  </div>
                </div>

                <Button type="submit" variant="primary" size="lg" className="mt-3 w-full">
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Open hall calendar
                </Button>
              </form>

              <p className="mt-4 text-xs text-[var(--ink-tertiary)]">
                Every hall displays its own live availability calendar on its detail page.
              </p>
            </div>

            {/* Right column: Editorial Venue Photography Collage */}
            <div className="lg:col-span-7">
              {loading ? (
                <div className="skeleton-pulse aspect-[16/10] w-full rounded-xl" />
              ) : leadVenue ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <Link
                    to={`/auditoriums/${leadVenue._id}`}
                    className={`group relative block overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] ${
                      secondaryVenues.length > 0 ? 'sm:col-span-8' : 'sm:col-span-12'
                    }`}
                  >
                    <VenueImage
                      src={Array.isArray(leadVenue.images) ? leadVenue.images[0] : null}
                      alt={leadVenue.name}
                      aspect={secondaryVenues.length > 0 ? 'aspect-[4/3] sm:h-full sm:aspect-auto min-h-[260px]' : 'aspect-[16/10]'}
                      className="transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 sm:p-5 text-white">
                      <p className="text-lg font-bold leading-tight">{leadVenue.name}</p>
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-white/90">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="font-mono-num">
                            {Number(leadVenue.capacity || 0).toLocaleString('en-IN')}
                          </span>{' '}
                          seats
                        </span>
                        <span className="font-mono-num rounded-md bg-white/95 px-2.5 py-0.5 text-xs font-bold text-[#141715]">
                          {formatCurrency(leadVenue.basePrice)}/hr
                        </span>
                      </div>
                    </div>
                  </Link>

                  {secondaryVenues.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 sm:col-span-4 sm:grid-cols-1">
                      {secondaryVenues.map((venue) => (
                        <Link
                          key={venue._id}
                          to={`/auditoriums/${venue._id}`}
                          className="group relative block overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
                        >
                          <VenueImage
                            src={Array.isArray(venue.images) ? venue.images[0] : null}
                            alt={venue.name}
                            aspect="aspect-[4/3]"
                            className="transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-3 text-white">
                            <p className="truncate text-sm font-semibold">{venue.name}</p>
                            <p className="font-mono-num text-[11px] text-white/85">
                              {formatCurrency(venue.basePrice)}/hr
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex aspect-[16/10] w-full flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-8 text-center">
                  <Building2 className="h-9 w-9 text-[var(--ink-tertiary)]" aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold text-[var(--ink-primary)]">
                    No venues published yet
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-[var(--ink-secondary)]">
                    Photos uploaded by administrators appear automatically in this showcase.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Subtle Policy Facts Row */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-[var(--border-subtle)] px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3 py-5 sm:pr-6">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">No double bookings</p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Overlapping slots are blocked automatically on submission and approval.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 py-5 sm:px-6">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">12-hour payment hold</p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Pay online after admin approval to lock your slot permanently.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 py-5 sm:pl-6">
            <FileCheck2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">Verified PDF receipts</p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Download official payment vouchers directly from your bookings page.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Venues Directory */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              Campus auditoriums
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Open any auditorium to inspect amenities, check its monthly calendar, and submit a request.
            </p>
          </div>
          <Link
            to="/auditoriums"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
          >
            View all halls
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <VenueCardSkeleton key={idx} />
              ))}
            </div>
          ) : error ? (
            <ErrorState title="Could not load auditoriums" message={error} onRetry={loadVenues} />
          ) : gridVenues.length === 0 ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-6 py-14 text-center">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                No auditoriums are listed yet
              </p>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Sign in as an administrator to add campus venues.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {gridVenues.map((venue) => (
                <VenueCard key={venue._id} venue={venue} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Clean Bottom CTA Band */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-12 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
              Planning an event this semester?
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Create an account with your university email to submit up to 3 pending requests at once.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to={isAuthenticated ? workspacePath : '/register'}>
              <Button variant="primary" size="lg">
                {isAuthenticated ? 'Go to dashboard' : 'Create account'}
              </Button>
            </Link>
            <Link to="/how-it-works">
              <Button variant="secondary" size="lg">
                Read booking rules
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
