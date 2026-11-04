import { test, expect } from '../../../src/fixtures/test';
import { businessSmokeData } from '../../../src/config/test-data';

test('OP-STREAMER-TC-012 @inspection @readonly @blocked @streamers Inspect retained pending delete scopes and cancel', async ({ brandsPage, streamersPage, authenticatedPage: page }) => {
  const writes: string[] = [];
  await page.route('**/api/**', async route => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(route.request().method())) {
      writes.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`);
      await route.abort('blockedbyclient');
    } else await route.continue();
  });
  await brandsPage.selectBrandContext(businessSmokeData.brandName);
  const records = await streamersPage.loadWhitelistRecords(businessSmokeData.operatorId);
  for (const [username, uid, scope] of [
    [businessSmokeData.streamerRequests.brandLevel.username, businessSmokeData.streamerRequests.brandLevel.uid, 'operator'],
    [businessSmokeData.streamerRequests.operatorLevel.username, businessSmokeData.streamerRequests.operatorLevel.uid, 'org']
  ] as const) {
    expect(records.filter(record => record.id === uid || record.streamer_name === username)).toEqual([
      expect.objectContaining({ id: uid, streamer_name: username, whitelist_level: scope, whitelist_status: 'whitelisting_pending' })
    ]);
  }
  await streamersPage.searchStreamer(businessSmokeData.streamerRequests.brandLevel.username);
  await streamersPage.cancelDeleteDialog(businessSmokeData.streamerRequests.brandLevel.username, 'brand');
  await streamersPage.clearStreamerSearch();
  await streamersPage.searchStreamer(businessSmokeData.streamerRequests.operatorLevel.username);
  const optionsWait = page.waitForResponse(response => response.request().method() === 'GET' &&
    new URL(response.url()).pathname === `/api/v1/operator/${businessSmokeData.operatorId}/streamers/${businessSmokeData.streamerRequests.operatorLevel.uid}/delete-options/`);
  const dialog = await streamersPage.openDeleteDialog(businessSmokeData.streamerRequests.operatorLevel.username, 'org');
  const optionsResponse = await optionsWait;
  expect(optionsResponse.ok()).toBe(true);
  const options = await optionsResponse.json() as { success: boolean; data: { streamer_id: string; whitelist_scope: string; operators: { operator_id: number; is_active_campaign: boolean }[] } };
  expect(options.success).toBe(true);
  expect(options.data.streamer_id).toBe(businessSmokeData.streamerRequests.operatorLevel.uid);
  expect(options.data.whitelist_scope).toBe('org');
  expect(options.data.operators.some(operator => operator.operator_id === Number(businessSmokeData.operatorId))).toBe(true);
  await dialog.getByRole('radio', { name: /Select brands/ }).check();
  await expect(dialog.getByText(/0\/\d+ selected/)).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Delete', exact: true })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(writes).toEqual([]);
});
