/** A little house with a heart, and the name. */
export function Logo({ size = 34, withName = true }: { size?: number; withName?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
        <rect width="64" height="64" rx="16" className="fill-primary" />
        <path d="M14 31 L32 16 L50 31" fill="none" className="stroke-bg" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M19 28 V46 a3 3 0 0 0 3 3 H42 a3 3 0 0 0 3 -3 V28" fill="none" className="stroke-bg" strokeWidth="4.2" strokeLinejoin="round" />
        <path d="M32 44 c-5-3.4-8-6.2-8-9.4 a4.2 4.2 0 0 1 8-1.9 a4.2 4.2 0 0 1 8 1.9 c0 3.2-3 6-8 9.4z" className="fill-[#F6C9A8]" />
      </svg>
      {withName ? <span className="font-display text-[26px] font-semibold leading-none tracking-tight text-ink">Hometide</span> : <span className="sr-only">Hometide</span>}
    </span>
  );
}
