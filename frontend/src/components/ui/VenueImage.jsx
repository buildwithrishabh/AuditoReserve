import { useState } from 'react';
import { Building2 } from 'lucide-react';

export default function VenueImage({
  src,
  alt,
  aspect = 'aspect-[16/10]',
  className = '',
  priority = false,
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative flex ${aspect} w-full flex-col items-center justify-center overflow-hidden bg-[var(--surface-subtle)] text-[var(--ink-tertiary)] ${className}`}
        role="img"
        aria-label={alt || 'Venue image placeholder'}
      >
        <Building2 className="h-8 w-8 stroke-[1.5] opacity-60" aria-hidden="true" />
        <span className="mt-2 text-xs font-medium text-[var(--ink-tertiary)]">
          No photo uploaded
        </span>
      </div>
    );
  }

  return (
    <div className={`relative ${aspect} w-full overflow-hidden bg-[var(--surface-subtle)] ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchpriority={priority ? 'high' : 'auto'}
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
