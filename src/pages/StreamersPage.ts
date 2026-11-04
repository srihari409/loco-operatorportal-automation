import { expect, type Page, type Request } from '@playwright/test';

export type ExpectedStreamerRow = {
  status: string;
  liveViewers: number;
  activeFeatures: string;
};

export type WhitelistRecord = {
  id: string; streamer_name: string; whitelist_status: string; whitelist_level: string;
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

  async openDeleteDialog(username: string, scope: 'brand' | 'org') {
    const row = this.getStreamerRow(username);
    await expect(row).toHaveCount(1);
    // The Actions cell has one trash button; the Features cell has a separate details button.
    const action = row.getByRole('cell').last().getByRole('button');
    await expect(action).toHaveCount(1);
    await action.click();
    const dialog = this.page.getByRole('dialog', {
      name: scope === 'brand' ? 'Are you sure you want to delete this streamer?' : 'Delete this streamer?', exact: true
    });
    await expect(dialog).toBeVisible();
    if (scope === 'brand') {
      await expect(dialog.getByText('Once you delete, this streamer will no longer be whitelisted for this brand.', { exact: true })).toBeVisible();
    } else {
      await expect(dialog.getByText('Choose how you would like to delete this streamer from your whitelist.', { exact: true })).toBeVisible();
      await expect(dialog.getByRole('radio', { name: /This brand only/ })).toBeChecked();
      await expect(dialog.getByRole('radio', { name: /Select brands/ })).not.toBeChecked();
    }
    return dialog;
  }

  async cancelDeleteDialog(username: string, scope: 'brand' | 'org'): Promise<void> {
    const dialog = await this.openDeleteDialog(username, scope);
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(this.getStreamerRow(username)).toHaveCount(1);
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

  async loadWhitelistRecords(operatorId: string, navigate: () => Promise<unknown> = () => this.goto()): Promise<WhitelistRecord[]> {
    let body: { success: boolean; data: WhitelistRecord[]; next?: string } | undefined;
    const started = new Set<Request>();
    const matches = (request: Request) => request.method() === 'GET' &&
      new URL(request.url()).pathname === `/api/v1/operator/${operatorId}/streamers/`;
    const track = (request: Request) => { if (matches(request)) started.add(request); };
    this.page.on('request', track);
    try {
      const ready = this.page.waitForResponse(async response => {
        // Exclude the previous page's in-flight post-submit SWR revalidation.
        if (!started.has(response.request())) return false;
        if (!response.ok()) return true;
        try {
          // Consume the body before resolving; navigation can cancel hydration responses.
          body = await response.json();
          return true;
        } catch { return false; }
      });
      await navigate();
      const response = await ready;
      expect(response.ok()).toBe(true);
      expect(body?.success).toBe(true);
      expect(Array.isArray(body?.data)).toBe(true);
      // Fail closed if more records exist than the normal UI's loaded page.
      expect(body?.next ?? '', 'Whitelist preflight requires an exhaustive listing').toBe('');
      await this.expectLoaded();
      return body!.data;
    } finally {
      this.page.off('request', track);
    }
  }

  async expectNoExistingWhitelist(operatorId: string, username: string, uid: string): Promise<void> {
    const records = await this.loadWhitelistRecords(operatorId);
    expect(records.filter(r => r.id === uid || r.streamer_name === username),
      `Existing whitelist/request for ${username} (${uid}); approved manual reset required, never resubmit`).toHaveLength(0);
    await this.searchStreamer(username);
    await expect(this.getStreamerRow(username)).toHaveCount(0);
    await this.clearStreamerSearch();
  }

  async selectWhitelistLevel(level: 'brand' | 'operator'): Promise<void> {
    await this.addStreamerDialog.getByRole('radio', {
      name: level === 'brand' ? 'Brand level Whitelist for a specific brand only' : 'Operator level Whitelist across all brands',
      exact: true
    }).check();
    await this.expectWhitelistLevel(level);
  }

  async expectWhitelistLevel(level: 'brand' | 'operator'): Promise<void> {
    const brand = this.addStreamerDialog.getByRole('radio', { name: 'Brand level Whitelist for a specific brand only', exact: true });
    const operator = this.addStreamerDialog.getByRole('radio', { name: 'Operator level Whitelist across all brands', exact: true });
    if (level === 'brand') {
      await expect(brand).toBeChecked();
      await expect(operator).not.toBeChecked();
    } else {
      await expect(operator).toBeChecked();
      await expect(brand).not.toBeChecked();
    }
  }

  async submitWhitelistRequest(expectedNotification: string): Promise<void> {
    await this.expectWhitelistStreamerEnabled();
    // Exactly one final click; no retries, removals or automatic reset.
    await this.addStreamerDialog.getByRole('button', { name: 'Whitelist Streamer', exact: true }).click();
    await expect(this.page.getByRole('region', { name: 'Notifications alt+T', exact: true })
      .getByText(expectedNotification, { exact: true })).toBeVisible();
    await expect(this.addStreamerDialog).toHaveCount(0);
    await this.expectLoaded();
  }

  async expectPendingWhitelist(operatorId: string, username: string, uid: string, level: 'operator' | 'org', snapshot?: readonly WhitelistRecord[]): Promise<void> {
    const records = snapshot ?? await this.loadWhitelistRecords(operatorId);
    const matches = records.filter(r => r.id === uid || r.streamer_name === username);
    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject({ id: uid, streamer_name: username, whitelist_status: 'whitelisting_pending', whitelist_level: level });
    await this.searchStreamer(username);
    await this.expectStreamerRow(username, { status: 'Whitelisting Pending', liveViewers: 0, activeFeatures: 'No features active' });
  }

  private get statusFilterControl() {
    return this.main.getByText('Filters:', { exact: true }).locator('..').getByRole('combobox');
  }

  async expectStatusFilterOptions(): Promise<void> {
    await this.statusFilterControl.click();
    const listbox = this.page.getByRole('listbox');
    await expect(listbox.getByRole('option')).toHaveCount(5);
    for (const status of ['All Status', 'Live', 'Offline', 'Whitelisting Pending', 'Rejected']) {
      await expect(listbox.getByRole('option', { name: status, exact: true })).toBeVisible();
    }
    await listbox.press('Escape');
    await expect(listbox).toBeHidden();
  }

  async selectStatusFilter(status: 'All Status' | 'Live' | 'Offline' | 'Whitelisting Pending' | 'Rejected'): Promise<void> {
    await this.statusFilterControl.click();
    await this.page.getByRole('listbox').getByRole('option', { name: status, exact: true }).click();
    await expect(this.statusFilterControl).toHaveText(status);
  }

  async expectVisibleStreamerNames(names: readonly string[]): Promise<void> {
    await expect(this.main.getByRole('table').locator('tbody').getByRole('row')).toHaveCount(names.length);
    for (const name of names) await expect(this.getStreamerRow(name)).toHaveCount(1);
  }

  async expectNoStreamersFound(): Promise<void> {
    await expect(this.main.getByText('No streamers found', { exact: true })).toBeVisible();
    await this.expectVisibleStreamerNames([]);
  }

  async expectLookupNotFound(): Promise<void> {
    await expect(this.addStreamerDialog.getByText('Streamer not found', { exact: true })).toBeVisible();
    await expect(this.validateUserButton).toBeEnabled();
    await expect(this.addStreamerDialog.getByText('User found!', { exact: true })).toHaveCount(0);
    await expect(this.addStreamerDialog.getByRole('button', { name: 'Whitelist Streamer', exact: true })).toHaveCount(0);
  }

  async expectEmptyLookupState(): Promise<void> {
    await this.expectProfileLinkEmpty();
    await this.expectValidateUserDisabled();
    await expect(this.addStreamerDialog.getByText('User found!', { exact: true })).toHaveCount(0);
    await expect(this.addStreamerDialog.getByText('Streamer not found', { exact: true })).toHaveCount(0);
    await expect(this.addStreamerDialog.getByRole('radio')).toHaveCount(0);
    await expect(this.addStreamerDialog.getByRole('button', { name: 'Whitelist Streamer', exact: true })).toHaveCount(0);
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
