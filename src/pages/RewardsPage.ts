import { expect, type Page } from '@playwright/test';

export class RewardsPage {
  constructor(private readonly page: Page) {}

  get main() {
    return this.page.getByRole('main');
  }
  get heading() {
    return this.main.getByRole('heading', { name: 'Rewards', exact: true });
  }
  // Both the toolbar and the empty state can expose an Add Reward button.
  get addRewardButtons() {
    return this.main.getByRole('button', { name: 'Add Reward', exact: true });
  }
  get activeFilter() {
    return this.main.getByRole('button', { name: 'Active', exact: true });
  }
  get deactivatedFilter() {
    return this.main.getByRole('button', { name: 'Deactivated', exact: true });
  }

  async goto(): Promise<void> {
    await this.page.goto('/dashboard/rewards/');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/dashboard\/rewards\/?(?:[?#].*)?$/);
    await expect(this.heading).toBeVisible();
    await expect.poll(() => this.addRewardButtons.count()).toBeGreaterThan(0);
    for (const button of await this.addRewardButtons.all()) {
      await expect(button).toBeVisible();
    }
    await expect(this.activeFilter).toBeVisible();
    await expect(this.deactivatedFilter).toBeVisible();
  }
}
