import { test, expect, type Page } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const click = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click();
async function login(p: Page, offline = false) {
  await p.goto(offline ? pathToFileURL(resolve('CampusPlus_19Dec_Offline.html')).href : '/');
  for (const name of [
    'Get demo code',
    'Use demo code 246810',
    'Verify student',
    'Explore Campus Local',
  ])
    await click(p, name);
  await expect(p.getByText('Campus Local', { exact: true })).toBeVisible();
}
async function add(p: Page, name: string) {
  await click(p, 'View ' + name);
  await click(p, 'Add ' + name);
  await p.getByText('View cart').click();
  await expect(p.getByText('Review your order')).toBeVisible();
}
const fits = async (p: Page) =>
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(1);
for (const [width, offline] of [
  [320, true],
  [390, false],
  [768, true],
  [1440, false],
] as const) {
  test(
    'combined checkout, receipt and history at ' + width + ' / ' + (offline ? 'offline' : 'Next'),
    async ({ page: p }) => {
      test.setTimeout(60000);
      const errors: string[] = [];
      p.on('pageerror', (e) => errors.push(e.message));
      if (offline) await p.context().setOffline(true);
      await p.setViewportSize({ width, height: 850 });
      await login(p, offline);
      await fits(p);
      await click(p, 'Up to ₹100');
      await expect(p.locator('.price')).toHaveText(['₹93.75', '₹99.00', '₹99.00', '₹100.00']);
      await click(p, 'All');
      await add(p, 'Veg Thali');
      await expect(p.locator('.total b')).toHaveText('₹148.00');
      await click(p, 'Increase quantity');
      await expect(p.locator('.total b')).toHaveText('₹287.00');
      await click(p, 'Decrease quantity');
      await click(p, 'Add from another kitchen');
      await add(p, 'Chole Rice Bowl');
      await fits(p);
      await expect(p.getByText('Platform fee', { exact: true })).toHaveCount(1);
      await expect(
        p.getByText('Platform fee', { exact: true }).locator('..').locator('b'),
      ).toHaveText('₹15.00');
      await expect(p.locator('.total b')).toHaveText('₹255.75');
      await click(p, 'Review & confirm');
      await click(p, 'Edit cart');
      await click(p, 'Review & confirm');
      await click(p, 'Confirm simulated order');
      await expect(p.getByText(/Latest checkout/)).toContainText('₹255.75');
      await p.reload();
      await p.getByRole('button', { name: /Annapurna Kitchen/ }).click();
      await expect(p.getByText('This kitchen', { exact: false })).toBeVisible();
      await fits(p);
      expect(errors).toEqual([]);
    },
  );
}
test('unqualified combination can be edited and does not silently add delivery', async ({
  page: p,
}) => {
  await login(p);
  await add(p, 'Dal Chawal Bowl');
  await click(p, 'Add from another kitchen');
  await add(p, 'Veg Momos');
  await expect(p.getByText('Update your cart')).toBeVisible();
  await expect(p.getByText('Review & confirm')).toHaveCount(0);
  await click(p, 'Keep only Night Owl Canteen');
  await expect(p.locator('.total b')).toHaveText('₹99.00');
  await click(p, 'Decrease quantity');
  await expect(p.getByText('Your cart is empty')).toBeVisible();
});
test('stock changes update open quotes, breakfast side and overnight menu', async ({ page: p }) => {
  await login(p);
  await click(p, 'Demo controls');
  await click(p, '8:30 am');
  await click(p, 'Close');
  await click(p, 'View Dal Chawal Bowl');
  await click(p, 'Add Dal Chawal Bowl');
  await click(p, 'Add Poha & Jalebi');
  await p.getByText('View cart').click();
  await expect(p.locator('.total b')).toHaveText('₹165.25');
  await click(p, 'Dashboards');
  await click(p, 'Merchant dashboard');
  await p.getByRole('switch', { name: /Dal Chawal Bowl/ }).click();
  await p.locator('.cartbtn').click();
  await expect(p.getByText(/Remove unavailable items/)).toBeVisible();
  await click(p, 'Clear cart');
  await click(p, 'Find a meal');
  await click(p, 'Demo controls');
  await click(p, '1:00 am');
  await click(p, 'Close');
  await click(p, 'AfterHours');
  await expect(p.getByRole('button', { name: 'View Veg Momos' })).toBeVisible();
});
test('route decision tool and separated demo fallback', async ({ page: p }) => {
  await login(p);
  await click(p, 'Dashboards');
  await click(p, 'Swiggy operations');
  await expect(p.locator('.contribution')).toHaveText('+₹2.97');
  await click(p, '₹22.97');
  await expect(p.locator('.contribution')).toHaveText('₹0.00');
  await click(p, '₹25.00');
  await expect(p.locator('.contribution')).toHaveText('-₹2.03');
  await expect(p.getByText(/Ineligible · Simulated/)).toBeVisible();
  await click(p, '₹70 food');
  await expect(p.getByText('₹75 minimum for food')).toBeVisible();
  await p.getByText('Check menu sources').click();
  await expect(p.getByText(/Simulated fallback/)).toBeVisible();
  await p.getByRole('button', { name: /Annapurna Kitchen/ }).click();
  await expect(p.getByText('Veg Thali', { exact: true })).toBeVisible();
});
test('student verification, search, favourite, filter and location changes', async ({
  page: p,
}) => {
  await p.goto('/');
  await p.getByLabel('College email').fill('example@example.com');
  await click(p, 'Get demo code');
  await expect(p.locator('form [role=alert]')).toBeVisible();
  await p.getByLabel('College email').fill('student@nitrr.ac.in');
  await click(p, 'Get demo code');
  await click(p, 'Verify student');
  await expect(p.locator('form [role=alert]')).toBeVisible();
  await click(p, 'Use demo code 246810');
  await click(p, 'Verify student');
  await click(p, 'Explore Campus Local');
  await click(p, 'Save Veg Momos');
  await click(p, 'Saved meals');
  await expect(p.locator('.price')).toHaveText(['₹99.00']);
  await click(p, 'All');
  await p.getByLabel('Search food or kitchens').fill('chole rice bowl');
  await expect(p.locator('.price')).toHaveText(['₹114.75']);
  await click(p, 'Clear search');
  await p.locator('.location').click();
  await p.getByLabel('Delivery point').selectOption({ index: 2 });
  await click(p, 'Explore Campus Local');
  await click(p, 'Up to ₹100');
  await expect(p.getByText('No matches right now')).toBeVisible();
});
test('single-ticket cancellation and its receipt', async ({ page: p }) => {
  await login(p);
  await add(p, 'Veg Thali');
  await click(p, 'Review & confirm');
  await click(p, 'Confirm simulated order');
  await click(p, 'Cancel order');
  await click(p, 'Confirm cancellation');
  await expect(p.getByText('Refunded · ₹148.00')).toBeVisible();
  await p.reload();
  await expect(p.getByText('Refunded · ₹148.00')).toBeVisible();
  await expect(p.getByText('Rate your order')).toHaveCount(0);
});
for (const offline of [true, false])
  test(
    'post-delivery rating, review edit, support and refund ' + (offline ? 'offline' : 'server'),
    async ({ page: p }) => {
      test.setTimeout(75000);
      await p.setViewportSize({ width: 375, height: 812 });
      if (offline) await p.context().setOffline(true);
      await login(p, offline);
      await add(p, 'Dal Chawal Bowl');
      await click(p, 'Review & confirm');
      await click(p, 'Confirm simulated order');
      await expect(p.getByText('Order confirmed')).toBeVisible();
      await expect(p.getByText('Rate your order')).toHaveCount(0);
      await expect(p.getByText('Rate your order')).toBeVisible({ timeout: 24000 });
      await click(p, 'Rate your order');
      await click(p, 'Food 4 of 5');
      await click(p, 'Delivery 5 of 5');
      await p.getByLabel(/Write a review/).fill('Fresh rice');
      await click(p, 'Submit review');
      await click(p, 'Edit review');
      await click(p, 'Food 5 of 5');
      await click(p, 'Save changes');
      await expect(p.getByText('Food 5/5 · Delivery 5/5')).toBeVisible();
      await click(p, 'Help & refunds');
      await click(p, 'Report an issue');
      await p.getByRole('combobox', { name: 'Issue' }).selectOption({ label: 'Missing item' });
      await p.getByLabel('Affected item').selectOption({ index: 1 });
      await p.getByLabel(/What happened/).fill('Pickle was missing');
      await p.getByLabel(/How can we help/).selectOption('partial');
      await p.getByLabel(/Amount in rupees/).fill('94');
      await expect(p.getByRole('button', { name: 'Submit request' })).toBeDisabled();
      await p.getByLabel(/Amount in rupees/).fill('5.25');
      await click(p, 'Submit request');
      await expect(p.getByRole('dialog')).toContainText('In review');
      await click(p, 'Close');
      await p.reload();
      await click(p, 'Dashboards');
      await click(p, 'Customer care');
      await p.getByLabel(/Reply or explain/).fill('Checked the ticket');
      await click(p, 'Approve refund');
      await expect(p.getByText(/Refund processing/)).toBeVisible();
      await p.reload();
      await expect(p.getByText(/Refund completed/)).toBeVisible({ timeout: 9500 });
      await fits(p);
      await p.getByText(/View student order/).click();
      await expect(p.getByText('Refunded · ₹5.25')).toBeVisible();
      await expect(p.getByText(/₹88.50 remaining/)).toBeVisible();
      await click(p, 'Dashboards');
      await click(p, 'Merchant dashboard');
      await expect(p.getByText(/5.0 \/ 5 from 1 simulated review/)).toBeVisible();
      await fits(p);
    },
  );
