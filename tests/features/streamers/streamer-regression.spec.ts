import { randomUUID } from 'crypto';
import { businessSmokeData } from '../../../src/config/test-data';
import { test as base, expect } from '../../../src/fixtures/test';
import { annotateZephyr } from '../../../src/utils/zephyr';

const test = base.extend<{ readOnlyStreamerGuard: void }>({
  readOnlyStreamerGuard: [async ({ page }, use) => {
    const writes: string[] = [];
    await page.route('**/api/**', async route => {
      const request = route.request();
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method())) {
        writes.push(`${request.method()} ${new URL(request.url()).pathname}`);
        await route.abort('blockedbyclient');
      } else await route.continue();
    });
    try { await use(); } finally {
      expect(writes, 'Read-only Streamer regression must issue no API writes').toEqual([]);
    }
  }, { auto: true }]
});

// Existing TC-002's lookup fixture; protected Supreme/Brazen accounts are listing-only here.
const lookup = { profileLink: 'loco.com/streamers/Grim.Enigma409', username: 'Grim.Enigma409', uid: 'C6VJCS0U72' };

test('OP-STREAMER-TC-006 @regression @streamers @readonly Verify failed profile lookup and exact username UID recovery without whitelisting', async ({ brandsPage, streamersPage }, testInfo) => {
  annotateZephyr(testInfo, 'OP-STREAMER-TC-006');
  await brandsPage.selectBrandContext(businessSmokeData.brandName);
  await streamersPage.loadWhitelistRecords(businessSmokeData.operatorId);
  await streamersPage.openAddStreamerForm();
  await streamersPage.expectEmptyLookupState();
  await streamersPage.enterStreamerProfileLink('invalid-profile');
  await streamersPage.validateUser();
  await streamersPage.expectLookupNotFound();
  const missingLink = `loco.com/streamers/Auto.Absent.${randomUUID().replace(/-/g, '')}`;
  await streamersPage.enterStreamerProfileLink(missingLink);
  await streamersPage.validateUser();
  await streamersPage.expectLookupNotFound();
  await streamersPage.expectProfileLinkValue(missingLink);
  await streamersPage.enterStreamerProfileLink(lookup.profileLink);
  await streamersPage.validateUser();
  await streamersPage.expectUserFound();
  await streamersPage.expectResolvedStreamer(lookup.username, lookup.uid);
  await streamersPage.expectProfileLinkValue(lookup.profileLink);
  await expect(streamersPage.addStreamerDialog.getByText('Streamer not found', { exact: true })).toHaveCount(0);
  await streamersPage.expectDefaultWhitelistLevel();
  await streamersPage.cancelAddStreamerForm();
});

test('OP-STREAMER-TC-007 @regression @streamers @readonly Verify Brand and Operator scope controls reset after unsaved Cancel and Close', async ({ brandsPage, streamersPage }, testInfo) => {
  annotateZephyr(testInfo, 'OP-STREAMER-TC-007');
  await brandsPage.selectBrandContext(businessSmokeData.brandName);
  await streamersPage.loadWhitelistRecords(businessSmokeData.operatorId);
  for (const closeWith of ['Cancel', 'Close'] as const) {
    await streamersPage.openAddStreamerForm();
    await streamersPage.expectEmptyLookupState();
    await streamersPage.enterStreamerProfileLink(lookup.profileLink);
    await streamersPage.validateUser();
    await streamersPage.expectUserFound();
    await streamersPage.expectResolvedStreamer(lookup.username, lookup.uid);
    await streamersPage.expectDefaultWhitelistLevel();
    await streamersPage.selectWhitelistLevel('operator');
    await streamersPage.expectWhitelistStreamerEnabled();
    await streamersPage.expectProfileLinkValue(lookup.profileLink);
    await streamersPage.selectWhitelistLevel('brand');
    await streamersPage.selectWhitelistLevel('operator');
    if (closeWith === 'Cancel') await streamersPage.cancelAddStreamerForm();
    else await streamersPage.closeAddStreamerForm();
  }
  await streamersPage.openAddStreamerForm();
  await streamersPage.expectEmptyLookupState();
  await streamersPage.cancelAddStreamerForm();
});

