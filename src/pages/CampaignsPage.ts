import { expect, type Page, type Locator, type Request } from '@playwright/test';

export type CampaignType = 'LOCO REWARDS' | 'LOCO DROPS' | 'LOCO BATTLES';
export type CampaignPrerequisiteAction = 'Add Streamers' | 'Add Rewards';
export type QuestType = 'Link Account' | 'Watch X Minutes' | 'Follow Streamers' | 'Send chats on stream' | 'Send stickers on stream';
export type CampaignPreviewSummary = {
  brand: string;
  campaignName: string;
  campaignType: string;
  tasks: string;
  questType: string;
  rewardName: string;
  streamers: string;
  ageRestrictions: string;
  startValue: string;
  endValue: string;
  rewardValue: string;
};
export type ExpectedCampaignDetails = {
  campaignName: string;
  brand: string;
  type: string;
  questType: string;
  rewardName: string;
  rewardValue: string;
  country: string;
  age: string;
  timezone: string;
  startTime: string;
  endTime: string;
  language: string;
  taskCount: string;
};
export type WatchPreviewExpected = {
  minutes: number;
  username?: string;
  rewardValue?: string;
};
export type WatchTaskExpected = WatchPreviewExpected & {
  username: string;
  rewardName: string;
};
export type ChatPreviewExpected = { quantity: number; username?: string; rewardValue: string };
export type ChatTaskExpected = ChatPreviewExpected & { username: string; rewardName: string };
export type StickerPreviewExpected = ChatPreviewExpected;
export type StickerTaskExpected = ChatTaskExpected;
export type StreamerMode = 'One Streamer' | 'Multiple Streamers';
export type CampaignListingRecord = { id: string; name: string; type: string; status: string };
export type FollowPreviewExpected = { username?: string; rewardValue?: string };
export type FollowTaskExpected = {
  username: string;
  rewardName: string;
  rewardValue: string;
  mode: StreamerMode;
};

export class CampaignsPage {
  private readonly ownedBusinessCampaigns = new Set<string>();
  private readonly ownedDropIds = new Map<string, string>();
  private readonly ownedQuestIds = new Map<string, string>();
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

  async captureCampaignListingAfter(status: 'active' | 'deactivated', action: () => Promise<unknown>): Promise<CampaignListingRecord[]> {
    const query = status === 'active'
      ? 'draft,live,scheduled,active,ended,completed,failed,in_progress'
      : 'deactivated,deactivation_in_progress';
    let body: { success: boolean; data: CampaignListingRecord[] } | undefined;
    const responseWait = this.page.waitForResponse(async response => {
      const url = new URL(response.url());
      if (response.request().method() !== 'GET' || !/^\/api\/v1\/operator\/[^/]+\/campaigns\/$/.test(url.pathname) ||
        url.searchParams.get('status') !== query) return false;
      try { body = await response.json(); return true; } catch { return false; }
    });
    const [response] = await Promise.all([responseWait, action()]);
    expect(response.ok()).toBe(true);
    expect(body?.success).toBe(true);
    expect(Array.isArray(body?.data)).toBe(true);
    for (const record of body!.data) {
      expect(record).toMatchObject({ id: expect.any(String), name: expect.any(String),
        type: expect.any(String), status: expect.any(String) });
    }
    return body!.data;
  }

