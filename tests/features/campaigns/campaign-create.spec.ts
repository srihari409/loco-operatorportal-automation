import { hasOperatorAdminCredentials } from '../../../src/config/env';
import { campaignTestData } from '../../../src/config/test-data';
import { test, expect } from '../../../src/fixtures/test';
import type { ExpectedCampaignDetails } from '../../../src/pages/CampaignsPage';
import { annotateZephyr } from '../../../src/utils/zephyr';

test.describe('Operator Portal Campaign creation', () => {
  test.skip(!hasOperatorAdminCredentials(), 'Set OPERATOR_ADMIN_EMAIL and OPERATOR_ADMIN_PASSWORD in .env to run campaign tests.');

  test('OP-CAMPAIGN-TC-001 @smoke @campaigns Verify campaign types are available when prerequisites are satisfied', async ({ brandsPage, campaignsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-001');
    await brandsPage.selectBrandContext(campaignTestData.approved.brandName);
    await brandsPage.expectBrandContextSelected(campaignTestData.approved.brandName);
    await campaignsPage.goto();
    await campaignsPage.expectLoaded();
    await campaignsPage.expectEmptyState();
    await campaignsPage.openNewCampaign();
    await campaignsPage.expectCampaignCreationPageLoaded();
    await campaignsPage.expectPreviewLanguageDefault();
    await campaignsPage.expectCampaignTypeChoices();
    await campaignsPage.expectContinueDisabled();

    for (const type of ['LOCO REWARDS', 'LOCO DROPS', 'LOCO BATTLES'] as const) {
      await campaignsPage.selectCampaignType(type);
      await campaignsPage.expectPrerequisitesSatisfied();
    }
    await campaignsPage.backToCampaigns();
    await campaignsPage.expectLoaded();
    await campaignsPage.expectEmptyState();
  });

  test('OP-CAMPAIGN-TC-003 @sanity @campaigns @rewards Verify LOCO REWARDS Configuration defaults and required schedule fields without creating a campaign', async ({ brandsPage, campaignsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-003');
    const now = new Date();
    const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
      .map(value => String(value).padStart(2, '0')).join('');
    const time = [now.getHours(), now.getMinutes(), now.getSeconds()]
      .map(value => String(value).padStart(2, '0')).join('');
    const campaignName = `${campaignTestData.scenarios.generatedNamePrefixes.configuration}.${date}.${time}`;

    await brandsPage.selectBrandContext(campaignTestData.approved.brandName);
    await campaignsPage.expectListingReadyAfter(() => campaignsPage.goto());
    await campaignsPage.expectLoaded();
    const listingBaseline = await campaignsPage.captureListingState();
    await campaignsPage.openNewCampaign();
    await campaignsPage.selectCampaignType('LOCO REWARDS');
    await campaignsPage.continueFromCampaignType();
    await campaignsPage.configureLinkAccountTask(campaignName, campaignTestData.approved.rewards.linkAccount.name);
    await campaignsPage.expectTaskConfigured();
    await campaignsPage.continueToConfiguration();
    await campaignsPage.expectConfigurationLoaded();
    await campaignsPage.expectDefaultCountryAndAge();
    await campaignsPage.expectScheduleFieldsEmpty();
    await campaignsPage.expectDefaultTimezone();
    await campaignsPage.expectTimezoneOptions();
    await campaignsPage.expectScheduleRequiredMessages();
    await campaignsPage.expectConfigurationContinueDisabled();
    await campaignsPage.expectListingReadyAfter(() => campaignsPage.returnFromConfigurationToListing());
    await campaignsPage.expectCampaignAbsent(campaignName);
    await campaignsPage.expectListingUnchanged(listingBaseline);
  });

  test('OP-CAMPAIGN-TC-002 @sanity @campaigns @rewards Verify LOCO REWARDS Mechanics controls without creating a campaign', async ({ brandsPage, campaignsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-002');
    await brandsPage.selectBrandContext(campaignTestData.approved.brandName);
    await campaignsPage.goto();
    await campaignsPage.expectLoaded();
    const listingBaseline = await campaignsPage.captureListingState();
    await campaignsPage.openNewCampaign();
    await campaignsPage.selectCampaignType('LOCO REWARDS');
    await campaignsPage.expectContinueEnabled();
    await campaignsPage.continueFromCampaignType();
    await campaignsPage.expectRewardsMechanicsLoaded();

    await campaignsPage.selectQuestType('Link Account');
    await campaignsPage.expectRewardAvailable(campaignTestData.approved.rewards.linkAccount.name, {
      value: campaignTestData.approved.rewards.linkAccount.value, bonusCode: campaignTestData.approved.rewards.linkAccount.bonusCode, usage: campaignTestData.approved.rewards.linkAccount.expectedUsage
    });
    await campaignsPage.selectQuestType('Watch X Minutes');
    await campaignsPage.expectDurationOptions();
    await campaignsPage.expectStreamerAvailable(campaignTestData.approved.streamer.username);
    await campaignsPage.selectQuestType('Follow Streamers');
    await campaignsPage.expectStreamerModeOptions();
    await campaignsPage.expectStreamerAvailable(campaignTestData.approved.streamer.username);

    for (const [type, label] of [
      ['Send chats on stream', 'Quantity of chat'],
      ['Send stickers on stream', 'Quantity of stickers']
    ] as const) {
      await campaignsPage.selectQuestType(type);
      await campaignsPage.expectQuantityInput(label);
      await campaignsPage.expectStreamerModeOptions();
      await campaignsPage.expectStreamerAvailable(campaignTestData.approved.streamer.username);
    }

    await campaignsPage.expectMechanicsContinueDisabled();
    const campaignName = `${campaignTestData.scenarios.generatedNamePrefixes.mechanics}.${new Date().toISOString().replace(/[-:]/g, '').replace('T', '.').slice(0, 15)}`;
    await campaignsPage.configureLinkAccountTask(campaignName, campaignTestData.approved.rewards.linkAccount.name);
    await campaignsPage.expectRewardSelected(campaignTestData.approved.rewards.linkAccount.name);
    await campaignsPage.backToCampaignTypeSelection();
    await campaignsPage.backToCampaigns();
    await campaignsPage.expectCampaignAbsent(campaignName);
    await campaignsPage.expectListingUnchanged(listingBaseline);
  });
  test('OP-CAMPAIGN-TC-004 @sanity @campaigns @rewards Verify LOCO REWARDS Preview summary without publishing a campaign', async ({ brandsPage, campaignsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-004');
    const brand = campaignTestData.approved.brandName;
    const rewardName = campaignTestData.approved.rewards.linkAccount.name;
    const timestamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '.').slice(0, 15);
    const campaignName = `${campaignTestData.scenarios.generatedNamePrefixes.preview}.${timestamp}`;

    await brandsPage.selectBrandContext(brand);
    await campaignsPage.goto();
    await campaignsPage.expectLoaded();
    const listingBaseline = await campaignsPage.captureListingState();
    await campaignsPage.openNewCampaign();
    await campaignsPage.selectCampaignType('LOCO REWARDS');
    await campaignsPage.continueFromCampaignType();
    await campaignsPage.configureLinkAccountTask(campaignName, rewardName);
    await campaignsPage.continueToConfiguration();
    await campaignsPage.expectDefaultCountryAndAge();
    await campaignsPage.expectDefaultTimezone();

    // Ceil to a minute so truncating seconds cannot put the start under 65 minutes ahead.
    const start = new Date(Math.ceil((Date.now() + campaignTestData.scenarios.schedule.previewLeadMinutes * 60_000) / 60_000) * 60_000);
    const end = new Date(start.getTime() + campaignTestData.scenarios.schedule.durationDays * 24 * 60 * 60_000);
    const startValue = start.toISOString().slice(0, 16);
    const endValue = end.toISOString().slice(0, 16);
    await campaignsPage.fillDynamicSchedule(startValue, endValue);
    await campaignsPage.expectScheduleValidationCleared();
    await campaignsPage.expectConfigurationContinueEnabled();
    await campaignsPage.continueToPreview();
    await campaignsPage.expectPreviewLoaded();
    await campaignsPage.expectPreviewSummary({
      brand, campaignName, campaignType: 'quest', tasks: '1 task', questType: 'Link Account',
      rewardName, streamers: '0 selected', ageRestrictions: `${campaignTestData.scenarios.targeting.country} ${campaignTestData.scenarios.targeting.age}`,
      startValue, endValue, rewardValue: campaignTestData.approved.rewards.linkAccount.value
    });
    await campaignsPage.expectPublishCampaignEnabled();
    await campaignsPage.discardCampaignDraftFromPreview();
    await campaignsPage.expectListingUnchanged(listingBaseline);
    await campaignsPage.expectCampaignAbsent(campaignName);
  });
  test('OP-CAMPAIGN-TC-006 @regression @campaigns @readonly Verify operator admin can view persisted Link Account campaign details', async ({ brandsPage, campaignsPage, authenticatedPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-006');
    const expected: ExpectedCampaignDetails = campaignTestData.persistedLinkAccount;
    await brandsPage.selectBrandContext(expected.brand);
    await campaignsPage.goto();
    await campaignsPage.expectLoaded();
    const status = await campaignsPage.expectCampaignRow(expected.campaignName, expected);
    await campaignsPage.openCampaignDetails(expected.campaignName);
    await campaignsPage.expectCampaignDetails(expected, status);
    await campaignsPage.closeCampaignDetails();

    await authenticatedPage.reload();
    await brandsPage.expectBrandContextSelected(expected.brand);
    await campaignsPage.expectLoaded();
    const reloadedStatus = await campaignsPage.expectCampaignRow(expected.campaignName, expected);
    await campaignsPage.openCampaignDetails(expected.campaignName);
    await campaignsPage.expectCampaignDetails(expected, reloadedStatus);
    await campaignsPage.closeCampaignDetails();
  });

  test('OP-CAMPAIGN-TC-007 @sanity @campaigns @rewards @readonly Verify operator admin can configure an unsaved Watch X Minutes task', async ({ brandsPage, campaignsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-007');
    const campaignName = campaignTestData.scenarios.draftNames.watch;
    const expected = {
      username: campaignTestData.approved.streamer.username, rewardName: campaignTestData.approved.rewards.general.name,
      minutes: campaignTestData.scenarios.watchMinutes, rewardValue: campaignTestData.approved.rewards.general.value
    };
    await brandsPage.selectBrandContext(campaignTestData.approved.brandName);
    await campaignsPage.goto();
    await campaignsPage.expectLoaded();
    const rowCount = await campaignsPage.captureCampaignDataRowCount();
    await campaignsPage.expectCampaignAbsent(campaignName);
    await campaignsPage.openNewCampaign();
    await campaignsPage.selectCampaignType('LOCO REWARDS');
    await campaignsPage.continueFromCampaignType();
    await campaignsPage.fillCampaignName(campaignName);
    await campaignsPage.selectQuestType('Watch X Minutes');
    await campaignsPage.expectWatchTaskUnconfigured();
    await campaignsPage.expectDurationOptions();
    await campaignsPage.expectWatchLivePreview({ minutes: 15 });
    await campaignsPage.openCustomWatchDuration();
    await campaignsPage.expectCustomWatchDurationConstraints();
    await campaignsPage.fillCustomWatchDuration(0);
    await campaignsPage.expectCustomWatchDurationValidationError();
    await campaignsPage.cancelCustomWatchDuration();
    await campaignsPage.selectWatchDuration(expected.minutes);
    await campaignsPage.selectTaskStreamer(expected.username);
    await campaignsPage.expectTaskStreamerSelected(expected.username);
    await campaignsPage.selectTaskReward(expected.rewardName);
    await campaignsPage.expectWatchTaskConfigured(expected);
    await campaignsPage.expectWatchLivePreview(expected);
    await campaignsPage.backToCampaignTypeSelection();
    await campaignsPage.backToCampaigns();
    await campaignsPage.expectCampaignAbsent(campaignName);
    await campaignsPage.expectCampaignDataRowCount(rowCount);
  });

  test('OP-CAMPAIGN-TC-008 @sanity @campaigns @rewards @readonly Verify operator admin can configure an unsaved Follow Streamers task', async ({ brandsPage, campaignsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-008');
    const campaignName = campaignTestData.scenarios.draftNames.follow;
    const expected = {
      username: campaignTestData.approved.streamer.username, rewardName: campaignTestData.approved.rewards.general.name, rewardValue: campaignTestData.approved.rewards.general.value
    };
    await brandsPage.selectBrandContext(campaignTestData.approved.brandName);
    await campaignsPage.goto();
    await campaignsPage.expectLoaded();
    const rowCount = await campaignsPage.captureCampaignDataRowCount();
    await campaignsPage.expectCampaignAbsent(campaignName);
    await campaignsPage.openNewCampaign();
    await campaignsPage.selectCampaignType('LOCO REWARDS');
    await campaignsPage.continueFromCampaignType();
    await campaignsPage.fillCampaignName(campaignName);
    await campaignsPage.selectQuestType('Follow Streamers');
    await campaignsPage.expectFollowTaskUnconfigured(expected.username, 'One Streamer');
    await campaignsPage.selectFollowStreamer(expected.username);
    await campaignsPage.selectTaskReward(expected.rewardName);
    await campaignsPage.expectFollowTaskConfigured({ ...expected, mode: 'One Streamer' });

    await campaignsPage.selectStreamerMode('Multiple Streamers');
    await campaignsPage.expectFollowStreamerSelected(expected.username, 'Multiple Streamers');
    await campaignsPage.expectMultipleStreamerGuidance();
    await campaignsPage.expectFollowTaskConfigured({ ...expected, mode: 'Multiple Streamers' });
    await campaignsPage.clearFollowStreamer(expected.username);
    await campaignsPage.expectFollowTaskUnconfigured(expected.username, 'Multiple Streamers');
    await campaignsPage.selectFollowStreamer(expected.username);
    await campaignsPage.expectFollowTaskConfigured({ ...expected, mode: 'Multiple Streamers' });
    await campaignsPage.selectStreamerMode('One Streamer');
    await campaignsPage.expectFollowTaskConfigured({ ...expected, mode: 'One Streamer' });

    await campaignsPage.backToCampaignTypeSelection();
    await campaignsPage.backToCampaigns();
    await campaignsPage.expectCampaignAbsent(campaignName);
    await campaignsPage.expectCampaignDataRowCount(rowCount);
  });

  test('OP-CAMPAIGN-TC-009 @sanity @campaigns @rewards @readonly Verify operator admin can configure an unsaved Send chats on stream task', async ({ brandsPage, campaignsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-009');
    const campaignName = campaignTestData.scenarios.draftNames.chats;
    const expected = {
      username: campaignTestData.approved.streamer.username, rewardName: campaignTestData.approved.rewards.general.name,
      rewardValue: campaignTestData.approved.rewards.general.value, quantity: campaignTestData.scenarios.quantity
    };
    await brandsPage.selectBrandContext(campaignTestData.approved.brandName);
    await campaignsPage.goto();
    await campaignsPage.expectLoaded();
    const rowCount = await campaignsPage.captureCampaignDataRowCount();
    await campaignsPage.expectCampaignAbsent(campaignName);
    await campaignsPage.openNewCampaign();
    await campaignsPage.selectCampaignType('LOCO REWARDS');
    await campaignsPage.continueFromCampaignType();
    await campaignsPage.fillCampaignName(campaignName);
    await campaignsPage.selectQuestType('Send chats on stream');
    await campaignsPage.expectTaskQuantityConstraints('Quantity of chat');
    await campaignsPage.expectStreamerMode('One Streamer');
    await expect(campaignsPage.taskPanel.getByText('0 selected', { exact: true })).toBeVisible();
    await campaignsPage.expectChatTaskUnconfigured();
    await campaignsPage.expectChatLivePreview({ quantity: 1, rewardValue: '--' });
    for (const quantity of [0, -1]) {
      await campaignsPage.fillTaskQuantity(quantity);
      await campaignsPage.expectTaskQuantityError();
      await campaignsPage.expectChatTaskUnconfigured();
    }
    await campaignsPage.selectFollowStreamer(expected.username);
    await campaignsPage.selectTaskReward(expected.rewardName);
    await campaignsPage.fillTaskQuantity(1000);
    await campaignsPage.expectChatTaskConfigured({ ...expected, quantity: 1000 });
    await campaignsPage.fillTaskQuantity(1001);
    await campaignsPage.expectTaskQuantityError();
    await campaignsPage.expectChatTaskUnconfigured();
    await campaignsPage.fillTaskQuantity(expected.quantity);
    await campaignsPage.expectChatTaskConfigured(expected);
    await campaignsPage.selectStreamerMode('Multiple Streamers');
    await campaignsPage.expectFollowStreamerSelected(expected.username, 'Multiple Streamers');
    await campaignsPage.expectMultipleStreamerGuidance();
    await expect(campaignsPage.taskPanel.getByText('For multiple streamers, the chat/sticker quantity should match the number of selected streamers.', { exact: true })).toBeVisible();
    await campaignsPage.selectStreamerMode('One Streamer');
    await campaignsPage.expectChatTaskConfigured(expected);
    await campaignsPage.backToCampaignTypeSelection();
    await campaignsPage.backToCampaigns();
    await campaignsPage.expectCampaignAbsent(campaignName);
    await campaignsPage.expectCampaignDataRowCount(rowCount);
  });

  test('OP-CAMPAIGN-TC-010 @sanity @campaigns @rewards @readonly Verify operator admin can configure an unsaved Send stickers on stream task', async ({ brandsPage, campaignsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-010');
    const campaignName = campaignTestData.scenarios.draftNames.stickers;
    const expected = {
      username: campaignTestData.approved.streamer.username, rewardName: campaignTestData.approved.rewards.general.name,
      rewardValue: campaignTestData.approved.rewards.general.value, quantity: campaignTestData.scenarios.quantity
    };
    await brandsPage.selectBrandContext(campaignTestData.approved.brandName);
    await campaignsPage.goto();
    await campaignsPage.expectLoaded();
    const rowCount = await campaignsPage.captureCampaignDataRowCount();
    await campaignsPage.expectCampaignAbsent(campaignName);
    await campaignsPage.openNewCampaign();
    await campaignsPage.selectCampaignType('LOCO REWARDS');
    await campaignsPage.continueFromCampaignType();
    await campaignsPage.fillCampaignName(campaignName);
    await campaignsPage.selectQuestType('Send stickers on stream');
    await campaignsPage.expectTaskQuantityConstraints('Quantity of stickers');
    await campaignsPage.expectStreamerMode('One Streamer');
    await campaignsPage.expectStickerTaskUnconfigured();
    await campaignsPage.expectStickerLivePreview({ quantity: 1, rewardValue: '--' });
    await campaignsPage.selectFollowStreamer(expected.username);
    await campaignsPage.selectTaskReward(expected.rewardName);
    for (const quantity of [0, -1]) {
      await campaignsPage.fillTaskQuantity(quantity);
      await campaignsPage.expectTaskQuantityError();
      await campaignsPage.expectStickerTaskUnconfigured();
    }
    await campaignsPage.fillTaskQuantity(1000);
    await campaignsPage.expectStickerTaskConfigured({ ...expected, quantity: 1000 });
    await campaignsPage.fillTaskQuantity(1001);
    await campaignsPage.expectTaskQuantityError();
    await campaignsPage.expectStickerTaskUnconfigured();
    await campaignsPage.fillTaskQuantity(expected.quantity);
    await campaignsPage.expectStickerTaskConfigured(expected);
    await campaignsPage.selectStreamerMode('Multiple Streamers');
    await campaignsPage.expectFollowStreamerSelected(expected.username, 'Multiple Streamers');
    await campaignsPage.expectMultipleStreamerQuantityMismatch();
    await campaignsPage.selectStreamerMode('One Streamer');
    await campaignsPage.expectStickerTaskConfigured(expected);
    await campaignsPage.backToCampaignTypeSelection();
    await campaignsPage.backToCampaigns();
    await campaignsPage.expectCampaignAbsent(campaignName);
    await campaignsPage.expectCampaignDataRowCount(rowCount);
  });

  test.describe('Scheduled campaign publication', () => {
    test.describe.configure({ retries: 0 });

    test('OP-CAMPAIGN-TC-005 @sanity @campaigns @rewards @mutation Verify operator admin can publish a scheduled LOCO REWARDS Link Account campaign', async ({ brandsPage, campaignsPage }, testInfo) => {
      test.setTimeout(120_000);
      annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-005');
      if (testInfo.config.workers !== 1 || testInfo.project.repeatEach !== 1) {
        throw new Error('TC-005 requires one worker and one execution. Use npm run test:campaign:publish only for an intentional authorized publication.');
      }
      const brand = campaignTestData.approved.brandName;
      const rewardName = campaignTestData.approved.rewards.linkAccount.name;
      const timestamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '.').slice(0, 15);
      const campaignName = `${campaignTestData.scenarios.generatedNamePrefixes.publication}.${timestamp}`;
      console.log('Campaign publication name:', campaignName);
      await brandsPage.selectBrandContext(brand);
      await brandsPage.expectBrandContextSelected(brand);
      await campaignsPage.goto();
      await campaignsPage.expectLoaded();
      await campaignsPage.expectCampaignAbsent(campaignName);
      await campaignsPage.openNewCampaign();
      await campaignsPage.selectCampaignType('LOCO REWARDS');
      await campaignsPage.continueFromCampaignType();
      await campaignsPage.selectQuestType('Link Account');
      await campaignsPage.expectRewardAvailable(rewardName, {
        value: campaignTestData.approved.rewards.linkAccount.value, bonusCode: campaignTestData.approved.rewards.linkAccount.bonusCode, usage: campaignTestData.approved.rewards.linkAccount.expectedUsage
      });
      await campaignsPage.configureLinkAccountTask(campaignName, rewardName);
      await campaignsPage.expectRewardSelected(rewardName);
      await campaignsPage.expectTaskConfigured();
      await campaignsPage.continueToConfiguration();
      await campaignsPage.expectDefaultCountryAndAge();
      await campaignsPage.expectDefaultTimezone();
      const start = new Date(Math.ceil((Date.now() + campaignTestData.scenarios.schedule.publicationLeadHours * 60 * 60_000) / 60_000) * 60_000);
      const end = new Date(start.getTime() + campaignTestData.scenarios.schedule.durationDays * 24 * 60 * 60_000);
      const startValue = start.toISOString().slice(0, 16);
      const endValue = end.toISOString().slice(0, 16);
      console.log('Campaign schedule:', JSON.stringify({ startValue, endValue }));
      await campaignsPage.fillDynamicSchedule(startValue, endValue);
      await campaignsPage.continueToPreview();
      await campaignsPage.expectPreviewSummary({
        brand, campaignName, campaignType: 'quest', tasks: '1 task', questType: 'Link Account',
        rewardName, streamers: '0 selected', ageRestrictions: `${campaignTestData.scenarios.targeting.country} ${campaignTestData.scenarios.targeting.age}`,
        startValue, endValue, rewardValue: campaignTestData.approved.rewards.linkAccount.value
      });
      const result = await campaignsPage.publishCampaign(campaignName);
      await testInfo.attach('campaign-publication-result', {
        body: JSON.stringify({ campaignName, startValue, endValue, ...result }), contentType: 'application/json'
      });
      await campaignsPage.expectPublishedCampaign(campaignName, startValue, endValue);
      await brandsPage.expectBrandContextSelected(brand);
      await campaignsPage.expectPublishedCampaignPersists(campaignName, startValue, endValue);
    });
  });
});
