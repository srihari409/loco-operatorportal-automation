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
});
