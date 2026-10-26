import { randomUUID } from 'crypto';
import { businessSmokeData } from '../../../src/config/test-data';
import { test as base, expect } from '../../../src/fixtures/test';
import { annotateZephyr } from '../../../src/utils/zephyr';

type ReadOnlyFixture = { readOnlyRewardGuard: void };
const test = base.extend<ReadOnlyFixture>({
  readOnlyRewardGuard: [async ({ page }, use) => {
    const blockedWrites: string[] = [];
    await page.route('**/api/**', async route => {
      const request = route.request();
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method())) {
        blockedWrites.push(`${request.method()} ${new URL(request.url()).pathname}`);
        await route.abort('blockedbyclient');
      } else await route.continue();
    });
    try { await use(); } finally {
      expect(blockedWrites, 'Non-submitting Reward tests must issue no API writes').toEqual([]);
    }
  }, { auto: true }]
});

const draftData = () => ({
  rewardName: `Auto.Reward.Unsaved.${Date.now()}.${randomUUID().slice(0, 8)}`,
  rewardType: 'Free Spins' as const,
  rewardValueEnglish: '10 Free Spins', totalSupply: 100,
  operatorBackendBonusCode: `AUTO_FS_${Date.now()}`
});

test('OP-REWARD-TC-005 @regression @rewards @readonly Verify Total Supply boundaries without saving a reward', async ({ brandsPage, rewardsPage }, testInfo) => {
  annotateZephyr(testInfo, 'OP-REWARD-TC-005');
  await brandsPage.selectBrandContext(businessSmokeData.brandName);
  await rewardsPage.goto();
  await rewardsPage.expectLoaded();
  await rewardsPage.openAddRewardForm();
  await rewardsPage.fillCreateRewardDetails(draftData());
  for (const supply of ['0', '-1', '1.5']) {
    await rewardsPage.fillRewardField('supply', supply);
    await rewardsPage.expectRewardFieldError('Total supply must be at least 1');
  }
  for (const supply of ['1', '10000000']) {
    await rewardsPage.fillRewardField('supply', supply);
    await rewardsPage.expectRewardFieldErrorCleared('Total supply must be at least 1');
    await rewardsPage.expectCreateRewardButtonEnabled();
  }
  await rewardsPage.fillRewardField('supply', '10000001');
  await rewardsPage.expectRewardFieldError('Total supply cannot exceed 10,000,000');
  await rewardsPage.fillRewardField('supply', '100');
  await rewardsPage.expectRewardFieldErrorCleared('Total supply cannot exceed 10,000,000');
  await rewardsPage.expectCreateRewardButtonEnabled();
  await rewardsPage.discardRewardDraft();
  await rewardsPage.expectLoaded();
});

test('OP-REWARD-TC-006 @regression @rewards @readonly Verify Reward Name and English value length boundaries without saving', async ({ brandsPage, rewardsPage }, testInfo) => {
  annotateZephyr(testInfo, 'OP-REWARD-TC-006');
  const data = draftData();
  await brandsPage.selectBrandContext(businessSmokeData.brandName);
  await rewardsPage.goto();
  await rewardsPage.expectLoaded();
  await rewardsPage.openAddRewardForm();
  await rewardsPage.fillCreateRewardDetails(data);
  await rewardsPage.fillRewardField('name', 'AB');
  await rewardsPage.expectRewardFieldError('Reward Name must be 3-80 characters');
  for (const length of [3, 80]) {
    await rewardsPage.fillRewardField('name', 'A'.repeat(length));
    await rewardsPage.expectRewardFieldErrorCleared('Reward Name must be 3-80 characters');
    await rewardsPage.expectCreateRewardButtonEnabled();
  }
  await rewardsPage.fillRewardField('name', 'A'.repeat(81));
  await rewardsPage.expectRewardFieldError('Reward Name must be 3-80 characters');
  await rewardsPage.fillRewardField('name', data.rewardName);
  await rewardsPage.expectRewardFieldErrorCleared('Reward Name must be 3-80 characters');
  for (const length of [1, 60]) {
    await rewardsPage.fillRewardField('value', 'A'.repeat(length));
    await rewardsPage.expectCreateRewardButtonEnabled();
  }
  await rewardsPage.fillRewardField('value', 'A'.repeat(61));
  await rewardsPage.expectRewardFieldError('Reward value must be 1-60 characters');
  await rewardsPage.fillRewardField('value', data.rewardValueEnglish);
  await rewardsPage.expectRewardFieldErrorCleared('Reward value must be 1-60 characters');
  await rewardsPage.expectCreateRewardButtonEnabled();
  await rewardsPage.discardRewardDraft();
});

