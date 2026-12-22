import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, Building2 } from 'lucide-react';
import { auditoriumApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../utils/formatters';
import VenueCard from './VenueCard';
import { EmptyState, ErrorState, VenueCardSkeleton } from '../ui/Feedback';
import Button from '../ui/Button';

export default function VenueDiscoveryPanel({
  linkPrefix = '/auditoriums',
  title = 'Campus Auditoriums',
  subtitle = 'Browse verified university venues with live slot availability and transparent hourly pricing.',
}) {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [query, setQuery] = useState('');
  const [minCapacity, setMinCapacity] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const fetchVenues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await auditoriumApi.getAll();
      setVenues(res?.auditoriums || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load campus auditoriums.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVenues();
  }, [fetchVenues]);

  const filteredVenues = useMemo(() => {
    const q = query.trim().toLowerCase();
    const minCap = Number(minCapacity) || 0;

    const result = venues.filter((venue) => {
      if (minCap > 0 && Number(venue.capacity || 0) < minCap) return false;
      if (!q) return true;
      const nameMatch = venue.name?.toLowerCase().includes(q);
      const descMatch = venue.description?.toLowerCase().includes(q);
      const amenityMatch = Array.isArray(venue.amenities)
        ? venue.amenities.some((a) => a.toLowerCase().includes(q))
        : false;
      return nameMatch || descMatch || amenityMatch;
    });

    const sorted = [...result];
    if (sortBy === 'price-asc') sorted.sort((a, b) => (a.basePrice || 0) - (b.basePrice || 0));
    if (sortBy === 'price-desc') sorted.sort((a, b) => (b.basePrice || 0) - (a.basePrice || 0));
    if (sortBy === 'capacity-desc') sorted.sort((a, b) => (b.capacity || 0) - (a.capacity || 0));
    if (sortBy === 'name-asc') sorted.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    return sorted;
  }, [venues, query, minCapacity, sortBy]);

  const hasFilters = Boolean(query.trim() || minCapacity);

  const resetFilters = () => {
    setQuery('');
    setMinCapacity('');
    setSortBy('newest');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--ink-secondary)] sm:text-base">
            {subtitle}
          </p>
        </div>
        {!loading && !error && (
          <p className="font-mono-num text-xs text-[var(--ink-tertiary)]">
            Showing {filteredVenues.length} of {venues.length} venues
          </p>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3 sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-tertiary)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by venue name, amenity, or description..."
            aria-label="Search auditoriums"
            className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-canvas)] pl-9 pr-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--border-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--border-focus)]/18"
          />
        </div>

        <div className="sm:col-span-3">
          <select
            value={minCapacity}
            onChange={(e) => setMinCapacity(e.target.value)}
            aria-label="Minimum seating capacity"
            className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--border-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--border-focus)]/18"
          >
            <option value="">Any capacity</option>
            <option value="100">100+ seats</option>
            <option value="250">250+ seats</option>
            <option value="500">500+ seats</option>
            <option value="1000">1,000+ seats</option>
          </select>
        </div>

        <div className="flex items-center gap-2 sm:col-span-3">
          <SlidersHorizontal className="hidden h-4 w-4 shrink-0 text-[var(--ink-tertiary)] sm:block" aria-hidden="true" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort venues"
            className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--border-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--border-focus)]/18"
          >
            <option value="newest">Newest added</option>
            <option value="price-asc">Price: Low to high</option>
            <option value="price-desc">Price: High to low</option>
            <option value="capacity-desc">Largest capacity</option>
            <option value="name-asc">Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <VenueCardSkeleton key={idx} />
          ))}
        </div>
      ) : error ? (
        <ErrorState title="Could not load auditoriums" message={error} onRetry={fetchVenues} />
      ) : filteredVenues.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={hasFilters ? 'No matching auditoriums' : 'No auditoriums listed yet'}
          description={
            hasFilters
              ? 'Try clearing your search term or lowering the minimum capacity filter.'
              : 'Administrators have not added any campus venues yet. Check back shortly.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredVenues.map((venue) => (
            <VenueCard key={venue._id} venue={venue} linkPrefix={linkPrefix} />
          ))}
        </div>
      )}
    </div>
  );
}
