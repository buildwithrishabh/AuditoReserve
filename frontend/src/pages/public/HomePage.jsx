import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, Search, ShieldCheck, Clock, FileCheck2 } from 'lucide-react';
import { auditoriumApi } from '../../api/endpoints';
import { extractErrorMessage, toDateKey } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import VenueCard from '../../components/venues/VenueCard';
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

  const featured = venues.slice(0, 6);
  const workspacePath = isAdmin ? '/admin/dashboard' : '/student/dashboard';

  return (
    <div>
      {/* Search-first booking hero */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              Book campus auditoriums without the back-and-forth.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
              See which dates are open, request your slot online, get notified when facilities approve it, and pay securely to lock it in.
            </p>
          </div>

          {/* Interactive Booking Search Bar */}
          <form
            onSubmit={handleQuickSearch}
            className="mt-8 grid max-w-4xl grid-cols-1 gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-2.5 shadow-[var(--shadow-md)] sm:grid-cols-12 sm:items-center sm:gap-2"
          >
            <div className="px-3 py-1.5 sm:col-span-5 sm:border-r sm:border-[var(--border-subtle)]">
              <label htmlFor="hero-venue" className="block text-xs font-semibold text-[var(--ink-primary)]">
                Auditorium
              </label>
              <select
                id="hero-venue"
                value={selectedVenueId}
                onChange={(e) => setSelectedVenueId(e.target.value)}
                disabled={loading || venues.length === 0}
                className="mt-0.5 w-full bg-transparent text-sm text-[var(--ink-secondary)] focus:outline-none"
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

            <div className="px-3 py-1.5 sm:col-span-4">
              <label htmlFor="hero-date" className="block text-xs font-semibold text-[var(--ink-primary)]">
                Event date
              </label>
              <input
                id="hero-date"
                type="date"
                min={toDateKey(new Date())}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="font-mono-num mt-0.5 w-full bg-transparent text-sm text-[var(--ink-secondary)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <Button type="submit" variant="primary" size="lg" className="w-full">
                <Search className="h-4 w-4" aria-hidden="true" />
                Check slots
              </Button>
            </div>
          </form>

          {/* Compact Trust Strip */}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[var(--status-confirmed-ink)]" aria-hidden="true" />
              No double-booking conflicts
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              12-hour payment hold after approval
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileCheck2 className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              Instant PDF receipts
            </span>
          </div>
        </div>
      </section>

      {/* Venues Grid */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              Available auditoriums
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Compare seating capacity, hourly pricing, and equipment before you request.
            </p>
          </div>
          <Link
            to="/auditoriums"
            className="text-sm font-semibold text-[var(--accent-primary)] hover:underline"
          >
            Browse all venues
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <VenueCardSkeleton key={idx} />
              ))}
            </div>
          ) : error ? (
            <ErrorState title="Could not load auditoriums" message={error} onRetry={loadVenues} />
          ) : featured.length === 0 ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-6 py-14 text-center">
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                No auditoriums have been added yet
              </p>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Sign in as an administrator to publish campus halls and start accepting bookings.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((venue) => (
                <VenueCard key={venue._id} venue={venue} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Clean How Booking Works Band */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-4">
              <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                How booking works
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Three straightforward steps from checking open dates to getting your confirmed hall receipt.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to={isAuthenticated ? workspacePath : '/register'}>
                  <Button variant="primary">
                    {isAuthenticated ? 'Open dashboard' : 'Get started'}
                  </Button>
                </Link>
                <Link to="/availability">
                  <Button variant="secondary">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    View calendar
                  </Button>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 lg:col-span-8">
              <div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-primary-subtle)] text-sm font-bold text-[var(--accent-primary)]">
                  1
                </div>
                <h3 className="mt-3 text-base font-semibold text-[var(--ink-primary)]">
                  Pick a free slot
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Check the live monthly calendar to avoid already approved or confirmed events.
                </p>
              </div>

              <div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-primary-subtle)] text-sm font-bold text-[var(--accent-primary)]">
                  2
                </div>
                <h3 className="mt-3 text-base font-semibold text-[var(--ink-primary)]">
                  Request approval
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Submit your event details. Up to 3 pending requests are allowed per student account.
                </p>
              </div>

              <div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-primary-subtle)] text-sm font-bold text-[var(--accent-primary)]">
                  3
                </div>
                <h3 className="mt-3 text-base font-semibold text-[var(--ink-primary)]">
                  Pay & download receipt
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Once approved, pay within 12 hours via Razorpay to lock the hall and get your PDF receipt.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
