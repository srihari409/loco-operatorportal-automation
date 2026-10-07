import { expect, type Page } from '@playwright/test';

export class CampaignsPage {
  constructor(private readonly page: Page) {}

  get main() {
    return this.page.getByRole('main');
  }
  get heading() {
    return this.main.getByRole('heading', { name: 'Campaigns', exact: true });
  }
  get newCampaignButton() {
    return this.main.getByRole('button', { name: 'New Campaign', exact: true });
  }
  get allFilter() {
    return this.main.getByRole('button', { name: 'All', exact: true });
  }
  get deactivatedFilter() {
    return this.main.getByRole('button', { name: 'Deactivated', exact: true });
  }
  get dateDropdown() {
    return this.main.getByRole('combobox').filter({ hasText: /^Last 30 days$/ });
  }
  get typeDropdown() {
    return this.main.getByRole('combobox').filter({ hasText: /^All Types$/ });
  }

  async goto(): Promise<void> {
    await this.page.goto('/dashboard/campaigns/');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/dashboard\/campaigns\/?(?:[?#].*)?$/);
    await expect(this.heading).toBeVisible();
    await expect(this.newCampaignButton).toBeVisible();
    await expect(this.allFilter).toBeVisible();
    await expect(this.deactivatedFilter).toBeVisible();
    await expect(this.dateDropdown).toBeVisible();
    await expect(this.typeDropdown).toBeVisible();
  }
}
