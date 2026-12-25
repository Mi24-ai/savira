// Menyusun hasil build ke format Vercel (.vercel/output): web statis + satu fungsi API.
import fs from 'node:fs';
import { build } from 'esbuild';

const OUT = '.vercel/output';
const FN = `${OUT}/functions/api.func`;

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(FN, { recursive: true });
fs.cpSync('dist', `${OUT}/static`, { recursive: true });

await build({
  entryPoints: ['server/vercel.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  outfile: `${FN}/index.js`,
  footer: { js: 'module.exports = module.exports.default;' },
});

const writeJson = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));
writeJson(`${FN}/package.json`, { type: 'commonjs' });
writeJson(`${FN}/.vc-config.json`, {
  runtime: 'nodejs22.x',
  handler: 'index.js',
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
  maxDuration: 60,
});
writeJson(`${OUT}/config.json`, {
  version: 3,
  // Selain /api, semua permintaan dilayani langsung dari folder static.
  routes: [{ src: '/api(?:/.*)?', dest: '/api' }],
});
console.log('Siap untuk Vercel:', OUT);
