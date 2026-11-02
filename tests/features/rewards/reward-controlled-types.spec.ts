import { randomUUID } from 'crypto';
import { expect } from '@playwright/test';
import { businessSmokeData } from '../../../src/config/test-data';
import { test } from '../../../src/fixtures/test';
import { annotateZephyr } from '../../../src/utils/zephyr';

type RewardRecord = {
  id: string; operator_id: number; name: string; status: string; type: string;
  value: string; op_type_id: string; total_supply: number; used_supply: number;
};

const cases = [
  { id: 'OP-REWARD-TC-012', label: 'BonusCash', type: 'Bonus Cash', slug: 'bonus-cash', code: 'LOCO_BONUS_DROP', value: '100 Bonus Cash' },
  { id: 'OP-REWARD-TC-013', label: 'VirtualCurrency', type: 'Virtual Currency', slug: 'virtual-currency', code: 'LOCO_FOLLOW_STREAMER', value: '100 Virtual Currency' },
  { id: 'OP-REWARD-TC-014', label: 'Voucher', type: 'Voucher', slug: 'voucher', code: 'LOCO_WATCH_STREAMER', value: '100 Voucher' }
] as const;

test.describe('Controlled alternate Reward lifecycles', () => {
  test.describe.configure({ retries: 0 });
  for (const item of cases) {
    test(`${item.id} @controlled @unvalidated @mutation @rewards Create and deactivate own ${item.type} Reward`, async ({ brandsPage, rewardsPage, authenticatedPage: page }, testInfo) => {
      test.setTimeout(180_000);
      annotateZephyr(testInfo, item.id);
      const name = `Auto.Reward.${item.label}.${new Date().toISOString().replace(/[-:]/g, '').replace('T', '.').slice(0, 15)}.${randomUUID().slice(0, 8)}`;
      const data = { rewardName: name, rewardType: item.type, rewardValueEnglish: item.value,
        totalSupply: 100, operatorBackendBonusCode: item.code };
      const path = `/api/v1/operator/${businessSmokeData.operatorId}/rewards/`;
      const waitFor = (method: string, suffix = '', status?: string) => page.waitForResponse(response => {
        const url = new URL(response.url());
        return response.request().method() === method && url.origin === businessSmokeData.apiOrigin &&
          url.pathname === `${path}${suffix}` && (status === undefined || url.searchParams.get('status') === status);
      }, { timeout: 45_000 });
      const readListing = async (status: 'live,draft' | 'deactivated', action: () => Promise<unknown>) => {
        const waiting = waitFor('GET', '', status);
        const [response] = await Promise.all([waiting, action()]);
        expect(response.ok(), `${status} listing HTTP status`).toBe(true);
        let body: { success: boolean; data: RewardRecord[] };
        try {
          body = await response.json();
        } catch (error) {
          if (!(error instanceof Error) || !/Network\.getResponseBody.*No resource with given identifier found/.test(error.message)) throw error;
          const authorization = (await response.request().allHeaders()).authorization;
          expect(authorization, 'Authenticated read-only listing fallback').toBeTruthy();
          const retry = await page.context().request.get(response.url(), { headers: { authorization } });
          expect(retry.ok(), `${status} fallback listing HTTP status`).toBe(true);
          body = await retry.json();
        }
        expect(body.success).toBe(true);
        expect(Array.isArray(body.data)).toBe(true);
        return body.data;
      };
      let id = '';
      const verify = (records: RewardRecord[], expectedStatus: string) => {
        const matches = records.filter(record => record.id === id || record.name === name);
        expect(matches, `Exact owned Reward ${id}`).toHaveLength(1);
        expect(matches[0]).toMatchObject({ id, operator_id: Number(businessSmokeData.operatorId), name,
          status: expectedStatus, type: item.slug, value: item.value, op_type_id: item.code,
          total_supply: 100, used_supply: 0 });
      };
      console.log(`${item.id} planned:`, JSON.stringify({ name, type: item.type, code: item.code }));
      await brandsPage.selectBrandContext(businessSmokeData.brandName);
      await rewardsPage.goto();
      await rewardsPage.expectLoaded();
      await rewardsPage.openAddRewardForm();
      await rewardsPage.fillCreateRewardDetails(data);
      const creation = waitFor('POST');
      void creation.catch(() => {});
      const submission = rewardsPage.submitCreateReward();
      const createdResponse = await creation;
      expect(createdResponse.status()).toBe(201);
      const receipt = await createdResponse.json() as { success?: boolean; data?: { id?: string; reward_id?: string; name?: string } };
      expect(receipt.success).toBe(true);
      id = receipt.data?.reward_id ?? receipt.data?.id ?? '';
      expect(id, 'ID from this creation response').toMatch(/^[A-Za-z0-9]+$/);
      if (receipt.data?.name !== undefined) expect(receipt.data.name).toBe(name);
      console.log(`${item.id} created:`, JSON.stringify({ id, name, status: createdResponse.status() }));
      await testInfo.attach('created-reward', { body: JSON.stringify({ id, name, code: item.code }), contentType: 'application/json' });
      await submission;
      verify(await readListing('live,draft', () => page.reload()), 'live');
      await rewardsPage.expectRewardCreated(name, data);

      const fresh = await readListing('live,draft', () => page.reload());
      verify(fresh, 'live');
      await rewardsPage.expectRewardCreated(name, data);
      const card = rewardsPage.main.getByRole('heading', { name, exact: true, level: 3 })
        .locator('xpath=ancestor::div[.//code][1]');
      await expect(card).toHaveCount(1);
      await card.getByRole('button').click();
      await expect(page.getByRole('menu').getByRole('menuitem', { name: 'Deactivate', exact: true })).toBeVisible();
      const deactivation = waitFor('DELETE', `${id}/`);
      await page.getByRole('menu').getByRole('menuitem', { name: 'Deactivate', exact: true }).click();
      const confirmation = page.getByRole('dialog', { name: 'Deactivate Reward', exact: true });
      await expect.poll(async () => (await confirmation.count()) > 0 || (await card.count()) === 0).toBe(true);
      if (await confirmation.count()) {
        await confirmation.getByRole('button', { name: /^(Deactivate|Confirm|Yes, Deactivate|Deactivate Reward)$/i }).click();
      }
      const deactivatedResponse = await deactivation;
      expect(deactivatedResponse.ok()).toBe(true);
      console.log(`${item.id} deactivation:`, JSON.stringify({ id, status: deactivatedResponse.status() }));
      verify(await readListing('deactivated', async () => {
        await page.reload();
        await rewardsPage.expectLoaded();
        await rewardsPage.deactivatedFilter.click();
      }), 'deactivated');
      await rewardsPage.expectRewardCreated(name, data);
      console.log(`${item.id} final:`, JSON.stringify({ id, name, status: 'deactivated' }));
    });
  }
});
