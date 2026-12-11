import { useId } from 'react';

export function Brand({ compact = false }: { compact?: boolean }) {
  const gradient = useId();
  return (
    <span className="qa-brand">
      <svg className="qa-brand-mark" width="38" height="38" viewBox="0 0 48 48" aria-hidden="true">
        <defs>
          <linearGradient id={gradient} x2="1" y2="1">
            <stop stopColor="var(--qa-brand-lift)" />
            <stop offset="1" stopColor="var(--qa-accent)" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="46" height="46" rx="13" fill={`url(#${gradient})`} />
        <path d="M25 12a12 12 0 1 0 7.1 21.7L37 38l4-4.2-5.1-4.4A12 12 0 0 0 25 12Zm0 5.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Z" fill="#fff" transform="translate(-2 -1)" />
        <path d="m31 28 7 6-4 4-7-6z" fill="var(--qa-brand-wash)" transform="translate(-1 -1)" />
      </svg>
      {!compact && (
        <span className="qa-brand-text">
          <strong>QAdmin</strong>
          <span>后台管理</span>
        </span>
      )}
    </span>
  );
}

export function OrbitArt({ className }: { className?: string }) {
  const id = useId();
  const face = `${id}-face`;
  const grid = `${id}-grid`;
  return (
    <svg className={className} aria-hidden="true" viewBox="0 0 640 410" fill="none">
      <defs>
        <pattern id={grid} width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M30 0H0V30" stroke="var(--qa-brand-line)" strokeOpacity=".15" />
        </pattern>
        <linearGradient id={face} x1="263" x2="445" y1="89" y2="310" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--qa-brand-lift)" />
          <stop offset="1" stopColor="var(--qa-brand-base)" />
        </linearGradient>
      </defs>
      <path d="M62 112 392 12 616 127 286 230Z" fill={`url(#${grid})`} opacity=".55" />
      <path d="M72 290 394 189 618 304 292 405Z" fill={`url(#${grid})`} />
      <g transform="rotate(-16 350 206)">
        <ellipse cx="350" cy="206" rx="270" ry="107" stroke="var(--qa-brand-lift)" strokeOpacity=".35" />
        <ellipse cx="350" cy="206" rx="222" ry="78" stroke="var(--qa-brand-line)" strokeOpacity=".42" strokeDasharray="4 9" />
        <ellipse cx="350" cy="206" rx="164" ry="55" fill="var(--qa-brand-lift)" fillOpacity=".12" stroke="var(--qa-brand-line)" strokeOpacity=".32" />
        <circle cx="158" cy="166" r="5" fill="#70f5e1" />
        <circle cx="552" cy="238" r="6" fill="var(--qa-brand-line)" />
        <circle cx="404" cy="99" r="4" fill="var(--qa-brand-wash)" />
      </g>
      <path d="m233 274 116 64 120-65-5 24-115 62-116-64Z" fill="var(--qa-brand-base)" stroke="var(--qa-brand-lift)" strokeOpacity=".65" />
      <path d="m233 274 116-62 120 61-120 65Z" fill="var(--qa-brand-lift)" fillOpacity=".36" stroke="var(--qa-brand-line)" />
      <path d="m257 160 92-50 94 51v94l-94 51-92-51Z" fill={`url(#${face})`} stroke="var(--qa-brand-line)" strokeWidth="1.5" />
      <path d="m257 160 92 52 94-51-94-51Z" fill="var(--qa-brand-line)" fillOpacity=".6" stroke="var(--qa-brand-line)" />
      <path d="M349 212v94l94-51v-94Z" fill="var(--qa-brand-base)" stroke="var(--qa-brand-line)" />
      <path d="m276 183 55 31v65l-55-31z" fill="var(--qa-brand-lift)" fillOpacity=".25" stroke="var(--qa-brand-line)" strokeOpacity=".45" />
      <path d="m285 198 47 26v14l-13-7v30l-11-6v-30l-23-13Z" fill="var(--qa-brand-wash)" fillOpacity=".18" />
      <g transform="matrix(.79 -.43 0 1 373 216)">
        <circle cx="24" cy="19" r="18" stroke="var(--qa-brand-wash)" strokeWidth="9" />
        <path d="m28 24 16 15" stroke="#80f4e3" strokeWidth="9" strokeLinecap="round" />
      </g>
      <path d="M121 257h55l37-21m262-68 31-18h40m-41 136 32 17h45M185 103l48 26" stroke="var(--qa-brand-line)" strokeOpacity=".65" strokeDasharray="3 6" />
      <circle cx="121" cy="257" r="4" fill="var(--qa-brand-line)" />
      <circle cx="546" cy="150" r="4" fill="var(--qa-brand-wash)" />
      <circle cx="582" cy="303" r="4" fill="#88eddf" />
      <circle cx="185" cy="103" r="3" fill="var(--qa-brand-line)" />
      <path d="m530 65 15 8-15 8-15-8Z" fill="var(--qa-brand-line)" fillOpacity=".8" />
      <path d="m153 323 18 10-18 10-18-10Z" fill="#6cf5e8" fillOpacity=".75" />
    </svg>
  );
}
