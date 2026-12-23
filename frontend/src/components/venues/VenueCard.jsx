import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import VenueImage from '../ui/VenueImage';
import { formatCurrency } from '../../utils/formatters';

export default function VenueCard({ venue, linkPrefix = '/auditoriums' }) {
  const imageSrc = Array.isArray(venue?.images) ? venue.images[0] : null;
  const amenities = Array.isArray(venue?.amenities)
    ? venue.amenities.filter(Boolean).slice(0, 2)
    : [];
  const metaParts = [
    `${Number(venue?.capacity || 0).toLocaleString('en-IN')} seats`,
    ...amenities,
  ];

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] transition-colors duration-200 hover:border-[var(--accent-primary-border)]">
      <Link
        to={`${linkPrefix}/${venue._id}`}
        className="block overflow-hidden bg-[var(--surface-subtle)]"
        aria-label={`View ${venue.name}`}
      >
        <VenueImage
          src={imageSrc}
          alt={venue.name}
          aspect="aspect-[16/10]"
          className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-1 text-base font-bold leading-snug text-[var(--ink-primary)]">
            <Link
              to={`${linkPrefix}/${venue._id}`}
              className="transition-colors hover:text-[var(--accent-primary)] focus-visible:outline-2"
            >
              {venue.name}
            </Link>
          </h3>
          <p className="font-mono-num shrink-0 text-sm font-bold text-[var(--ink-primary)]">
            {formatCurrency(venue.basePrice)}
            <span className="text-xs font-normal text-[var(--ink-tertiary)]">/hr</span>
          </p>
        </div>

        <p className="mt-1.5 line-clamp-1 text-xs font-medium text-[var(--ink-secondary)]">
          {metaParts.join(' · ')}
        </p>

        <div className="mt-auto pt-4">
          <Link
            to={`${linkPrefix}/${venue._id}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] transition-colors hover:text-[var(--accent-primary-hover)]"
          >
            <span>Check calendar</span>
            <ArrowRight
              className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}
