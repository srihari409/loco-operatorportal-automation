import { randomInt, randomUUID } from 'crypto';
import { businessSmokeData } from '../../../src/config/test-data';
import { test, expect } from '../../../src/fixtures/test';
import { annotateZephyr } from '../../../src/utils/zephyr';

type RewardRecord = {
  id: string; operator_id: number; name: string; status: string; type: string;
  value: string; op_type_id: string; total_supply: number; used_supply: number;
};

test.describe('Independent Reward Name and Supply lifecycle', () => {
  test.describe.configure({ retries: 0 });
  test('OP-REWARD-TC-011 @regression @mutation @rewards Verify own Free Spins Name and Total Supply edit and deactivation', async ({ brandsPage, rewardsPage, authenticatedPage: page }, testInfo) => {
    test.setTimeout(180_000);
    annotateZephyr(testInfo, 'OP-REWARD-TC-011');
    const fixture = businessSmokeData.rewardLifecycle;
    const name = `${fixture.prefix}.${new Date().toISOString().replace(/[-:]/g, '').replace('T', '.').slice(0, 15)}.${randomUUID().slice(0, 8)}`;
    const editedName = `${name}.Edited`;
    const supply = fixture.supply;
    const editedSupply = supply + 1;
    const code = `AUTO_FS_${Date.now()}${randomInt(100000, 1000000)}`;
    const data = { rewardName: name, rewardType: 'Free Spins' as const,
      rewardValueEnglish: fixture.originalValue, totalSupply: supply, operatorBackendBonusCode: code };
    const path = `/api/v1/operator/${businessSmokeData.operatorId}/rewards/`;
    const responseFor = (method: string, suffix = '', status?: string) => page.waitForResponse(response => {
      const url = new URL(response.url());
      return response.request().method() === method && url.origin === businessSmokeData.apiOrigin &&
        url.pathname === `${path}${suffix}` && (status === undefined || url.searchParams.get('status') === status);
    }, { timeout: 45_000 });
    const readListing = async (status: 'live,draft' | 'deactivated', action: () => Promise<unknown>) => {
      const wait = responseFor('GET', '', status);
      const [response] = await Promise.all([wait, action()]);
      expect(response.ok(), `${status} listing HTTP status`).toBe(true);
      let body: { success: boolean; data: RewardRecord[] };
      try {
        body = await response.json();
      } catch (error) {
        if (!(error instanceof Error) || !/Network\.getResponseBody.*No resource with given identifier found/.test(error.message)) throw error;
        // A navigation can leave a 200 response without a readable browser body.
        // Repeat only the same authenticated GET; never accept an uncaptured ID.
        const authorization = (await response.request().allHeaders()).authorization;
        expect(authorization, 'Reward listing authorization for read-only fallback').toBeTruthy();
        const retry = await page.context().request.get(response.url(), { headers: { authorization } });
        expect(retry.ok(), `${status} fallback listing HTTP status`).toBe(true);
        body = await retry.json();
      }
      expect(body.success).toBe(true);
      expect(Array.isArray(body.data)).toBe(true);
      return body.data;
    };
    const verifyRecord = (records: RewardRecord[], expectedName: string, expectedSupply: number, status: string) => {
      const matches = records.filter(record => record.id === id || record.name === expectedName);
      expect(matches, `Exact created Reward ${id}`).toHaveLength(1);
      expect(matches[0]).toMatchObject({ id, operator_id: Number(businessSmokeData.operatorId), name: expectedName,
        status, type: 'free-spins', value: fixture.originalValue, op_type_id: code,
        total_supply: expectedSupply, used_supply: 0 });
      return matches[0];
    };
    let id = '';
    console.log('TC-011 planned Reward:', JSON.stringify({ name, editedName, code }));
    await brandsPage.selectBrandContext(businessSmokeData.brandName);
    await rewardsPage.goto();
    await rewardsPage.expectLoaded();
    await rewardsPage.openAddRewardForm();
    await rewardsPage.fillCreateRewardDetails(data);
    const creationWait = responseFor('POST');
    const submission = rewardsPage.submitCreateReward();
    const createdResponse = await creationWait;
    expect(createdResponse.status(), 'Reward creation HTTP status').toBe(201);
    const createdBody = await createdResponse.json() as { success?: boolean; data?: { id?: string; reward_id?: string; name?: string } };
    expect(createdBody.success, 'Reward creation response success').toBe(true);
    id = createdBody.data?.reward_id ?? createdBody.data?.id ?? '';
    expect(id, 'Captured Reward ID from this successful creation response').toMatch(/^[A-Za-z0-9]+$/);
    if (createdBody.data?.name !== undefined) expect(createdBody.data.name).toBe(name);
    console.log('TC-011 creation:', JSON.stringify({ id, name, httpStatus: createdResponse.status() }));
    await testInfo.attach('tc-011-created-reward', { body: JSON.stringify({ id, name, code }), contentType: 'application/json' });
    await submission;

    const initialRecords = await readListing('live,draft', () => page.reload());
    verifyRecord(initialRecords, name, supply, 'live');
    await rewardsPage.expectRewardCreated(name, data);

    // The exact card and immutable fields must match the just-created receipt before the only edit.
    await rewardsPage.openRewardEditForInspection(name);
    const dialog = rewardsPage.editRewardDialog;
    const nameField = dialog.getByPlaceholder('e.g., Welcome 50 Spins', { exact: true });
    const supplyField = dialog.getByPlaceholder('e.g., 5000', { exact: true });
    await expect(nameField).toHaveValue(name);
    await expect(supplyField).toHaveValue(String(supply));
    await expect(dialog.getByPlaceholder('e.g., 50 Free Spins', { exact: true })).toHaveValue(fixture.originalValue);
    await expect(dialog.getByPlaceholder('e.g., NXS_FS_50', { exact: true })).toHaveValue(code);
    await expect(dialog.getByRole('combobox')).toHaveText('Free Spins');
    await expect(dialog.getByRole('combobox')).toBeDisabled();
    await nameField.fill(editedName);
    await supplyField.fill(String(editedSupply));
    await expect(dialog.getByRole('button', { name: 'Update Reward', exact: true })).toBeEnabled();
    const editWait = responseFor('PUT', `${id}/`);
    const [editResponse] = await Promise.all([editWait, dialog.getByRole('button', { name: 'Update Reward', exact: true }).click()]);
    expect(editResponse.ok(), 'Own-ID Reward edit HTTP status').toBe(true);
    console.log('TC-011 edit:', JSON.stringify({ id, editedName, editedSupply, httpStatus: editResponse.status() }));

    const editedRecords = await readListing('live,draft', () => page.reload());
    verifyRecord(editedRecords, editedName, editedSupply, 'live');
    expect(editedRecords.some(record => record.id !== id && record.name === name)).toBe(false);
    await rewardsPage.expectRewardCreated(editedName, { ...data, totalSupply: editedSupply });
    await rewardsPage.expectRewardNotListed(name);

    // Only a live, still-unused own-ID Reward can reach the deactivation action.
    const fresh = verifyRecord(await readListing('live,draft', () => page.reload()), editedName, editedSupply, 'live');
    expect(fresh.used_supply).toBe(0);
    await rewardsPage.expectRewardCreated(editedName, { ...data, totalSupply: editedSupply });
    const card = rewardsPage.main.getByRole('heading', { name: editedName, exact: true, level: 3 })
      .locator('xpath=ancestor::div[.//code][1]');
    await expect(card).toHaveCount(1);
    await card.getByRole('button').click();
    const deactivationWait = responseFor('DELETE', `${id}/`);
    await page.getByRole('menu').getByRole('menuitem', { name: 'Deactivate', exact: true }).click();
    const confirmation = page.getByRole('dialog', { name: 'Deactivate Reward', exact: true });
    await expect.poll(async () => (await confirmation.count()) > 0 || (await card.count()) === 0).toBe(true);
    if (await confirmation.count()) {
      await confirmation.getByRole('button', { name: /^(Deactivate|Confirm|Yes, Deactivate|Deactivate Reward)$/i }).click();
    }
    const deactivationResponse = await deactivationWait;
    expect(deactivationResponse.ok(), 'Own-ID Reward deactivation HTTP status').toBe(true);
    console.log('TC-011 deactivation:', JSON.stringify({ id, httpStatus: deactivationResponse.status() }));

    const deactivatedRecords = await readListing('deactivated', async () => {
      await page.reload();
      await rewardsPage.expectLoaded();
      await rewardsPage.deactivatedFilter.click();
    });
    verifyRecord(deactivatedRecords, editedName, editedSupply, 'deactivated');
    await rewardsPage.expectRewardCreated(editedName, { ...data, totalSupply: editedSupply });
    console.log('TC-011 final:', JSON.stringify({ id, name: editedName, status: 'deactivated' }));
  });
});
