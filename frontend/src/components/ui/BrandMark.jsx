export default function BrandMark({ compact = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-8 w-8 shrink-0"
        aria-hidden="true"
      >
        <circle cx="16" cy="16" r="16" fill="var(--accent-primary)" />
        <path
          d="M9 22V14.5C9 10.3579 12.134 7 16 7C19.866 7 23 10.3579 23 14.5V22"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M12.5 22V15.8C12.5 13.7013 14.067 12 16 12C17.933 12 19.5 13.7013 19.5 15.8V22"
          stroke="#FFFFFF"
          strokeWidth="1.7"
          strokeOpacity="0.72"
          strokeLinecap="round"
        />
        <path d="M7.5 22H24.5" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" />
        <circle cx="16" cy="17.2" r="1.6" fill="#A5B4FC" />
      </svg>
      {!compact && (
        <span className="text-[19px] font-bold tracking-tight text-[var(--ink-primary)]">
          AuditoReserve
        </span>
      )}
    </span>
  );
}
