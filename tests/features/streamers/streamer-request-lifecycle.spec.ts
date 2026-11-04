import { expect, type Page } from '@playwright/test';
import { businessSmokeData } from '../../../src/config/test-data';
import { test } from '../../../src/fixtures/test';
import type { BrandsPage } from '../../../src/pages/BrandsPage';
import type { StreamersPage, WhitelistRecord } from '../../../src/pages/StreamersPage';
import { annotateZephyr } from '../../../src/utils/zephyr';

type BrandContext = { name: string; id: string };
type Account = (typeof businessSmokeData.streamerRequests)[keyof typeof businessSmokeData.streamerRequests];

async function readOrgBrandContexts(page: Page, brandsPage: BrandsPage, streamersPage: StreamersPage,
  account: Account, expected: 'absent' | 'pending', contexts?: BrandContext[]): Promise<BrandContext[]> {
  if (!contexts) {
    const listing = await brandsPage.captureBrandListingAfter('Active', () => brandsPage.goto());
    const live = listing.filter(record => record.status === 'live').map(record => ({ id: record.id, name: record.name }));
    expect(live.length, 'All visible live Brand contexts').toBeGreaterThan(0);
    expect(new Set(live.map(context => context.id)).size).toBe(live.length);
    expect(live.find(context => context.id === businessSmokeData.operatorId)?.name).toBe(businessSmokeData.brandName);
    contexts = live;
  }
  for (const context of contexts) {
    await brandsPage.selectBrandContext(context.name);
    const records = await streamersPage.loadWhitelistRecords(context.id);
    const matches = records.filter(record => record.id === account.uid || record.streamer_name === account.username);
    if (expected === 'absent') expect(matches, `${account.username} in ${context.name}`).toHaveLength(0);
    else expect(matches, `${account.username} in ${context.name}`).toEqual([
      expect.objectContaining({ id: account.uid, streamer_name: account.username,
        whitelist_level: 'org', whitelist_status: 'whitelisting_pending' })
    ]);
    await streamersPage.searchStreamer(account.username);
    if (expected === 'absent') await expect(streamersPage.getStreamerRow(account.username)).toHaveCount(0);
    else await expect(streamersPage.getStreamerRow(account.username)).toHaveCount(1);
  }
  return contexts;
}

