/** Nama dan aset merek SAVIRA. Ganti gambar di src/assets/brand untuk memperbarui semuanya. */
export const BRAND_NAME = 'SAVIRA';

export const BRAND_ASSETS = {
  /** Logo lengkap (ikon + tulisan) untuk latar terang. */
  logo: new URL('../assets/brand/savira-logo.png', import.meta.url).href,
  /** Ikon saja. */
  icon: new URL('../assets/brand/savira-icon.png', import.meta.url).href,
  /** Tulisan putih untuk latar gelap. */
  wordmarkWhite: new URL('../assets/brand/savira-wordmark-white.png', import.meta.url).href,
  mascot: new URL('../assets/brand/savira-mascot.webp', import.meta.url).href,
} as const;
