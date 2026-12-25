/** Warna grafik. Samakan dengan token --color-* di index.css bila palet diganti. */
export const CHART = {
  navy: '#142143',
  gold: '#FFAF00',
  azure: '#1A5D94',
  gray: '#E4E4E4',
} as const;

/** Gaya tooltip yang dipakai semua grafik Recharts. */
export const CHART_TOOLTIP = {
  contentStyle: {
    backgroundColor: CHART.navy,
    border: 'none',
    borderRadius: '10px',
    color: '#FFFFFF',
    fontSize: '12px',
    boxShadow: '0 8px 24px rgb(20 33 67 / 0.25)',
  },
  itemStyle: { color: '#DCE7F1' },
  labelStyle: { color: '#FFFFFF', fontWeight: 600 },
};
