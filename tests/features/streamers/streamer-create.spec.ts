import { hasOperatorAdminCredentials } from '../../../src/config/env';
import { test } from '../../../src/fixtures/test';
import { annotateZephyr } from '../../../src/utils/zephyr';

test.describe('Operator Portal Add streamer form', () => {
  test.skip(!hasOperatorAdminCredentials(), 'Set OPERATOR_ADMIN_EMAIL and OPERATOR_ADMIN_PASSWORD in .env to run streamer tests.');

  test('OP-STREAMER-TC-001 @smoke @streamers Verify if operator admin is able to view Whitelist New Streamer form without submitting data', async ({ streamersPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-STREAMER-TC-001');

    await streamersPage.goto();
    await streamersPage.expectLoaded();
    await streamersPage.openAddStreamerForm();
    await streamersPage.expectAddStreamerFormLoaded();
    await streamersPage.expectValidateUserDisabled();
    await streamersPage.expectProfileLinkEmpty();
    await streamersPage.cancelAddStreamerForm();
    await streamersPage.expectLoaded();
  });

  test('OP-STREAMER-TC-002 @sanity @regression @readonly @streamers Verify if operator admin is able to validate an existing streamer profile', async ({ streamersPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-STREAMER-TC-002');
    const profileLink = 'loco.com/streamers/Grim.Enigma409';

    await streamersPage.goto();
    await streamersPage.expectLoaded();
    await streamersPage.openAddStreamerForm();
    await streamersPage.enterStreamerProfileLink(profileLink);
    await streamersPage.validateUser();
    await streamersPage.expectUserFound();
    await streamersPage.expectResolvedStreamer('Grim.Enigma409', 'C6VJCS0U72');
    await streamersPage.expectDefaultWhitelistLevel();
    await streamersPage.expectWhitelistStreamerEnabled();
    await streamersPage.expectProfileLinkValue(profileLink);
    await streamersPage.cancelAddStreamerForm();
    await streamersPage.expectLoaded();
  });

  test('OP-STREAMER-TC-003 @sanity @regression @readonly @streamers @operator-level Verify pending Operator-level streamer request is visible across brands', async ({ brandsPage, streamersPage, authenticatedPage }, testInfo) => {
    test.setTimeout(120_000);
    annotateZephyr(testInfo, 'OP-STREAMER-TC-003');
    const username = 'Grim.Enigma409';
    const expectedData = {
      status: 'Whitelisting Pending',
      liveViewers: 0,
      activeFeatures: 'No features active'
    };

    for (const brandName of ['Auto.Brand.20261012.230024', 'Azure Orbit Casino', 'Emerald Orbit Casino']) {
      await test.step(`Verify pending streamer in ${brandName} before and after reload`, async () => {
        await brandsPage.selectBrandContext(brandName);
        await brandsPage.expectBrandContextSelected(brandName);
        await streamersPage.goto();
        await streamersPage.expectLoaded();
        await streamersPage.expectManagingBrand(brandName);
        await streamersPage.searchStreamer(username);
        await streamersPage.expectStreamerRow(username, expectedData);

        await authenticatedPage.reload();
        await brandsPage.expectBrandContextSelected(brandName);
        await streamersPage.expectLoaded();
        await streamersPage.expectManagingBrand(brandName);
        await streamersPage.expectStreamerRow(username, expectedData);
        await streamersPage.searchStreamer(username);
        await streamersPage.expectStreamerRow(username, expectedData);
        await streamersPage.clearStreamerSearch();
      });
    }
  });
});
