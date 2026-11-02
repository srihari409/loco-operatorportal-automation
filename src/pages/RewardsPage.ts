import { expect, type Page } from '@playwright/test';

export type CreateRewardDetails = {
  rewardName: string;
  rewardValueEnglish: string;
  rewardType: 'Free Spins' | 'Bonus Cash' | 'Virtual Currency' | 'Voucher';
  totalSupply: number;
  operatorBackendBonusCode: string;
};

export class RewardsPage {
  private readonly ownedRewards = new Set<string>();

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
    // This positional fallback only opens the same form; it never selects a record.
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

  async blurEmptyRequiredFields(): Promise<void> {
    for (const placeholder of ['e.g., Welcome 50 Spins', 'e.g., 50 Free Spins', 'e.g., 5000', 'e.g., NXS_FS_50']) {
      const input = this.addRewardDialog.getByPlaceholder(placeholder, { exact: true });
      await expect(input).toHaveValue('');
      await input.focus();
      await input.press('Tab');
    }
    await this.expectCreateRewardButtonDisabled();
  }

  async expectRequiredFieldErrors(): Promise<void> {
    for (const message of [
      'Reward Name is required',
      'English reward value is required',
      'Total Supply is required',
      'Operator Backend Bonus Code is required'
    ]) {
      await expect(this.addRewardDialog.getByText(message, { exact: true })).toBeVisible();
    }
    await this.expectCreateRewardButtonDisabled();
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

  async discardRewardDraft(trigger: 'Cancel' | 'Close' = 'Cancel'): Promise<void> {
    if (trigger === 'Cancel') {
      await this.addRewardDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    } else {
      await this.addRewardDialog.getByRole('heading', { name: 'Add New Reward', exact: true, level: 2 })
        .locator('..').getByRole('button').click();
    }
    const confirmation = this.page.getByRole('dialog', {
      name: 'Do you want to save this reward as a Draft?', exact: true
    });
    await expect(confirmation).toBeVisible();
    // This inspected Cancel discards changes. Never choose Save As Draft.
    await confirmation.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(confirmation).toHaveCount(0);
    await this.expectLoaded();
  }

  async closeAddRewardForm(): Promise<void> {
    // Verified header-scoped fallback for the unnamed X button.
    await this.addRewardDialog.getByRole('heading', { name: 'Add New Reward', exact: true, level: 2 })
      .locator('..').getByRole('button').click();
    await expect(this.addRewardDialog).toHaveCount(0);
    await this.expectLoaded();
  }

  async fillCreateRewardDetails(data: CreateRewardDetails): Promise<void> {
    const controlledCodes: Record<string, string> = {
      'Bonus Cash': 'LOCO_BONUS_DROP',
      'Virtual Currency': 'LOCO_FOLLOW_STREAMER',
      Voucher: 'LOCO_WATCH_STREAMER'
    };
    const approvedCode = data.rewardType === 'Free Spins'
      ? /^AUTO_FS_\d+$/.test(data.operatorBackendBonusCode)
      : controlledCodes[data.rewardType] === data.operatorBackendBonusCode;
    if (!data.rewardName.startsWith('Auto.Reward.') || !approvedCode) {
      throw new Error('Reward creation requires an automation-owned name and an approved type/code combination.');
    }
    if (data.rewardType === 'Free Spins') await this.expectDefaultRewardType();
    else await this.selectRewardType(data.rewardType);
    await this.addRewardDialog.getByPlaceholder('e.g., Welcome 50 Spins', { exact: true }).fill(data.rewardName);
    await this.addRewardDialog.getByPlaceholder('e.g., 50 Free Spins', { exact: true }).fill(data.rewardValueEnglish);
    await this.addRewardDialog.getByPlaceholder('e.g., 5000', { exact: true }).fill(String(data.totalSupply));
    await this.addRewardDialog.getByPlaceholder('e.g., NXS_FS_50', { exact: true }).fill(data.operatorBackendBonusCode);
  }

  private rewardInput(field: 'name' | 'value' | 'supply' | 'bonusCode') {
    const placeholders = {
      name: 'e.g., Welcome 50 Spins', value: 'e.g., 50 Free Spins',
      supply: 'e.g., 5000', bonusCode: 'e.g., NXS_FS_50'
    };
    return this.addRewardDialog.getByPlaceholder(placeholders[field], { exact: true });
  }

  async fillRewardField(field: 'name' | 'value' | 'supply' | 'bonusCode', value: string): Promise<void> {
    const input = this.rewardInput(field);
    await input.fill(value);
    await input.press('Tab');
    await expect(input).toHaveValue(value);
  }

  async expectRewardFieldError(message: string): Promise<void> {
    await expect(this.addRewardDialog.getByText(message, { exact: true })).toBeVisible();
    await this.expectCreateRewardButtonDisabled();
  }

  async expectRewardFieldErrorCleared(message: string): Promise<void> {
    await expect(this.addRewardDialog.getByText(message, { exact: true })).toBeHidden();
  }

  async selectRewardType(type: 'Free Spins' | 'Bonus Cash' | 'Virtual Currency' | 'Voucher'): Promise<void> {
    await this.rewardTypeDropdown.click();
    await this.page.getByRole('listbox').getByRole('option', { name: type, exact: true }).click();
    await expect(this.rewardTypeDropdown).toHaveText(type);
  }

  async expectRewardDraftValues(data: CreateRewardDetails): Promise<void> {
    await expect(this.rewardInput('name')).toHaveValue(data.rewardName);
    await expect(this.rewardInput('value')).toHaveValue(data.rewardValueEnglish);
    await expect(this.rewardInput('supply')).toHaveValue(String(data.totalSupply));
    await expect(this.rewardInput('bonusCode')).toHaveValue(data.operatorBackendBonusCode);
  }

  async expectEmptyRewardDraft(): Promise<void> {
    await this.expectAddRewardFormLoaded();
    for (const field of ['name', 'value', 'supply', 'bonusCode'] as const) {
      await expect(this.rewardInput(field)).toHaveValue('');
    }
    await this.expectDefaultRewardType();
    await this.expectCreateRewardButtonDisabled();
  }

  async expectCreateRewardButtonEnabled(): Promise<void> {
    await expect(this.createRewardButton).toBeEnabled();
  }

  async submitCreateReward(): Promise<void> {
    const name = await this.addRewardDialog.getByPlaceholder('e.g., Welcome 50 Spins', { exact: true }).inputValue();
    if (!name.startsWith('Auto.Reward.')) {
      throw new Error('Only Auto.Reward. records may be created by automation.');
    }
    await this.expectCreateRewardButtonEnabled();
    // The success toast can disappear when the form/listing remounts. Start
    // observing the exact UI notification before the submission can show it.
    const successNotification = this.page.getByRole('region', { name: 'Notifications alt+T', exact: true })
      .getByText('Reward created successfully', { exact: true }).waitFor({ state: 'visible' });
    void successNotification.catch(() => {});
    await this.createRewardButton.click();
    const confirmation = this.page.getByRole('dialog').filter({
      has: this.page.getByRole('heading', { name: /reward.*confirmation|confirmation.*reward/i })
    });
    const formIncludingHidden = this.page.getByRole('dialog', { name: 'Add New Reward', exact: true, includeHidden: true });
    await expect.poll(async () => (await confirmation.count()) > 0 || (await formIncludingHidden.count()) === 0).toBe(true);
    if (await confirmation.count()) {
      await confirmation.getByRole('button', { name: 'Confirm', exact: true }).click();
      await expect(confirmation).toHaveCount(0);
    }
    await successNotification;
    await expect(formIncludingHidden).toHaveCount(0);
    await this.expectLoaded();
  }

  private rewardCard(name: string) {
    return this.main.getByRole('heading', { name, exact: true, level: 3 })
      .locator('xpath=ancestor::div[.//code][1]');
  }

  get editRewardDialog() {
    return this.page.getByRole('dialog', { name: 'Edit Reward', exact: true });
  }

  async openRewardEditForInspection(name: string): Promise<void> {
    const card = this.rewardCard(name);
    await expect(card).toHaveCount(1);
    await card.getByRole('button').click();
    await this.page.getByRole('menu').getByRole('menuitem', { name: /Edit$/ }).click();
    await expect(this.editRewardDialog).toBeVisible();
  }

  async discardRewardEdit(trigger: 'Cancel' | 'Close'): Promise<void> {
    if (trigger === 'Cancel') {
      await this.editRewardDialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    } else {
      await this.editRewardDialog.getByRole('heading', { name: 'Edit Reward', exact: true, level: 2 })
        .locator('..').getByRole('button').click();
    }
    await expect(this.editRewardDialog).toHaveCount(0);
    // Depending on the portal transition, Edit exits directly to the listing
    // or leaves an empty Add form. Close that form only when it is present.
    if (await this.addRewardDialog.count()) {
      await this.expectEmptyRewardDraft();
      try {
        await this.addRewardDialog.getByRole('button', { name: 'Cancel', exact: true }).click({ timeout: 5_000 });
      } catch (error) {
        // The form can detach during the click's animation. Accept only a fully
        // closed form; an open form still surfaces the original click failure.
        if (await this.addRewardDialog.count()) throw error;
      }
    }
    await expect(this.addRewardDialog).toHaveCount(0);
    await this.expectLoaded();
  }

  async createOwnedReward(data: CreateRewardDetails): Promise<void> {
    await this.openAddRewardForm();
    await this.fillCreateRewardDetails(data);
    await this.expectCreateRewardButtonEnabled();
    await this.submitCreateReward();
    await this.expectRewardCreated(data.rewardName, data);
    // Only this Page Object instance's successfully created record can be changed.
    this.ownedRewards.add(data.rewardName);
  }

  async editOwnedRewardValue(name: string, value: string): Promise<void> {
    if (!this.ownedRewards.has(name)) throw new Error('Reward must be created by this test before editing');
    const card = this.rewardCard(name);
    await expect(card).toHaveCount(1);
    await card.getByRole('button').click();
    await this.page.getByRole('menu').getByRole('menuitem', { name: /Edit$/ }).click();
    const dialog = this.page.getByRole('dialog', { name: 'Edit Reward', exact: true });
    await expect(dialog.getByPlaceholder('e.g., Welcome 50 Spins', { exact: true })).toHaveValue(name);
    await dialog.getByPlaceholder('e.g., 50 Free Spins', { exact: true }).fill(value);
    await dialog.getByRole('button', { name: 'Update Reward', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(card.getByText(value, { exact: true })).toBeVisible();
  }

  async deactivateOwnedReward(name: string): Promise<void> {
    if (!this.ownedRewards.has(name)) throw new Error('Reward must be created by this test before deactivation');
    const card = this.rewardCard(name);
    await expect(card).toHaveCount(1);
    await card.getByRole('button').click();
    await this.page.getByRole('menu').getByRole('menuitem', { name: 'Deactivate', exact: true }).click();
    const dialog = this.page.getByRole('dialog', { name: 'Deactivate Reward', exact: true });
    // Some versions deactivate directly; others require one confirmation.
    await expect.poll(async () => (await dialog.count()) > 0 || (await card.count()) === 0).toBe(true);
    if (await dialog.count()) {
      await dialog.getByRole('button', { name: /^(Deactivate|Confirm|Yes, Deactivate|Deactivate Reward)$/i }).click();
      await expect(dialog).toHaveCount(0);
    }
    await expect(card).toHaveCount(0);
    await this.deactivatedFilter.click();
    await expect(this.rewardCard(name)).toBeVisible();
  }

  async expectRewardNotListed(name: string): Promise<void> {
    await expect(this.main.getByRole('heading', { name, exact: true, level: 3 })).toHaveCount(0);
  }

  async expectRewardCreated(name: string, details?: Pick<CreateRewardDetails, 'rewardValueEnglish' | 'totalSupply' | 'operatorBackendBonusCode'>): Promise<void> {
    const heading = this.main.getByRole('heading', { name, exact: true, level: 3 });
    await expect(heading).toHaveCount(1);
    await expect(heading).toBeVisible();
    if (details) {
      // The nearest card ancestor containing its bonus-code element excludes other rewards.
      const card = heading.locator('xpath=ancestor::div[.//code][1]');
      await expect(card.getByText(details.rewardValueEnglish, { exact: true })).toBeVisible();
      await expect(card.locator('code')).toHaveText(details.operatorBackendBonusCode);
      await expect(card).toContainText(`0 / ${details.totalSupply}`);
    }
  }
}