test('OP-STREAMER-TC-008 @regression @streamers @readonly Verify exact listing search status filters empty state and reload', async ({ brandsPage, streamersPage, authenticatedPage: page }, testInfo) => {
  annotateZephyr(testInfo, 'OP-STREAMER-TC-008');
  const account = businessSmokeData.streamerRequests.operatorLevel;
  const absent = businessSmokeData.streamerRequests.brandLevel;
  await brandsPage.selectBrandContext(businessSmokeData.brandName);
  const records = await streamersPage.loadWhitelistRecords(businessSmokeData.operatorId);
  expect(records.filter(record => record.id === account.uid || record.streamer_name === account.username)).toEqual([
    expect.objectContaining({ id: account.uid, streamer_name: account.username,
      whitelist_status: 'whitelisting_pending', whitelist_level: 'org' })
  ]);
  expect(records.filter(record => record.id === absent.uid || record.streamer_name === absent.username)).toHaveLength(0);
  await streamersPage.expectManagingBrand(businessSmokeData.brandName);
  await streamersPage.expectVisibleStreamerNames(records.map(record => record.streamer_name));
  await streamersPage.expectStatusFilterOptions();
  await streamersPage.selectStatusFilter('Whitelisting Pending');
  await streamersPage.expectVisibleStreamerNames(records.filter(record => record.whitelist_status === 'whitelisting_pending').map(record => record.streamer_name));
  await streamersPage.searchStreamer(account.username);
  await streamersPage.expectVisibleStreamerNames([account.username]);
  await expect(streamersPage.getStreamerRow(account.username).getByRole('cell', { name: 'Whitelisting Pending', exact: true })).toBeVisible();
  await streamersPage.selectStatusFilter('Offline');
  await streamersPage.expectNoStreamersFound();
  await streamersPage.selectStatusFilter('All Status');
  await streamersPage.expectVisibleStreamerNames([account.username]);
  await streamersPage.searchStreamer(`Auto.Absent.${randomUUID()}`);
  await streamersPage.expectNoStreamersFound();
  await streamersPage.clearStreamerSearch();
  await streamersPage.expectVisibleStreamerNames(records.map(record => record.streamer_name));
  const reloaded = await streamersPage.loadWhitelistRecords(businessSmokeData.operatorId, () => page.reload());
  expect(reloaded.filter(record => record.id === account.uid || record.streamer_name === account.username)).toEqual([
    expect.objectContaining({ id: account.uid, streamer_name: account.username,
      whitelist_status: 'whitelisting_pending', whitelist_level: 'org' })
  ]);
  expect(reloaded.filter(record => record.id === absent.uid || record.streamer_name === absent.username)).toHaveLength(0);
  await brandsPage.expectBrandContextSelected(businessSmokeData.brandName);
  await streamersPage.expectManagingBrand(businessSmokeData.brandName);
  await streamersPage.expectVisibleStreamerNames(reloaded.map(record => record.streamer_name));
  await streamersPage.searchStreamer(account.username);
  await streamersPage.expectVisibleStreamerNames([account.username]);
  await expect(streamersPage.getStreamerRow(account.username).getByRole('cell', { name: 'Whitelisting Pending', exact: true })).toBeVisible();
  await streamersPage.searchStreamer(absent.username);
  await streamersPage.expectNoStreamersFound();
  await streamersPage.clearStreamerSearch();
});

test('OP-STREAMER-TC-009 @regression @streamers @readonly Verify pending org request and absent Brand request after reload', async ({ brandsPage, streamersPage, authenticatedPage: page }, testInfo) => {
  annotateZephyr(testInfo, 'OP-STREAMER-TC-009');
  const pending = businessSmokeData.streamerRequests.operatorLevel;
  const absent = businessSmokeData.streamerRequests.brandLevel;
  const verifyState = async (records: Awaited<ReturnType<typeof streamersPage.loadWhitelistRecords>>) => {
    await streamersPage.expectPendingWhitelist(businessSmokeData.operatorId, pending.username, pending.uid, 'org', records);
    expect(records.filter(record => record.id === absent.uid || record.streamer_name === absent.username)).toHaveLength(0);
    await streamersPage.searchStreamer(absent.username);
    await streamersPage.expectNoStreamersFound();
    await streamersPage.clearStreamerSearch();
  };
  await brandsPage.selectBrandContext(businessSmokeData.brandName);
  const before = await streamersPage.loadWhitelistRecords(businessSmokeData.operatorId);
  await streamersPage.expectManagingBrand(businessSmokeData.brandName);
  await verifyState(before);
  const after = await streamersPage.loadWhitelistRecords(businessSmokeData.operatorId, () => page.reload());
  await brandsPage.expectBrandContextSelected(businessSmokeData.brandName);
  await streamersPage.expectManagingBrand(businessSmokeData.brandName);
  await verifyState(after);
});
