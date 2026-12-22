import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import VenueImage from '../ui/VenueImage';
import { formatCurrency } from '../../utils/formatters';

export default function VenueCard({ venue, linkPrefix = '/auditoriums' }) {
  const imageSrc = Array.isArray(venue?.images) ? venue.images[0] : null;
  const amenities = Array.isArray(venue?.amenities) ? venue.amenities.filter(Boolean) : [];
  const visibleAmenities = amenities.slice(0, 3);
  const remainingCount = amenities.length - visibleAmenities.length;

  return (
    <article className="group flex h-full flex-col">
      <Link
        to={`${linkPrefix}/${venue._id}`}
        className="relative block overflow-hidden rounded-xl bg-[var(--surface-subtle)]"
      >
        <VenueImage
          src={imageSrc}
          alt={venue.name}
          aspect="aspect-[4/3]"
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-md bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#111827] shadow-sm backdrop-blur-sm">
          <Users className="h-3 w-3 text-[#4b5563]" aria-hidden="true" />
          {Number(venue.capacity || 0).toLocaleString('en-IN')} seats
        </span>
      </Link>

      <div className="flex flex-1 flex-col pt-3.5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[17px] font-semibold leading-snug text-[var(--ink-primary)] line-clamp-1">
            <Link
              to={`${linkPrefix}/${venue._id}`}
              className="hover:text-[var(--accent-primary)] focus-visible:outline-2"
            >
              {venue.name}
            </Link>
          </h3>
          <p className="font-mono-num shrink-0 text-[15px] font-semibold text-[var(--ink-primary)]">
            {formatCurrency(venue.basePrice)}
            <span className="text-xs font-normal text-[var(--ink-tertiary)]">/hr</span>
          </p>
        </div>

        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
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
      </div>
    </article>
  );
}
