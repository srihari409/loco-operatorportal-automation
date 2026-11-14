import { expect, type Locator, type Page } from '@playwright/test';

export class AccountSettingsPage {
  constructor(private readonly page: Page, private readonly profileInitial: string) {}

  get settings() { return this.page.getByRole('dialog', { name: 'Account Settings', exact: true }); }
  get change() { return this.page.getByRole('dialog', { name: 'Change Password', exact: true }); }
  get current() { return this.change.getByPlaceholder('Enter current password', { exact: true }); }
  get fresh() { return this.change.getByPlaceholder('Enter new password', { exact: true }); }
  get confirmation() { return this.change.getByPlaceholder('Confirm new password', { exact: true }); }
  get confirmButton() { return this.change.getByRole('button', { name: 'Confirm', exact: true }); }
  get fields() { return [this.current, this.fresh, this.confirmation]; }

  async openSettings(email: string): Promise<void> {
    await this.page.getByRole('banner').getByRole('button', { name: this.profileInitial, exact: true }).click();
    // The account icon contributes to the menuitem's accessible name.
    await this.page.getByRole('menu').getByRole('menuitem', { name: /Account Settings$/ }).click();
    await expect(this.settings.getByRole('heading', { name: 'Account Settings', exact: true, level: 2 })).toBeVisible();
    await expect(this.settings.getByText('Email Address', { exact: true })).toBeVisible();
    await expect(this.settings.getByText(email, { exact: true })).toBeVisible();
    for (const name of ['Change Password', 'Cancel', 'Close']) {
      await expect(this.settings.getByRole('button', { name, exact: true })).toBeVisible();
    }
  }

  async openChange(email: string): Promise<void> {
    await this.openSettings(email);
    await this.settings.getByRole('button', { name: 'Change Password', exact: true }).click();
    await this.expectBlankForm();
  }

  visibilityControl(field: Locator) {
    // The visibility buttons are unnamed; scope each to its labeled input's wrapper.
    return field.locator('..').getByRole('button');
  }

  async expectBlankForm(): Promise<void> {
    await expect(this.change.getByRole('heading', { name: 'Change Password', exact: true, level: 2 })).toBeVisible();
    for (const label of ['Current Password', 'New Password', 'Confirm New Password',
      'Minimum 8 characters', 'Must include at least one number and one special character',
      'New password cannot be the same as the current password']) {
      await expect(this.change.getByText(label, { exact: true })).toBeVisible();
    }
    for (const field of this.fields) {
      await expect(field).toBeVisible();
      await expect(field).toHaveValue('');
      await expect(field).toHaveAttribute('type', 'password');
      await expect(field).toHaveAttribute('maxlength', '20');
      await expect(this.visibilityControl(field)).toHaveCount(1);
      await expect(this.visibilityControl(field)).toBeVisible();
    }
    for (const name of ['Cancel', 'Close']) {
      await expect(this.change.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(this.confirmButton).toBeDisabled();
  }

  async discard(action: 'Cancel' | 'Close'): Promise<void> {
    await this.change.getByRole('button', { name: action, exact: true }).click();
    await expect(this.change).toHaveCount(0);
  }

  async verifyEmailAfterDiscard(email: string): Promise<void> {
    // Live Cancel/Close dismisses the dialogs; reopen Settings to check the saved email.
    await this.openSettings(email);
    await this.settings.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(this.settings).toHaveCount(0);
  }

  async exerciseLocalValidation(current: string, replacement: string, progress: (stage: string) => void): Promise<void> {
    await this.current.fill(current);
    // Local candidates isolate minimum length, number and special-character rules.
    const candidates = ['aaaaa9!', 'a'.repeat(12), 'a'.repeat(10) + '9', 'a'.repeat(10) + '!'];
    for (const [index, candidate] of candidates.entries()) {
      progress(`account-rule-${index}`);
      await this.fresh.fill(candidate);
      await this.confirmation.fill(candidate);
      await expect(this.confirmButton).toBeDisabled();
    }
    progress('account-same-password');
    await this.fresh.fill(current);
    await this.confirmation.fill(current);
    await expect(this.confirmButton).toBeDisabled();
    progress('account-mismatch');
    await this.fresh.fill(replacement);
    await this.confirmation.fill('');
    await expect(this.confirmButton).toBeDisabled();
    await this.confirmation.fill(current); // Valid policy, but different confirmation.
    await this.confirmation.press('Tab');
    // Live UI validates mismatch only on submit. Submitting is outside read-only scope.
    await expect(this.confirmButton).toBeEnabled();
    await expect(this.change.getByText('Passwords do not match', { exact: true })).toHaveCount(0);
    progress('account-valid-draft');
    await this.confirmation.fill(replacement);
    await expect(this.confirmButton).toBeEnabled(); // Deliberately never clicked.
    progress('account-visibility');
    for (const field of this.fields) {
      const before = await field.inputValue();
      await this.visibilityControl(field).click();
      await expect(field).toHaveAttribute('type', 'text');
      expect(await field.inputValue() === before).toBe(true);
      await this.visibilityControl(field).click();
      await expect(field).toHaveAttribute('type', 'password');
      expect(await field.inputValue() === before).toBe(true);
    }
  }
}
