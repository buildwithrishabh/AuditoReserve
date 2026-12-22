export default function BrandMark({ compact = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-[30px] w-[30px] shrink-0"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="var(--accent-primary)" />
        <rect x="7" y="9" width="18" height="14" rx="3" stroke="#FFFFFF" strokeWidth="2" />
        <path
          d="M11 18.5C11 15.7386 13.2386 13.5 16 13.5C18.7614 13.5 21 15.7386 21 18.5"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="16" cy="18.5" r="1.5" fill="#93C5FD" />
      </svg>
      {!compact && (
        <span className="text-[18px] font-bold tracking-tight text-[var(--ink-primary)]">
          AuditoReserve
        </span>
      )}
    </span>
  );
}
