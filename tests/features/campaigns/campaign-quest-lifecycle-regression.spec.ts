import { randomUUID } from 'crypto';
import { campaignTestData, businessSmokeData } from '../../../src/config/test-data';
import { test, expect } from '../../../src/fixtures/test';

const scenarios = [
  { id: 'OP-CAMPAIGN-TC-015', prefix: 'Follow', questType: 'Follow Streamers' },
  { id: 'OP-CAMPAIGN-TC-016', prefix: 'Chats', questType: 'Send chats on stream' },
  { id: 'OP-CAMPAIGN-TC-017', prefix: 'Stickers', questType: 'Send stickers on stream' }
] as const;

test.describe('Additional controlled Quest regression lifecycles', () => {
  test.describe.configure({ retries: 0 });
  for (const scenario of scenarios) {
    test(`${scenario.id} @regression @campaigns @mutation Verify operator admin can publish and deactivate an owned ${scenario.questType} Quest`, async ({ brandsPage, campaignsPage, authenticatedPage: page }, testInfo) => {
      const { approved, scenarios } = campaignTestData;
      const timestamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '.').slice(0, 15);
      const campaignName = `Auto.Campaign.${scenario.prefix}.${timestamp}.${randomUUID().replace(/-/g, '').slice(0, 8)}`;
      const task = { username: approved.streamer.username, rewardName: approved.rewards.general.name,
        rewardValue: approved.rewards.general.value, quantity: scenarios.quantity };
      testInfo.annotations.push({ type: 'zephyr', description: scenario.id });
      await brandsPage.selectBrandContext(approved.brandName);
      await brandsPage.expectBrandContextSelected(approved.brandName);

      // Use the normal UI's read-only eligibility check before publication and after release.
      const checkEligibility = async () => {
        await campaignsPage.expectListingReadyAfter(() => campaignsPage.goto());
        const baseline = await campaignsPage.captureListingState();
        const draftName = `${campaignName}.Eligibility`;
        await campaignsPage.openNewCampaign();
        await campaignsPage.selectCampaignType('LOCO DROPS');
        await campaignsPage.main.getByRole('button', { name: 'Continue', exact: true }).click();
        await campaignsPage.configureDropMechanics({ campaignName: draftName, rewardName: task.rewardName,
          username: task.username, allocation: 1 });
        await campaignsPage.continueDropToConfiguration(task.username);
        await campaignsPage.main.getByRole('button', { name: 'Back', exact: true }).click();
        await campaignsPage.main.getByRole('button', { name: 'Back', exact: true }).click();
        await campaignsPage.expectListingReadyAfter(() => campaignsPage.backToCampaigns());
        await campaignsPage.expectListingUnchanged(baseline);
        await campaignsPage.expectCampaignAbsent(draftName);
      };
      await checkEligibility();
      await campaignsPage.expectCampaignAbsent(campaignName);
      await campaignsPage.openNewCampaign();
      await campaignsPage.selectCampaignType('LOCO REWARDS');
      await campaignsPage.continueFromCampaignType();
      await campaignsPage.fillCampaignName(campaignName);
      await campaignsPage.selectQuestType(scenario.questType);
      await campaignsPage.selectStreamerMode('One Streamer');
      await campaignsPage.selectFollowStreamer(task.username);
      await campaignsPage.selectTaskReward(task.rewardName);
      if (scenario.questType === 'Follow Streamers') {
        await campaignsPage.expectFollowTaskConfigured({ ...task, mode: 'One Streamer' });
      } else {
        await campaignsPage.expectTaskQuantityConstraints(scenario.questType === 'Send chats on stream' ? 'Quantity of chat' : 'Quantity of stickers');
        await campaignsPage.fillTaskQuantity(task.quantity);
        if (scenario.questType === 'Send chats on stream') await campaignsPage.expectChatTaskConfigured(task);
        else await campaignsPage.expectStickerTaskConfigured(task);
      }
      await campaignsPage.continueConfiguredQuestToConfiguration();
      await campaignsPage.expectDefaultCountryAndAge();
      await campaignsPage.expectDefaultTimezone();
      const start = new Date(Math.ceil((Date.now() + scenarios.schedule.publicationLeadHours * 3_600_000) / 60_000) * 60_000);
      const end = new Date(start.getTime() + scenarios.schedule.durationDays * 86_400_000);
      const startValue = start.toISOString().slice(0, 16), endValue = end.toISOString().slice(0, 16);
      await campaignsPage.fillDynamicSchedule(startValue, endValue);
      await campaignsPage.continueToPreview();
      await campaignsPage.expectPreviewSummary({ brand: approved.brandName, campaignName, campaignType: 'quest',
        tasks: '1 task', questType: scenario.questType, rewardName: task.rewardName, rewardValue: task.rewardValue,
        streamers: '1 selected', ageRestrictions: `${scenarios.targeting.country} ${scenarios.targeting.age}`, startValue, endValue });
      if (scenario.questType === 'Follow Streamers') await campaignsPage.expectFollowLivePreview(task);
      else if (scenario.questType === 'Send chats on stream') await campaignsPage.expectChatLivePreview(task);
      else await campaignsPage.expectStickerLivePreview(task);
      await brandsPage.expectBrandContextSelected(approved.brandName);

      const endpoint = `${businessSmokeData.apiOrigin}/api/v1/operator/${businessSmokeData.operatorId}/campaigns/`;
      let submissions = 0;
      let createdId: string | undefined;
      let finalStatus = 'not created';
      let captured: Promise<void> | undefined;
      await page.route(endpoint, async route => {
        if (route.request().method() === 'POST' && ++submissions > 1) return route.abort('blockedbyclient');
        await route.fallback(); // Keep the environment, organization, brand and owned-ID guards.
      });
      page.on('response', response => {
        if (response.url() === endpoint && response.request().method() === 'POST' && response.status() === 201) {
          captured = (async () => {
            const record = (await response.json()).data;
            createdId = record.campaign_id ?? record.id;
            finalStatus = record.status;
          })();
          void captured.catch(() => {});
        }
      });
      const formatTime = (date: Date) => `${String(date.getUTCDate()).padStart(2, '0')}/${String(date.getUTCMonth() + 1).padStart(2, '0')}/${date.getUTCFullYear()}, ${date.toISOString().slice(11, 19)} (${scenarios.targeting.timezone})`;
      try {
        const published = await campaignsPage.publishOwnedQuestOnce(campaignName);
        createdId = published.id;
        finalStatus = published.status;
        expect(submissions).toBe(1);
        const expected = { campaignName, id: published.id, brand: approved.brandName, type: 'Loco Rewards',
          questType: scenario.questType, rewardName: task.rewardName, rewardValue: task.rewardValue,
          username: task.username, quantity: task.quantity, startValue, endValue,
          country: scenarios.targeting.country, age: scenarios.targeting.age, timezone: scenarios.targeting.timezone,
          language: scenarios.targeting.language, taskCount: '1 task', startTime: formatTime(start), endTime: formatTime(end) };
        await campaignsPage.expectSavedStreamerQuest(expected);
        await campaignsPage.expectListingReadyAfter(async () => { await page.reload(); });
        await campaignsPage.expectSavedStreamerQuest(expected);
        await brandsPage.expectBrandContextSelected(approved.brandName);
        await campaignsPage.deactivateOwnedQuestById(campaignName, published.id);
        finalStatus = 'deactivated';
        await page.reload();
        await campaignsPage.expectLoaded();
        await campaignsPage.expectOwnedQuestDeactivated(campaignName, published.id);
        await checkEligibility();
        expect(submissions).toBe(1);
      } finally {
        await captured?.catch(() => {});
        // UI View of the same immutable ID only: never resubmit or automatically clean up on failure.
        if (createdId && finalStatus !== 'deactivated') {
          try {
            await campaignsPage.goto();
            await campaignsPage.expectLoaded();
            const row = campaignsPage.main.getByRole('table').getByRole('row').filter({ has: page.getByText(createdId, { exact: true }) });
            await expect(row).toHaveCount(1);
            await row.getByRole('button').click();
            const detail = page.waitForResponse(r => r.request().method() === 'GET' && new URL(r.url()).pathname.endsWith(`/campaigns/${createdId}/`));
            await page.getByRole('menu').getByRole('menuitem', { name: 'View', exact: true }).click();
            const record = (await (await detail).json()).data;
            finalStatus = record.status;
            console.log('Retained Quest diagnostic:', JSON.stringify({ id: record.id, name: record.name, status: record.status }));
            await campaignsPage.closeCampaignDetails();
          } catch (error) { console.log('Read-only diagnosis:', error instanceof Error ? error.message : 'unavailable'); }
        }
        const result = { campaignName, id: createdId, finalStatus, submissions, startValue, endValue };
        console.log(`${scenario.id} lifecycle result:`, JSON.stringify(result));
        await testInfo.attach('quest-lifecycle-result', { body: JSON.stringify(result), contentType: 'application/json' });
        expect(submissions).toBeLessThanOrEqual(1);
      }
    });
  }
});
