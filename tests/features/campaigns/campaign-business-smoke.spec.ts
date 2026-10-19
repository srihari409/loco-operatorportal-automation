import { randomUUID } from 'crypto';
import { campaignTestData, businessSmokeData } from '../../../src/config/test-data';
import { test, expect } from '../../../src/fixtures/test';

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

// Validated owned Drop lifecycle; runtime eligibility is required on every run.
test.describe('Controlled Drop publication', () => {
  test.describe.configure({ retries: 0 });
  test('OP-CAMPAIGN-TC-012 @business-smoke @mutation @campaigns Publish and verify a uniquely named Drop campaign', async ({ brandsPage, campaignsPage, authenticatedPage: page }, testInfo) => {
    const { approved, scenarios } = campaignTestData;
    const timestamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '.').slice(0, 15);
    const campaignName = `Auto.Campaign.Drop.${timestamp}.${randomUUID().replace(/-/g, '').slice(0, 8)}`;
    const data = { campaignName, rewardName: approved.rewards.general.name, username: approved.streamer.username, allocation: 1 };
    console.log('Controlled Drop name:', campaignName);
    await testInfo.attach('drop-name', { body: campaignName, contentType: 'text/plain' });
    await brandsPage.selectBrandContext(approved.brandName);
    await brandsPage.expectBrandContextSelected(approved.brandName);
    await campaignsPage.expectListingReadyAfter(() => campaignsPage.goto());
    await campaignsPage.expectCampaignAbsent(campaignName);
    await campaignsPage.openNewCampaign();
    await campaignsPage.selectCampaignType('LOCO DROPS');
    await campaignsPage.expectContinueEnabled();
    await campaignsPage.main.getByRole('button', { name: 'Continue', exact: true }).click();
    await campaignsPage.configureDropMechanics(data);
    await campaignsPage.continueDropToConfiguration(data.username);
    await campaignsPage.main.getByRole('button', { name: 'Back', exact: true }).click();
    await campaignsPage.expectDropMechanicsRetained(data);
    await campaignsPage.continueDropToConfiguration(data.username);
    await campaignsPage.main.getByRole('button', { name: 'Continue', exact: true }).click();
    const previewName = await campaignsPage.expectDropPreview({
      brand: approved.brandName, rewardName: data.rewardName, rewardValue: approved.rewards.general.value,
      allocation: data.allocation, country: scenarios.targeting.country, age: scenarios.targeting.age
    });
    await testInfo.attach('known-drop-preview-discrepancy', {
      body: JSON.stringify({ enteredName: campaignName, displayedName: previewName }), contentType: 'application/json'
    });
    console.log('Drop Preview display discrepancy:', JSON.stringify({ enteredName: campaignName, displayedName: previewName }));
    await brandsPage.expectBrandContextSelected(approved.brandName);
    const endpoint = `${businessSmokeData.apiOrigin}/api/v1/operator/${businessSmokeData.operatorId}/campaigns/`;
    let submissions = 0;
    let createdId: string | undefined;
    let finalStatus = 'not created';
    await page.route(endpoint, async route => {
      if (route.request().method() === 'POST' && ++submissions > 1) {
        await route.abort('blockedbyclient');
        return;
      }
      await route.fallback(); // Preserve the existing environment/context mutation guard.
    });
    let creationCapture: Promise<void> | undefined;
    page.on('response', response => {
      if (response.url() !== endpoint || response.request().method() !== 'POST' || response.status() !== 201) return;
      creationCapture = (async () => {
        const record = (await response.json()).data;
        createdId = record.campaign_id ?? record.id;
        finalStatus = record.status;
      })().catch(() => { /* Publication helper also captures/logs the owned ID. */ });
    });
    try {
      const created = await campaignsPage.publishDropCampaign(campaignName);
      createdId = created.id;
      finalStatus = created.status;
      await testInfo.attach('created-drop', { body: JSON.stringify(created), contentType: 'application/json' });
      console.log('Created Drop:', JSON.stringify(created));
      expect(submissions, 'Exactly one campaign creation request').toBe(1);
      // Inspect by the returned immutable ID even if the product persisted an incorrect name.
      const row = campaignsPage.main.getByRole('table').getByRole('row').filter({ has: page.getByText(created.id, { exact: true }) });
      await expect(row).toHaveCount(1);
      console.log('Persisted Drop row:', await row.innerText());
      await expect(row.getByText(campaignName, { exact: true }), 'Persisted name must equal Mechanics input').toBeVisible();
      const status = await campaignsPage.expectCampaignRow(campaignName, { type: 'Loco Drops' });
      expect(created.status).toBe('live');
      expect(status.toLowerCase()).toBe('live');
      const verifyDetails = () => campaignsPage.expectSavedDrop({
        id: created.id, campaignName, brand: approved.brandName, rewardName: data.rewardName,
        rewardValue: approved.rewards.general.value, username: data.username, allocation: data.allocation,
        country: scenarios.targeting.country, age: scenarios.targeting.age
      });
      await verifyDetails();
      await campaignsPage.expectListingReadyAfter(async () => { await page.reload(); });
      await expect(row).toHaveCount(1);
      expect((await campaignsPage.expectCampaignRow(campaignName, { type: 'Loco Drops' })).toLowerCase()).toBe('live');
      await verifyDetails();
      await brandsPage.expectBrandContextSelected(approved.brandName);
      await campaignsPage.deactivateOwnedDrop(campaignName, created.id);
      finalStatus = 'deactivated';
      await page.reload();
      await campaignsPage.expectLoaded();
      await campaignsPage.deactivatedFilter.click();
      await campaignsPage.expectOwnedDropDeactivated(campaignName, created.id);
      console.log('Owned Drop deactivated after reload:', JSON.stringify({ campaignName, id: created.id, status: finalStatus }));

      // Release is verified through the same non-publishing runtime eligibility flow.
      await campaignsPage.expectListingReadyAfter(() => campaignsPage.goto());
      const baseline = await campaignsPage.captureListingState();
      const eligibilityDraftName = `${campaignName}.Eligibility`;
      await campaignsPage.openNewCampaign();
      await campaignsPage.selectCampaignType('LOCO DROPS');
      await campaignsPage.main.getByRole('button', { name: 'Continue', exact: true }).click();
      await campaignsPage.configureDropMechanics({ ...data, campaignName: eligibilityDraftName });
      await campaignsPage.continueDropToConfiguration(data.username);
      await campaignsPage.main.getByRole('button', { name: 'Back', exact: true }).click();
      await campaignsPage.main.getByRole('button', { name: 'Back', exact: true }).click();
      await campaignsPage.expectListingReadyAfter(() => campaignsPage.backToCampaigns());
      await campaignsPage.expectListingUnchanged(baseline);
      await campaignsPage.expectCampaignAbsent(eligibilityDraftName);
      expect(submissions).toBe(1);
    } finally {
      // Read-only diagnostic capture must never retry publication or automatically clean up.
      await creationCapture;
      if (createdId) {
        try {
          const response = await page.request.get(`${endpoint}${createdId}/`);
          if (response.ok()) {
            const record = (await response.json()).data;
            finalStatus = record.status;
            expect(record.id).toBe(createdId);
            expect(record.name).toBe(campaignName);
          }
        } catch { /* Preserve the original assertion failure and last verified status. */ }
      }
      const outcome = { campaignName, id: createdId, finalStatus, submissions };
      console.log('Drop lifecycle result:', JSON.stringify(outcome));
      await testInfo.attach('drop-lifecycle-result', { body: JSON.stringify(outcome), contentType: 'application/json' });
      await testInfo.attach('drop-publication-count', { body: String(submissions), contentType: 'text/plain' });
      expect(submissions).toBeLessThanOrEqual(1);
    }
  });
});

test.describe('Blocked Battle publication', () => {
  test.fixme(true, 'Supply an approved real dev Tournament ID, expected Tournament Criteria and Fetch Details results before inspecting publication.');
  test('OP-CAMPAIGN-TC-013 @business-smoke @blocked @mutation @campaigns Publish and verify an approved Battle campaign', async () => {});
});
