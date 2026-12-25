interface EcoLogoProps {
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
  wordmarkOnly?: boolean;
}

export function EcoLogo({ inverted = false, size = 'md', wordmarkOnly = false }: EcoLogoProps) {
  const iconSize = size === 'sm' ? 24 : size === 'lg' ? 36 : 28;
  const textClass =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="36"
          height="36"
          rx="10"
          fill={inverted ? '#DDF3E8' : '#123C32'}
        />
        {/* Circulation loop + leaf vein + digital node geometry */}
        <path
          d="M11.5 21.5C10 17.5 11.8 12.2 16.5 10.6C20 9.4 23.8 10.3 25.5 12.8"
          stroke={inverted ? '#123C32' : '#DDF3E8'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M24.5 14.5C26 18.5 24.2 23.8 19.5 25.4C16 26.6 12.2 25.7 10.5 23.2"
          stroke={inverted ? '#16845B' : '#34C78D'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M14.2 21.8C14.2 16.2 18.1 13.8 22.8 13.5C22.2 18.2 19.8 21.9 14.2 21.8Z"
          fill={inverted ? '#16845B' : '#DDF3E8'}
          fillOpacity={inverted ? '0.2' : '0.18'}
          stroke={inverted ? '#123C32' : '#DDF3E8'}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M14.5 21.5L19.5 16.5"
          stroke={inverted ? '#16845B' : '#34C78D'}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <circle cx="25.5" cy="12.8" r="2" fill={inverted ? '#16845B' : '#34C78D'} />
        <circle cx="10.5" cy="23.2" r="2" fill={inverted ? '#123C32' : '#DDF3E8'} />
      </svg>
      {!wordmarkOnly && (
        <span
          className={`font-display font-bold tracking-tight leading-none ${textClass} ${
            inverted ? 'text-white' : 'text-[#123C32]'
          }`}
        >
          ECOSYNK
        </span>
      )}
    </span>
  );
}
