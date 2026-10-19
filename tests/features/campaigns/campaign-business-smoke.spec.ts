import { campaignTestData } from '../../../src/config/test-data';
import { test } from '../../../src/fixtures/test';

test.describe('Owned Campaign lifecycle', () => {
  test.describe.configure({ retries: 0 });
  test('OP-CAMPAIGN-TC-011 @business-smoke @mutation @campaigns Verify an independently published Quest campaign can be deactivated', async ({ brandsPage, campaignsPage, authenticatedPage }, testInfo) => {
    const { approved, scenarios } = campaignTestData;
    const timestamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '.').slice(0, 15);
    const campaignName = `${scenarios.generatedNamePrefixes.publication}.${timestamp}`;
    console.log('Owned lifecycle campaign:', campaignName);
    await testInfo.attach('owned-campaign', { body: campaignName, contentType: 'text/plain' });
    await brandsPage.selectBrandContext(approved.brandName);
    await campaignsPage.goto();
    await campaignsPage.expectLoaded();
    await campaignsPage.expectCampaignAbsent(campaignName);
    await campaignsPage.openNewCampaign();
    await campaignsPage.selectCampaignType('LOCO REWARDS');
    await campaignsPage.continueFromCampaignType();
    await campaignsPage.configureLinkAccountTask(campaignName, approved.rewards.linkAccount.name);
    await campaignsPage.continueToConfiguration();
    await campaignsPage.expectDefaultCountryAndAge();
    await campaignsPage.expectDefaultTimezone();
    const start = new Date(Math.ceil((Date.now() + scenarios.schedule.publicationLeadHours * 60 * 60_000) / 60_000) * 60_000);
    const end = new Date(start.getTime() + scenarios.schedule.durationDays * 24 * 60 * 60_000);
    const startValue = start.toISOString().slice(0, 16), endValue = end.toISOString().slice(0, 16);
    await campaignsPage.fillDynamicSchedule(startValue, endValue);
    await campaignsPage.continueToPreview();
    await campaignsPage.expectPreviewSummary({
      brand: approved.brandName, campaignName, campaignType: 'quest', tasks: '1 task', questType: 'Link Account',
      rewardName: approved.rewards.linkAccount.name, rewardValue: approved.rewards.linkAccount.value,
      streamers: '0 selected', ageRestrictions: `${scenarios.targeting.country} ${scenarios.targeting.age}`, startValue, endValue
    });
    await campaignsPage.publishOwnedQuest(campaignName);
    await campaignsPage.expectPublishedCampaign(campaignName, startValue, endValue);
    await campaignsPage.expectPublishedCampaignPersists(campaignName, startValue, endValue);
    await campaignsPage.deactivateOwnedCampaign(campaignName);
    await authenticatedPage.reload();
    await campaignsPage.expectLoaded();
    await campaignsPage.deactivatedFilter.click();
    await campaignsPage.expectCampaignDeactivated(campaignName);
    console.log('Owned campaign retained in Deactivated:', campaignName);
  });
});

// Explicit blocked entries, not passing or implemented publication coverage.
test.describe('Blocked Drop publication', () => {
  test.fixme(true, 'Portal Preview replaces the entered Drop campaign name with New Loco Drop, even after blur. Require a fix/source confirming exact unique-name propagation before publication.');
  test('OP-CAMPAIGN-TC-012 @business-smoke @blocked @mutation @campaigns Publish and verify a uniquely named Drop campaign', async () => {});
});

test.describe('Blocked Battle publication', () => {
  test.fixme(true, 'Supply an approved real dev Tournament ID, expected Tournament Criteria and Fetch Details results before inspecting publication.');
  test('OP-CAMPAIGN-TC-013 @business-smoke @blocked @mutation @campaigns Publish and verify an approved Battle campaign', async () => {});
});
