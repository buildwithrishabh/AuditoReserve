import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, Search, ShieldCheck, Clock, FileCheck2, ArrowRight } from 'lucide-react';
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
      {/* Light-First Search Hero */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-5xl sm:leading-[1.1]">
              Reserve campus auditoriums with live availability.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)]">
              Compare seating capacity, equipment, and hourly rates. Check open dates before submitting, track approvals in real time, and download official PDF receipts.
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

          {/* Trust indicators */}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[var(--accent-secondary)]" aria-hidden="true" />
              Server-verified conflict protection
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              12-hour payment hold on approval
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileCheck2 className="h-4 w-4 text-[var(--accent-secondary)]" aria-hidden="true" />
              Verified PDF receipts
            </span>
          </div>
        </div>
      </section>

      {/* Venues Gallery */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              Available auditoriums
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Explore campus halls with transparent hourly pricing and installed amenities.
            </p>
          </div>
          <Link
            to="/auditoriums"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
          >
            Browse all venues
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

      {/* Three-Step Booking Flow */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-4">
              <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                How booking works
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                A clear sequence from checking open dates to downloading your official booking receipt.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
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

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 lg:col-span-8">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary-subtle)] text-sm font-bold text-[var(--accent-primary)]">
                  1
                </span>
                <h3 className="mt-3 text-base font-semibold text-[var(--ink-primary)]">
                  Check open slots
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Review the live monthly calendar to avoid already approved or confirmed reservations.
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-secondary-subtle)] text-sm font-bold text-[var(--accent-secondary)]">
                  2
                </span>
                <h3 className="mt-3 text-base font-semibold text-[var(--ink-primary)]">
                  Submit for review
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Send your event details. Up to 3 pending requests are allowed per student account.
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--status-confirmed-bg)] text-sm font-bold text-[var(--status-confirmed-ink)]">
                  3
                </span>
                <h3 className="mt-3 text-base font-semibold text-[var(--ink-primary)]">
                  Pay & download receipt
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Once approved, pay within 12 hours via Razorpay to lock the hall and download your PDF.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
