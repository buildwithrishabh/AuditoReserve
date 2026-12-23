import { Link } from 'react-router-dom';
import { ArrowRight, Users } from 'lucide-react';
import VenueImage from '../ui/VenueImage';
import { formatCurrency } from '../../utils/formatters';

export default function VenueCard({ venue, linkPrefix = '/auditoriums' }) {
  const imageSrc = Array.isArray(venue?.images) ? venue.images[0] : null;
  const amenities = Array.isArray(venue?.amenities)
    ? venue.amenities.filter(Boolean).slice(0, 2)
    : [];
  const extraCount = Array.isArray(venue?.amenities)
    ? Math.max(0, venue.amenities.filter(Boolean).length - 2)
    : 0;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)] transition-[border-color,box-shadow] duration-200 ease-out hover:border-[var(--accent-primary-border)] hover:shadow-[var(--shadow-sm)]">
      <Link
        to={`${linkPrefix}/${venue._id}`}
        className="relative block overflow-hidden bg-[var(--surface-subtle)]"
        aria-label={`View ${venue.name}`}
      >
        <div className="overflow-hidden">
          <VenueImage
            src={imageSrc}
            alt={venue.name}
            aspect="aspect-[16/10]"
            className="transition-transform duration-700 ease-out group-hover:scale-[1.05]"
          />
        </div>

        {/* Floating hourly rate pill */}
        <div className="absolute right-3 top-3 rounded-lg border border-white/15 bg-slate-950/80 px-2.5 py-1 backdrop-blur-sm">
          <p className="font-mono-num text-xs font-bold leading-snug text-white sm:text-sm">
            {formatCurrency(venue.basePrice)}
            <span className="text-[11px] font-medium text-white/75">/hr</span>
          </p>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-1 text-lg font-bold leading-snug tracking-tight text-[var(--ink-primary)]" title={venue.name}>
            <Link
              to={`${linkPrefix}/${venue._id}`}
              className="transition-colors hover:text-[var(--accent-primary-text)] focus-visible:outline-2"
            >
              {venue.name}
            </Link>
          </h3>
        </div>

        {/* Capacity & amenity pills */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="font-mono-num inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-primary-text)]">
            <Users className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
            {Number(venue?.capacity || 0).toLocaleString('en-IN')} seats
          </span>

          {amenities.map((item) => (
            <span
              key={item}
              className="inline-flex items-center whitespace-nowrap rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-secondary)]"
            >
              {item}
            </span>
          ))}

          {extraCount > 0 && (
            <span className="inline-flex items-center whitespace-nowrap rounded-full border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-2 py-0.5 text-xs font-medium text-[var(--ink-tertiary)]">
              +{extraCount}
            </span>
          )}
        </div>

        <div className="mt-auto pt-5">
          <div className="border-t border-[var(--border-subtle)] pt-4">
            <Link
              to={`${linkPrefix}/${venue._id}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary-text)] transition-colors hover:opacity-80"
            >
              <span>Check calendar</span>
              <ArrowRight
                className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
