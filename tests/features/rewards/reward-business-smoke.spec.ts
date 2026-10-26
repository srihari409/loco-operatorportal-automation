import { randomInt, randomUUID } from 'crypto';
import { businessSmokeData } from '../../../src/config/test-data';
import { test } from '../../../src/fixtures/test';

test.describe('Owned Reward lifecycle', () => {
  test.describe.configure({ retries: 0 });
  test('OP-REWARD-TC-004 @business-smoke @regression @mutation @rewards Verify an independently created reward can be edited and deactivated', async ({ brandsPage, rewardsPage, authenticatedPage }, testInfo) => {
    const fixture = businessSmokeData.rewardLifecycle;
    const timestamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '.').slice(0, 15);
    const rewardName = `${fixture.prefix}.${timestamp}.${randomUUID().slice(0, 8)}`;
    const data = {
      rewardName, rewardType: 'Free Spins' as const, rewardValueEnglish: fixture.originalValue,
      totalSupply: fixture.supply, operatorBackendBonusCode: `AUTO_FS_${Date.now()}${randomInt(100000, 1000000)}`
    };
    console.log('Owned lifecycle reward:', rewardName);
    await testInfo.attach('owned-reward', { body: JSON.stringify(data), contentType: 'application/json' });
    await brandsPage.selectBrandContext(businessSmokeData.brandName);
    await rewardsPage.goto();
    await rewardsPage.expectLoaded();
    await rewardsPage.createOwnedReward(data);
    await authenticatedPage.reload();
    await rewardsPage.expectLoaded();
    await rewardsPage.expectRewardCreated(rewardName, data);
    await rewardsPage.editOwnedRewardValue(rewardName, fixture.updatedValue);
    await authenticatedPage.reload();
    await rewardsPage.expectLoaded();
    await rewardsPage.expectRewardCreated(rewardName, { ...data, rewardValueEnglish: fixture.updatedValue });
    await rewardsPage.deactivateOwnedReward(rewardName);
    await authenticatedPage.reload();
    await rewardsPage.expectLoaded();
    await rewardsPage.deactivatedFilter.click();
    await rewardsPage.expectRewardCreated(rewardName, { ...data, rewardValueEnglish: fixture.updatedValue });
    console.log('Owned reward retained in Deactivated:', rewardName);
  });
});
