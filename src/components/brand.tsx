import { useId } from 'react';

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="qa-brand">
      <img className="qa-brand-mark" src={`${import.meta.env.BASE_URL}qadmin.svg`} alt={compact ? 'QAdmin 后台管理' : ''} width={38} height={38} />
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
          <path d="M30 0H0V30" stroke="#9cd5ff" strokeOpacity=".15" />
        </pattern>
        <linearGradient id={face} x1="263" x2="445" y1="89" y2="310" gradientUnits="userSpaceOnUse">
          <stop stopColor="#438dff" />
          <stop offset="1" stopColor="#173a9b" />
        </linearGradient>
      </defs>
      <path d="M62 112 392 12 616 127 286 230Z" fill={`url(#${grid})`} opacity=".55" />
      <path d="M72 290 394 189 618 304 292 405Z" fill={`url(#${grid})`} />
      <g transform="rotate(-16 350 206)">
        <ellipse cx="350" cy="206" rx="270" ry="107" stroke="#5fa8ff" strokeOpacity=".24" />
        <ellipse cx="350" cy="206" rx="222" ry="78" stroke="#9fe7fb" strokeOpacity=".34" strokeDasharray="4 9" />
        <ellipse cx="350" cy="206" rx="164" ry="55" fill="#6ba6ff" fillOpacity=".08" stroke="#82ddff" strokeOpacity=".28" />
        <circle cx="158" cy="166" r="5" fill="#70f5e1" />
        <circle cx="552" cy="238" r="6" fill="#83d8ff" />
        <circle cx="404" cy="99" r="4" fill="#c6e7ff" />
      </g>
      <path d="m233 274 116 64 120-65-5 24-115 62-116-64Z" fill="#133b9d" stroke="#4d96fa" strokeOpacity=".65" />
      <path d="m233 274 116-62 120 61-120 65Z" fill="#387be2" fillOpacity=".36" stroke="#72b4ff" />
      <path d="m257 160 92-50 94 51v94l-94 51-92-51Z" fill={`url(#${face})`} stroke="#92cdff" strokeWidth="1.5" />
      <path d="m257 160 92 52 94-51-94-51Z" fill="#8fc7ff" fillOpacity=".6" stroke="#9dd4ff" />
      <path d="M349 212v94l94-51v-94Z" fill="#1e46ad" stroke="#75adff" />
      <path d="m276 183 55 31v65l-55-31z" fill="#72b1ff" fillOpacity=".2" stroke="#89c8ff" strokeOpacity=".45" />
      <path d="m285 198 47 26v14l-13-7v30l-11-6v-30l-23-13Z" fill="#c0efff" fillOpacity=".18" />
      <g transform="matrix(.79 -.43 0 1 373 216)">
        <circle cx="24" cy="19" r="18" stroke="#e5f7ff" strokeWidth="9" />
        <path d="m28 24 16 15" stroke="#80f4e3" strokeWidth="9" strokeLinecap="round" />
      </g>
      <path d="M121 257h55l37-21m262-68 31-18h40m-41 136 32 17h45M185 103l48 26" stroke="#84c9ff" strokeOpacity=".65" strokeDasharray="3 6" />
      <circle cx="121" cy="257" r="4" fill="#85cef9" />
      <circle cx="546" cy="150" r="4" fill="#a0ebff" />
      <circle cx="582" cy="303" r="4" fill="#88eddf" />
      <circle cx="185" cy="103" r="3" fill="#86cafa" />
      <path d="m530 65 15 8-15 8-15-8Z" fill="#79b8ff" fillOpacity=".8" />
      <path d="m153 323 18 10-18 10-18-10Z" fill="#6cf5e8" fillOpacity=".75" />
    </svg>
  );
}
