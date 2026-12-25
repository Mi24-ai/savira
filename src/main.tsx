import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { BRAND_ASSETS, BRAND_NAME } from './lib/brand';
import './index.css';

// Judul dan ikon tab browser
document.title = `${BRAND_NAME} | Smart Resource, Smarter Business`;
const favicon =
  document.querySelector<HTMLLinkElement>('link[rel~="icon"]') ??
  document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'icon' }));
favicon.type = 'image/png';
favicon.href = BRAND_ASSETS.icon;

createRoot(document.getElementById('root')!).render(<App />);