for (const scope of ['brand', 'org'] as const) {
  const account = scope === 'brand' ? businessSmokeData.streamerRequests.brandLevel : businessSmokeData.streamerRequests.operatorLevel;
  const id = scope === 'brand' ? 'OP-STREAMER-TC-010' : 'OP-STREAMER-TC-011';
  test(`${id} @regression @mutation @streamers ${scope === 'org' ? '@blocked @unvalidated ' : ''}Create and remove own ${scope === 'brand' ? 'Brand' : 'Operator'} request`,
    async ({ brandsPage, streamersPage, authenticatedPage: page }, testInfo) => {
      test.setTimeout(600_000);
      annotateZephyr(testInfo, id);
      let contexts: BrandContext[] = [];
      if (scope === 'org') contexts = await readOrgBrandContexts(page, brandsPage, streamersPage, account, 'absent');
      await brandsPage.selectBrandContext(businessSmokeData.brandName);
      await brandsPage.expectBrandContextSelected(businessSmokeData.brandName);
      await streamersPage.expectNoExistingWhitelist(businessSmokeData.operatorId, account.username, account.uid);
      await streamersPage.expectManagingBrand(businessSmokeData.brandName);
      const other = scope === 'brand' ? businessSmokeData.streamerRequests.operatorLevel : businessSmokeData.streamerRequests.brandLevel;
      const otherBefore = (await streamersPage.loadWhitelistRecords(businessSmokeData.operatorId))
        .filter(record => record.id === other.uid).map(record => ({ id: record.id, name: record.streamer_name,
          scope: record.whitelist_level, status: record.whitelist_status }));
      await streamersPage.openAddStreamerForm();
      await streamersPage.enterStreamerProfileLink(account.profileLink);
      await streamersPage.validateUser();
      await streamersPage.expectUserFound();
      await streamersPage.expectResolvedStreamer(account.username, account.uid);
      await streamersPage.selectWhitelistLevel(scope === 'brand' ? 'brand' : 'operator');
      await streamersPage.expectWhitelistStreamerEnabled();
      const postPath = scope === 'brand' ? `/api/v1/operator/${businessSmokeData.operatorId}/streamers/` : '/api/v1/operator-org/streamers/';
      const created = page.waitForResponse(response => response.request().method() === 'POST' &&
        new URL(response.url()).origin === businessSmokeData.apiOrigin && new URL(response.url()).pathname === postPath);
      await streamersPage.submitWhitelistRequest(account.notification);
      const creationResponse = await created;
      expect(creationResponse.ok()).toBe(true);
      const creation = await creationResponse.json() as { success?: boolean; data?: { request_id?: string; whitelist_request_id?: string } };
      const requestId = creation.data?.request_id ?? creation.data?.whitelist_request_id ?? '';
      expect(requestId, 'New request ID from this case response').toMatch(/^[0-9a-f-]{36}$/i);
      console.log(`${id} created`, JSON.stringify({ requestId, uid: account.uid, scope, status: creationResponse.status() }));
      await testInfo.attach('created-streamer-request', { body: JSON.stringify({ requestId, uid: account.uid, scope }), contentType: 'application/json' });
      const level = scope === 'brand' ? 'operator' : 'org';
      await streamersPage.expectPendingWhitelist(businessSmokeData.operatorId, account.username, account.uid, level);
      await page.reload();
      await brandsPage.expectBrandContextSelected(businessSmokeData.brandName);
      await streamersPage.expectPendingWhitelist(businessSmokeData.operatorId, account.username, account.uid, level);
      let relevantOrgContexts: BrandContext[] = [];
      if (scope === 'org') {
        const initialOptionsWait = page.waitForResponse(response => response.request().method() === 'GET' &&
          new URL(response.url()).pathname === `/api/v1/operator/${businessSmokeData.operatorId}/streamers/${account.uid}/delete-options/`);
        const initialDialog = await streamersPage.openDeleteDialog(account.username, 'org');
        const initialOptionsResponse = await initialOptionsWait;
        expect(initialOptionsResponse.ok()).toBe(true);
        const initialOptions = await initialOptionsResponse.json() as { success: boolean; data: {
          streamer_id: string; whitelist_scope: string; operators: { operator_id: number; is_active_campaign: boolean }[] } };
        expect(initialOptions.success).toBe(true);
        expect(initialOptions.data.streamer_id).toBe(account.uid);
        expect(initialOptions.data.whitelist_scope).toBe('org');
        expect(initialOptions.data.operators.length).toBeGreaterThan(0);
        expect(initialOptions.data.operators.every(operator => operator.is_active_campaign === false)).toBe(true);
        relevantOrgContexts = contexts.filter(context => initialOptions.data.operators.some(operator => operator.operator_id === Number(context.id)));
        expect(relevantOrgContexts).toHaveLength(initialOptions.data.operators.length);
        expect(relevantOrgContexts.some(context => context.id === businessSmokeData.operatorId)).toBe(true);
        await initialDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
        await expect(initialDialog).toHaveCount(0);
        await readOrgBrandContexts(page, brandsPage, streamersPage, account, 'pending', relevantOrgContexts);
        await brandsPage.selectBrandContext(businessSmokeData.brandName);
        await streamersPage.loadWhitelistRecords(businessSmokeData.operatorId);
      }
      const fresh = await streamersPage.loadWhitelistRecords(businessSmokeData.operatorId);
      expect(fresh.filter(record => record.id === account.uid || record.streamer_name === account.username)).toEqual([
        expect.objectContaining({ id: account.uid, streamer_name: account.username,
          whitelist_level: level, whitelist_status: 'whitelisting_pending' })
      ]);
      await streamersPage.searchStreamer(account.username);
      let deleteOptions: { operator_id: number; is_active_campaign: boolean }[] = [];
      let optionsWait: Promise<import('@playwright/test').Response> | undefined;
      if (scope === 'org') optionsWait = page.waitForResponse(response => response.request().method() === 'GET' &&
        new URL(response.url()).pathname === `/api/v1/operator/${businessSmokeData.operatorId}/streamers/${account.uid}/delete-options/`);
      const dialog = await streamersPage.openDeleteDialog(account.username, scope);
      if (scope === 'org') {
        const optionsResponse = await optionsWait!;
        expect(optionsResponse.ok()).toBe(true);
        const options = await optionsResponse.json() as { success: boolean; data: { streamer_id: string; whitelist_scope: string;
          operators: { operator_id: number; is_active_campaign: boolean }[] } };
        expect(options.success).toBe(true);
        expect(options.data.streamer_id).toBe(account.uid);
        expect(options.data.whitelist_scope).toBe('org');
        deleteOptions = options.data.operators;
        expect(deleteOptions.every(operator => operator.is_active_campaign === false)).toBe(true);
        expect(deleteOptions.map(operator => operator.operator_id).sort((a, b) => a - b)).toEqual(
          relevantOrgContexts.map(context => Number(context.id)).sort((a, b) => a - b));
        await dialog.getByRole('radio', { name: /Select brands/ }).check();
        await dialog.getByRole('button', { name: 'Select all', exact: true }).click();
        await expect(dialog.getByRole('checkbox')).toHaveCount(deleteOptions.length);
        for (const checkbox of await dialog.getByRole('checkbox').all()) await expect(checkbox).toBeChecked();
      }
      const deletePath = scope === 'brand' ? `/api/v1/operator/${businessSmokeData.operatorId}/streamers/${account.uid}/` :
        `/api/v1/operator-org/streamers/${account.uid}/`;
      const deleted = page.waitForResponse(response => response.request().method() === 'DELETE' &&
        new URL(response.url()).origin === businessSmokeData.apiOrigin && new URL(response.url()).pathname === deletePath);
      await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
      const deleteResponse = await deleted;
      expect(deleteResponse.ok()).toBe(true);
      console.log(`${id} deleted`, JSON.stringify({ requestId, uid: account.uid, scope, status: deleteResponse.status() }));
      await streamersPage.loadWhitelistRecords(businessSmokeData.operatorId, () => page.reload());
      await streamersPage.searchStreamer(account.username);
      await expect(streamersPage.getStreamerRow(account.username)).toHaveCount(0);
      if (scope === 'org') await readOrgBrandContexts(page, brandsPage, streamersPage, account, 'absent', contexts);
      await brandsPage.selectBrandContext(businessSmokeData.brandName);
      const finalRecords: WhitelistRecord[] = await streamersPage.loadWhitelistRecords(businessSmokeData.operatorId);
      expect(finalRecords.filter(record => record.id === account.uid || record.streamer_name === account.username)).toHaveLength(0);
      expect(finalRecords.filter(record => record.id === other.uid).map(record => ({ id: record.id,
        name: record.streamer_name, scope: record.whitelist_level, status: record.whitelist_status }))).toEqual(otherBefore);
      console.log(`${id} final`, JSON.stringify({ requestId, uid: account.uid, status: 'absent' }));
    });
}
