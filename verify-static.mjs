import { readFileSync as read } from 'node:fs';
import { createServer } from 'node:http';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const content = read('dist/index.html');
const config = JSON.parse(read('dist/vercel.json'));
const server = createServer((req, res) => {
  for (const { key, value } of config.headers[0].headers) res.setHeader(key, value);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(content);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--no-sandbox'],
});
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 845 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text());
  });
  p.setDefaultTimeout(5000);
  const response = await p.goto('http://127.0.0.1:' + server.address().port);
  assert.equal(response.status(), 200);
  assert.equal(response.headers()['www-authenticate'], undefined);
  const click = (name) => p.getByRole('button', { name, exact: true }).click();
  for (const n of [
    'Get demo code',
    'Use demo code 246810',
    'Verify student',
    'Explore Campus Local',
    'View Veg Thali',
    'Add Veg Thali',
  ])
    await click(n);
  await p.getByText('View cart').click();
  await click('Add from another kitchen');
  await click('View Chole Rice Bowl');
  await click('Add Chole Rice Bowl');
  await p.getByText('View cart').click();
  assert.equal(await p.locator('.total b').innerText(), '₹255.75');
  await click('Review & confirm');
  await click('Confirm simulated order');
  await p.getByText(/Latest checkout/).waitFor();
  await p.reload();
  await p.getByText(/Latest checkout/).waitFor();
  await click('Dashboards');
  await click('Customer care');
  await p.getByText('No support requests yet').waitFor();
  assert.deepEqual(errors, []);
  console.log('Static release smoke test passed with Vercel headers');
} finally {
  await browser.close();
  server.close();
}
