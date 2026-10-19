import { hasOperatorAdminCredentials } from '../../src/config/env';
import { campaignTestData } from '../../src/config/test-data';
import { test, expect } from '../../src/fixtures/test';

test('OP-E2E-TC-001 @smoke @e2e @readonly Verify approved Operator Portal journey without saving a campaign', async ({
  operatorPortalPage, brandsPage, streamersPage, rewardsPage, campaignsPage
}) => {
  test.skip(!hasOperatorAdminCredentials(), 'Set operator admin credentials to run the portal journey.');
  test.setTimeout(120_000);
  const { approved, scenarios } = campaignTestData;
  const campaignName = scenarios.draftNames.portalE2e;
  const expected = {
    username: approved.streamer.username,
    rewardName: approved.rewards.general.name,
    rewardValue: approved.rewards.general.value,
    minutes: scenarios.watchMinutes
  };

  await test.step('Verify Overview and select the approved brand context', async () => {
    await operatorPortalPage.openNavigationItem('Overview');
    await operatorPortalPage.expectOverviewLoaded();
    await brandsPage.selectBrandContext(approved.brandName);
    await brandsPage.expectBrandContextSelected(approved.brandName);
  });

  await test.step('Verify the approved brand on Brands', async () => {
    await operatorPortalPage.openNavigationItem('Brands');
    await brandsPage.expectLoaded();
    await brandsPage.expectBrandVisibleOnListing(approved.brandName);
    await brandsPage.expectBrandContextSelected(approved.brandName);
  });

  await test.step('Verify the approved streamer on Streamers', async () => {
    await operatorPortalPage.openNavigationItem('Streamers');
    await streamersPage.expectLoaded();
    await streamersPage.expectManagingBrand(approved.brandName);
    await streamersPage.searchStreamer(approved.streamer.username);
    const row = streamersPage.getStreamerRow(approved.streamer.username);
    await expect(row).toHaveCount(1);
    await expect(row.getByText(approved.streamer.username, { exact: true })).toBeVisible();
    await brandsPage.expectBrandContextSelected(approved.brandName);
  });

  await test.step('Verify the approved general reward on Rewards', async () => {
    await operatorPortalPage.openNavigationItem('Rewards');
    await rewardsPage.expectLoaded();
    await rewardsPage.activeFilter.click();
    // This existing method only asserts the exact listing heading; it submits nothing.
    await rewardsPage.expectRewardCreated(approved.rewards.general.name);
    await brandsPage.expectBrandContextSelected(approved.brandName);
  });

  await campaignsPage.expectListingReadyAfter(() => operatorPortalPage.openNavigationItem('Campaigns'));
  await brandsPage.expectBrandContextSelected(approved.brandName);
  const baseline = await campaignsPage.captureListingState();
  await campaignsPage.expectCampaignAbsent(campaignName);

  await test.step('Configure and inspect one unsaved Watch task', async () => {
    await campaignsPage.openNewCampaign();
    await campaignsPage.selectCampaignType('LOCO REWARDS');
    await campaignsPage.continueFromCampaignType();
    await campaignsPage.fillCampaignName(campaignName);
    await campaignsPage.selectQuestType('Watch X Minutes');
    await campaignsPage.selectWatchDuration(expected.minutes);
    await campaignsPage.selectTaskStreamer(expected.username);
    await campaignsPage.selectTaskReward(expected.rewardName);
    await campaignsPage.expectWatchTaskConfigured(expected);
    await campaignsPage.expectWatchLivePreview(expected);
  });

  await test.step('Discard the draft and verify the listing is unchanged', async () => {
    await campaignsPage.backToCampaignTypeSelection();
    await campaignsPage.expectListingReadyAfter(() => campaignsPage.backToCampaigns());
    await brandsPage.expectBrandContextSelected(approved.brandName);
    await campaignsPage.expectCampaignAbsent(campaignName);
    await campaignsPage.expectListingUnchanged(baseline);
  });
});
