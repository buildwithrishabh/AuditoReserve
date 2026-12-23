import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Search,
  ShieldCheck,
  Clock,
  FileCheck2,
  ArrowRight,
  Users,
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

  const handleQuickSearch = (e) => {
    e.preventDefault();
    if (selectedVenueId) {
      const params = selectedDate ? `?date=${encodeURIComponent(selectedDate)}` : '';
      navigate(`/auditoriums/${selectedVenueId}${params}`);
      return;
    }
    navigate('/auditoriums');
  };

  const heroVenue = venues.find((v) => Array.isArray(v.images) && v.images[0]) || venues[0] || null;
  const featured = venues.slice(0, 6);
  const workspacePath = isAdmin ? '/admin/dashboard' : '/student/dashboard';

  return (
    <div>
      {/* Image-Led Split Hero */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Editorial Copy & Booking Finder */}
            <div className="lg:col-span-6">
              <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-5xl sm:leading-[1.08]">
                Book the right campus auditorium, without the guesswork.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--ink-secondary)]">
                Browse real university halls, compare seating and hourly tariffs, inspect live slot availability, and download official booking receipts in one place.
              </p>

              {/* Compact Interactive Finder */}
              <form
                onSubmit={handleQuickSearch}
                className="mt-7 space-y-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-canvas)] p-3 sm:p-3.5"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-2">
                    <label
                      htmlFor="hero-venue"
                      className="block text-[11px] font-semibold text-[var(--ink-secondary)]"
                    >
                      Auditorium
                    </label>
                    <select
                      id="hero-venue"
                      value={selectedVenueId}
                      onChange={(e) => setSelectedVenueId(e.target.value)}
                      disabled={loading || venues.length === 0}
                      className="mt-0.5 w-full bg-transparent text-sm font-medium text-[var(--ink-primary)] focus:outline-none"
                    >
                      {venues.length === 0 ? (
                        <option value="">All auditoriums</option>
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
                      htmlFor="hero-date"
                      className="block text-[11px] font-semibold text-[var(--ink-secondary)]"
                    >
                      Event date
                    </label>
                    <input
                      id="hero-date"
                      type="date"
                      min={toDateKey(new Date())}
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="font-mono-num mt-0.5 w-full bg-transparent text-sm font-medium text-[var(--ink-primary)] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button type="submit" variant="primary" size="lg" className="flex-1 sm:flex-none">
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Check availability
                  </Button>
                  <Link to="/auditoriums">
                    <Button type="button" variant="secondary" size="lg">
                      Explore all halls
                    </Button>
                  </Link>
                </div>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[var(--ink-secondary)] sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[var(--accent-secondary)]" aria-hidden="true" />
                  Conflict-protected slots
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                  12-hour payment hold
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FileCheck2 className="h-4 w-4 text-[var(--accent-secondary)]" aria-hidden="true" />
                  Official PDF receipts
                </span>
              </div>
            </div>

            {/* Right: Lead Venue Showcase Photograph */}
            <div className="lg:col-span-6">
              {loading ? (
                <div className="skeleton-pulse aspect-[4/3] w-full rounded-xl" />
              ) : heroVenue ? (
                <Link
                  to={`/auditoriums/${heroVenue._id}`}
                  className="group relative block overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] shadow-[var(--shadow-md)]"
                >
                  <VenueImage
                    src={Array.isArray(heroVenue.images) ? heroVenue.images[0] : null}
                    alt={heroVenue.name}
                    aspect="aspect-[4/3]"
                    className="transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-5 pt-12 text-white">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-lg font-bold leading-tight">{heroVenue.name}</p>
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-white/90">
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="font-mono-num">
                            {Number(heroVenue.capacity || 0).toLocaleString('en-IN')}
                          </span>{' '}
                          seats
                        </p>
                      </div>
                      <span className="font-mono-num rounded-lg bg-white/95 px-3 py-1 text-sm font-bold text-[#20212B]">
                        {formatCurrency(heroVenue.basePrice)}/hr
                      </span>
                    </div>
                  </div>
                </Link>
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-8 text-center">
                  <Calendar className="h-10 w-10 text-[var(--accent-primary)]/70" aria-hidden="true" />
                  <p className="mt-3 text-base font-semibold text-[var(--ink-primary)]">
                    Campus venue showcase
                  </p>
                  <p className="mt-1 max-w-xs text-sm text-[var(--ink-secondary)]">
                    Uploaded auditorium photographs will appear here automatically once published by an administrator.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Marketplace Strip */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              Available auditoriums
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Compare capacity, hourly rate, and installed equipment at a glance.
            </p>
          </div>
          <Link
            to="/auditoriums"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
          >
            View all venues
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
          ) : featured.length === 0 ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-6 py-14 text-center">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                No auditoriums have been added yet
              </p>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Sign in as an administrator to publish campus halls and start accepting bookings.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((venue) => (
                <VenueCard key={venue._id} venue={venue} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Editorial Process Strip (no repetitive card boxes!) */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                From open date to confirmed receipt
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-[var(--ink-secondary)]">
                Every request moves through one transparent workflow enforced by server-side checks.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link to={isAuthenticated ? workspacePath : '/register'}>
                <Button variant="primary">
                  {isAuthenticated ? 'Open dashboard' : 'Create student account'}
                </Button>
              </Link>
              <Link to="/availability">
                <Button variant="secondary">
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                  Open schedule
                </Button>
              </Link>
            </div>
          </div>

          <ol className="mt-10 grid grid-cols-1 gap-8 border-t border-[var(--border-subtle)] pt-8 md:grid-cols-3">
            <li>
              <span className="font-mono-num text-xs font-semibold text-[var(--accent-primary)]">
                Step 1
              </span>
              <h3 className="mt-2 text-base font-semibold text-[var(--ink-primary)]">
                Inspect live availability
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Open any hall or the public calendar to see reserved time windows before requesting a slot.
              </p>
            </li>

            <li>
              <span className="font-mono-num text-xs font-semibold text-[var(--accent-secondary)]">
                Step 2
              </span>
              <h3 className="mt-2 text-base font-semibold text-[var(--ink-primary)]">
                Submit for admin review
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Send your date, time window, and event purpose. Students may hold up to 3 pending requests at a time.
              </p>
            </li>

            <li>
              <span className="font-mono-num text-xs font-semibold text-[var(--status-confirmed-ink)]">
                Step 3
              </span>
              <h3 className="mt-2 text-base font-semibold text-[var(--ink-primary)]">
                Pay within 12 hours & download PDF
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Once approved, complete payment via Razorpay to lock your slot and download your verified receipt.
              </p>
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
}
