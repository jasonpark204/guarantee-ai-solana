import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
await build({
  entryPoints: ['src/main.js'], bundle: true, format: 'iife', platform: 'browser', target: ['es2020'],
  minify: true, outfile: 'dist/bundle.js', define: { global: 'globalThis', 'process.env.NODE_ENV': '"production"' },
  legalComments: 'none', logLevel: 'warning',
});
const js = readFileSync('dist/bundle.js', 'utf8').replace(/<\/script/gi, '<\\/script');
const html = readFileSync('index.template.html', 'utf8').replace('/*BUNDLE*/', () => js);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
console.log('bundle', js.length, 'html', html.length);
