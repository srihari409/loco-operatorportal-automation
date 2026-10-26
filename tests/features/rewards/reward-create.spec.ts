import { hasOperatorAdminCredentials } from '../../../src/config/env';
import { test, expect } from '../../../src/fixtures/test';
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

  test('OP-REWARD-TC-002 @sanity @regression @readonly @rewards Verify if required field validation is shown for Add Reward form', async ({ rewardsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-REWARD-TC-002');

    await rewardsPage.goto();
    await rewardsPage.expectLoaded();
    await rewardsPage.openAddRewardForm();
    await rewardsPage.blurEmptyRequiredFields();
    await rewardsPage.expectRequiredFieldErrors();
    await rewardsPage.expectCreateRewardButtonDisabled();
    await rewardsPage.cancelAddRewardForm();
    await rewardsPage.expectLoaded();
  });

  test.describe('Free Spins creation', () => {
    // A failed verification must not retry and create another record.
    test.describe.configure({ retries: 0 });

    test('OP-REWARD-TC-003 @sanity @rewards @mutation @business-smoke Verify if operator admin is able to create a Free Spins reward with valid details', async ({ brandsPage, rewardsPage, authenticatedPage }, testInfo) => {
      annotateZephyr(testInfo, 'OP-REWARD-TC-003');
      const now = new Date();
      const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
        .map(value => String(value).padStart(2, '0')).join('');
      const time = [now.getHours(), now.getMinutes(), now.getSeconds()]
        .map(value => String(value).padStart(2, '0')).join('');
      const rewardName = `Auto.Reward.${date}.${time}`;
      const brandName = 'Auto.Brand.20261012.230024';
      const data = {
        rewardName,
        rewardValueEnglish: '10 Free Spins',
        rewardType: 'Free Spins' as const,
        totalSupply: 100,
        operatorBackendBonusCode: `AUTO_FS_${date}${time}`
      };
      console.log(`Creating reward: ${rewardName}`);

      await brandsPage.selectBrandContext(brandName);
      await brandsPage.expectBrandContextSelected(brandName);
      await rewardsPage.goto();
      await rewardsPage.expectLoaded();
      await brandsPage.expectBrandContextSelected(brandName);
      await rewardsPage.openAddRewardForm();
      await expect(rewardsPage.addRewardDialog.getByText(`Brand: ${brandName}`, { exact: true })).toBeVisible();
      await rewardsPage.fillCreateRewardDetails(data);
      await rewardsPage.expectCreateRewardButtonEnabled();
      await rewardsPage.submitCreateReward();
      await rewardsPage.activeFilter.click();
      await rewardsPage.expectRewardCreated(rewardName, data);
      console.log('Success notification: Reward created successfully');
      await testInfo.attach('reward-created-listing', {
        body: await rewardsPage.main.ariaSnapshot(), contentType: 'text/plain'
      });
      console.log('Post-create notifications:', await authenticatedPage.getByRole('region', { name: 'Notifications alt+T', exact: true }).innerText());
      await authenticatedPage.reload();
      await brandsPage.expectBrandContextSelected(brandName);
      await rewardsPage.expectLoaded();
      await rewardsPage.activeFilter.click();
      await rewardsPage.expectRewardCreated(rewardName, data);
    });
  });
});
