import { test as base, expect } from '../../../src/fixtures/test';
import { businessSmokeData } from '../../../src/config/test-data';
import { OverviewPage, type OverviewBrand } from '../../../src/pages/OverviewPage';
import { CampaignsPage } from '../../../src/pages/CampaignsPage';
import { RewardsPage } from '../../../src/pages/RewardsPage';
import { StreamersPage } from '../../../src/pages/StreamersPage';
import { BrandsPage } from '../../../src/pages/BrandsPage';

const approved: OverviewBrand = { id: '100414', name: businessSmokeData.brandName };
const empty: OverviewBrand = { id: '100428', name: 'Auto.Brand.20261031.114942' };

const test = base.extend<{ overview: OverviewPage }>({
  overview: async ({ page, context }, use, testInfo) => {
    const writes: string[] = [];
    await context.route('**/api/**', async route => {
      const request = route.request();
      if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method())) {
        writes.push(`${request.method()} ${new URL(request.url()).pathname}`);
        await route.abort('blockedbyclient');
      } else await route.continue();
    });
    const overview = new OverviewPage(page);
    let brands: OverviewBrand[] = [];
    let organizationId: string | undefined;
    const listing = page.waitForResponse(async response => {
      const url = new URL(response.url());
      if (response.request().method() !== 'GET' || url.origin !== businessSmokeData.apiOrigin ||
        url.pathname !== '/api/v1/operator/' || url.searchParams.get('status') !== 'draft,live') return false;
      try {
        const body = await response.json();
        expect(response.ok()).toBe(true);
        expect(body.success).toBe(true);
        expect(Array.isArray(body.data)).toBe(true);
        brands = body.data.map((brand: OverviewBrand) => ({ id: brand.id, name: brand.name }));
        return true;
      } catch { return false; }
    });
    const identity = page.waitForResponse(async response => {
      const url = new URL(response.url());
      if (response.request().method() !== 'GET' || url.origin !== businessSmokeData.apiOrigin ||
        !/^\/api\/v1\/operator\/[^/]+\/me\/$/.test(url.pathname) || !response.ok()) return false;
      try { organizationId = (await response.json()).data.operator_organization_id; return true; } catch { return false; }
    });
    await Promise.all([listing, identity, overview.open()]);
    expect(new URL(page.url()).origin).toBe(businessSmokeData.origin);
    expect(organizationId).toBe(businessSmokeData.organizationId);
    const original = await overview.selectedBrand(brands);
    try {
      expect(brands.filter(brand => brand.id === approved.id)).toEqual([expect.objectContaining(approved)]);
      expect(brands.filter(brand => brand.id === empty.id)).toEqual([expect.objectContaining(empty)]);
      await overview.selectBrand(approved);
      // Reload guarantees a fresh 30d request even if this Brand was already selected.
      const metrics = await overview.captureAnalyticsAfter(approved.id, '30d', () => page.reload());
      await overview.expectLoaded();
      await overview.expectBrand(approved);
      await overview.expectRange('30d');
      await overview.expectMetrics(metrics);
      await use(overview);
    } finally {
      try {
        // A failed navigation assertion can leave the test on a destination page.
        await page.keyboard.press('Escape');
        await overview.open();
        await overview.selectBrand(original);
        await overview.captureAnalyticsAfter(original.id, '30d', () => page.reload());
        await overview.expectLoaded();
        await overview.expectBrand(original);
        await overview.expectRange('30d');
        await testInfo.attach('restored-overview-brand', {
          body: JSON.stringify(original), contentType: 'application/json'
        });
        console.log('Overview original Brand restored:', JSON.stringify(original));
      } finally {
        expect(writes, 'Overview must issue no portal API writes, including during restoration').toEqual([]);
      }
    }
  }
});

test.use({ serviceWorkers: 'block' });
test.describe.configure({ retries: 0, timeout: 180_000 });

test('Overview @smoke @overview @readonly loads cards filters Quick Actions and Active Streamers for approved Brand', async ({ overview }) => {
  test.setTimeout(120_000);
  await overview.expectBrand(approved);
  await overview.expectStructure();
});

