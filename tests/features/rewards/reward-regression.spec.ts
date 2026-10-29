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

test('OP-REWARD-TC-010 @regression @rewards @readonly Verify exact owned Free Spins Edit validation and unsaved discard', async ({ brandsPage, rewardsPage, authenticatedPage: page }, testInfo) => {
  annotateZephyr(testInfo, 'OP-REWARD-TC-010');
  test.setTimeout(120_000);
  const target = { id: 'UkY9zYW6nEAh78oeMQ3vf9BPD1iqEY3p', name: 'Auto.Reward.20261019.183012',
    value: '10 Free Spins', supply: 100, used: 0 };
  const updateRequests: string[] = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.origin === businessSmokeData.apiOrigin && /\/api\/v1\/operator\/100414\/rewards\//.test(url.pathname) &&
      ['PUT', 'PATCH', 'DELETE', 'POST'].includes(request.method())) {
      updateRequests.push(`${request.method()} ${url.pathname}`);
    }
  });
  await brandsPage.selectBrandContext(businessSmokeData.brandName);

  const readBaseline = async (action: () => Promise<unknown>) => {
    let body: { success: boolean; data: Array<{ id: string; name: string; status: string; type: string;
      value: string; total_supply: number; used_supply: number; op_type_id: string; operator_id: number }> } | undefined;
    const wait = page.waitForResponse(async response => {
      const url = new URL(response.url());
      if (response.request().method() !== 'GET' || url.origin !== businessSmokeData.apiOrigin ||
        url.pathname !== `/api/v1/operator/${businessSmokeData.operatorId}/rewards/` ||
        url.searchParams.get('status') !== 'live,draft') return false;
      try { body = await response.json(); return true; } catch { return false; }
    });
    const [response] = await Promise.all([wait, action()]);
    expect(response.ok()).toBe(true);
    expect(body?.success).toBe(true);
    const matches = body!.data.filter(record => record.id === target.id || record.name === target.name);
    expect(matches).toHaveLength(1);
    const record = matches[0];
    expect(record).toMatchObject({ id: target.id, name: target.name, status: 'live', type: 'free-spins', operator_id: Number(businessSmokeData.operatorId),
      total_supply: target.supply, used_supply: target.used, value: target.value });
    await rewardsPage.expectLoaded();
    await rewardsPage.expectRewardCreated(target.name, {
      rewardValueEnglish: target.value, totalSupply: target.supply, operatorBackendBonusCode: record.op_type_id
    });
    return record;
  };

  const baseline = await readBaseline(() => rewardsPage.goto());
  for (const trigger of ['Cancel', 'Close'] as const) {
    await rewardsPage.openRewardEditForInspection(target.name);
    const dialog = rewardsPage.editRewardDialog;
    const name = dialog.getByPlaceholder('e.g., Welcome 50 Spins', { exact: true });
    const value = dialog.getByPlaceholder('e.g., 50 Free Spins', { exact: true });
    const supply = dialog.getByPlaceholder('e.g., 5000', { exact: true });
    const code = dialog.getByPlaceholder('e.g., NXS_FS_50', { exact: true });
    const update = dialog.getByRole('button', { name: 'Update Reward', exact: true });
    await expect(name).toBeEnabled();
    await expect(value).toBeEnabled();
    await expect(supply).toBeEnabled();
    await expect(name).toHaveValue(target.name);
    await expect(value).toHaveValue(target.value);
    await expect(supply).toHaveValue(String(target.supply));
    await expect(code).toBeDisabled();
    await expect(code).toHaveValue(baseline.op_type_id);
    await expect(dialog.getByRole('combobox')).toBeDisabled();
    await expect(dialog.getByRole('combobox')).toHaveText('Free Spins');

    if (trigger === 'Cancel') {
      for (const [input, invalid, message] of [
        [name, '', 'Reward Name is required'], [name, 'AB', 'Reward Name must be 3-80 characters'],
        [value, '', 'English reward value is required'], [value, 'X'.repeat(61), 'Reward value must be 1-60 characters'],
        [supply, '0', 'Total supply must be at least 1'], [supply, '-1', 'Total supply must be at least 1'],
        [supply, '1.5', 'Total supply must be at least 1'],
        [supply, '10000001', 'Total supply cannot exceed 10,000,000']
      ] as const) {
        await input.fill(invalid);
        await input.press('Tab');
        await expect(dialog.getByText(message, { exact: true })).toBeVisible();
        await expect(update).toBeDisabled();
        await input.fill(input === name ? target.name : input === value ? target.value : String(target.supply));
        await input.press('Tab');
        await expect(dialog.getByText(message, { exact: true })).toBeHidden();
      }
    }
    await supply.fill(String(target.supply + 1));
    await supply.press('Tab');
    await expect(update).toBeEnabled();
    await rewardsPage.discardRewardEdit(trigger);
    expect(updateRequests).toEqual([]);
    const after = await readBaseline(() => page.reload());
    expect(after.op_type_id).toBe(baseline.op_type_id);
  }
  expect(updateRequests).toEqual([]);
});
