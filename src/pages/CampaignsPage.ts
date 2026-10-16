import { expect, type Page } from '@playwright/test';

export type CampaignType = 'LOCO REWARDS' | 'LOCO DROPS' | 'LOCO BATTLES';
export type CampaignPrerequisiteAction = 'Add Streamers' | 'Add Rewards';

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
