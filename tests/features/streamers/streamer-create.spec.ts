import { hasOperatorAdminCredentials } from '../../../src/config/env';
import { test } from '../../../src/fixtures/test';
import { annotateZephyr } from '../../../src/utils/zephyr';

test.describe('Operator Portal Add streamer form', () => {
  test.skip(!hasOperatorAdminCredentials(), 'Set OPERATOR_ADMIN_EMAIL and OPERATOR_ADMIN_PASSWORD in .env to run streamer tests.');

  test('OP-STREAMER-TC-001 @smoke @streamers Verify if operator admin is able to view Whitelist New Streamer form without submitting data', async ({ streamersPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-STREAMER-TC-001');

    await streamersPage.goto();
    await streamersPage.expectLoaded();
    await streamersPage.openAddStreamerForm();
    await streamersPage.expectAddStreamerFormLoaded();
    await streamersPage.expectValidateUserDisabled();
    await streamersPage.expectProfileLinkEmpty();
    await streamersPage.cancelAddStreamerForm();
    await streamersPage.expectLoaded();
  });
});
