import { Link } from 'react-router-dom';
import { Users, ArrowUpRight } from 'lucide-react';
import VenueImage from '../ui/VenueImage';
import { formatCurrency } from '../../utils/formatters';

export default function VenueCard({ venue, linkPrefix = '/auditoriums' }) {
  const imageSrc = Array.isArray(venue?.images) ? venue.images[0] : null;
  const amenities = Array.isArray(venue?.amenities) ? venue.amenities.filter(Boolean) : [];
  const visibleAmenities = amenities.slice(0, 3);
  const remainingCount = amenities.length - visibleAmenities.length;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] transition-all duration-200 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-sm)]">
      <Link
        to={`${linkPrefix}/${venue._id}`}
        className="relative block overflow-hidden bg-[var(--surface-subtle)]"
      >
        <VenueImage
          src={imageSrc}
          alt={venue.name}
          aspect="aspect-[4/3]"
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)]/70 bg-[var(--surface-elevated)]/92 px-2.5 py-1 text-xs font-semibold text-[var(--ink-primary)] shadow-[var(--shadow-xs)] backdrop-blur-sm">
          <Users className="h-3 w-3 text-[var(--ink-secondary)]" aria-hidden="true" />
          <span className="font-mono-num">{Number(venue.capacity || 0).toLocaleString('en-IN')}</span> seats
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-semibold leading-snug text-[var(--ink-primary)] line-clamp-1">
            <Link
              to={`${linkPrefix}/${venue._id}`}
              className="transition-colors hover:text-[var(--accent-primary)] focus-visible:outline-2"
            >
              {venue.name}
            </Link>
          </h3>
          <p className="font-mono-num shrink-0 text-sm font-bold text-[var(--accent-primary)]">
            {formatCurrency(venue.basePrice)}
            <span className="text-xs font-normal text-[var(--ink-tertiary)]">/hr</span>
          </p>
        </div>

        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {venue.description || 'University auditorium available for campus events.'}
        </p>

        {visibleAmenities.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {visibleAmenities.map((item) => (
              <span
                key={item}
                className="max-w-full truncate rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--ink-secondary)]"
              >
                {item}
              </span>
            ))}
            {remainingCount > 0 && (
              <span className="px-1 py-0.5 text-xs font-medium text-[var(--ink-tertiary)]">
                +{remainingCount}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto pt-4">
          <Link
            to={`${linkPrefix}/${venue._id}`}
            className="inline-flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors group-hover:border-[var(--accent-primary-border)] group-hover:bg-[var(--accent-primary-subtle)] group-hover:text-[var(--accent-primary)]"
          >
            <span>View availability & details</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
