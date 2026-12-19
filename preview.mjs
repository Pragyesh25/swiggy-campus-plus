import { build } from 'esbuild';
import fs from 'node:fs';
const result = await build({
  stdin: {
    contents:
      "import {createRoot} from 'react-dom/client';import {App} from './components/Shell';createRoot(document.getElementById('root')).render(<App/>)",
    loader: 'tsx',
    resolveDir: process.cwd() + '/apps/web',
  },
  bundle: true,
  write: false,
  minify: true,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  target: 'es2022',
});
const css = fs
  .readFileSync('apps/web/app/globals.css', 'utf8')
  .replace(
    /url\('\/(.*?)'\)/g,
    (_, file) =>
      'url(data:' +
      (file.endsWith('woff2') ? 'font/woff2' : 'image/webp') +
      ';base64,' +
      fs.readFileSync('apps/web/public/' + file).toString('base64') +
      ')',
  );
fs.writeFileSync(
  'CampusPlus_19Dec_Offline.html',
  '<!doctype html><html lang="en" data-offline><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>Campus+ v2.0 | NIT Raipur</title><style>' +
    css +
    '</style></head><body><div id="root"></div><script>' +
    result.outputFiles[0].text.replaceAll('</script', '<\\/script') +
    '</script></body></html>',
);

// Preserve the font licence when distributing the standalone file.
const path = 'CampusPlus_19Dec_Offline.html';
const html = fs
  .readFileSync(path, 'utf8')
  .replace(
    '</body>',
    '<template id="font-license">' +
      fs
        .readFileSync('apps/web/public/font-license.txt', 'utf8')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;') +
      '</template></body>',
  );
fs.writeFileSync(path, html);
