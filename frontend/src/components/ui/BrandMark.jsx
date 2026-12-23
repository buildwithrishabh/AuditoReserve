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
        <path
          d="M8 22V14C8 9.58172 11.5817 6 16 6C20.4183 6 24 9.58172 24 14V22"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M12 22V15.5C12 13.2909 13.7909 11.5 16 11.5C18.2091 11.5 20 13.2909 20 15.5V22"
          stroke="#FFFFFF"
          strokeWidth="1.75"
          strokeOpacity="0.72"
          strokeLinecap="round"
        />
        <path d="M6.5 22H25.5" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" />
        <circle cx="16" cy="17" r="1.75" fill="#7CE0D9" />
      </svg>
      {!compact && (
        <span className="text-[17px] font-bold tracking-tight text-[var(--ink-primary)]">
          Audito<span className="text-[var(--accent-primary)]">Reserve</span>
        </span>
      )}
    </span>
  );
}
