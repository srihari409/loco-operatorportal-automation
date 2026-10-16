import { hasOperatorAdminCredentials } from '../../../src/config/env';
import { test } from '../../../src/fixtures/test';
import { annotateZephyr } from '../../../src/utils/zephyr';

test.describe('Operator Portal Campaign creation', () => {
  test.skip(!hasOperatorAdminCredentials(), 'Set OPERATOR_ADMIN_EMAIL and OPERATOR_ADMIN_PASSWORD in .env to run campaign tests.');

  test('OP-CAMPAIGN-TC-001 @smoke @campaigns Verify campaign types and prerequisites without creating a campaign', async ({ brandsPage, campaignsPage }, testInfo) => {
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

    for (const type of ['LOCO REWARDS', 'LOCO DROPS'] as const) {
      await campaignsPage.selectCampaignType(type);
      await campaignsPage.expectPrerequisiteMessage('Need to add streamers and rewards for the campaign');
      await campaignsPage.expectPrerequisiteActions(['Add Streamers', 'Add Rewards']);
      await campaignsPage.expectContinueDisabled();
    }

    await campaignsPage.selectCampaignType('LOCO BATTLES');
    await campaignsPage.expectPrerequisiteMessage('Need to add streamers for the campaign');
    await campaignsPage.expectPrerequisiteActions(['Add Streamers']);
    await campaignsPage.expectContinueDisabled();
    await campaignsPage.backToCampaigns();
    await campaignsPage.expectLoaded();
    await campaignsPage.expectEmptyState();
  });
});
