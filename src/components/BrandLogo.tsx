import { BRAND_ASSETS, BRAND_NAME } from '../lib/brand';

interface BrandLogoProps {
  /** Pakai di latar gelap: ikon di ubin putih + tulisan putih. */
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const FULL_HEIGHT = { sm: 'h-9', md: 'h-11', lg: 'h-16' };
const TILE = { sm: 'w-9 h-9 rounded-lg p-1', md: 'w-11 h-11 rounded-xl p-1.5', lg: 'w-14 h-14 rounded-2xl p-2' };
const WORDMARK = { sm: 'h-5', md: 'h-6', lg: 'h-8' };

export function BrandLogo({ inverted = false, size = 'md' }: BrandLogoProps) {
  if (!inverted) {
    return <img src={BRAND_ASSETS.logo} alt={BRAND_NAME} className={`${FULL_HEIGHT[size]} w-auto shrink-0 select-none`} />;
  }
  return (
    <span className="inline-flex items-center gap-3 shrink-0 select-none">
      <span className={`${TILE[size]} bg-white flex items-center justify-center`}>
        <img src={BRAND_ASSETS.icon} alt="" className="w-full h-full object-contain" />
      </span>
      <img src={BRAND_ASSETS.wordmarkWhite} alt={BRAND_NAME} className={`${WORDMARK[size]} w-auto`} />
    </span>
  );
}
