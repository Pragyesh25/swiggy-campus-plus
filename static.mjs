import './preview.mjs';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const html = fs.readFileSync('CampusPlus_19Dec_Offline.html', 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const hash = createHash('sha256').update(script.replaceAll('\r\n', '\n')).digest('base64');
const policies = {
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; script-src 'sha256-" +
    hash +
    "'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', html);
fs.writeFileSync(
  'dist/vercel.json',
  JSON.stringify(
    {
      headers: [
        {
          source: '/(.*)',
          headers: Object.entries(policies).map(([key, value]) => ({ key, value })),
        },
      ],
    },
    null,
    2,
  ),
);
fs.writeFileSync('dist/.gitattributes', 'index.html -text\n');
