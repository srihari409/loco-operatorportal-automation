import { randomUUID } from 'crypto';
import { campaignTestData } from '../../../src/config/test-data';
import { test as base, expect } from '../../../src/fixtures/test';
import { annotateZephyr } from '../../../src/utils/zephyr';

const { approved, scenarios } = campaignTestData;
const watch = { username: approved.streamer.username, rewardName: approved.rewards.general.name,
  rewardValue: approved.rewards.general.value, minutes: scenarios.watchMinutes };

const test = base.extend<{ readOnlyCampaignGuard: void; campaignDraft: { name: string } }>({
  readOnlyCampaignGuard: [async ({ page }, use) => {
    const writes: string[] = [];
    await page.route('**/api/**', async route => {
      const request = route.request();
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method())) {
        writes.push(`${request.method()} ${new URL(request.url()).pathname}`);
        await route.abort('blockedbyclient');
      } else await route.continue();
    });
    try { await use(); } finally {
      expect(writes, 'Configuration regression must issue no portal API writes').toEqual([]);
    }
  }, { auto: true }],
  campaignDraft: [async ({ brandsPage, campaignsPage, authenticatedPage: page }, use, testInfo) => {
    testInfo.setTimeout(120_000);
    const name = `Auto.Campaign.ConfigRegression.${Date.now()}.${randomUUID().slice(0, 8)}`;
    await brandsPage.selectBrandContext(approved.brandName);
    await campaignsPage.expectListingReadyAfter(() => campaignsPage.goto());
    const baseline = await campaignsPage.captureListingState();
    await campaignsPage.expectCampaignAbsent(name);
    try {
      await campaignsPage.openNewCampaign();
      await campaignsPage.selectCampaignType('LOCO REWARDS');
      await campaignsPage.continueFromCampaignType();
      await campaignsPage.fillCampaignName(name);
      await use({ name });
    } finally {
      // Failure paths can leave a dirty wizard: dismiss its draft prompt using
      // the observed non-saving Cancel. Never Publish or Save As Draft.
      if (/\/campaigns\/new\//.test(page.url())) {
        await campaignsPage.expectListingReadyAfter(() => campaignsPage.discardUnsavedCampaignFromAnyStep());
      }
      await campaignsPage.expectListingReadyAfter(async () => { await page.reload(); });
      await brandsPage.expectBrandContextSelected(approved.brandName);
      await campaignsPage.expectCampaignAbsent(name);
      await campaignsPage.expectListingUnchanged(baseline);
      await testInfo.attach('discarded-campaign-draft', {
        body: JSON.stringify({ name, discarded: true, reloadedListingUnchanged: true }), contentType: 'application/json'
      });
    }
  }, { timeout: 60_000 }]
});

function schedule() {
  // Whole UTC minutes, comfortably future even for the alternate UTC+03 zone.
  const start = new Date(Math.ceil((Date.now() + 48 * 3_600_000) / 60_000) * 60_000);
  const end = new Date(start.getTime() + scenarios.schedule.durationDays * 86_400_000);
  return { start: start.toISOString().slice(0, 16), end: end.toISOString().slice(0, 16),
    past: new Date(start.getTime() - 72 * 3_600_000).toISOString().slice(0, 16) };
}

test('OP-CAMPAIGN-TC-018 @regression @campaigns @readonly Verify observed schedule constraints and future-date recovery without publishing', async ({ campaignDraft, campaignsPage }, testInfo) => {
  annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-018');
  const dates = schedule();
  await campaignsPage.configureLinkAccountTask(campaignDraft.name, approved.rewards.linkAccount.name);
  await campaignsPage.continueToConfiguration();
  await campaignsPage.fillDynamicSchedule(dates.past, dates.end);
  await campaignsPage.expectPastStartUnconstrained();
  // Past dates currently reach Preview; this records a UI gap, not rejection.
  await campaignsPage.continueToPreview();
  await campaignsPage.expectPreviewScheduleDates(dates.past, dates.end);
  await campaignsPage.backFromPreviewToConfiguration();
  await campaignsPage.fillDynamicSchedule(dates.end, dates.start);
  await campaignsPage.expectEndBeforeStartNativeConstraint(dates.end);
  // Do not use continueToPreview(): it correctly requires native validity.
  // The observed plain Continue button bypasses that constraint in the portal.
  await campaignsPage.main.getByRole('button', { name: 'Continue', exact: true }).click();
  await campaignsPage.expectPreviewLoaded();
  await campaignsPage.expectPreviewScheduleDates(dates.end, dates.start);
  await campaignsPage.backFromPreviewToConfiguration();
  await campaignsPage.fillDynamicSchedule(dates.start, dates.end);
  await campaignsPage.continueToPreview();
  await campaignsPage.expectPreviewScheduleDates(dates.start, dates.end);
  await campaignsPage.discardCampaignDraftFromPreview();
});

