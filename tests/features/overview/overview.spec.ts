import { test as base, expect } from '../../../src/fixtures/test';
import { businessSmokeData } from '../../../src/config/test-data';
import { OverviewPage, type OverviewBrand } from '../../../src/pages/OverviewPage';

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
