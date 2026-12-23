import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Calendar,
  Users,
  ShieldCheck,
  Clock,
  FileCheck2,
  ArrowRight,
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
  const exploreVenues = venues.slice(0, 6);
  const featuredVenues = venues.slice(0, 6);
  const workspacePath = isAdmin ? '/admin/dashboard' : '/student/dashboard';

  return (
    <div className="bg-[var(--surface-canvas)]">
      {/* Bookinga-Inspired Hero Section */}
      <section className="relative bg-[var(--surface-elevated)] pb-12 pt-8 sm:pb-16 sm:pt-12 lg:pb-20 lg:pt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy */}
            <div className="lg:col-span-6">
              <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-[var(--ink-primary)] sm:text-5xl lg:text-[3.6rem]">
                Find the top{' '}
                <span className="relative inline-block">
                  <span>Auditoriums</span>
                  <svg
                    viewBox="0 0 220 12"
                    fill="none"
                    className="absolute -bottom-1 left-0 w-full text-[var(--accent-primary)]/45"
                    aria-hidden="true"
                  >
                    <path
                      d="M2 9C56 2.5 148 1.5 218 8.5"
                      stroke="currentColor"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>{' '}
                on campus.
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-[var(--ink-secondary)]">
                Browse real university halls, inspect each venue&apos;s live availability calendar, submit booking requests, and download official verified receipts.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link to="/auditoriums">
                  <Button variant="primary" size="lg" className="rounded-xl">
                    Discover halls
                  </Button>
                </Link>
                <Link
                  to={isAuthenticated ? workspacePath : '/how-it-works'}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-subtle)]"
                >
                  {isAuthenticated ? 'Open dashboard' : 'How it works'}
                  <ArrowRight className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Right Showcase Image */}
            <div className="relative lg:col-span-6">
              {loading ? (
                <div className="skeleton-pulse aspect-[4/3] w-full rounded-3xl" />
              ) : leadVenue ? (
                <Link
                  to={`/auditoriums/${leadVenue._id}`}
                  className="group relative block overflow-hidden rounded-3xl bg-[var(--surface-subtle)] shadow-[var(--shadow-md)]"
                >
                  <VenueImage
                    src={Array.isArray(leadVenue.images) ? leadVenue.images[0] : null}
                    alt={leadVenue.name}
                    aspect="aspect-[4/3]"
                    className="transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  {/* Floating badge matching Bookinga aesthetic */}
                  <div className="absolute right-4 top-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/95 px-3.5 py-2 text-right shadow-[var(--shadow-sm)] backdrop-blur-sm">
                    <p className="font-mono-num text-sm font-bold text-[var(--accent-primary)]">
                      {formatCurrency(leadVenue.basePrice)}/hr
                    </p>
                    <p className="font-mono-num text-[11px] font-medium text-[var(--ink-secondary)]">
                      {Number(leadVenue.capacity || 0).toLocaleString('en-IN')} seats
                    </p>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-5 text-white">
                    <p className="text-lg font-bold">{leadVenue.name}</p>
                    <p className="mt-0.5 text-xs text-white/85">Tap to view live calendar & reserve</p>
                  </div>
                </Link>
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-8 text-center">
                  <Building2 className="h-10 w-10 text-[var(--accent-primary)]/60" aria-hidden="true" />
                  <p className="mt-3 text-base font-semibold text-[var(--ink-primary)]">
                    Campus venue showcase
                  </p>
                  <p className="mt-1 max-w-xs text-sm text-[var(--ink-secondary)]">
                    Auditorium photographs uploaded by admins appear here automatically.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Floating Horizontal Search Bar (Signature Bookinga Element) */}
          <form
            onSubmit={handleFindSlots}
            className="relative z-10 mx-auto mt-8 max-w-5xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3 shadow-[var(--shadow-md)] lg:-mb-24 lg:mt-10"
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center md:gap-2">
              <div className="flex items-center gap-3 rounded-xl px-3 py-2 md:col-span-5 md:border-r md:border-[var(--border-subtle)]">
                <MapPin className="h-5 w-5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <label htmlFor="bookinga-venue" className="block text-[11px] font-semibold text-[var(--ink-tertiary)]">
                    Auditorium
                  </label>
                  <select
                    id="bookinga-venue"
                    value={selectedVenueId}
                    onChange={(e) => setSelectedVenueId(e.target.value)}
                    disabled={loading || venues.length === 0}
                    className="mt-0.5 w-full bg-transparent text-sm font-semibold text-[var(--ink-primary)] focus:outline-none"
                  >
                    {venues.length === 0 ? (
                      <option value="">All campus halls</option>
                    ) : (
                      venues.map((v) => (
                        <option key={v._id} value={v._id}>
                          {v.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl px-3 py-2 md:col-span-4 md:border-r md:border-[var(--border-subtle)]">
                <Calendar className="h-5 w-5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <label htmlFor="bookinga-date" className="block text-[11px] font-semibold text-[var(--ink-tertiary)]">
                    Event date
                  </label>
                  <input
                    id="bookinga-date"
                    type="date"
                    min={toDateKey(new Date())}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="font-mono-num mt-0.5 w-full bg-transparent text-sm font-semibold text-[var(--ink-primary)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 px-3 py-1 md:col-span-3">
                <div className="flex items-center gap-2.5 text-sm">
                  <Users className="h-5 w-5 shrink-0 text-[var(--ink-tertiary)]" aria-hidden="true" />
                  <div>
                    <p className="text-[11px] font-semibold text-[var(--ink-tertiary)]">Seats</p>
                    <p className="font-mono-num text-sm font-semibold text-[var(--ink-primary)]">
                      {leadVenue && venues.find((v) => v._id === selectedVenueId)
                        ? `${Number(venues.find((v) => v._id === selectedVenueId).capacity || 0).toLocaleString('en-IN')}`
                        : 'Any'}
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  aria-label="Check venue calendar and availability"
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white shadow-[var(--shadow-sm)] transition-all duration-150 hover:bg-[var(--accent-primary-hover)] active:scale-95"
                >
                  <Search className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Subtle Policy Cards Strip */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8 lg:pt-24">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="flex items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">No double bookings</h2>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Real-time overlap locking protects every approved slot.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--status-approved-bg)] text-[var(--status-approved-ink)]">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">12-hour payment hold</h2>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Complete payment securely after admin approval.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-secondary-subtle)] text-[var(--accent-secondary)]">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">Instant PDF receipts</h2>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Verified payment vouchers ready for download anytime.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Circular "Explore Campus Halls" Strip (Bookinga Signature!) */}
      {!loading && exploreVenues.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              Explore campus halls
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Jump directly into any auditorium&apos;s photo gallery and availability calendar.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
            {exploreVenues.map((venue) => (
              <Link
                key={venue._id}
                to={`/auditoriums/${venue._id}`}
                className="group flex flex-col items-center text-center"
              >
                <div className="h-28 w-28 overflow-hidden rounded-full border-2 border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1 transition-all duration-200 group-hover:border-[var(--accent-primary)]">
                  <div className="h-full w-full overflow-hidden rounded-full">
                    <VenueImage
                      src={Array.isArray(venue.images) ? venue.images[0] : null}
                      alt={venue.name}
                      aspect="aspect-square"
                      className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                </div>
                <p className="mt-3 line-clamp-1 text-sm font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-primary)]">
                  {venue.name}
                </p>
                <p className="font-mono-num text-xs text-[var(--ink-tertiary)]">
                  {Number(venue.capacity || 0).toLocaleString('en-IN')} seats
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Auditoriums Grid */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              Featured auditoriums
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Transparent hourly rates, installed equipment, and live scheduling.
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
          ) : featuredVenues.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-6 py-14 text-center">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                No auditoriums have been added yet
              </p>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Sign in as an administrator to publish campus venues.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredVenues.map((venue) => (
                <VenueCard key={venue._id} venue={venue} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
