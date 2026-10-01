import { env, hasOperatorAdminCredentials } from '../../src/config/env';
import { test, expect } from '../../src/fixtures/test';
import { annotateZephyr } from '../../src/utils/zephyr';

test.describe('Operator Portal authentication', () => {
  test.skip(!hasOperatorAdminCredentials(), 'Set OPERATOR_ADMIN_EMAIL and OPERATOR_ADMIN_PASSWORD in .env to run auth tests.');

  test('OP-AUTH-TC-001 @smoke @auth Verify if operator is able to login with valid credentials', async ({
    loginPage,
    operatorPortalPage
  }, testInfo) => {
    annotateZephyr(testInfo, 'OP-AUTH-TC-001');

    await loginPage.goto();
    await loginPage.login(env.operatorAdminEmail, env.operatorAdminPassword);

    await operatorPortalPage.expectShellVisible();
    await expect.soft(operatorPortalPage).toBeDefined();
  });
});
