import path from 'path';
import { expect, test as setup } from '@playwright/test';
import { env, hasOperatorAdminCredentials } from '../../src/config/env';
import { LoginPage } from '../../src/pages/LoginPage';
import { OperatorPortalPage } from '../../src/pages/OperatorPortalPage';

const operatorAdminAuthFile = path.join(__dirname, '../../.auth/operator-admin.json');

setup('Authenticate as operator admin', async ({ page }) => {
  setup.skip(!hasOperatorAdminCredentials(), 'Set OPERATOR_ADMIN_EMAIL and OPERATOR_ADMIN_PASSWORD in .env.');

  const loginPage = new LoginPage(page);
  const operatorPortalPage = new OperatorPortalPage(page);

  await loginPage.goto();

  // One setup-only budget covers login, redirect, and shell readiness.
  const deadline = Date.now() + 30_000;
  const remainingTimeout = () => Math.max(1, deadline - Date.now());
  const [loginResponse] = await Promise.all([
    page.waitForResponse(response =>
      response.request().method() === 'POST' &&
      new URL(response.url()).pathname === '/api/v1/operator/login/',
    { timeout: remainingTimeout() }),
    loginPage.login(env.operatorAdminEmail, env.operatorAdminPassword)
  ]);
  // Reject actual authentication failures rather than treating them as slow navigation.
  expect(loginResponse.status()).toBe(201);
  expect((await loginResponse.json()).success).toBe(true);
  await expect(page).toHaveURL(/\/dashboard(?:\/|$)/, { timeout: remainingTimeout() });
  const navigation = page.getByRole('navigation');
  for (const name of ['Brands', 'Rewards', 'Streamers', 'Campaigns']) {
    await expect(navigation.getByRole('link', { name, exact: true }))
      .toBeVisible({ timeout: remainingTimeout() });
  }
  const main = page.getByRole('main');
  await expect(main).toBeVisible({ timeout: remainingTimeout() });
  await expect(main.getByText('Loading...', { exact: true })).toBeHidden({ timeout: remainingTimeout() });
  await operatorPortalPage.expectShellVisible();

  await page.context().storageState({ path: operatorAdminAuthFile });
});