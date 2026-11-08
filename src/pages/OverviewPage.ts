import { expect, type Page, type Request } from '@playwright/test';
import { businessSmokeData } from '../config/test-data';
import { OperatorPortalPage } from './OperatorPortalPage';

export type OverviewBrand = { id: string; name: string };
export type OverviewRange = '30d' | '60d' | '90d';
export type OverviewMetrics = {
  reward_metrics: {
    total_rewards: number;
    reward_supply: number;
    free_spins_count: number;
    virtual_currency_count: number;
    vouchers_count: number;
    bonus_cash_count: number;
  };
  streamer_metrics: { online_streamers: number; offline_streamers: number };
};

const rangeLabels = { '30d': 'Last 30 days', '60d': 'Last 60 days', '90d': 'Last 90 days' } as const;

export class OverviewPage {
  constructor(private readonly page: Page) {}

  get main() { return this.page.getByRole('main'); }
  get dateControl() { return this.main.getByRole('combobox'); }
  get brandControl() {
    return this.page.getByRole('banner').getByRole('button').filter({ hasText: 'Active Brand' });
  }
  get activeStreamersSection() {
    return this.main.getByRole('heading', { name: 'Active Streamers', exact: true, level: 2 })
      .locator('..').locator('..');
  }

  quickAction(name: 'New Campaign' | 'Add Reward' | 'Manage Streamers' | 'Brand Settings') {
    // The tooltip image contributes "tooltip" to the accessible button name.
    return this.main.getByRole('button', { name: `${name} tooltip`, exact: true });
  }

  async open(): Promise<void> {
    await this.page.goto('/dashboard/');
    await this.expectLoaded();
  }

  async expectLoaded(): Promise<void> {
    await new OperatorPortalPage(this.page).expectOverviewLoaded();
    await expect(this.dateControl).toBeVisible();
  }

  async selectedBrand(brands: OverviewBrand[]): Promise<OverviewBrand> {
    await expect(this.brandControl).toBeVisible();
    const text = (await this.brandControl.innerText()).replace(/\s+/g, ' ').trim();
    const matches = brands.filter(brand => text === `${brand.name} Active Brand`);
    expect(matches, 'Selected Brand must match one listing ID/name').toHaveLength(1);
    return matches[0];
  }

  async expectBrand(brand: OverviewBrand): Promise<void> {
    await expect(this.page.getByRole('banner').getByRole('button', {
      name: `${brand.name} ${brand.name} Logo Active Brand`, exact: true
    })).toBeVisible();
  }

  async selectBrand(brand: OverviewBrand): Promise<void> {
    // Selecting an already selected Brand need not issue another network request.
    if ((await this.brandControl.innerText()).replace(/\s+/g, ' ').trim() !== `${brand.name} Active Brand`) {
      await this.brandControl.click();
      await this.page.getByRole('menuitem').filter({
        has: this.page.getByText(brand.name, { exact: true })
      }).click();
    }
    await this.expectBrand(brand);
  }

  async selectRange(range: OverviewRange): Promise<void> {
    await this.dateControl.click();
    await this.page.getByRole('listbox').getByRole('option', { name: rangeLabels[range], exact: true }).click();
    await this.expectRange(range);
  }

  async expectRange(range: OverviewRange): Promise<void> {
    await expect(this.dateControl).toHaveText(rangeLabels[range]);
  }

  async captureAnalyticsAfter(brandId: string, range: OverviewRange,
    action: () => Promise<unknown>): Promise<OverviewMetrics> {
    let body: { success: boolean; data: OverviewMetrics } | undefined;
    // Ignore responses to an earlier navigation or a different Brand/range.
    const started = new Set<Request>();
    const matches = (request: Request) => {
      const url = new URL(request.url());
      return request.method() === 'GET' && url.origin === businessSmokeData.apiOrigin &&
        url.pathname === `/api/v1/operator/${brandId}/analytics/` &&
        url.searchParams.get('metrics') === 'campaigns,rewards,streamers' &&
        url.searchParams.get('date_range') === range;
    };
    const track = (request: Request) => { if (matches(request)) started.add(request); };
    this.page.on('request', track);
    try {
      const responseWait = this.page.waitForResponse(async response => {
        if (!started.has(response.request())) return false;
        if (!response.ok()) return true;
        try { body = await response.json(); return true; } catch { return false; }
      });
      const [response] = await Promise.all([responseWait, action()]);
      expect(response.ok(), `Analytics GET for Brand ${brandId}, ${range}`).toBe(true);
      expect(body?.success).toBe(true);
      expect(body?.data).toBeDefined();
      return body!.data;
    } finally {
      this.page.off('request', track);
    }
  }

  private metricCard(title: string) {
    // Cards have no role/label of their own; anchor by their exact accessible heading.
    return this.main.getByRole('heading', { name: title, exact: true, level: 3 })
      .locator('..').locator('..').locator('..');
  }

  async expectStructure(): Promise<void> {
    await this.expectLoaded();
    for (const title of ['Total Rewards Created', 'Total Streamers', 'Total Reward Supply']) {
      await expect(this.main.getByRole('heading', { name: title, exact: true, level: 3 })).toBeVisible();
      await expect(this.metricCard(title).getByRole('heading', { level: 2 })).toBeVisible();
    }
    await expect(this.main.getByRole('heading', { name: 'Quick Actions', exact: true, level: 2 })).toBeVisible();
    for (const name of ['New Campaign', 'Add Reward', 'Manage Streamers', 'Brand Settings'] as const) {
      await expect(this.quickAction(name)).toBeVisible();
    }
    await expect(this.main.getByRole('heading', { name: 'Active Streamers', exact: true, level: 2 })).toBeVisible();
    await expect(this.activeStreamersSection.getByRole('button', { name: 'View All', exact: true })).toBeVisible();
    await this.dateControl.click();
    await expect(this.page.getByRole('listbox').getByRole('option')).toHaveText(Object.values(rangeLabels));
    await this.page.getByRole('listbox').press('Escape');
    await expect(this.page.getByRole('listbox')).toBeHidden();
  }

  async expectMetrics(metrics: OverviewMetrics): Promise<void> {
    const rewards = metrics.reward_metrics;
    const streamers = metrics.streamer_metrics;
    // Missing API fields must fail rather than silently comparing fallback zeros.
    for (const value of [rewards.total_rewards, rewards.reward_supply, rewards.free_spins_count,
      rewards.virtual_currency_count, rewards.vouchers_count, rewards.bonus_cash_count,
      streamers.online_streamers, streamers.offline_streamers]) {
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
    }
    for (const [title, value] of [
      ['Total Rewards Created', rewards.total_rewards],
      ['Total Streamers', streamers.online_streamers + streamers.offline_streamers],
      ['Total Reward Supply', rewards.reward_supply]
    ] as const) {
      await expect(this.metricCard(title).getByRole('heading', { level: 2 })).toHaveText(String(value));
    }
    for (const [label, value] of [['Online', streamers.online_streamers], ['Offline', streamers.offline_streamers]] as const) {
      await expect(this.metricCard('Total Streamers').getByText(new RegExp(`^${label}\\s+${value}$`))).toBeVisible();
    }
    for (const [label, value] of [['Free Spins', rewards.free_spins_count], ['Virtual Currency', rewards.virtual_currency_count],
      ['Vouchers', rewards.vouchers_count], ['Bonus Cash', rewards.bonus_cash_count]] as const) {
      await expect(this.metricCard('Total Reward Supply').getByText(new RegExp(`^${label}\\s+${value}$`))).toBeVisible();
    }
  }
}
