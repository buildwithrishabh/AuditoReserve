import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, SlidersHorizontal, Building2, X } from 'lucide-react';
import { auditoriumApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../utils/formatters';
import VenueCard from './VenueCard';
import CustomDropdown from '../ui/CustomDropdown';
import { EmptyState, ErrorState, VenueCardSkeleton } from '../ui/Feedback';
import Button from '../ui/Button';

const CAPACITY_CHIPS = [
  { value: '', label: 'All sizes' },
  { value: '100', label: '100+ seats' },
  { value: '250', label: '250+ seats' },
  { value: '500', label: '500+ seats' },
  { value: '1000', label: '1,000+ seats' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest added', description: 'Most recently published' },
  { value: 'price-asc', label: 'Price: Low to high', description: 'Lowest hourly tariff first' },
  { value: 'price-desc', label: 'Price: High to low', description: 'Highest hourly tariff first' },
  { value: 'capacity-desc', label: 'Capacity: High to low', description: 'Largest halls first' },
  { value: 'name-asc', label: 'Name (A–Z)', description: 'Alphabetical order' },
];

export default function VenueDiscoveryPanel({
  linkPrefix = '/auditoriums',
  title = 'Campus auditoriums',
  subtitle = 'Browse university venues by capacity, hourly pricing, and installed equipment.',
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

  const hasFilters = Boolean(query.trim() || minCapacity || sortBy !== 'newest');

  const resetFilters = () => {
    setQuery('');
    setMinCapacity('');
    setSortBy('newest');
  };

  return (
    <div className="space-y-6">
      {/* Polished Header Band */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 sm:p-7">
        <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-45 [mask-image:linear-gradient(to_left,black,transparent)]" aria-hidden="true" />
        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--ink-secondary)]">
              {subtitle}
            </p>
          </div>
          {!loading && !error && (
            <span className="font-mono-num inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-subtle)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]">
              {filteredVenues.length} of {venues.length} venue{venues.length === 1 ? '' : 's'} available
            </span>
          )}
        </div>
      </div>

      {/* Unified Elevated Filter & Sort Toolbar */}
      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3.5 shadow-[var(--shadow-sm)]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-8">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-tertiary)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search venue name, amenity (e.g. Dolby, Projector), or description…"
              aria-label="Search auditoriums"
              className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-canvas)] pl-10 pr-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] transition-colors focus:border-[var(--border-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
            />
          </div>

          <div className="sm:col-span-4">
            <CustomDropdown
              value={sortBy}
              options={SORT_OPTIONS}
              onChange={setSortBy}
              icon={SlidersHorizontal}
              menuAlign="right"
              buttonClassName="rounded-xl bg-[var(--surface-canvas)]"
            />
          </div>
        </div>

        {/* Sliding layoutId Capacity Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5" role="group" aria-label="Filter by seating capacity">
          {CAPACITY_CHIPS.map((chip) => {
            const active = minCapacity === chip.value;
            return (
              <button
                key={chip.value || 'all'}
                type="button"
                onClick={() => setMinCapacity(chip.value)}
                aria-pressed={active}
                className={`relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'text-[var(--accent-primary)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="catalog-capacity-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-0 rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-subtle)]"
                  />
                )}
                <span className="relative z-10">{chip.label}</span>
              </button>
            );
          })}

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-[var(--ink-tertiary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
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
              ? 'Try clearing your search term or selecting a smaller minimum capacity.'
              : 'Administrators have not added any campus venues yet. Check back shortly.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                Reset filters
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