test('OP-REWARD-TC-007 @regression @rewards @readonly Verify Cancel and Close discard unsaved Reward details', async ({ brandsPage, rewardsPage, authenticatedPage: page }, testInfo) => {
  annotateZephyr(testInfo, 'OP-REWARD-TC-007');
  const data = draftData();
  await brandsPage.selectBrandContext(businessSmokeData.brandName);
  await rewardsPage.goto();
  await rewardsPage.expectLoaded();
  for (const trigger of ['Cancel', 'Close'] as const) {
    await rewardsPage.openAddRewardForm();
    await rewardsPage.expectEmptyRewardDraft();
    await rewardsPage.fillCreateRewardDetails(data);
    await rewardsPage.expectCreateRewardButtonEnabled();
    await rewardsPage.discardRewardDraft(trigger);
    await page.reload();
    await rewardsPage.expectLoaded();
    await expect(rewardsPage.main.getByRole('heading', { name: data.rewardName, exact: true, level: 3 })).toHaveCount(0);
  }
  await rewardsPage.openAddRewardForm();
  await rewardsPage.expectEmptyRewardDraft();
  await rewardsPage.cancelAddRewardForm();
});

test('OP-REWARD-TC-008 @regression @rewards @readonly Verify Reward Type selection retains unsaved values', async ({ brandsPage, rewardsPage }, testInfo) => {
  annotateZephyr(testInfo, 'OP-REWARD-TC-008');
  const data = draftData();
  await brandsPage.selectBrandContext(businessSmokeData.brandName);
  await rewardsPage.goto();
  await rewardsPage.expectLoaded();
  await rewardsPage.openAddRewardForm();
  await rewardsPage.fillCreateRewardDetails(data);
  for (const type of ['Bonus Cash', 'Virtual Currency', 'Voucher', 'Free Spins'] as const) {
    await rewardsPage.selectRewardType(type);
    await rewardsPage.expectRewardDraftValues(data);
    await rewardsPage.expectCreateRewardButtonEnabled();
  }
  await rewardsPage.discardRewardDraft();
  await rewardsPage.openAddRewardForm();
  await rewardsPage.expectEmptyRewardDraft();
  await rewardsPage.cancelAddRewardForm();
});

test('OP-REWARD-TC-009 @regression @rewards @readonly Verify retained Active and Deactivated rewards remain exclusive after reload', async ({ brandsPage, rewardsPage, authenticatedPage: page }, testInfo) => {
  annotateZephyr(testInfo, 'OP-REWARD-TC-009');
  // Retained execution fixtures documented in docs/business-smoke.md; never recreate or change them here.
  const activeReward = 'Auto.Reward.20261019.183012';
  const deactivatedReward = 'Auto.Reward.Lifecycle.20261019.134619.b278d840';
  await brandsPage.selectBrandContext(businessSmokeData.brandName);
  await rewardsPage.goto();
  await rewardsPage.expectLoaded();
  await rewardsPage.activeFilter.click();
  await rewardsPage.expectRewardCreated(activeReward);
  await rewardsPage.expectRewardNotListed(deactivatedReward);
  await rewardsPage.deactivatedFilter.click();
  await rewardsPage.expectRewardCreated(deactivatedReward);
  await rewardsPage.expectRewardNotListed(activeReward);
  await page.reload();
  await rewardsPage.expectLoaded();
  await rewardsPage.activeFilter.click();
  await rewardsPage.expectRewardCreated(activeReward);
  await rewardsPage.expectRewardNotListed(deactivatedReward);
  await rewardsPage.deactivatedFilter.click();
  await rewardsPage.expectRewardCreated(deactivatedReward);
  await rewardsPage.expectRewardNotListed(activeReward);
  await rewardsPage.activeFilter.click();
  await rewardsPage.expectRewardCreated(activeReward);
});
