import { expect, type Page } from '@playwright/test';

export type CampaignType = 'LOCO REWARDS' | 'LOCO DROPS' | 'LOCO BATTLES';
export type CampaignPrerequisiteAction = 'Add Streamers' | 'Add Rewards';
export type QuestType = 'Link Account' | 'Watch X Minutes' | 'Follow Streamers' | 'Send chats on stream' | 'Send stickers on stream';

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
    return this.main.getByRole('tabpanel', { name: 'Task 1', exact: true });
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

  async expectRewardAvailable(rewardName: string, details?: { value: string; bonusCode: string; usage: string }): Promise<void> {
    await expect(this.taskPanel.getByPlaceholder('Search rewards', { exact: true })).toBeVisible();
    const card = this.taskPanel.getByRole('button').filter({
      has: this.page.getByRole('heading', { name: rewardName, exact: true, level: 4 })
    });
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
    await expect(this.main.getByRole('combobox')).toHaveText('English (default)');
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