test('Overview @regression @overview @readonly matches analytics date ranges empty Brand and selection persistence', async ({ overview, page }, testInfo) => {
  test.setTimeout(180_000);
  const observations: unknown[] = [];
  const verify = async (brand: OverviewBrand, range: '30d' | '60d' | '90d', action: () => Promise<unknown>) => {
    const metrics = await overview.captureAnalyticsAfter(brand.id, range, action);
    await overview.expectBrand(brand);
    await overview.expectRange(range);
    await overview.expectMetrics(metrics);
    observations.push({ brand, range, rewards: metrics.reward_metrics, streamers: metrics.streamer_metrics });
    return metrics;
  };
  await verify(approved, '30d', () => page.reload());
  await verify(approved, '60d', () => overview.selectRange('60d'));
  await verify(approved, '90d', () => overview.selectRange('90d'));
  // Reset the in-memory request cache before selecting 60d again, so a real GET is required.
  await verify(approved, '30d', () => page.reload());
  await verify(approved, '60d', () => overview.selectRange('60d'));
  const zeros = await verify(empty, '60d', () => overview.selectBrand(empty));
  for (const value of [...Object.values(zeros.reward_metrics), ...Object.values(zeros.streamer_metrics)]) {
    expect(value, 'The designated empty Brand must actually return zero metrics').toBe(0);
  }
  await expect(overview.main.getByText('No active streamers', { exact: true })).toBeVisible();
  // A full reload must retain the empty Brand, reset 60d to 30d, and use its ID in the GET.
  const reloadedZeros = await verify(empty, '30d', () => page.reload());
  for (const value of [...Object.values(reloadedZeros.reward_metrics), ...Object.values(reloadedZeros.streamer_metrics)]) {
    expect(value).toBe(0);
  }
  await expect(overview.main.getByText('No active streamers', { exact: true })).toBeVisible();
  await testInfo.attach('overview-response-comparisons', {
    body: JSON.stringify(observations), contentType: 'application/json'
  });
  console.log('Overview response comparisons:', JSON.stringify(observations));
});

test('Overview @regression @overview @readonly navigates Quick Actions and Active Streamers View All without submitting', async ({ overview, page }, testInfo) => {
  const campaigns = new CampaignsPage(page);
  const rewards = new RewardsPage(page);
  const streamers = new StreamersPage(page);
  const brands = new BrandsPage(page);
  const destinations: { action: string; url: string; brandId: string }[] = [];
  const actions = [
    { name: 'New Campaign', path: '/dashboard/campaigns/new/', loaded: () => campaigns.expectCampaignCreationPageLoaded() },
    { name: 'Add Reward', path: '/dashboard/rewards/', loaded: () => rewards.expectLoaded() },
    { name: 'Manage Streamers', path: '/dashboard/streamers/', loaded: () => streamers.expectLoaded() },
    { name: 'Brand Settings', path: '/dashboard/brands/', loaded: () => brands.expectLoaded() }
  ] as const;

  const returnToOverview = async () => {
    await page.getByRole('navigation').getByRole('link', { name: 'Overview', exact: true }).click();
    await overview.expectLoaded();
    await overview.expectBrand(approved);
  };
  const recordDestination = async (action: string, path: string) => {
    await expect(page).toHaveURL(`${businessSmokeData.origin}${path}`);
    await overview.expectBrand(approved);
    const destination = { action, url: page.url(), brandId: approved.id };
    destinations.push(destination);
    console.log('Overview navigation destination:', JSON.stringify(destination));
  };

  for (const action of actions) {
    await test.step(`${action.name} loads ${action.path} and returns to Overview`, async () => {
      await overview.expectLoaded();
      await overview.expectBrand(approved);
      await overview.quickAction(action.name).click();
      await action.loaded();
      await recordDestination(action.name, action.path);
      await returnToOverview();
    });
  }
  await test.step('Active Streamers View All opens Streamers and returns to Overview', async () => {
    await overview.expectBrand(approved);
    await overview.activeStreamersSection.getByRole('button', { name: 'View All', exact: true }).click();
    await streamers.expectLoaded();
    await streamers.expectManagingBrand(approved.name);
    await recordDestination('Active Streamers → View All', '/dashboard/streamers/');
    await returnToOverview();
  });
  await testInfo.attach('overview-navigation-destinations', {
    body: JSON.stringify(destinations), contentType: 'application/json'
  });
});
