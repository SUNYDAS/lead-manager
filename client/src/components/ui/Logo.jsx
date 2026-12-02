export function LogoMark({ className = 'h-8 w-8' }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="url(#logo-gradient)" />
      <path
        d="M11 8v9a5 5 0 0 0 10 0V8"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect x="8.5" y="6" width="5" height="4.5" rx="1" fill="white" />
      <rect x="18.5" y="6" width="5" height="4.5" rx="1" fill="white" />
      <defs>
        <linearGradient id="logo-gradient" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6366f1" />
          <stop offset="1" stopColor="#4338ca" />
        </linearGradient>
      </defs>
    </svg>
  )
}

export function Logo({ mark = 'h-8 w-8', text = 'text-lg', light = false, className = '' }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <LogoMark className={mark} />
      <span className={`font-semibold tracking-tight ${light ? 'text-white' : 'text-slate-900'} ${text}`}>
        LeadMagnet
      </span>
    </div>
  )
}
