interface DrishtiLogoProps {
  variant?: 'default' | 'light' | 'compact';
  className?: string;
}

export function DrishtiLogo({ variant = 'default', className = '' }: DrishtiLogoProps) {
  const isLight = variant === 'light';
  const eyeStroke = isLight ? '#FFFFFF' : 'var(--drishti-navy)';
  const waveColor = '#38D9F5';
  const pupilFill = isLight ? '#38D9F5' : 'var(--drishti-navy)';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={variant === 'compact' ? 32 : 38}
        height={variant === 'compact' ? 32 : 38}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="11"
          fill={isLight ? '#1B2C52' : '#101B35'}
        />
        {/* Eye contour */}
        <path
          d="M7.5 20C10.5 14.5 14.9 11.75 20 11.75C25.1 11.75 29.5 14.5 32.5 20C29.5 25.5 25.1 28.25 20 28.25C14.9 28.25 10.5 25.5 7.5 20Z"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Iris & acoustic center */}
        <circle cx="20" cy="20" r="4.2" fill={waveColor} />
        <circle cx="20" cy="20" r="1.75" fill={isLight ? '#101B35' : '#101B35'} />
        {/* Sound wave arcs */}
        <path
          d="M14.2 15.8C12.8 17.1 12.1 18.5 12.1 20C12.1 21.5 12.8 22.9 14.2 24.2"
          stroke={waveColor}
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M25.8 15.8C27.2 17.1 27.9 18.5 27.9 20C27.9 21.5 27.2 22.9 25.8 24.2"
          stroke={waveColor}
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        {/* Subtle accessible pupil mark kept consistent for retina crispness */}
        <circle cx="20" cy="20" r="0" fill={eyeStroke || pupilFill} />
      </svg>
      <span
        className={`font-display font-bold tracking-tight whitespace-nowrap shrink-0 ${
          variant === 'compact' ? 'text-base' : 'text-lg'
        } ${isLight ? 'text-white' : 'text-[var(--drishti-text)]'}`}
      >
        DRISHTI <span className={isLight ? 'text-[#38D9F5]' : 'text-[var(--drishti-cyan-text)]'}>AI</span>
      </span>
    </span>
  );
}
