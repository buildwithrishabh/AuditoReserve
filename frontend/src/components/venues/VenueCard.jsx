import { Link } from 'react-router-dom';
import { Users, ArrowUpRight } from 'lucide-react';
import VenueImage from '../ui/VenueImage';
import { formatCurrency } from '../../utils/formatters';
import { getAmenityIcon } from '../../utils/amenityIcons';

export default function VenueCard({ venue, linkPrefix = '/auditoriums' }) {
  const imageSrc = Array.isArray(venue?.images) ? venue.images[0] : null;
  const amenities = Array.isArray(venue?.amenities) ? venue.amenities.filter(Boolean) : [];
  const visibleAmenities = amenities.slice(0, 3);
  const remainingCount = amenities.length - visibleAmenities.length;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--accent-primary-border)] hover:shadow-[var(--shadow-md)]">
      <Link
        to={`${linkPrefix}/${venue._id}`}
        className="relative block overflow-hidden bg-[var(--surface-subtle)]"
      >
        <VenueImage
          src={imageSrc}
          alt={venue.name}
          aspect="aspect-[16/10]"
          className="transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/92 px-2.5 py-1 text-xs font-semibold text-[var(--ink-primary)] shadow-[var(--shadow-xs)] ring-1 ring-black/5 backdrop-blur-md">
          <Users className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
          <span className="font-mono-num">{Number(venue.capacity || 0).toLocaleString('en-IN')}</span> seats
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-bold leading-snug text-[var(--ink-primary)] line-clamp-1">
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
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {visibleAmenities.map((item) => {
              const Icon = getAmenityIcon(item);
              return (
                <span
                  key={item}
                  className="inline-flex max-w-full items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-secondary)]"
                >
                  <Icon className="h-3 w-3 shrink-0 text-[var(--accent-primary)]/80" strokeWidth={1.75} aria-hidden="true" />
                  <span className="truncate">{item}</span>
                </span>
              );
            })}
            {remainingCount > 0 && (
              <span className="px-1.5 py-0.5 text-xs font-medium text-[var(--ink-tertiary)]">
                +{remainingCount} more
              </span>
            )}
          </div>
        )}

        <div className="mt-auto pt-5">
          <Link
            to={`${linkPrefix}/${venue._id}`}
            className="inline-flex w-full items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs font-semibold text-[var(--ink-primary)] transition-all duration-150 group-hover:border-transparent group-hover:bg-[var(--accent-primary)] group-hover:text-white"
          >
            <span>View calendar & book</span>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}
