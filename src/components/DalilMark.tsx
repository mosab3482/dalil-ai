/**
 * The Dalil mark: the Arabic letter dal (د) drawn as a single stroke, with a
 * small square marking a cited source. One colour, works at 16px.
 */
export function DalilMark({ size = 28, title }: { size?: number; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      <rect width="32" height="32" rx="8" fill="var(--mark-bg, currentColor)" />
      <path
        d="M12.4 8.6l8.3 9.1c1.25 1.37.3 3.55-1.55 3.55H9.6"
        fill="none"
        stroke="var(--mark-fg, #fff)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="20.6" y="7.6" width="4" height="4" rx="1" fill="var(--mark-accent, #fff)" />
    </svg>
  );
}
