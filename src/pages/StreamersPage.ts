import { expect, type Page } from '@playwright/test';

export class StreamersPage {
  constructor(private readonly page: Page) {}

  get main() {
    return this.page.getByRole('main');
  }
  get heading() {
    return this.main.getByRole('heading', { name: 'Streamers', exact: true });
  }
  get addStreamerButton() {
    return this.main.getByRole('button', { name: 'Add streamer', exact: true });
  }
  get searchInput() {
    return this.main.getByPlaceholder('Search streamers...', { exact: true });
  }
  get sortDropdown() {
    return this.main.getByRole('combobox').filter({ hasText: /^Alphabetical$/ });
  }
  get statusDropdown() {
    return this.main.getByRole('combobox').filter({ hasText: /^All Status$/ });
  }

  get addStreamerDialog() {
    return this.page.getByRole('dialog', { name: 'Whitelist New Streamer', exact: true });
  }

  get profileLinkInput() {
    return this.addStreamerDialog.getByPlaceholder('e.g loco.com/streamers/LuckyAce', { exact: true });
  }

  get validateUserButton() {
    return this.addStreamerDialog.getByRole('button', { name: 'Validate User', exact: true });
  }

  async goto(): Promise<void> {
    await this.page.goto('/dashboard/streamers/');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/dashboard\/streamers\/?(?:[?#].*)?$/);
    await expect(this.heading).toBeVisible();
    await expect(this.addStreamerButton).toBeVisible();
    await expect(this.searchInput).toBeVisible();
    await expect(this.sortDropdown).toBeVisible();
    await expect(this.statusDropdown).toBeVisible();
  }

  async openAddStreamerForm(): Promise<void> {
    await this.addStreamerButton.click();
    await expect(this.addStreamerDialog).toBeVisible();
  }

  async expectAddStreamerFormLoaded(): Promise<void> {
    await expect(this.addStreamerDialog).toBeVisible();
    await expect(this.addStreamerDialog.getByRole('heading', {
      name: 'Whitelist New Streamer', exact: true, level: 2
    })).toBeVisible();
    await expect(this.profileLinkInput).toBeVisible();
    await expect(this.addStreamerDialog.getByText("Enter the streamer's full profile link", { exact: true })).toBeVisible();
    await expect(this.addStreamerDialog.getByText('Accepted formats:', { exact: true })).toBeVisible();
    await expect(this.addStreamerDialog.getByText('loco.com/streamers/LuckyAce', { exact: true })).toBeVisible();
    await expect(this.addStreamerDialog.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
    await expect(this.addStreamerDialog.getByRole('button', { name: 'Close', exact: true })).toBeVisible();
    await this.expectValidateUserDisabled();
  }

  async expectValidateUserDisabled(): Promise<void> {
    await expect(this.validateUserButton).toBeVisible();
    await expect(this.validateUserButton).toBeDisabled();
  }

  async expectProfileLinkEmpty(): Promise<void> {
    await expect(this.profileLinkInput).toHaveValue('');
  }

  async cancelAddStreamerForm(): Promise<void> {
    await this.addStreamerDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(this.addStreamerDialog).toHaveCount(0);
    await this.expectLoaded();
  }

  async closeAddStreamerForm(): Promise<void> {
    await this.addStreamerDialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(this.addStreamerDialog).toHaveCount(0);
    await this.expectLoaded();
  }
}