test('OP-CAMPAIGN-TC-019 @regression @campaigns @readonly Verify alternate timezone retains wall-clock inputs and exact date-only Preview', async ({ campaignDraft, campaignsPage }, testInfo) => {
  annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-019');
  const dates = schedule();
  const timezone = 'UTC+03:00 - Istanbul, Turkey';
  await campaignsPage.configureLinkAccountTask(campaignDraft.name, approved.rewards.linkAccount.name);
  await campaignsPage.continueToConfiguration();
  await campaignsPage.fillDynamicSchedule(dates.start, dates.end);
  await campaignsPage.selectTimezone(timezone);
  await campaignsPage.expectScheduleValues(dates.start, dates.end);
  await campaignsPage.continueToPreview();
  await campaignsPage.expectPreviewScheduleDates(dates.start, dates.end);
  // Preview exposes calendar dates only. UTC conversion cannot be verified
  // here without publication; do not invent a timestamp or read a write payload.
  await campaignsPage.backFromPreviewToConfiguration();
  await campaignsPage.expectTimezoneSelected(timezone);
  await campaignsPage.expectScheduleValues(dates.start, dates.end);
  await campaignsPage.continueToPreview();
  await campaignsPage.expectPreviewScheduleDates(dates.start, dates.end);
  // Exercise the fixture's top-level Back + non-saving Cancel cleanup path.
});

test('OP-CAMPAIGN-TC-020 @regression @campaigns @readonly Verify valid custom Watch duration survives Configuration and Preview', async ({ campaignDraft, campaignsPage }, testInfo) => {
  annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-020');
  const expected = { ...watch, minutes: 7 };
  const dates = schedule();
  await campaignsPage.selectQuestType('Watch X Minutes');
  await campaignsPage.openCustomWatchDuration();
  await campaignsPage.fillCustomWatchDuration(expected.minutes);
  await campaignsPage.confirmCustomWatchDuration();
  await campaignsPage.selectTaskStreamer(expected.username);
  await campaignsPage.selectTaskReward(expected.rewardName);
  await campaignsPage.expectWatchTaskConfigured(expected);
  await campaignsPage.continueConfiguredQuestToConfiguration();
  await campaignsPage.expectWatchLivePreview(expected);
  // Return to Mechanics to establish retained custom state, not just Preview text.
  await campaignsPage.main.getByRole('button', { name: 'Back', exact: true }).click();
  await campaignsPage.expectWatchTaskConfigured(expected);
  await campaignsPage.continueConfiguredQuestToConfiguration();
  await campaignsPage.fillDynamicSchedule(dates.start, dates.end);
  await campaignsPage.continueToPreview();
  await campaignsPage.expectWatchPreviewDuration(expected.minutes);
  await campaignsPage.expectWatchLivePreview(expected);
  await campaignsPage.discardCampaignDraftFromPreview();
});

