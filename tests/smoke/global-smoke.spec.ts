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
  test('OP-GLOBAL-TC-002 @smoke @brands Verify Brands listing page loads', async ({ brandsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-GLOBAL-TC-002');
    await brandsPage.goto();
    await brandsPage.expectLoaded();
  });

  test('OP-GLOBAL-TC-003 @smoke @rewards Verify Rewards listing page loads', async ({ rewardsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-GLOBAL-TC-003');
    await rewardsPage.goto();
    await rewardsPage.expectLoaded();
  });

  test('OP-GLOBAL-TC-004 @smoke @streamers Verify Streamers listing page loads', async ({ streamersPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-GLOBAL-TC-004');
    await streamersPage.goto();
    await streamersPage.expectLoaded();
  });

  test('OP-GLOBAL-TC-005 @smoke @campaigns Verify Campaigns listing page loads', async ({ campaignsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-GLOBAL-TC-005');
    await campaignsPage.goto();
    await campaignsPage.expectLoaded();
  });
});
