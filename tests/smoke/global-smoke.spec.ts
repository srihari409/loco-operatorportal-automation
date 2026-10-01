import { hasOperatorAdminCredentials } from '../../src/config/env';
import { test } from '../../src/fixtures/test';
import { annotateZephyr } from '../../src/utils/zephyr';

test.describe('Operator Portal global smoke', () => {
  test.skip(!hasOperatorAdminCredentials(), 'Set OPERATOR_ADMIN_EMAIL and OPERATOR_ADMIN_PASSWORD in .env to run smoke tests.');

  test('OP-GLOBAL-TC-001 @smoke Verify if operator admin is able to access portal shell and core navigation', async ({
    authenticatedPage,
    operatorPortalPage
  }, testInfo) => {
    annotateZephyr(testInfo, 'OP-GLOBAL-TC-001');

    await operatorPortalPage.expectShellVisible();
    await operatorPortalPage.expectAnyCoreNavigationVisible();
    await authenticatedPage.screenshot({ path: testInfo.outputPath('operator-portal-shell.png'), fullPage: true });
  });
});
