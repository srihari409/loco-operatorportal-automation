import { hasOperatorAdminCredentials } from '../../../src/config/env';
import { test } from '../../../src/fixtures/test';
import { annotateZephyr } from '../../../src/utils/zephyr';

test.describe('Operator Portal Campaign creation', () => {
  test.skip(!hasOperatorAdminCredentials(), 'Set OPERATOR_ADMIN_EMAIL and OPERATOR_ADMIN_PASSWORD in .env to run campaign tests.');

  test('OP-CAMPAIGN-TC-001 @smoke @campaigns Verify campaign types are available when prerequisites are satisfied', async ({ brandsPage, campaignsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-001');
    await brandsPage.selectBrandContext('Auto.Brand.20261012.230024');
    await brandsPage.expectBrandContextSelected('Auto.Brand.20261012.230024');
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
    const campaignName = `Auto.Campaign.Config.${date}.${time}`;

    await brandsPage.selectBrandContext('Auto.Brand.20261012.230024');
    await campaignsPage.goto();
    await campaignsPage.expectLoaded();
    await campaignsPage.expectEmptyState();
    await campaignsPage.openNewCampaign();
    await campaignsPage.selectCampaignType('LOCO REWARDS');
    await campaignsPage.continueFromCampaignType();
    await campaignsPage.configureLinkAccountTask(campaignName, 'Auto.Reward.20261018.151318');
    await campaignsPage.expectTaskConfigured();
    await campaignsPage.continueToConfiguration();
    await campaignsPage.expectConfigurationLoaded();
    await campaignsPage.expectDefaultCountryAndAge();
    await campaignsPage.expectScheduleFieldsEmpty();
    await campaignsPage.expectDefaultTimezone();
    await campaignsPage.expectTimezoneOptions();
    await campaignsPage.expectScheduleRequiredMessages();
    await campaignsPage.expectConfigurationContinueDisabled();
    await campaignsPage.returnFromConfigurationToListing();
    await campaignsPage.expectCampaignAbsent(campaignName);
    await campaignsPage.expectEmptyState();
  });

  test('OP-CAMPAIGN-TC-002 @sanity @campaigns @rewards Verify LOCO REWARDS Mechanics controls without creating a campaign', async ({ brandsPage, campaignsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-002');
    await brandsPage.selectBrandContext('Auto.Brand.20261012.230024');
    await campaignsPage.goto();
    await campaignsPage.expectLoaded();
    await campaignsPage.expectEmptyState();
    await campaignsPage.openNewCampaign();
    await campaignsPage.selectCampaignType('LOCO REWARDS');
    await campaignsPage.expectContinueEnabled();
    await campaignsPage.continueFromCampaignType();
    await campaignsPage.expectRewardsMechanicsLoaded();

    await campaignsPage.selectQuestType('Link Account');
    await campaignsPage.expectRewardAvailable('Auto.Reward.20261018.151318', {
      value: '10 Free Spins', bonusCode: 'AUTO_FS_20261018151318', usage: '0/100'
    });
    await campaignsPage.selectQuestType('Watch X Minutes');
    await campaignsPage.expectDurationOptions();
    await campaignsPage.expectStreamerAvailable('Big.Scythe943');
    await campaignsPage.selectQuestType('Follow Streamers');
    await campaignsPage.expectStreamerModeOptions();
    await campaignsPage.expectStreamerAvailable('Big.Scythe943');

    for (const [type, label] of [
      ['Send chats on stream', 'Quantity of chat'],
      ['Send stickers on stream', 'Quantity of stickers']
    ] as const) {
      await campaignsPage.selectQuestType(type);
      await campaignsPage.expectQuantityInput(label);
      await campaignsPage.expectStreamerModeOptions();
      await campaignsPage.expectStreamerAvailable('Big.Scythe943');
    }

    await campaignsPage.expectMechanicsContinueDisabled();
    await campaignsPage.backToCampaignTypeSelection();
    await campaignsPage.backToCampaigns();
    await campaignsPage.expectEmptyState();
  });
  test('OP-CAMPAIGN-TC-004 @sanity @campaigns @rewards Verify LOCO REWARDS Preview summary without publishing a campaign', async ({ brandsPage, campaignsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-004');
    const brand = 'Auto.Brand.20261012.230024';
    const rewardName = 'Auto.Reward.20261018.151318';
    const timestamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '.').slice(0, 15);
    const campaignName = `Auto.Campaign.Preview.${timestamp}`;

    await brandsPage.selectBrandContext(brand);
    await campaignsPage.goto();
    await campaignsPage.expectLoaded();
    await campaignsPage.expectEmptyState();
    await campaignsPage.openNewCampaign();
    await campaignsPage.selectCampaignType('LOCO REWARDS');
    await campaignsPage.continueFromCampaignType();
    await campaignsPage.configureLinkAccountTask(campaignName, rewardName);
    await campaignsPage.continueToConfiguration();
    await campaignsPage.expectDefaultCountryAndAge();
    await campaignsPage.expectDefaultTimezone();

    // Ceil to a minute so truncating seconds cannot put the start under 65 minutes ahead.
    const start = new Date(Math.ceil((Date.now() + 65 * 60_000) / 60_000) * 60_000);
    const end = new Date(start.getTime() + 7 * 24 * 60 * 60_000);
    const startValue = start.toISOString().slice(0, 16);
    const endValue = end.toISOString().slice(0, 16);
    await campaignsPage.fillDynamicSchedule(startValue, endValue);
    await campaignsPage.expectScheduleValidationCleared();
    await campaignsPage.expectConfigurationContinueEnabled();
    await campaignsPage.continueToPreview();
    await campaignsPage.expectPreviewLoaded();
    await campaignsPage.expectPreviewSummary({
      brand, campaignName, campaignType: 'quest', tasks: '1 task', questType: 'Link Account',
      rewardName, streamers: '0 selected', ageRestrictions: 'Turkey 18+',
      startValue, endValue, rewardValue: '10 Free Spins'
    });
    await campaignsPage.expectPublishCampaignEnabled();
    await campaignsPage.discardCampaignDraftFromPreview();
    await campaignsPage.expectActiveCampaignsZero();
    await campaignsPage.expectEmptyState();
    await campaignsPage.expectCampaignAbsent(campaignName);
  });
});
