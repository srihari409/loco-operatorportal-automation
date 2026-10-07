import path from 'path';
import { test as setup } from '@playwright/test';
import { env, hasOperatorAdminCredentials } from '../../src/config/env';
import { LoginPage } from '../../src/pages/LoginPage';
import { OperatorPortalPage } from '../../src/pages/OperatorPortalPage';

const operatorAdminAuthFile = path.join(__dirname, '../../.auth/operator-admin.json');

setup('Authenticate as operator admin', async ({ page }) => {
  setup.skip(!hasOperatorAdminCredentials(), 'Set OPERATOR_ADMIN_EMAIL and OPERATOR_ADMIN_PASSWORD in .env.');

  const loginPage = new LoginPage(page);
  const operatorPortalPage = new OperatorPortalPage(page);

  await loginPage.goto();
  await loginPage.login(env.operatorAdminEmail, env.operatorAdminPassword);
  await operatorPortalPage.expectShellVisible();

  await page.context().storageState({ path: operatorAdminAuthFile });
});