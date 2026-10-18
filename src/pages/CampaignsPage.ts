import { expect, type Page } from '@playwright/test';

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
    await expect(this.main.getByRole('combobox').filter({ hasText: /^English \(default\)$/ })).toBeVisible();
  }

  async configureLinkAccountTask(campaignName: string, rewardName: string): Promise<void> {
    await this.fillCampaignName(campaignName);
    await this.selectQuestType('Link Account');
    await this.taskPanel.getByRole('button').filter({
      has: this.page.getByRole('heading', { name: rewardName, exact: true, level: 4 })
    }).click();
    await this.expectTaskConfigured();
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

  async expectPreviewLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/dashboard\/campaigns\/new\/$/);
    await expect(this.previewSection).toBeVisible();
    await expect(this.main.getByRole('heading', { name: 'Live Preview', exact: true, level: 3 })).toBeVisible();
    await this.expectPreviewLanguageDefault();
  }

  async expectPreviewSummary(expectedData: CampaignPreviewSummary): Promise<void> {
    const formatDate = (value: string) => {
      const [year, month, day] = value.slice(0, 10).split('-');
      return `${month}/${day}/${year}`;
    };
    const fields = {
      Brand: expectedData.brand,
      'Campaign Name': expectedData.campaignName,
      'Campaign Type': expectedData.campaignType,
      Tasks: expectedData.tasks,
      'Quest Type': expectedData.questType,
      Reward: expectedData.rewardName,
      Streamers: expectedData.streamers,
      'Age Restrictions by Country': expectedData.ageRestrictions,
      Schedule: `${formatDate(expectedData.startValue)} - ${formatDate(expectedData.endValue)}`
    };
    for (const [label, value] of Object.entries(fields)) {
      await expect(this.previewSummaryRow(label).getByText(value, { exact: true })).toBeVisible();
    }
    const livePreview = this.main.getByRole('heading', { name: 'Live Preview', exact: true, level: 3 })
      .locator('..').locator('..');
    await expect(livePreview.getByText(expectedData.rewardValue, { exact: true })).toBeVisible();
  }

  async expectPublishCampaignEnabled(): Promise<void> {
    const publish = this.main.getByRole('button', { name: 'Publish Campaign', exact: true });
    await expect(publish).toBeVisible();
    await expect(publish).toBeEnabled();
  }

  async discardCampaignDraftFromPreview(): Promise<void> {
    await expect(this.previewSection).toBeVisible();
    await this.main.getByRole('button', { name: 'Back', exact: true }).click();
    await this.expectConfigurationLoaded();
    await this.returnFromConfigurationToListing();
  }

  async expectActiveCampaignsZero(): Promise<void> {
    await expect(this.main.getByRole('heading', { name: 'Active Campaigns', exact: true, level: 3 })).toBeVisible();
    await expect(this.main.getByRole('heading', { name: '0', exact: true, level: 2 })).toBeVisible();
  }

  async expectCampaignAbsent(name: string): Promise<void> {
    await this.expectLoaded();
    await expect(this.main.getByRole('heading', { name, exact: true })).toHaveCount(0);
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