  async expectCampaignListingRows(records: CampaignListingRecord[], type?: 'quest' | 'drop' | 'battle'): Promise<void> {
    const filtered = type ? records.filter(record => record.type === type) : records;
    const table = this.main.getByRole('table');
    const rows = table.locator('tbody').getByRole('row');
    if (!filtered.length) {
      await expect(table).toHaveCount(0);
      await expect(this.main.getByRole('heading', {
        name: records.some(record => record.status === 'deactivated') ? 'No deactivated campaigns found' : 'No campaigns yet', exact: true
      })).toBeVisible();
      return;
    }
    await expect(table).toBeVisible();
    const previous = this.main.getByRole('button', { name: 'Previous', exact: true });
    const next = this.main.getByRole('button', { name: 'Next', exact: true });
    if (await previous.count()) {
      while (await previous.isEnabled()) await previous.click();
    }
    const label = { quest: 'Loco Rewards', drop: 'Loco Drops', battle: 'Loco Battles' };
    const expected = new Map(filtered.map(record => [record.id, record]));
    expect(expected.size).toBe(filtered.length);
    const seen = new Set<string>();
    do {
      await expect(rows).not.toHaveCount(0);
      for (const row of await rows.all()) {
        const id = (await row.getByRole('cell').first().locator('p').innerText()).trim();
        const record = expected.get(id);
        expect(record, `Rendered Campaign ID ${id} must be returned by the listing API`).toBeDefined();
        expect(seen.has(id), `Campaign ID ${id} must appear on one page only`).toBe(false);
        seen.add(id);
        await expect(row.getByRole('cell').first()).toContainText(record!.name);
        await expect(row.getByRole('cell').nth(1)).toHaveText(label[record!.type as keyof typeof label]);
        await expect(row.getByRole('cell').nth(3)).toHaveText(new RegExp(`^${record!.status}$`, 'i'));
      }
      if (!(await next.count()) || !(await next.isEnabled())) break;
      await next.click();
    } while (true);
    expect(seen).toEqual(new Set(expected.keys()));
    if (await next.count()) {
      await expect(this.main.getByText(new RegExp(`of ${filtered.length} campaigns$`))).toBeVisible();
    }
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

  async openNewCampaign(): Promise<void> {
    await this.newCampaignButton.click();
    await this.expectCampaignCreationPageLoaded();
  }

  async expectCampaignCreationPageLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/dashboard\/campaigns\/new\/$/);
    await expect(this.main.getByRole('heading', { name: 'Create Campaign', exact: true, level: 1 })).toBeVisible();
    await expect(this.main.getByRole('heading', { name: 'Choose Campaign Type', exact: true, level: 2 })).toBeVisible();
    await expect(this.main.getByRole('heading', { name: 'Live Preview', exact: true, level: 3 })).toBeVisible();
  }

  private campaignTypeCard(type: CampaignType) {
    return this.main.getByRole('button').filter({
      has: this.page.getByRole('heading', { name: type, exact: true, level: 3 })
    });
  }

  async expectCampaignTypeChoices(): Promise<void> {
    for (const type of ['LOCO REWARDS', 'LOCO DROPS', 'LOCO BATTLES'] as const) {
      await expect(this.campaignTypeCard(type)).toBeVisible();
      await expect(this.campaignTypeCard(type)).toBeEnabled();
    }
  }

  async selectCampaignType(type: CampaignType): Promise<void> {
    await this.campaignTypeCard(type).click();
  }

  async expectPrerequisiteMessage(message: string): Promise<void> {
    await expect(this.main.getByRole('heading', { name: 'Before you create a campaign', exact: true, level: 3 })).toBeVisible();
    await expect(this.main.getByText(message, { exact: true })).toBeVisible();
  }

  async expectPrerequisiteActions(actions: CampaignPrerequisiteAction[]): Promise<void> {
    for (const name of ['Add Streamers', 'Add Rewards'] as const) {
      const button = this.main.getByRole('button', { name, exact: true });
      if (actions.includes(name)) {
        await expect(button).toBeVisible();
        await expect(button).toBeEnabled();
      } else {
        await expect(button).toBeHidden();
      }
    }
  }

  async expectContinueDisabled(): Promise<void> {
    await expect(this.main.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();
  }

  async expectContinueEnabled(): Promise<void> {
    await expect(this.main.getByRole('button', { name: 'Continue', exact: true })).toBeEnabled();
  }

  async expectPrerequisitesSatisfied(): Promise<void> {
    await expect(this.main.getByRole('heading', { name: 'Before you create a campaign', exact: true, level: 3 })).toBeHidden();
    await expect(this.main.getByText('Need to add streamers and rewards for the campaign', { exact: true })).toBeHidden();
    await expect(this.main.getByText('Need to add streamers for the campaign', { exact: true })).toBeHidden();
    await this.expectPrerequisiteActions([]);
    await this.expectContinueEnabled();
  }

  get taskPanel() {
    // Only the selected tab's panel is exposed. Existing single-task flows
    // still use Task 1; task-selection helpers can now reuse the same controls.
    return this.main.getByRole('tabpanel');
  }

  async continueFromCampaignType(): Promise<void> {
    await this.expectContinueEnabled();
    await this.main.getByRole('button', { name: 'Continue', exact: true }).click();
    await this.expectRewardsMechanicsLoaded();
  }

  async expectRewardsMechanicsLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/dashboard\/campaigns\/new\/$/);
    await expect(this.main.getByRole('heading', { name: 'Create Campaign', exact: true, level: 1 })).toBeVisible();
    for (const step of ['Mechanics', 'Configuration', 'Preview']) {
      await expect(this.main.getByText(step, { exact: true })).toBeVisible();
    }
    // The current step has no aria-current; its active Tasks panel identifies Mechanics.
    await expect(this.main.getByRole('heading', { name: 'Choose Campaign Type', exact: true })).toBeHidden();
    await expect(this.main.getByRole('heading', { name: 'Tasks', exact: true, level: 3 })).toBeVisible();
    await expect(this.main.getByRole('tab', { name: 'Task 1', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(this.taskPanel).toBeVisible();
    await expect(this.main.getByText('0 of 1 task configured', { exact: true })).toBeVisible();
    await expect(this.main.getByRole('button', { name: 'Add Task', exact: true })).toBeEnabled();
    await expect(this.main.getByPlaceholder('e.g., Welcome Loco Rewards Campaign', { exact: true })).toHaveValue('');
    await this.expectPreviewLanguageDefault();
    for (const type of ['Link Account', 'Watch X Minutes', 'Follow Streamers', 'Send chats on stream', 'Send stickers on stream'] as const) {
      await expect(this.questTypeCard(type)).toBeVisible();
      await expect(this.questTypeCard(type)).toBeEnabled();
    }
    await this.expectMechanicsContinueDisabled();
  }

  async fillCampaignName(name: string): Promise<void> {
    await this.main.getByPlaceholder('e.g., Welcome Loco Rewards Campaign', { exact: true }).fill(name);
  }

  private questTypeCard(type: QuestType) {
    return this.taskPanel.getByRole('button').filter({
      has: this.page.getByRole('heading', { name: type, exact: true, level: 4 })
    });
  }

  async selectQuestType(type: QuestType): Promise<void> {
    await this.questTypeCard(type).click();
  }

  private rewardCard(rewardName: string) {
    return this.taskPanel.getByRole('button').filter({
      has: this.page.getByRole('heading', { name: rewardName, exact: true, level: 4 })
    });
  }

  async expectRewardSelected(rewardName: string): Promise<void> {
    const card = this.rewardCard(rewardName);
    await expect(card).toHaveCount(1);
    // The inspected selected card renders a direct checkmark SVG, with no ARIA selected state.
    await expect(card.locator(':scope > svg')).toHaveCount(1);
    await this.expectTaskConfigured();
  }

  async expectRewardAvailable(rewardName: string, details?: { value: string; bonusCode: string; usage: string }): Promise<void> {
    await expect(this.taskPanel.getByPlaceholder('Search rewards', { exact: true })).toBeVisible();
    const card = this.rewardCard(rewardName);
    await expect(card).toHaveCount(1);
    await expect(card).toBeVisible();
    if (details) {
      await expect(card.getByText(details.value, { exact: true })).toBeVisible();
      await expect(card.getByText(details.bonusCode, { exact: true })).toBeVisible();
      await expect(card).toContainText(details.usage);
    }
  }

  async expectStreamerAvailable(username: string): Promise<void> {
    await expect(this.taskPanel.getByPlaceholder('Search streamer', { exact: true })).toBeVisible();
    const card = this.taskPanel.getByRole('button').filter({ has: this.page.getByText(username, { exact: true }) });
    await expect(card).toHaveCount(1);
    await expect(card).toBeVisible();
    await expect(card.getByText('0.0k viewers • 0 campaigns', { exact: true })).toBeVisible();
  }

  async expectDurationOptions(): Promise<void> {
    for (const name of ['5 mins', '15 mins', '20 mins', '30 mins', 'Custom']) {
      await expect(this.taskPanel.getByRole('button', { name, exact: true })).toBeVisible();
    }
  }

  async selectWatchDuration(minutes: number): Promise<void> {
    await this.taskPanel.getByRole('button', { name: `${minutes} mins`, exact: true }).click();
  }

  get customWatchDurationDialog() {
    return this.page.getByRole('dialog', { name: 'Add custom time', exact: true });
  }

  async openCustomWatchDuration(): Promise<void> {
    await this.taskPanel.getByRole('button', { name: 'Custom', exact: true }).click();
    await expect(this.customWatchDurationDialog).toBeVisible();
  }

  async expectCustomWatchDurationConstraints(): Promise<void> {
    await expect(this.customWatchDurationDialog).toBeVisible();
    const input = this.customWatchDurationDialog.getByPlaceholder('Enter time in minutes', { exact: true });
    await expect(input).toBeVisible();
    await expect(input).toHaveAttribute('type', 'number');
    await expect(input).toHaveAttribute('min', '1');
    await expect(input).toHaveValue('');
  }

  async fillCustomWatchDuration(minutes: number): Promise<void> {
    const input = this.customWatchDurationDialog.getByPlaceholder('Enter time in minutes', { exact: true });
    await input.fill(String(minutes));
    await input.press('Tab');
  }

  async expectCustomWatchDurationValidationError(): Promise<void> {
    await expect(this.customWatchDurationDialog.getByText('Please enter appropriate value(>=1)', { exact: true })).toBeVisible();
  }

  async cancelCustomWatchDuration(): Promise<void> {
    await this.customWatchDurationDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(this.customWatchDurationDialog).toHaveCount(0);
    await expect(this.taskPanel).toBeVisible();
  }

  async confirmCustomWatchDuration(): Promise<void> {
    await this.customWatchDurationDialog.getByRole('button', { name: 'Confirm', exact: true }).click();
    await expect(this.customWatchDurationDialog).toHaveCount(0);
  }

  async selectTask(number: number): Promise<void> {
    const tab = this.main.getByRole('tab', { name: `Task ${number}`, exact: true });
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    await expect(this.main.getByRole('tabpanel', { name: `Task ${number}`, exact: true })).toBeVisible();
  }

  async addSecondTask(): Promise<void> {
    await expect(this.main.getByRole('tab')).toHaveCount(1);
    await this.main.getByRole('button', { name: 'Add Task', exact: true }).click();
    await expect(this.main.getByRole('tab')).toHaveCount(2);
    await this.selectTask(2);
    await expect(this.main.getByText('1 of 2 tasks configured', { exact: true })).toBeVisible();
    await this.expectMechanicsContinueDisabled();
  }

  async expectBothTasksConfigured(): Promise<void> {
    await expect(this.main.getByText('2 of 2 tasks configured', { exact: true })).toBeVisible();
    await this.expectContinueEnabled();
  }

  async removeSecondTask(): Promise<void> {
    await this.main.getByRole('button', { name: 'Remove task 2', exact: true }).click();
    await expect(this.main.getByRole('tab')).toHaveCount(1);
    await expect(this.main.getByRole('button', { name: /^Remove task / })).toHaveCount(0);
    await this.selectTask(1);
  }

  private taskStreamerCard(username: string) {
    return this.taskPanel.getByRole('button').filter({ has: this.page.getByText(username, { exact: true }) });
  }

  async selectTaskStreamer(username: string): Promise<void> {
    await this.taskPanel.getByPlaceholder('Search streamer', { exact: true }).fill(username);
    const card = this.taskStreamerCard(username);
    await expect(card).toHaveCount(1);
    await card.click();
    await this.expectTaskStreamerSelected(username);
  }

  async expectTaskStreamerSelected(username: string): Promise<void> {
    await expect(this.taskStreamerCard(username).getByRole('checkbox')).toBeChecked();
    await expect(this.taskPanel.getByText('1 selected', { exact: true })).toBeVisible();
  }

  async selectTaskReward(rewardName: string): Promise<void> {
    await this.taskPanel.getByPlaceholder('Search rewards', { exact: true }).fill(rewardName);
    const card = this.rewardCard(rewardName);
    await expect(card).toHaveCount(1);
    await card.click();
    // Search may retain other cards; assert only the exact card's inspected checkmark.
    await expect(card.locator(':scope > svg')).toHaveCount(1);
  }

  async expectWatchTaskUnconfigured(): Promise<void> {
    await expect(this.main.getByText('0 of 1 task configured', { exact: true })).toBeVisible();
    await this.expectMechanicsContinueDisabled();
  }

  async expectWatchTaskConfigured(expected: WatchTaskExpected): Promise<void> {
    await this.expectTaskStreamerSelected(expected.username);
    await expect(this.rewardCard(expected.rewardName).locator(':scope > svg')).toHaveCount(1);
    await expect(this.main.getByText('1 of 1 task configured', { exact: true })).toBeVisible();
    await this.expectContinueEnabled();
    await expect(this.main.getByRole('button', { name: 'Add Task', exact: true })).toBeEnabled();
    await expect(this.questTypeCard('Link Account')).toBeDisabled();
    await this.expectWatchLivePreview(expected);
  }

  async expectWatchLivePreview(expected: WatchPreviewExpected, within: Locator = this.main): Promise<void> {
    const preview = within.getByRole('heading', { name: 'Live Preview', exact: true, level: 3 })
      .locator('..').locator('..');
    const description = expected.username
      ? `Watch ${expected.username}'s stream for ${expected.minutes} minutes`
      : `Watch ${expected.minutes} minutes`;
    await expect(preview.getByText(description, { exact: true })).toBeVisible();
    await expect(preview.getByText(`0/${expected.minutes} min`, { exact: true })).toBeVisible();
    if (expected.rewardValue) {
      await expect(preview.getByText(expected.rewardValue, { exact: true })).toBeVisible();
    }
  }

  async captureCampaignDataRowCount(): Promise<number> {
    await this.expectLoaded();
    return this.main.getByRole('table').locator('tbody').getByRole('row').count();
  }

  async selectStreamerMode(mode: StreamerMode): Promise<void> {
    await this.taskPanel.getByRole('button', { name: mode, exact: true }).click();
    await this.expectStreamerMode(mode);
  }

  async expectStreamerMode(mode: StreamerMode): Promise<void> {
    const selectedRole = mode === 'One Streamer' ? 'radio' : 'checkbox';
    const otherRole = mode === 'One Streamer' ? 'checkbox' : 'radio';
    await expect(this.taskPanel.getByRole(selectedRole)).not.toHaveCount(0);
    await expect(this.taskPanel.getByRole(otherRole)).toHaveCount(0);
  }

  async selectFollowStreamer(username: string): Promise<void> {
    await this.taskPanel.getByPlaceholder('Search streamer', { exact: true }).fill(username);
    const card = this.taskStreamerCard(username);
    await expect(card).toHaveCount(1);
    const control = card.getByRole('radio').or(card.getByRole('checkbox'));
    if (!await control.isChecked()) {
      await card.click();
    }
    await expect(control).toBeChecked();
  }

  async expectFollowStreamerSelected(username: string, mode: StreamerMode): Promise<void> {
    await this.expectStreamerMode(mode);
    await expect(this.taskStreamerCard(username).getByRole(mode === 'One Streamer' ? 'radio' : 'checkbox')).toBeChecked();
    await expect(this.taskPanel.getByText('1 selected', { exact: true })).toBeVisible();
  }

  async clearFollowStreamer(username: string): Promise<void> {
    const card = this.taskStreamerCard(username);
    await expect(card.getByRole('checkbox')).toBeChecked();
    await card.click();
    await expect(card.getByRole('checkbox')).not.toBeChecked();
  }

  async expectMultipleStreamerGuidance(): Promise<void> {
    await expect(this.taskPanel.getByText('Users complete this task by engaging with any one of the selected streamers.', { exact: true })).toBeVisible();
  }

  async expectFollowTaskUnconfigured(username: string, mode: StreamerMode): Promise<void> {
    await this.expectStreamerMode(mode);
    await expect(this.taskStreamerCard(username).getByRole(mode === 'One Streamer' ? 'radio' : 'checkbox')).not.toBeChecked();
    await expect(this.taskPanel.getByText('0 selected', { exact: true })).toBeVisible();
    await expect(this.main.getByText('0 of 1 task configured', { exact: true })).toBeVisible();
    await this.expectMechanicsContinueDisabled();
    await expect(this.main.getByRole('button', { name: 'Add Task', exact: true })).toBeEnabled();
    await this.expectFollowLivePreview({});
  }

  async expectFollowTaskConfigured(expected: FollowTaskExpected): Promise<void> {
    await this.expectFollowStreamerSelected(expected.username, expected.mode);
    await expect(this.rewardCard(expected.rewardName).locator(':scope > svg')).toHaveCount(1);
    await expect(this.main.getByText('1 of 1 task configured', { exact: true })).toBeVisible();
    await this.expectContinueEnabled();
    await expect(this.main.getByRole('button', { name: 'Add Task', exact: true })).toBeEnabled();
    await expect(this.questTypeCard('Link Account')).toBeDisabled();
    await this.expectFollowLivePreview(expected);
  }

  async expectFollowLivePreview(expected: FollowPreviewExpected, within: Locator = this.main): Promise<void> {
    const preview = within.getByRole('heading', { name: 'Live Preview', exact: true, level: 3 })
      .locator('..').locator('..');
    await expect(preview.getByText(expected.username ? `Follow ${expected.username}` : 'Follow all streamers from the list', { exact: true })).toBeVisible();
    if (expected.rewardValue) {
      await expect(preview.getByText(expected.rewardValue, { exact: true })).toBeVisible();
    }
  }

  async fillTaskQuantity(value: number | string): Promise<void> {
    const input = this.taskPanel.getByPlaceholder('e.g. 1-1000', { exact: true });
    await input.fill(String(value));
    await input.press('Tab');
    await expect(input).toHaveValue(String(value));
  }

  async expectTaskQuantityConstraints(label: 'Quantity of chat' | 'Quantity of stickers'): Promise<void> {
    await this.expectQuantityInput(label);
    await expect(this.taskPanel.getByPlaceholder('e.g. 1-1000', { exact: true })).toHaveAttribute('type', 'number');
  }

  async expectTaskQuantityError(): Promise<void> {
    await expect(this.taskPanel.getByText('Please enter valid value (1-1000)', { exact: true })).toBeVisible();
  }

  async expectChatTaskUnconfigured(): Promise<void> {
    await expect(this.main.getByText('0 of 1 task configured', { exact: true })).toBeVisible();
    await this.expectMechanicsContinueDisabled();
    await expect(this.main.getByRole('button', { name: 'Add Task', exact: true })).toBeEnabled();
  }

  async expectChatTaskConfigured(expected: ChatTaskExpected): Promise<void> {
    await expect(this.taskPanel.getByPlaceholder('e.g. 1-1000', { exact: true })).toHaveValue(String(expected.quantity));
    await expect(this.taskPanel.getByText('Please enter valid value (1-1000)', { exact: true })).not.toBeVisible();
    await this.expectFollowStreamerSelected(expected.username, 'One Streamer');
    await expect(this.rewardCard(expected.rewardName).locator(':scope > svg')).toHaveCount(1);
    await expect(this.main.getByText('1 of 1 task configured', { exact: true })).toBeVisible();
    await this.expectContinueEnabled();
    await expect(this.main.getByRole('button', { name: 'Add Task', exact: true })).toBeEnabled();
    await expect(this.questTypeCard('Link Account')).toBeDisabled();
    await this.expectChatLivePreview(expected);
  }

  async expectChatLivePreview(expected: ChatPreviewExpected, within: Locator = this.main): Promise<void> {
    const preview = within.getByRole('heading', { name: 'Live Preview', exact: true, level: 3 })
      .locator('..').locator('..');
    await expect(preview.getByText(expected.username ? `Chat with ${expected.username}` : 'Chat with all streamers from the list', { exact: true })).toBeVisible();
    await expect(preview.getByText(`0/${expected.quantity}`, { exact: true })).toBeVisible();
    await expect(preview.getByText(expected.rewardValue, { exact: true })).toBeVisible();
  }

  async expectStickerTaskUnconfigured(): Promise<void> {
    await expect(this.taskPanel.getByText('Quantity of stickers', { exact: true })).toBeVisible();
    await expect(this.main.getByText('0 of 1 task configured', { exact: true })).toBeVisible();
    await this.expectMechanicsContinueDisabled();
    await expect(this.main.getByRole('button', { name: 'Add Task', exact: true })).toBeEnabled();
  }

  async expectStickerTaskConfigured(expected: StickerTaskExpected): Promise<void> {
    await expect(this.taskPanel.getByText('Quantity of stickers', { exact: true })).toBeVisible();
    await expect(this.taskPanel.getByPlaceholder('e.g. 1-1000', { exact: true })).toHaveValue(String(expected.quantity));
    await expect(this.taskPanel.getByText('Please enter valid value (1-1000)', { exact: true })).not.toBeVisible();
    await this.expectFollowStreamerSelected(expected.username, 'One Streamer');
    await expect(this.rewardCard(expected.rewardName).locator(':scope > svg')).toHaveCount(1);
    await expect(this.main.getByText('1 of 1 task configured', { exact: true })).toBeVisible();
    await this.expectContinueEnabled();
    await expect(this.main.getByRole('button', { name: 'Add Task', exact: true })).toBeEnabled();
    await expect(this.questTypeCard('Link Account')).toBeDisabled();
    await this.expectStickerLivePreview(expected);
  }

  async expectStickerLivePreview(expected: StickerPreviewExpected, within: Locator = this.main): Promise<void> {
    const preview = within.getByRole('heading', { name: 'Live Preview', exact: true, level: 3 })
      .locator('..').locator('..');
    const instruction = expected.username
      ? expected.quantity === 1 ? `Send a sticker to ${expected.username}` : `Send ${expected.quantity} stickers to ${expected.username}`
      : 'Send stickers to all streamers from the list';
    await expect(preview.getByText(instruction, { exact: true })).toBeVisible();
    await expect(preview.getByText(`0/${expected.quantity}`, { exact: true })).toBeVisible();
    await expect(preview.getByText(expected.rewardValue, { exact: true })).toBeVisible();
  }

  async expectMultipleStreamerQuantityMismatch(): Promise<void> {
    await this.expectStreamerMode('Multiple Streamers');
    await this.expectMultipleStreamerGuidance();
    await expect(this.taskPanel.getByText('For multiple streamers, the chat/sticker quantity should match the number of selected streamers.', { exact: true })).toBeVisible();
    await this.expectStickerTaskUnconfigured();
  }

  async expectCampaignDataRowCount(count: number): Promise<void> {
    await expect(this.main.getByRole('table').locator('tbody').getByRole('row')).toHaveCount(count);
  }

  async expectStreamerModeOptions(): Promise<void> {
    for (const name of ['One Streamer', 'Multiple Streamers']) {
      await expect(this.taskPanel.getByRole('button', { name, exact: true })).toBeVisible();
    }
  }

  async expectQuantityInput(label: 'Quantity of chat' | 'Quantity of stickers'): Promise<void> {
    await expect(this.taskPanel.getByText(label, { exact: true })).toBeVisible();
    const input = this.taskPanel.getByPlaceholder('e.g. 1-1000', { exact: true });
    await expect(input).toBeVisible();
    await expect(input).toHaveValue('');
    await expect(input).toHaveAttribute('min', '1');
    await expect(input).toHaveAttribute('max', '1000');
  }

  async expectMechanicsContinueDisabled(): Promise<void> {
    await expect(this.taskPanel).toBeVisible();
    await this.expectContinueDisabled();
  }

  async backToCampaignTypeSelection(): Promise<void> {
    await this.main.getByRole('button', { name: 'Back', exact: true }).click();
    await this.expectCampaignCreationPageLoaded();
  }

  async expectPreviewLanguageDefault(): Promise<void> {
    await expect(this.main.getByRole('combobox').filter({ hasText: /^English \(default\)$/ })).toBeVisible();
  }

  async configureLinkAccountTask(campaignName: string, rewardName: string): Promise<void> {
    await this.fillCampaignName(campaignName);
    await this.selectQuestType('Link Account');
    await this.rewardCard(rewardName).click();
    await this.expectRewardSelected(rewardName);
  }

  async expectTaskConfigured(): Promise<void> {
    // The reward can briefly show an incompatibility warning while resolving.
    // Assert the settled state instead of reacting to that transient message.
    await expect(this.main.getByText('1 of 1 task configured', { exact: true })).toBeVisible();
    await expect(this.main.getByRole('button', { name: 'Add Task', exact: true })).toBeDisabled();
    await expect(this.main.getByText('Link Account can only be used when it is the single task in a quest.', { exact: true })).toBeVisible();
    await this.expectContinueEnabled();
  }

  async continueToConfiguration(): Promise<void> {
    await this.expectTaskConfigured();
    await this.main.getByRole('button', { name: 'Continue', exact: true }).click();
    await this.expectConfigurationLoaded();
  }

  private get configurationSection() {
    return this.main.getByRole('heading', { name: 'Targeting & Schedule', exact: true, level: 2 })
      .locator('..').locator('..');
  }

  private scheduleInput(label: 'Start Date*' | 'End Date*') {
    // These visible labels have no associated input ID; scope via their field wrapper.
    return this.configurationSection.locator('label').filter({ hasText: label })
      .locator('..').locator('input[type="datetime-local"]');
  }

  async expectConfigurationLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/dashboard\/campaigns\/new\/$/);
    await expect(this.main.getByRole('heading', { name: 'Create Campaign', exact: true, level: 1 })).toBeVisible();
    await expect(this.configurationSection).toBeVisible();
    for (const name of ['Mechanics', 'Configuration', 'Preview']) {
      await expect(this.main.getByText(name, { exact: true })).toBeVisible();
    }
    await this.expectPreviewLanguageDefault();
  }

  async expectDefaultCountryAndAge(): Promise<void> {
    await expect(this.configurationSection.getByRole('button', { name: 'Turkey', exact: true })).toBeVisible();
    await expect(this.configurationSection.getByRole('combobox').filter({ hasText: /^18\+$/ })).toBeVisible();
  }

  async removeTargetCountry(country: string): Promise<void> {
    const chip = this.configurationSection.getByRole('button', { name: country, exact: true });
    await expect(chip).toBeVisible();
    await chip.locator('button').click();
    await expect(this.configurationSection.getByText('Please select at least one country', { exact: true })).toBeVisible();
    await expect(this.configurationSection.getByRole('combobox').filter({ hasText: /^\d+\+$/ })).toHaveCount(0);
  }

  async selectTargetCountry(country: string): Promise<void> {
    await this.configurationSection.getByRole('button', { name: 'Open country selector', exact: true }).click();
    await this.configurationSection.getByRole('button', { name: country, exact: true }).click();
    await expect(this.configurationSection.getByRole('button', { name: country, exact: true })).toBeVisible();
    await expect(this.configurationSection.getByText('Please select at least one country', { exact: true })).toBeHidden();
  }

  async selectTargetMinimumAge(age: string): Promise<void> {
    const combo = this.configurationSection.getByRole('combobox').filter({ hasText: /^\d+\+$/ });
    await combo.click();
    await this.page.getByRole('listbox').getByRole('option', { name: age, exact: true }).click();
    await expect(combo).toHaveText(age);
  }

  async expectTargetCountryAndAge(country: string, age: string): Promise<void> {
    await expect(this.configurationSection.getByRole('button', { name: country, exact: true })).toBeVisible();
    await expect(this.configurationSection.getByRole('combobox').filter({ hasText: /^\d+\+$/ })).toHaveText(age);
  }

  async expectPreviewAgeRestriction(country: string, age: string): Promise<void> {
    await expect(this.previewSummaryRow('Age Restrictions by Country')
      .getByText(`${country} ${age}`, { exact: true })).toBeVisible();
  }

  async expectScheduleFieldsEmpty(): Promise<void> {
    for (const label of ['Start Date*', 'End Date*'] as const) {
      const input = this.scheduleInput(label);
      await expect(input).toBeVisible();
      await expect(input).toHaveAttribute('type', 'datetime-local');
      await expect(input).toHaveValue('');
    }
  }

  async expectDefaultTimezone(): Promise<void> {
    const timezone = this.configurationSection.locator('select');
    await expect(timezone).toHaveValue('0');
    await expect(timezone.locator('option:checked')).toHaveText('UTC+00:00 - Coordinated Universal Time');
  }

  async selectTimezone(label: string): Promise<void> {
    await this.configurationSection.locator('select').selectOption({ label });
    await this.expectTimezoneSelected(label);
  }

  async expectTimezoneSelected(label: string): Promise<void> {
    await expect(this.configurationSection.locator('select option:checked')).toHaveText(label);
  }

  async expectScheduleValues(startValue: string, endValue: string): Promise<void> {
    await expect(this.scheduleInput('Start Date*')).toHaveValue(startValue);
    await expect(this.scheduleInput('End Date*')).toHaveValue(endValue);
  }

  async expectPastStartUnconstrained(): Promise<void> {
    await expect(this.scheduleInput('Start Date*')).not.toHaveAttribute('min', /.+/);
    await expect.poll(() => this.scheduleInput('Start Date*').evaluate(input => (input as HTMLInputElement).validity.valid)).toBe(true);
    await this.expectConfigurationContinueEnabled();
  }

  async expectEndBeforeStartNativeConstraint(startValue: string): Promise<void> {
    const end = this.scheduleInput('End Date*');
    await expect(end).toHaveAttribute('min', startValue);
    await expect.poll(() => end.evaluate(input => (input as HTMLInputElement).validity.rangeUnderflow)).toBe(true);
    // Observed product gap: Continue remains enabled despite native invalidity.
    await this.expectConfigurationContinueEnabled();
  }

  async backFromPreviewToConfiguration(): Promise<void> {
    await expect(this.previewSection).toBeVisible();
    await this.main.getByRole('button', { name: 'Back', exact: true }).click();
    await this.expectConfigurationLoaded();
  }

  async expectTimezoneOptions(): Promise<void> {
    // Native option labels use a hyphen separator in the inspected DOM.
    await expect(this.configurationSection.locator('select').getByRole('option')).toHaveText([
      'UTC+00:00 - Coordinated Universal Time',
      'UTC-03:00 - São Paulo, Brazil',
      'UTC+03:00 - Istanbul, Turkey',
      'UTC+08:00 - Manila, Philippines',
      'UTC+07:00 - Ho Chi Minh City, Vietnam',
      'UTC+03:00 - Amman, Jordan',
      'UTC+03:00 - Doha, Qatar',
      'UTC+03:00 - Kuwait City, Kuwait',
      'UTC+03:00 - Riyadh, Saudi Arabia',
      'UTC+03:00 - Baghdad, Iraq',
      'UTC+02:00 - Cairo, Egypt (Standard Time)',
      'UTC+03:00 - Cairo, Egypt (Daylight Saving Time)',
      'UTC+02:00 - Beirut, Lebanon (Standard Time)',
      'UTC+03:00 - Beirut, Lebanon (Daylight Saving Time)',
      'UTC-03:00 - Buenos Aires, Argentina'
    ]);
  }

  async expectScheduleRequiredMessages(): Promise<void> {
    await expect(this.configurationSection.getByText('Required fields missing', { exact: true })).toBeVisible();
    await expect(this.configurationSection.getByRole('listitem')).toHaveText(['Set start date', 'Set end date']);
  }

  async expectConfigurationContinueDisabled(): Promise<void> {
    await expect(this.configurationSection).toBeVisible();
    await this.expectContinueDisabled();
  }

  async returnFromConfigurationToListing(): Promise<void> {
    await this.main.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(this.taskPanel).toBeVisible();
    await this.backToCampaignTypeSelection();
    await this.backToCampaigns();
  }

  async fillDynamicSchedule(startValue: string, endValue: string): Promise<void> {
    await this.scheduleInput('Start Date*').fill(startValue);
    await this.scheduleInput('End Date*').fill(endValue);
    await this.scheduleInput('End Date*').press('Tab');
    await expect(this.scheduleInput('Start Date*')).toHaveValue(startValue);
    await expect(this.scheduleInput('End Date*')).toHaveValue(endValue);
  }

  async expectScheduleValidationCleared(): Promise<void> {
    for (const message of ['Required fields missing', 'Set start date', 'Set end date']) {
      await expect(this.configurationSection.getByText(message, { exact: true })).toBeHidden();
    }
    await expect(this.configurationSection.locator('[aria-invalid="true"]')).toHaveCount(0);
    await expect(this.configurationSection.getByRole('alert')).toBeHidden();
    await expect(this.configurationSection.locator('p').filter({
      hasText: /invalid|must be|cannot be|in the past|end.*before|start.*after/i
    })).toBeHidden();
    for (const label of ['Start Date*', 'End Date*'] as const) {
      await expect.poll(() => this.scheduleInput(label).evaluate(input => (input as HTMLInputElement).validity.valid)).toBe(true);
    }
  }

  async expectConfigurationContinueEnabled(): Promise<void> {
    await expect(this.configurationSection).toBeVisible();
    await this.expectContinueEnabled();
  }

  async continueToPreview(): Promise<void> {
    await this.expectScheduleValidationCleared();
    await this.expectConfigurationContinueEnabled();
    await this.main.getByRole('button', { name: 'Continue', exact: true }).click();
    await this.expectPreviewLoaded();
  }

  private get previewSection() {
    return this.main.getByRole('heading', { name: 'Preview & Publish', exact: true, level: 2 })
      .locator('..').locator('..');
  }

  private previewSummaryRow(label: string) {
    return this.previewSection.getByText(label, { exact: true }).locator('..');
  }

  async expectPreviewScheduleDates(startValue: string, endValue: string): Promise<void> {
    // The portal's en-US calendar summary omits leading zeroes.
    const format = (value: string) => `${Number(value.slice(5, 7))}/${Number(value.slice(8, 10))}/${value.slice(0, 4)}`;
    await expect(this.previewSummaryRow('Schedule').getByText(`${format(startValue)} - ${format(endValue)}`, { exact: true })).toBeVisible();
  }

  async expectWatchPreviewDuration(minutes: number): Promise<void> {
    await expect(this.previewSummaryRow('Duration').getByText(`${minutes} minutes`, { exact: true })).toBeVisible();
  }

  async expectPreviewLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/dashboard\/campaigns\/new\/$/);
    await expect(this.previewSection).toBeVisible();
    await expect(this.main.getByRole('heading', { name: 'Live Preview', exact: true, level: 3 })).toBeVisible();
    await this.expectPreviewLanguageDefault();
  }

  async expectPreviewSummary(expectedData: CampaignPreviewSummary): Promise<void> {
    const fields = {
      Brand: expectedData.brand,
      'Campaign Name': expectedData.campaignName,
      'Campaign Type': expectedData.campaignType,
      Tasks: expectedData.tasks,
      'Quest Type': expectedData.questType,
      Reward: expectedData.rewardName,
      Streamers: expectedData.streamers,
      'Age Restrictions by Country': expectedData.ageRestrictions
    };
    for (const [label, value] of Object.entries(fields)) {
      await expect(this.previewSummaryRow(label).getByText(value, { exact: true })).toBeVisible();
    }
    await this.expectPreviewScheduleDates(expectedData.startValue, expectedData.endValue);
    const livePreview = this.main.getByRole('heading', { name: 'Live Preview', exact: true, level: 3 })
      .locator('..').locator('..');
    await expect(livePreview.getByText(expectedData.rewardValue, { exact: true })).toBeVisible();
  }

  async expectPublishCampaignEnabled(): Promise<void> {
    const publish = this.main.getByRole('button', { name: 'Publish Campaign', exact: true });
    await expect(publish).toBeVisible();
    await expect(publish).toBeEnabled();
  }

  async publishCampaign(campaignName: string): Promise<{ notification: string; url: string }> {
    if (!/^Auto\.Campaign\.LinkAccount\.\d{8}\.\d{6}$/.test(campaignName)) {
      throw new Error('Publication requires an Auto.Campaign.LinkAccount.YYYYMMDD.HHMMSS name.');
    }
    await expect(this.previewSummaryRow('Campaign Name').getByText(campaignName, { exact: true })).toBeVisible();
    await this.expectPublishCampaignEnabled();
    const notifications = this.page.getByRole('region', { name: 'Notifications alt+T', exact: true });
    const confirmation = this.page.getByRole('dialog').filter({
      has: this.page.getByRole('heading', { name: /campaign.*confirm|confirm.*campaign|publish/i })
    });
    // This is the only Publish click. Never retry submission after a failed verification.
    await this.main.getByRole('button', { name: 'Publish Campaign', exact: true }).click();
    await expect.poll(async () => (await confirmation.count()) > 0 ||
      /campaign|success|error|failed/i.test(await notifications.innerText()) ||
      !this.page.url().includes('/campaigns/new/')).toBe(true);
    if (await confirmation.count()) {
      await expect(confirmation.getByText(campaignName, { exact: true })).toBeVisible();
      await confirmation.getByRole('button', { name: /^(confirm|publish campaign|publish)$/i }).click();
      await expect(confirmation).toHaveCount(0);
    }
    await expect(notifications.getByRole('listitem')).not.toHaveCount(0);
    const notification = (await notifications.innerText()).trim();
    console.log('Publication result:', JSON.stringify({ campaignName, notification, url: this.page.url() }));
    await expect(notifications.getByText('Campaign created successfully', { exact: true })).toBeVisible();
    await this.expectLoaded();
    return { notification, url: this.page.url() };
  }

  // Drop has a separate wizard: no dated schedule and no Quest task panel.
  async configureDropMechanics(expected: {
    campaignName: string; rewardName: string; username: string; allocation: number;
  }): Promise<void> {
    const name = this.main.getByPlaceholder('e.g., Welcome Drop Campaign', { exact: true });
    await expect(name).toBeVisible();
    await name.fill(expected.campaignName);
    await name.blur();
    await expect(name).toHaveValue(expected.campaignName);
    const reward = this.main.getByRole('button').filter({
      has: this.page.getByRole('heading', { name: expected.rewardName, exact: true })
    });
    await expect(reward).toHaveCount(1);
    await reward.click();
    const streamer = this.main.getByRole('button').filter({
      has: this.page.getByText(expected.username, { exact: true })
    });
    await expect(streamer).toHaveCount(1);
    await streamer.click();
    await expect(streamer.getByRole('checkbox')).toBeChecked();
    await streamer.getByRole('spinbutton').fill(String(expected.allocation));
    await this.expectContinueEnabled();
  }

  async expectDropMechanicsRetained(expected: {
    campaignName: string; rewardName: string; username: string; allocation: number;
  }): Promise<void> {
    await expect(this.main.getByPlaceholder('e.g., Welcome Drop Campaign', { exact: true }))
      .toHaveValue(expected.campaignName);
    const streamer = this.main.getByRole('button').filter({
      has: this.page.getByText(expected.username, { exact: true })
    });
    await expect(streamer.getByRole('checkbox')).toBeChecked();
    await expect(streamer.getByRole('spinbutton')).toHaveValue(String(expected.allocation));
    // The exact reward heading and checkmark distinguish this from the other visible cards.
    const reward = this.main.getByRole('button').filter({
      has: this.page.getByRole('heading', { name: expected.rewardName, exact: true })
    });
    await expect(reward).toHaveCount(1);
    await expect(reward.getByRole('img')).toHaveCount(1);
    await this.expectContinueEnabled();
  }

  async continueDropToConfiguration(username: string): Promise<void> {
    const streamer = this.main.getByRole('button').filter({
      has: this.page.getByText(username, { exact: true })
    });
    await expect(streamer.getByRole('checkbox')).toBeChecked();
    await expect(this.main.getByText('1 selected', { exact: true })).toBeVisible();
    await this.expectContinueEnabled();
    const eligibility = this.page.waitForResponse(r => r.request().method() === 'POST' &&
      /^\/api\/v1\/operator\/[^/]+\/streamers\/eligibility\/check\/$/.test(new URL(r.url()).pathname),
    { timeout: 45_000 });
    await this.main.getByRole('button', { name: 'Continue', exact: true }).click();
    const response = await eligibility;
    expect(response.ok()).toBe(true);
    const result = await response.json();
    expect(result.status).toBe(true);
    expect(result.data).toHaveLength(1);
    console.log('Streamer runtime eligibility:', JSON.stringify({ username, eligible: result.data[0].eligible }));
    expect(result.data[0].eligible, `${username} must currently be eligible; never bypass an existing campaign`).toBe(true);
    await this.expectConfigurationLoaded();
    await this.expectDefaultCountryAndAge();
    await expect(this.main.locator('input[type="datetime-local"]')).toHaveCount(0);
  }

  async expectDropPreview(expected: {
    brand: string; rewardName: string; rewardValue: string; allocation: number;
    country: string; age: string;
  }): Promise<string> {
    await this.expectPreviewLoaded();
    const fields = {
      Brand: expected.brand, Reward: `${expected.rewardName} (${expected.rewardValue})`,
      'Campaign Type': 'drop', 'Drop Mode': 'engagement', 'Watch Threshold': '20 minutes',
      Streamers: '1 selected', 'Total Allocation': `${expected.allocation} / 100`,
      'Cooldown Period': '7 Days', 'Age Restrictions by Country': `${expected.country} ${expected.age}`,
      Schedule: 'Always Active'
    };
    for (const [label, value] of Object.entries(fields)) {
      await expect(this.previewSummaryRow(label).getByText(value, { exact: true })).toBeVisible();
    }
    // Record the product display discrepancy; never assert the hardcoded name is correct.
    return (await this.previewSummaryRow('Campaign Name').innerText()).replace(/^Campaign Name\s*/, '').trim();
  }

  async publishDropCampaign(campaignName: string): Promise<{ notification: string; id: string; status: string }> {
    if (!/^Auto\.Campaign\.Drop\.[A-Za-z0-9.]+$/.test(campaignName)) {
      throw new Error('Drop publication requires a unique Auto.Campaign.Drop name');
    }
    await this.expectPublishCampaignEnabled();
    const result = this.page.waitForResponse(response => response.request().method() === 'POST' &&
      /^\/api\/v1\/operator\/[^/]+\/campaigns\/$/.test(new URL(response.url()).pathname));
    const confirmation = this.page.getByRole('dialog').filter({
      has: this.page.getByRole('heading', { name: /campaign.*confirm|confirm.*campaign|publish/i })
    });
    const notifications = this.page.getByRole('region', { name: 'Notifications alt+T', exact: true });
    let responded = false;
    void result.then(() => { responded = true; }, () => {});
    // Exactly one Publish click; no retries or fallback publication.
    await this.main.getByRole('button', { name: 'Publish Campaign', exact: true }).click();
    await expect.poll(async () => responded || (await confirmation.count()) > 0, { timeout: 30_000 }).toBe(true);
    if (await confirmation.count()) {
      await expect(confirmation.getByText(campaignName, { exact: true })).toBeVisible();
      await confirmation.getByRole('button', { name: /^(confirm|publish campaign|publish)$/i }).click();
    }
    const response = await result;
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.success).toBe(true);
    const record = body.data;
    const id = record.campaign_id ?? record.id;
    expect(typeof id).toBe('string');
    this.ownedDropIds.set(id, campaignName);
    console.log('Drop creation response:', JSON.stringify({ id, campaignName, status: record.status }));
    await expect(notifications.getByText('Campaign created successfully', { exact: true })).toBeVisible();
    await this.expectLoaded();
    expect(typeof id).toBe('string');
    return { notification: 'Campaign created successfully', id, status: record.status };
  }

  async expectSavedDrop(expected: {
    id: string; campaignName: string; brand: string; rewardName: string; rewardValue: string;
    username: string; allocation: number; country: string; age: string;
  }): Promise<void> {
    // Register before View: dates are omitted for Always Active Drops, and the modal
    // intentionally has no dated Schedule section. Verify the persisted contract too.
    const response = this.page.waitForResponse(r => r.request().method() === 'GET' &&
      new URL(r.url()).pathname.endsWith(`/campaigns/${expected.id}/`));
    await this.openCampaignDetails(expected.campaignName);
    const saved = await response;
    expect(saved.ok()).toBe(true);
    const body = await saved.json();
    expect(body.success).toBe(true);
    const record = body.data;
    expect(record.id).toBe(expected.id);
    expect(record.name).toBe(expected.campaignName);
    expect(record.type).toBe('drop');
    expect(record.status).toBe('live');
    expect(record.start_date ?? null, 'Always Active Drop has no start date').toBeNull();
    expect(record.end_date ?? null, 'Always Active Drop has no end date').toBeNull();
    expect(record.timezone).toBe('UTC');
    expect(record.drop_mode).toBe('engagement');
    expect(record.engagement_threshold_mins).toBe(20);
    expect(record.cooldown_period).toBe(168);
    expect(record.drop_allocations).toHaveLength(1);
    expect(record.drop_allocations[0]).toMatchObject({
      streamer_username: expected.username, assigned: expected.allocation
    });
    const dialog = this.campaignDetailsDialog;
    const field = (label: string) => dialog.getByText(label, { exact: true }).locator('..');
    for (const [label, value] of Object.entries({
      'Campaign Name': expected.campaignName, 'Campaign ID': expected.id, Type: 'Loco Drops',
      Brand: expected.brand, Reward: `${expected.rewardName} (${expected.rewardValue})`,
      'Drop Mode': 'Engagement', 'Watch Threshold': '20 minutes', 'Cooldown Period': '168 Hours (7 Days)'
    })) {
      await expect(field(label).locator(':scope > p + p')).toHaveText(value);
    }
    await expect(field('Status').getByText('Live', { exact: true })).toBeVisible();
    const allocations = dialog.getByRole('heading', { name: 'Drop Allocations', exact: true }).locator('..');
    await expect(allocations.getByText(expected.username, { exact: true })).toBeVisible();
    await expect(allocations.getByText(`${expected.allocation} drops`, { exact: true })).toBeVisible();
    const age = dialog.getByRole('heading', { name: 'Age Restrictions by Country (1)', exact: true }).locator('..');
    await expect(age.getByText(expected.country, { exact: true })).toBeVisible();
    await expect(age.getByText(expected.age, { exact: true })).toBeVisible();
    await this.closeCampaignDetails();
  }

  async deactivateOwnedDrop(campaignName: string, id: string): Promise<void> {
    if (this.ownedDropIds.get(id) !== campaignName) {
      throw new Error('Only the exact Drop ID and name created by this Page Object instance may be deactivated');
    }
    const row = this.getCampaignRow(campaignName);
    await expect(row).toHaveCount(1);
    await expect(row.getByText(id, { exact: true })).toBeVisible();
    await expect(row.getByRole('cell', { name: 'Loco Drops', exact: true })).toBeVisible();
    await expect(row.getByRole('cell', { name: 'Live', exact: true })).toBeVisible();
    await row.getByRole('button').click();
    let responded = false;
    const result = this.page.waitForResponse(r => r.request().method() === 'DELETE' &&
      new URL(r.url()).pathname.endsWith(`/campaigns/${id}/`), { timeout: 30_000 })
      .then(r => { responded = true; return r; }, () => null);
    await this.page.getByRole('menu').getByRole('menuitem', { name: 'Deactivate', exact: true }).click();
    const dialog = this.page.getByRole('dialog', {
      name: 'Are you sure you want to deactivate this Loco Drops?', exact: true
    });
    await expect.poll(async () => responded || (await dialog.count()) > 0, { timeout: 30_000 }).toBe(true);
    if (await dialog.count()) {
      await dialog.getByRole('button', { name: 'Deactivate', exact: true }).click();
      await expect(dialog).toHaveCount(0);
    }
    const response = await result;
    expect(response, 'Expected one successful deactivation response for the owned Drop ID').not.toBeNull();
    expect(response!.ok()).toBe(true);
    await expect(row).toHaveCount(0);
    await this.deactivatedFilter.click();
    await this.expectOwnedDropDeactivated(campaignName, id);
  }

  async expectOwnedDropDeactivated(campaignName: string, id: string): Promise<void> {
    if (this.ownedDropIds.get(id) !== campaignName) throw new Error('Drop ownership mismatch');
    await this.expectCampaignDeactivated(campaignName);
    const row = this.getCampaignRow(campaignName);
    await expect(row.getByText(id, { exact: true })).toBeVisible();
    await expect(row.getByRole('cell', { name: 'Loco Drops', exact: true })).toBeVisible();
  }

  async continueConfiguredQuestToConfiguration(): Promise<void> {
    await expect(this.main.getByText('1 of 1 task configured', { exact: true })).toBeVisible();
    await this.expectContinueEnabled();
    await this.main.getByRole('button', { name: 'Continue', exact: true }).click();
    await this.expectConfigurationLoaded();
  }

  async publishOwnedQuestOnce(campaignName: string): Promise<{ id: string; status: string; notification: string }> {
    if (!/^Auto\.Campaign\.(Watch|Follow|Chats|Stickers)\.\d{8}\.\d{6}\.[a-f0-9]{8}$/.test(campaignName)) {
      throw new Error('A unique automation Quest name is required');
    }
    await expect(this.previewSummaryRow('Campaign Name').getByText(campaignName, { exact: true })).toBeVisible();
    await this.expectPublishCampaignEnabled();
    const result = this.page.waitForResponse(r => r.request().method() === 'POST' &&
      /^\/api\/v1\/operator\/[^/]+\/campaigns\/$/.test(new URL(r.url()).pathname), { timeout: 45_000 });
    const confirmation = this.page.getByRole('dialog').filter({
      has: this.page.getByRole('heading', { name: /campaign.*confirm|confirm.*campaign|publish/i })
    });
    let responded = false;
    void result.then(() => { responded = true; }, () => {});
    await this.main.getByRole('button', { name: 'Publish Campaign', exact: true }).click();
    await expect.poll(async () => responded || await confirmation.count() > 0, { timeout: 45_000 }).toBe(true);
    if (await confirmation.count()) {
      await expect(confirmation.getByText(campaignName, { exact: true })).toBeVisible();
      await confirmation.getByRole('button', { name: /^(confirm|publish campaign|publish)$/i }).click();
    }
    const response = await result;
    const body = await response.json();
    const id = body.data?.campaign_id ?? body.data?.id;
    // Capture ownership before any later UI assertion can fail.
    if (response.status() === 201 && typeof id === 'string') this.ownedQuestIds.set(id, campaignName);
    console.log('Quest publication:', JSON.stringify({ campaignName, id, status: body.data?.status }));
    expect(response.status()).toBe(201);
    expect(body.success).toBe(true);
    expect(typeof id).toBe('string');
    const notification = 'Campaign created successfully';
    await expect(this.page.getByRole('region', { name: 'Notifications alt+T', exact: true })
      .getByText(notification, { exact: true })).toBeVisible();
    await this.expectLoaded();
    return { id, status: body.data.status, notification };
  }

  async expectSavedWatchQuest(expected: ExpectedCampaignDetails & {
    id: string; username: string; minutes: number; startValue: string; endValue: string;
  }): Promise<void> {
    await this.expectSavedStreamerQuest(expected);
  }

  async expectSavedStreamerQuest(expected: ExpectedCampaignDetails & {
    id: string; username: string; minutes?: number; quantity?: number; startValue: string; endValue: string;
  }): Promise<void> {
    const row = this.getCampaignRow(expected.campaignName);
    await expect(row.getByText(expected.id, { exact: true })).toBeVisible();
    const status = await this.expectCampaignRow(expected.campaignName, { type: expected.type });
    expect(status.toLowerCase()).toBe('scheduled');
    const response = this.page.waitForResponse(r => r.request().method() === 'GET' &&
      new URL(r.url()).pathname.endsWith(`/campaigns/${expected.id}/`));
    await this.openCampaignDetails(expected.campaignName);
    const saved = await response;
    expect(saved.ok()).toBe(true);
    const record = (await saved.json()).data;
    expect(record.id).toBe(expected.id);
    expect(record.name).toBe(expected.campaignName);
    expect(record.type).toBe('quest');
    expect(record.status).toBe('scheduled');
    expect(record.tasks).toHaveLength(1);
    if (expected.questType === 'Watch X Minutes') {
      expect(record.tasks[0]).toMatchObject({ quest_type: 'watch_minutes', quest_watch_duration_mins: expected.minutes });
    } else if (expected.questType !== 'Follow Streamers') {
      expect(record.tasks[0].quantity).toBe(expected.quantity);
    }
    expect(record.tasks[0].quest_streamers).toHaveLength(1);
    expect(record.tasks[0].quest_streamers[0].streamer_username).toBe(expected.username);
    expect(new Date(record.start_date).toISOString()).toBe(new Date(`${expected.startValue}:00Z`).toISOString());
    expect(new Date(record.end_date).toISOString()).toBe(new Date(`${expected.endValue}:00Z`).toISOString());
    expect(record.timezone).toBe('UTC');
    await this.expectCampaignDetails(expected, status);
    const preview = { username: expected.username, rewardValue: expected.rewardValue };
    if (expected.questType === 'Watch X Minutes') {
      await this.expectWatchLivePreview({ ...preview, minutes: expected.minutes! }, this.campaignDetailsDialog);
    } else if (expected.questType === 'Follow Streamers') {
      await this.expectFollowLivePreview(preview, this.campaignDetailsDialog);
    } else if (expected.questType === 'Send chats on stream') {
      await this.expectChatLivePreview({ ...preview, quantity: expected.quantity! }, this.campaignDetailsDialog);
    } else if (expected.questType === 'Send stickers on stream') {
      await this.expectStickerLivePreview({ ...preview, quantity: expected.quantity! }, this.campaignDetailsDialog);
    } else {
      throw new Error('Unsupported streamer Quest type');
    }
    await this.closeCampaignDetails();
  }

  async deactivateOwnedQuestById(campaignName: string, id: string): Promise<void> {
    if (this.ownedQuestIds.get(id) !== campaignName) throw new Error('Quest ID/name is not owned by this test');
    const row = this.getCampaignRow(campaignName);
    await expect(row).toHaveCount(1);
    await expect(row.getByText(id, { exact: true })).toBeVisible();
    await expect(row.getByRole('cell', { name: 'Loco Rewards', exact: true })).toBeVisible();
    await expect(row.getByRole('cell', { name: /^scheduled$/i })).toBeVisible();
    await row.getByRole('button').click();
    const result = this.page.waitForResponse(r => r.request().method() === 'DELETE' &&
      new URL(r.url()).pathname.endsWith(`/campaigns/${id}/`), { timeout: 30_000 });
    await this.page.getByRole('menu').getByRole('menuitem', { name: 'Deactivate', exact: true }).click();
    const dialog = this.page.getByRole('dialog', { name: 'Deactivate Campaign', exact: true });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Deactivate', exact: true }).click();
    expect((await result).ok()).toBe(true);
    await expect(dialog).toHaveCount(0);
    await expect(row).toHaveCount(0);
  }

  async expectOwnedQuestDeactivated(campaignName: string, id: string): Promise<void> {
    if (this.ownedQuestIds.get(id) !== campaignName) throw new Error('Quest ownership mismatch');
    await this.deactivatedFilter.click();
    await this.expectCampaignDeactivated(campaignName);
    await expect(this.getCampaignRow(campaignName).getByText(id, { exact: true })).toBeVisible();
  }

  async publishOwnedQuest(campaignName: string): Promise<void> {
    await this.publishCampaign(campaignName);
    this.ownedBusinessCampaigns.add(campaignName);
  }

  async deactivateOwnedCampaign(campaignName: string): Promise<void> {
    if (!this.ownedBusinessCampaigns.has(campaignName)) throw new Error('Only a campaign published by this test may be deactivated');
    const row = this.getCampaignRow(campaignName);
    await expect(row).toHaveCount(1);
    await row.getByRole('button').click();
    await this.page.getByRole('menu').getByRole('menuitem', { name: 'Deactivate', exact: true }).click();
    const dialog = this.page.getByRole('dialog').filter({
      has: this.page.getByRole('heading', { name: /^Deactivate Campaign$/i })
    });
    await expect.poll(async () => (await dialog.count()) > 0 || (await row.count()) === 0).toBe(true);
    if (await dialog.count()) {
      await dialog.getByRole('button', { name: /^(Deactivate|Confirm|Yes, Deactivate|Deactivate Campaign)$/i }).click();
      await expect(dialog).toHaveCount(0);
    }
    await expect(row).toHaveCount(0);
    await this.deactivatedFilter.click();
    await this.expectCampaignDeactivated(campaignName);
  }

  async expectCampaignDeactivated(campaignName: string): Promise<void> {
    const row = this.getCampaignRow(campaignName);
    await expect(row).toHaveCount(1);
    await expect(row.getByRole('cell', { name: /^deactivated$/i })).toBeVisible();
  }

  async expectPublishedCampaign(campaignName: string, startValue: string, endValue: string): Promise<void> {
    const row = this.main.getByRole('table').getByRole('row').filter({
      has: this.page.getByText(campaignName, { exact: true })
    });
    await expect(row).toHaveCount(1);
    await expect(row.getByText(campaignName, { exact: true })).toBeVisible();
    await expect(row.getByRole('cell', { name: 'Loco Rewards', exact: true })).toBeVisible();
    await expect(row.getByRole('cell', { name: 'scheduled', exact: true })).toBeVisible();

    // Listing has Last Modified, not schedule. Inspect only the exact record's read-only View.
    await row.getByRole('button').click();
    const menu = this.page.getByRole('menu');
    await expect(menu.getByRole('menuitem', { name: 'View', exact: true })).toBeVisible();
    console.log('Available campaign actions:', await menu.getByRole('menuitem').allTextContents());
    await menu.getByRole('menuitem', { name: 'View', exact: true }).click();
    const details = this.page.getByRole('dialog', { name: 'Campaign Details', exact: true });
    const field = (label: string) => details.getByText(label, { exact: true }).locator('..');
    await expect(field('Campaign Name').locator('p').last()).toHaveText(campaignName);
    await expect(field('Type').locator('p').last()).toHaveText('Loco Rewards');
    await expect(field('Status').getByText('Scheduled', { exact: true })).toBeVisible();
    const format = (value: string) => {
      const [year, month, day] = value.slice(0, 10).split('-');
      return `${day}/${month}/${year}, ${value.slice(11, 16)}:00 (UTC+00:00 - Coordinated Universal Time)`;
    };
    await expect(field('Start Time').locator('p').last()).toHaveText(format(startValue));
    await expect(field('End Time').locator('p').last()).toHaveText(format(endValue));
    await expect(field('Timezone').locator('p').last()).toHaveText('UTC+00:00 - Coordinated Universal Time');
    await expect(field('Quest Type').locator('p').last()).toHaveText('Link Account');
    await details.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(details).toHaveCount(0);
    await this.expectLoaded();
  }

  async expectPublishedCampaignPersists(campaignName: string, startValue: string, endValue: string): Promise<void> {
    await this.page.reload();
    await this.expectLoaded();
    await this.expectPublishedCampaign(campaignName, startValue, endValue);
  }

  getCampaignRow(name: string) {
    return this.main.getByRole('table').getByRole('row').filter({
      has: this.page.getByText(name, { exact: true })
    });
  }

  async expectCampaignRow(name: string, expected: { type: string }): Promise<string> {
    const row = this.getCampaignRow(name);
    await expect(row).toHaveCount(1);
    await expect(row.getByText(name, { exact: true })).toBeVisible();
    await expect(row.getByRole('cell', { name: expected.type, exact: true })).toBeVisible();
    // Resolve the Status column from its header instead of hardcoding its position/value.
    const header = this.main.getByRole('table').locator('thead').getByRole('cell', { name: 'Status', exact: true });
    const column = await header.evaluate(cell => Array.from(cell.parentElement!.children).indexOf(cell));
    const statusCell = row.getByRole('cell').nth(column);
    await expect(statusCell).toHaveText(/\S+/);
    return (await statusCell.textContent())!.trim();
  }

  get campaignDetailsDialog() {
    return this.page.getByRole('dialog', { name: 'Campaign Details', exact: true });
  }

  private campaignDetailsField(label: string) {
    if (label === 'Reward' || label === 'Quest Type') {
      return this.campaignDetailsDialog.getByRole('heading', { name: 'Campaign Mechanics', exact: true, level: 3 })
        .locator('..').getByText(label, { exact: true }).locator('..');
    }
    return this.campaignDetailsDialog.getByText(label, { exact: true }).locator('..');
  }

  async openCampaignDetails(name: string): Promise<void> {
    const row = this.getCampaignRow(name);
    await expect(row).toHaveCount(1);
    await row.getByRole('button').click();
    await this.page.getByRole('menu').getByRole('menuitem', { name: 'View', exact: true }).click();
    await this.expectCampaignDetailsLoaded(name);
  }

  async expectCampaignDetailsLoaded(name: string): Promise<void> {
    await expect(this.campaignDetailsDialog).toBeVisible();
    await expect(this.campaignDetailsDialog.getByRole('heading', { name: 'Campaign Details', exact: true, level: 2 })).toBeVisible();
    await expect(this.campaignDetailsField('Campaign Name').locator(':scope > p + p')).toHaveText(name);
    await expect(this.page).toHaveURL(/\/dashboard\/campaigns\/$/);
  }

  async expectCampaignDetails(expected: ExpectedCampaignDetails, listingStatus: string): Promise<void> {
    await this.expectCampaignDetailsLoaded(expected.campaignName);
    const fields = {
      Brand: expected.brand, Type: expected.type, 'Quest Type': expected.questType,
      Reward: expected.rewardName, Tasks: expected.taskCount, Timezone: expected.timezone,
      'Start Time': expected.startTime, 'End Time': expected.endTime
    };
    for (const [label, value] of Object.entries(fields)) {
      await expect(this.campaignDetailsField(label).locator(':scope > p + p')).toHaveText(value);
    }
    await expect.poll(async () => (await this.campaignDetailsField('Status').locator(':scope > span').innerText())
      .trim().toLowerCase()).toBe(listingStatus.toLowerCase());
    await expect(this.campaignDetailsField('Campaign ID').locator(':scope > p + p')).toHaveText(/\S+/);
    await expect(this.campaignDetailsField('Created At').locator(':scope > p + p')).toHaveText(/\S+/);
    const languages = this.campaignDetailsDialog.getByRole('heading', { name: 'Supported Languages', exact: true, level: 3 }).locator('..');
    await expect(languages.locator('span')).toHaveText([expected.language]);
    const age = this.campaignDetailsDialog.getByRole('heading', { name: 'Age Restrictions by Country (1)', exact: true, level: 3 }).locator('..');
    await expect(age.getByText(expected.country, { exact: true })).toBeVisible();
    await expect(age.getByText(expected.age, { exact: true })).toBeVisible();
    const preview = this.campaignDetailsDialog.getByRole('heading', { name: 'Live Preview', exact: true, level: 3 })
      .locator('..').locator('..');
    await expect(preview.getByText(expected.rewardValue, { exact: true })).toBeVisible();
    await expect(preview.getByRole('combobox')).toHaveText(`${expected.language} (default)`);
  }

  async closeCampaignDetails(): Promise<void> {
    await this.campaignDetailsDialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(this.campaignDetailsDialog).toHaveCount(0);
    await this.expectLoaded();
  }

  async discardCampaignDraftFromPreview(): Promise<void> {
    await expect(this.previewSection).toBeVisible();
    await this.main.getByRole('button', { name: 'Back', exact: true }).click();
    await this.expectConfigurationLoaded();
    await this.returnFromConfigurationToListing();
  }

  async discardUnsavedCampaignFromAnyStep(): Promise<void> {
    await this.main.getByRole('button', { name: 'Back to Campaigns', exact: true }).click();
    const dialog = this.page.getByRole('dialog', { name: 'Do you want to save this campaign as a Draft?', exact: true });
    await expect.poll(async () => (await dialog.count()) > 0 || (await this.heading.count()) > 0).toBe(true);
    if (await dialog.count()) {
      // Observed Cancel discards the unsaved campaign; never Save As Draft.
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
      await expect(dialog).toHaveCount(0);
    }
    await this.expectLoaded();
  }

  async expectActiveCampaignsZero(): Promise<void> {
    await expect(this.main.getByRole('heading', { name: 'Active Campaigns', exact: true, level: 3 })).toBeVisible();
    await expect(this.main.getByRole('heading', { name: '0', exact: true, level: 2 })).toBeVisible();
  }

  async expectCampaignAbsent(name: string): Promise<void> {
    await this.expectLoaded();
    await expect(this.main.getByRole('heading', { name, exact: true })).toHaveCount(0);
    await expect(this.main.getByText(name, { exact: true })).toHaveCount(0);
  }

  private get activeCampaignCount() {
    // The inspected card has an icon/title wrapper beside its count heading.
    return this.main.getByRole('heading', { name: 'Active Campaigns', exact: true, level: 3 })
      .locator('..').locator('..').getByRole('heading', { level: 2 });
  }

  async expectListingReadyAfter(action: () => Promise<void>): Promise<void> {
    // Register both waits before navigation; the table and summary load separately.
    // Consume complete bodies in the predicates, before navigation can cancel
    // hydration responses. Ignore revalidation started by the preceding page.
    const started = new Set<Request>();
    const track = (request: Request) => { started.add(request); };
    this.page.on('request', track);
    let listing: { success: boolean; data: unknown[] } | undefined;
    let summary: { success: boolean; data?: { campaign_metrics?: { total_active_campaigns?: number } } } | undefined;
    try {
      const campaignsResponse = this.page.waitForResponse(async response => {
        const url = new URL(response.url());
        if (!(started.has(response.request()) && response.request().method() === 'GET' &&
          /^\/api\/v1\/operator\/[^/]+\/campaigns\/$/.test(url.pathname) &&
          url.searchParams.get('status') === 'draft,live,scheduled,active,ended,completed,failed,in_progress')) return false;
        if (!response.ok()) return true;
        try { listing = await response.json(); return true; } catch { return false; }
      });
      const analyticsResponse = this.page.waitForResponse(async response => {
        const url = new URL(response.url());
        if (!started.has(response.request()) || response.request().method() !== 'GET' ||
          !/^\/api\/v1\/operator\/[^/]+\/analytics\/$/.test(url.pathname) ||
          url.searchParams.get('date_range') !== '30d' ||
          !url.searchParams.get('metrics')?.split(',').includes('campaigns')) {
          return false;
        }
        const campaigns = await campaignsResponse;
        if (url.pathname !== new URL(campaigns.url()).pathname.replace(/campaigns\/$/, 'analytics/')) return false;
        if (!response.ok()) return true;
        try { summary = await response.json(); return true; } catch { return false; }
      });
      const [campaigns, analytics] = await Promise.all([campaignsResponse, analyticsResponse, action()]);
      expect(campaigns.ok()).toBe(true);
      expect(analytics.ok()).toBe(true);
      expect(listing?.success).toBe(true);
      expect(Array.isArray(listing?.data)).toBe(true);
      expect(summary?.success).toBe(true);
      const count = summary?.data?.campaign_metrics?.total_active_campaigns;
      expect(Number.isInteger(count) && count! >= 0).toBe(true);
      await this.expectLoaded();
      await expect(this.activeCampaignCount).toHaveText(String(count));
      if (listing!.data.length === 0) {
        await this.expectEmptyState();
        await expect(this.main.getByRole('table')).toHaveCount(0);
      } else {
        await expect(this.main.getByRole('table')).toBeVisible();
        await expect(this.main.getByRole('table').locator('tbody').getByRole('row')).not.toHaveCount(0);
      }
    } finally {
      this.page.off('request', track);
    }
  }

  async captureListingState(): Promise<{ rowCount: number; activeCount: string }> {
    await this.expectLoaded();
    return {
      rowCount: await this.main.getByRole('table').getByRole('row').count(),
      activeCount: await this.activeCampaignCount.innerText()
    };
  }

  async expectListingUnchanged(baseline: { rowCount: number; activeCount: string }): Promise<void> {
    await this.expectLoaded();
    await expect(this.main.getByRole('table').getByRole('row')).toHaveCount(baseline.rowCount);
    await expect(this.activeCampaignCount).toHaveText(baseline.activeCount);
  }

  async backToCampaigns(): Promise<void> {
    await this.main.getByRole('button', { name: 'Back to Campaigns', exact: true }).click();
    await this.expectLoaded();
  }

  async expectEmptyState(): Promise<void> {
    await expect(this.main.getByRole('heading', { name: 'No campaigns yet', exact: true, level: 3 })).toBeVisible();
    await expect(this.main.getByText('Create your first campaign to start engaging users', { exact: true })).toBeVisible();
  }
}