test('OP-CAMPAIGN-TC-021 @regression @campaigns @readonly Verify second Quest task configuration removal and remaining-task Preview', async ({ campaignDraft, campaignsPage }, testInfo) => {
  annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-021');
  const dates = schedule();
  await campaignsPage.selectQuestType('Watch X Minutes');
  await campaignsPage.selectWatchDuration(watch.minutes);
  await campaignsPage.selectTaskStreamer(watch.username);
  await campaignsPage.selectTaskReward(watch.rewardName);
  await campaignsPage.expectWatchTaskConfigured(watch);
  await campaignsPage.addSecondTask();
  await campaignsPage.selectQuestType('Follow Streamers');
  await campaignsPage.selectStreamerMode('One Streamer');
  await campaignsPage.selectFollowStreamer(watch.username);
  await campaignsPage.selectTaskReward(watch.rewardName);
  await campaignsPage.expectFollowStreamerSelected(watch.username, 'One Streamer');
  await campaignsPage.expectFollowLivePreview(watch);
  await campaignsPage.expectBothTasksConfigured();
  await campaignsPage.selectTask(1);
  await campaignsPage.expectTaskStreamerSelected(watch.username);
  await campaignsPage.expectWatchLivePreview(watch);
  await campaignsPage.selectTask(2);
  await campaignsPage.removeSecondTask();
  await campaignsPage.expectWatchTaskConfigured(watch);
  await campaignsPage.continueConfiguredQuestToConfiguration();
  await campaignsPage.fillDynamicSchedule(dates.start, dates.end);
  await campaignsPage.continueToPreview();
  await campaignsPage.expectPreviewSummary({ brand: approved.brandName, campaignName: campaignDraft.name,
    campaignType: 'quest', tasks: '1 task', questType: 'Watch X Minutes', rewardName: watch.rewardName,
    rewardValue: watch.rewardValue, streamers: '1 selected', ageRestrictions: `${scenarios.targeting.country} ${scenarios.targeting.age}`,
    startValue: dates.start, endValue: dates.end });
  await campaignsPage.expectWatchPreviewDuration(watch.minutes);
  await campaignsPage.expectWatchLivePreview(watch);
  await campaignsPage.discardCampaignDraftFromPreview();
});

test('OP-CAMPAIGN-TC-025 @regression @campaigns @readonly Verify country removal recovery and retained targeting without publishing', async ({ campaignDraft, campaignsPage }, testInfo) => {
  annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-025');
  const dates = schedule();
  await campaignsPage.configureLinkAccountTask(campaignDraft.name, approved.rewards.linkAccount.name);
  await campaignsPage.continueToConfiguration();
  await campaignsPage.removeTargetCountry(scenarios.targeting.country);
  await campaignsPage.selectTargetCountry(scenarios.targeting.country);
  await campaignsPage.fillDynamicSchedule(dates.start, dates.end);
  await campaignsPage.main.getByRole('button', { name: 'Back', exact: true }).click();
  await campaignsPage.continueToConfiguration();
  await campaignsPage.expectTargetCountryAndAge(scenarios.targeting.country, scenarios.targeting.age);
  await campaignsPage.expectScheduleValues(dates.start, dates.end);
  await campaignsPage.continueToPreview();
  await campaignsPage.expectPreviewAgeRestriction(scenarios.targeting.country, scenarios.targeting.age);
  await campaignsPage.discardCampaignDraftFromPreview();
});

test('OP-CAMPAIGN-TC-026 @regression @campaigns @readonly Verify changed minimum age persists through Back and Preview', async ({ campaignDraft, campaignsPage }, testInfo) => {
  annotateZephyr(testInfo, 'OP-CAMPAIGN-TC-026');
  const dates = schedule();
  await campaignsPage.configureLinkAccountTask(campaignDraft.name, approved.rewards.linkAccount.name);
  await campaignsPage.continueToConfiguration();
  await campaignsPage.selectTargetMinimumAge('21+');
  await campaignsPage.fillDynamicSchedule(dates.start, dates.end);
  await campaignsPage.main.getByRole('button', { name: 'Back', exact: true }).click();
  await campaignsPage.continueToConfiguration();
  await campaignsPage.expectTargetCountryAndAge(scenarios.targeting.country, '21+');
  await campaignsPage.continueToPreview();
  await campaignsPage.expectPreviewAgeRestriction(scenarios.targeting.country, '21+');
  await campaignsPage.backFromPreviewToConfiguration();
  await campaignsPage.selectTargetMinimumAge('22+');
  await campaignsPage.continueToPreview();
  await campaignsPage.expectPreviewAgeRestriction(scenarios.targeting.country, '22+');
  await campaignsPage.discardCampaignDraftFromPreview();
});
