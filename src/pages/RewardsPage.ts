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

  get addRewardDialog() {
    return this.page.getByRole('dialog', { name: 'Add New Reward', exact: true });
  }

  get rewardTypeDropdown() {
    return this.addRewardDialog.getByRole('combobox');
  }

  get createRewardButton() {
    return this.addRewardDialog.getByRole('button', { name: 'Create Reward', exact: true });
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

  async openAddRewardForm(): Promise<void> {
    // Inspection found toolbar and empty-state actions; the toolbar is first.
    // This positional fallback is limited to opening the same non-submitting form.
    await this.addRewardButtons.first().click();
    await expect(this.addRewardDialog).toBeVisible();
  }

  async expectAddRewardFormLoaded(): Promise<void> {
    await expect(this.addRewardDialog).toBeVisible();
    await expect(this.addRewardDialog.getByRole('heading', { name: 'Add New Reward', exact: true, level: 2 })).toBeVisible();
    for (const placeholder of ['e.g., Welcome 50 Spins', 'e.g., 50 Free Spins', 'e.g., 5000', 'e.g., NXS_FS_50']) {
      await expect(this.addRewardDialog.getByPlaceholder(placeholder, { exact: true })).toBeVisible();
    }
    await expect(this.rewardTypeDropdown).toBeVisible();
    await expect(this.createRewardButton).toBeVisible();
    await expect(this.addRewardDialog.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
  }

  async expectCreateRewardButtonDisabled(): Promise<void> {
    await expect(this.createRewardButton).toBeDisabled();
  }

  async expectDefaultRewardType(): Promise<void> {
    await expect(this.rewardTypeDropdown).toHaveText('Free Spins');
  }

  async expectRewardTypeOptions(): Promise<void> {
    await this.rewardTypeDropdown.click();
    // The portal renders the listbox outside the dialog.
    const listbox = this.page.getByRole('listbox');
    await expect(listbox).toBeVisible();
    await expect(listbox.getByRole('option')).toHaveCount(4);
    for (const name of ['Free Spins', 'Bonus Cash', 'Virtual Currency', 'Voucher']) {
      await expect(listbox.getByRole('option', { name, exact: true })).toBeVisible();
    }
    await listbox.press('Escape');
    await expect(listbox).toBeHidden();
    await this.expectDefaultRewardType();
  }

  async cancelAddRewardForm(): Promise<void> {
    await this.addRewardDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(this.addRewardDialog).toHaveCount(0);
    await this.expectLoaded();
  }

  async closeAddRewardForm(): Promise<void> {
    // Verified header-scoped fallback for the unnamed X button.
    await this.addRewardDialog.getByRole('heading', { name: 'Add New Reward', exact: true, level: 2 })
      .locator('..').getByRole('button').click();
    await expect(this.addRewardDialog).toHaveCount(0);
    await this.expectLoaded();
  }
}
