import type { Page, TestInfo } from '@playwright/test';
import { businessSmokeData } from '../../../src/config/test-data';
import { test, expect } from '../../../src/fixtures/test';
import type { BrandsPage } from '../../../src/pages/BrandsPage';
import type { StreamersPage } from '../../../src/pages/StreamersPage';
import { annotateZephyr } from '../../../src/utils/zephyr';

type WhitelistFixtures = { brandsPage: BrandsPage; streamersPage: StreamersPage; authenticatedPage: Page };

async function requestApprovedStreamer(fixtures: WhitelistFixtures, info: TestInfo, level: 'brand' | 'operator') {
  const { brandsPage, streamersPage, authenticatedPage: page } = fixtures;
  const account = level === 'brand' ? businessSmokeData.streamerRequests.brandLevel : businessSmokeData.streamerRequests.operatorLevel;
  annotateZephyr(info, level === 'brand' ? 'OP-STREAMER-TC-004' : 'OP-STREAMER-TC-005');
  await brandsPage.selectBrandContext(businessSmokeData.brandName);
  await brandsPage.expectBrandContextSelected(businessSmokeData.brandName);
  await streamersPage.expectNoExistingWhitelist(businessSmokeData.operatorId, account.username, account.uid);
  await streamersPage.expectManagingBrand(businessSmokeData.brandName);
  const other = level === 'brand' ? businessSmokeData.streamerRequests.operatorLevel : businessSmokeData.streamerRequests.brandLevel;
  const protectedBefore = (await streamersPage.loadWhitelistRecords(businessSmokeData.operatorId))
    .filter(r => r.id === other.uid)
    .map(r => ({ id: r.id, status: r.whitelist_status, level: r.whitelist_level }));
  await streamersPage.openAddStreamerForm();
  await streamersPage.enterStreamerProfileLink(account.profileLink);
  await streamersPage.validateUser();
  await streamersPage.expectUserFound();
  await streamersPage.expectResolvedStreamer(account.username, account.uid);
  await streamersPage.expectProfileLinkValue(account.profileLink);
  await streamersPage.selectWhitelistLevel(level);
  await streamersPage.expectWhitelistStreamerEnabled();
  // The modal aria-hides the background; verify the same exact visible banner
  // with includeHidden, as the existing network mutation guard does.
  await expect(page.getByRole('banner', { includeHidden: true }).getByRole('button', {
    name: `${businessSmokeData.brandName} ${businessSmokeData.brandName} Logo Active Brand`, exact: true, includeHidden: true
  })).toBeVisible();

  const path = level === 'brand' ? `/api/v1/operator/${businessSmokeData.operatorId}/streamers/` : '/api/v1/operator-org/streamers/';
  const endpoint = `${businessSmokeData.apiOrigin}${path}`;
  let submissions = 0;
  const violations: string[] = [];
  await page.route('**/api/**', async route => {
    const request = route.request();
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method())) return route.fallback();
    let allowed = false;
    try {
      const body = request.postDataJSON();
      allowed = request.method() === 'POST' && request.url() === endpoint && body.streamer_id === account.uid &&
        (level === 'operator' ? body.scope === 'org' : body.scope === undefined || body.scope === 'operator');
    } catch { /* Fail closed on any unrecognized mutation. */ }
    if (!allowed || ++submissions > 1) {
      violations.push(`${request.method()} ${new URL(request.url()).pathname}`);
      await route.abort('blockedbyclient');
      return;
    }
    await route.fallback(); // Existing dev/org/brand and one-account guards also apply.
  });
  let capture: Promise<void> | undefined;
  const result: { username: string; uid: string; level: string; httpStatus?: number; associationId?: string; requestId?: string; status?: string } = {
    username: account.username, uid: account.uid, level
  };
  page.on('response', response => {
    if (response.url() !== endpoint || response.request().method() !== 'POST') return;
    capture = (async () => {
      result.httpStatus = response.status();
      const body = await response.json();
      const record = body.data ?? {};
      // A streamer UID is not a separate association/request ID. Never mislabel it.
      result.associationId = record.association_id ?? record.operator_streamer_id;
      result.requestId = record.request_id ?? record.whitelist_request_id;
      result.status = record.whitelist_status ?? record.status;
      console.log('Whitelist submission result:', JSON.stringify(result));
      expect(response.ok()).toBe(true);
    })();
    void capture.catch(() => {});
  });
  try {
    await streamersPage.submitWhitelistRequest(account.notification);
    console.log('Whitelist notification:', account.notification);
    await capture;
    expect(submissions).toBe(1);
    await streamersPage.expectPendingWhitelist(businessSmokeData.operatorId, account.username, account.uid, level === 'brand' ? 'operator' : 'org');
    await page.reload();
    await brandsPage.expectBrandContextSelected(businessSmokeData.brandName);
    await streamersPage.expectManagingBrand(businessSmokeData.brandName);
    await streamersPage.expectPendingWhitelist(businessSmokeData.operatorId, account.username, account.uid, level === 'brand' ? 'operator' : 'org');
    // The other scarce account is reserved, never consumed as setup or cleanup.
    const records = await streamersPage.loadWhitelistRecords(businessSmokeData.operatorId);
    expect(records.filter(r => r.id === other.uid)
      .map(r => ({ id: r.id, status: r.whitelist_status, level: r.whitelist_level })),
    `${other.username} association must remain unchanged`).toEqual(protectedBefore);
    result.status = 'whitelisting_pending';
  } finally {
    await capture?.catch(() => {});
    console.log('Retained whitelist request:', JSON.stringify({ ...result, submissions }));
    await info.attach('retained-whitelist-request', { body: JSON.stringify({ ...result, submissions }), contentType: 'application/json' });
    expect(violations).toEqual([]);
    expect(submissions).toBeLessThanOrEqual(1);
  }
}

// These fixed accounts are consumable fixtures: no automatic removal or reset.
test.describe('Controlled Brand-level whitelist', () => {
  test.describe.configure({ retries: 0 });
  test('OP-STREAMER-TC-004 @business-smoke @mutation @streamers Submit and persist an approved Brand-level whitelist request', async ({ brandsPage, streamersPage, authenticatedPage }, info) => {
    await requestApprovedStreamer({ brandsPage, streamersPage, authenticatedPage }, info, 'brand');
  });
});

test.describe('Controlled Operator-level whitelist', () => {
  test.describe.configure({ retries: 0 });
  test('OP-STREAMER-TC-005 @business-smoke @mutation @streamers Submit and persist an approved Operator-level whitelist request', async ({ brandsPage, streamersPage, authenticatedPage }, info) => {
    await requestApprovedStreamer({ brandsPage, streamersPage, authenticatedPage }, info, 'operator');
  });
});
