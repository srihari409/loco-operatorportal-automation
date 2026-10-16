import { expect, type Page } from '@playwright/test';

export type ExpectedStreamerRow = {
  status: string;
  liveViewers: number;
  activeFeatures: string;
};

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

  async expectManagingBrand(brandName: string): Promise<void> {
    await expect(this.main.getByText(`Managing streamers for ${brandName}`, { exact: true })).toBeVisible();
  }

  async searchStreamer(username: string): Promise<void> {
    await this.searchInput.fill(username);
    await expect(this.searchInput).toHaveValue(username);
  }

  async clearStreamerSearch(): Promise<void> {
    await this.searchInput.clear();
    await expect(this.searchInput).toHaveValue('');
  }

  getStreamerRow(username: string) {
    return this.main.getByRole('table').getByRole('row').filter({
      has: this.page.getByText(username, { exact: true })
    });
  }

  async expectStreamerRow(username: string, expectedData: ExpectedStreamerRow): Promise<void> {
    const row = this.getStreamerRow(username);
    await expect(row).toHaveCount(1);
    await expect(row).toBeVisible();
    await expect(row.getByText(username, { exact: true })).toBeVisible();
    // Inspected column order: Streamer, Status, Live Viewers, Active Features, Actions.
    await expect(row.getByRole('cell')).toHaveText([
      username, expectedData.status, String(expectedData.liveViewers), expectedData.activeFeatures, ''
    ]);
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

  async enterStreamerProfileLink(profileLink: string): Promise<void> {
    await this.profileLinkInput.fill(profileLink);
  }

  async validateUser(): Promise<void> {
    await expect(this.validateUserButton).toBeEnabled();
    await this.validateUserButton.click();
  }

  async expectUserFound(): Promise<void> {
    // Wait for the resolved result, not just the disappearance of a loading label.
    await expect(this.addStreamerDialog.getByText('User found!', { exact: true })).toBeVisible();
  }

  async expectResolvedStreamer(username: string, uid: string): Promise<void> {
    await expect(this.addStreamerDialog.getByText(`Username: ${username} | UID: ${uid}`, { exact: true })).toBeVisible();
  }

  async expectDefaultWhitelistLevel(): Promise<void> {
    const levels = this.addStreamerDialog.getByRole('radiogroup');
    await expect(levels.getByRole('radio', {
      name: 'Brand level Whitelist for a specific brand only', exact: true
    })).toBeChecked();
    await expect(levels.getByRole('radio', {
      name: 'Operator level Whitelist across all brands', exact: true
    })).not.toBeChecked();
  }

  async expectWhitelistStreamerEnabled(): Promise<void> {
    const whitelistButton = this.addStreamerDialog.getByRole('button', { name: 'Whitelist Streamer', exact: true });
    await expect(whitelistButton).toBeVisible();
    await expect(whitelistButton).toBeEnabled();
  }

  async expectProfileLinkValue(profileLink: string): Promise<void> {
    await expect(this.profileLinkInput).toHaveValue(profileLink);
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
