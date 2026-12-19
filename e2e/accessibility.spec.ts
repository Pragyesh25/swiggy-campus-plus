import { test, expect } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
test('axe smoke test across the private app', async ({ page: p }) => {
  test.setTimeout(60000);
  const scan = async (label: string) => {
    const r = await new AxeBuilder({ page: p })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect
      .soft(
        r.violations.map((v) => [v.id, v.nodes.map((x) => x.target)]),
        label,
      )
      .toEqual([]);
  };
  const click = (name: string) => p.getByRole('button', { name, exact: true }).click();
  await p.goto('/');
  await p.getByLabel('College email').waitFor();
  await scan('verification');
  await click('Get demo code');
  await click('Use demo code 246810');
  await click('Verify student');
  await scan('access');
  await click('Explore Campus Local');
  await scan('discovery');
  await click('View Dal Chawal Bowl');
  await scan('menu');
  await click('Add Dal Chawal Bowl');
  await p.getByText('View cart').click();
  await scan('checkout');
  await click('Review & confirm');
  await click('Confirm simulated order');
  await p.getByText('Order confirmed').waitFor();
  await scan('order');
  for (const path of ['merchant', 'ops', 'debug']) {
    await p.goto('/' + path);
    await p.locator('h1').waitFor();
    await p.waitForTimeout(300);
    await scan(path);
  }
});

test('accessible support and rating panels, conversation and resolution', async ({ page: p }) => {
  test.setTimeout(70000);
  await p.setViewportSize({ width: 390, height: 844 });
  const click = (name: string) => p.getByRole('button', { name, exact: true }).click();
  const scan = async () => {
    const r = await new AxeBuilder({ page: p })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect.soft(r.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
  };
  await p.goto('/');
  for (const name of [
    'Get demo code',
    'Use demo code 246810',
    'Verify student',
    'Explore Campus Local',
    'View Veg Roll',
    'Add Veg Roll',
  ])
    await click(name);
  await p.getByText('View cart').click();
  await click('Review & confirm');
  await click('Confirm simulated order');
  await click('Help & refunds');
  await click('Report an issue');
  await p.getByRole('combobox', { name: 'Issue' }).selectOption({ label: 'Delivery help' });
  await p.getByLabel(/What happened/).fill('Where is the delivery point?');
  await scan();
  await click('Submit request');
  await click('Close');
  await click('Dashboards');
  await click('Customer care');
  await scan();
  await p.getByLabel(/Reply or explain/).fill('Hostel H1 main entrance.');
  await click('Send reply');
  await p.getByLabel(/Reply or explain/).fill('See the address on the order.');
  await click('Resolve case');
  await p.getByText(/View student order/).click();
  await p.getByRole('button', { name: /Resolved/ }).click();
  await expect(p.getByText('Hostel H1 main entrance.')).toBeVisible();
  await click('Close');
  await expect(p.getByText('Rate your order')).toBeVisible({ timeout: 20000 });
  await click('Rate your order');
  await scan();
});
