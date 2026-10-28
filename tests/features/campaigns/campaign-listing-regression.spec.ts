import { campaignTestData, businessSmokeData } from '../../../src/config/test-data';
import { test as base, expect } from '../../../src/fixtures/test';
import { annotateZephyr } from '../../../src/utils/zephyr';
import type { Page } from '@playwright/test';

const test = base.extend<{ listingReadOnly: void; selectedCampaignBrand: void }>({
  listingReadOnly: [async ({ page }, use) => {
    const writes: string[] = [];
    await page.route('**/api/**', async route => {
      const request = route.request();
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method())) {
        writes.push(`${request.method()} ${new URL(request.url()).pathname}`);
        await route.abort('blockedbyclient');
      } else await route.continue();
    });
    try { await use(); } finally {
      expect(writes, 'Campaign listing regression must issue no portal API writes').toEqual([]);
    }
  }, { auto: true }],
  selectedCampaignBrand: [async ({ brandsPage, campaignsPage }, use) => {
    await brandsPage.selectBrandContext(campaignTestData.approved.brandName);
    await brandsPage.expectBrandContextSelected(campaignTestData.approved.brandName);
    await campaignsPage.captureCampaignListingAfter('active', () => campaignsPage.goto());
    await campaignsPage.expectLoaded();
    await use();
  }, { auto: true }]
});

async function chooseType(campaignsPage: import('../../../src/pages/CampaignsPage').CampaignsPage, page: Page,
  type: 'All Types' | 'Loco Rewards' | 'Loco Drops' | 'Loco Battles') {
  const dropdown = campaignsPage.main.getByRole('combobox').last();
  await dropdown.click();
  await page.getByRole('listbox').getByRole('option', { name: type, exact: true }).click();
  await expect(dropdown).toHaveText(type);
}

test.describe('Read-only Campaign listing filters', () => {
  test.describe.configure({ retries: 0 });

  test('OP-CAMPAIGN-TC-022 @regression @campaigns @readonly Verify status lists match exact response rows after reload', async ({ campaignsPage, authenticatedPage: page }, testInfo) => {
    annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-022');
    test.setTimeout(120_000);
    const active = await campaignsPage.captureCampaignListingAfter('active', () => page.reload());
    await campaignsPage.expectCampaignListingRows(active);
    const deactivated = await campaignsPage.captureCampaignListingAfter('deactivated', () => campaignsPage.deactivatedFilter.click());
    await campaignsPage.expectCampaignListingRows(deactivated);
    expect(active.map(record => record.id).filter(id => deactivated.some(record => record.id === id))).toEqual([]);
    const afterReload = await campaignsPage.captureCampaignListingAfter('active', () => page.reload());
    await campaignsPage.expectLoaded();
    await campaignsPage.expectCampaignListingRows(afterReload);
    expect(afterReload.map(record => record.id)).toEqual(active.map(record => record.id));
  });

  test('OP-CAMPAIGN-TC-023 @regression @campaigns @readonly Verify type choices filter exact IDs and genuine empty states', async ({ campaignsPage, authenticatedPage: page }, testInfo) => {
    annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-023');
    test.setTimeout(120_000);
    const active = await campaignsPage.captureCampaignListingAfter('active', () => page.reload());
    await campaignsPage.expectCampaignListingRows(active);
    for (const [choice, apiType] of [['Loco Rewards', 'quest'], ['Loco Drops', 'drop'], ['Loco Battles', 'battle']] as const) {
      await chooseType(campaignsPage, page, choice);
      await campaignsPage.expectCampaignListingRows(active, apiType);
    }
    await chooseType(campaignsPage, page, 'All Types');
    await campaignsPage.expectCampaignListingRows(active);
    const inactive = await campaignsPage.captureCampaignListingAfter('deactivated', () => campaignsPage.deactivatedFilter.click());
    await campaignsPage.expectCampaignListingRows(inactive);
    for (const [choice, apiType] of [['Loco Rewards', 'quest'], ['Loco Drops', 'drop'], ['Loco Battles', 'battle']] as const) {
      await chooseType(campaignsPage, page, choice);
      await campaignsPage.expectCampaignListingRows(inactive, apiType);
    }
    const reloaded = await campaignsPage.captureCampaignListingAfter('active', () => page.reload());
    await campaignsPage.expectLoaded();
    await campaignsPage.expectCampaignListingRows(reloaded);
  });

  test('OP-CAMPAIGN-TC-024 @regression @campaigns @readonly Verify date ranges refresh analytics and reset on reload', async ({ campaignsPage, authenticatedPage: page }, testInfo) => {
    annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-024');
    test.setTimeout(120_000);
    const baseline = await campaignsPage.captureCampaignListingAfter('active', () => page.reload());
    await campaignsPage.expectCampaignListingRows(baseline);
    for (const [label, query] of [['Last 60 days', '60d'], ['Last 90 days', '90d']] as const) {
      let body: { success: boolean; data?: { campaign_metrics?: { total_active_campaigns?: number } } } | undefined;
      const response = page.waitForResponse(async reply => {
        const url = new URL(reply.url());
        if (reply.request().method() !== 'GET' || url.origin !== businessSmokeData.apiOrigin ||
          url.pathname !== `/api/v1/operator/${businessSmokeData.operatorId}/analytics/` ||
          url.searchParams.get('date_range') !== query) return false;
        try { body = await reply.json(); return true; } catch { return false; }
      });
      await campaignsPage.main.getByRole('combobox').first().click();
      const [reply] = await Promise.all([
        response,
        page.getByRole('listbox').getByRole('option', { name: label, exact: true }).click()
      ]);
      expect(reply.ok()).toBe(true);
      expect(body?.success).toBe(true);
      const count = body?.data?.campaign_metrics?.total_active_campaigns;
      expect(Number.isInteger(count)).toBe(true);
      await expect(campaignsPage.main.getByRole('heading', { name: 'Active Campaigns', exact: true, level: 3 })
        .locator('..').locator('..').getByRole('heading', { level: 2 })).toHaveText(String(count));
      await expect(campaignsPage.main.getByRole('combobox').first()).toHaveText(label);
      await campaignsPage.expectCampaignListingRows(baseline);
    }
    const reloaded = await campaignsPage.captureCampaignListingAfter('active', () => page.reload());
    await campaignsPage.expectLoaded();
    await campaignsPage.expectCampaignListingRows(reloaded);
  });
});
