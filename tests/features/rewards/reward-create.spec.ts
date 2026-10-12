import { hasOperatorAdminCredentials } from '../../../src/config/env';
import { test } from '../../../src/fixtures/test';
import { annotateZephyr } from '../../../src/utils/zephyr';

test.describe('Operator Portal Add Reward form', () => {
  test.skip(!hasOperatorAdminCredentials(), 'Set OPERATOR_ADMIN_EMAIL and OPERATOR_ADMIN_PASSWORD in .env to run reward tests.');

  test('OP-REWARD-TC-001 @smoke @rewards Verify if operator admin is able to view Add Reward form without submitting data', async ({ rewardsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-REWARD-TC-001');

    await rewardsPage.goto();
    await rewardsPage.expectLoaded();
    await rewardsPage.openAddRewardForm();
    await rewardsPage.expectAddRewardFormLoaded();
    await rewardsPage.expectDefaultRewardType();
    await rewardsPage.expectRewardTypeOptions();
    await rewardsPage.expectCreateRewardButtonDisabled();
    await rewardsPage.cancelAddRewardForm();
    await rewardsPage.expectLoaded();
  });
});
