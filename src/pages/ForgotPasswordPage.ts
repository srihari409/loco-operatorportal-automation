import { expect, type Page } from '@playwright/test';

const origin = 'https://operator-dev.loco.com';

export class ForgotPasswordPage {
  constructor(private readonly page: Page) {}

  get email() { return this.page.getByRole('textbox', { name: 'Email', exact: true }); }
  get sendButton() { return this.page.getByRole('button', { name: 'Send Reset Link', exact: true }); }
  get backButton() { return this.page.getByRole('button', { name: 'Back to Sign In', exact: true }); }
  get invalidMessage() { return this.page.getByText('Please enter a valid email address', { exact: true }); }

  async openFromSignIn(): Promise<void> {
    await this.page.goto(`${origin}/login/`);
    await expect(this.page.getByRole('heading', { name: 'Sign in to your account', exact: true })).toBeVisible();
    await this.page.getByRole('button', { name: 'Forgot password?', exact: true }).click();
    await expect(this.page).toHaveURL(`${origin}/forgot-password/`);
    await expect(this.page.getByRole('heading', { name: 'Forgot Password', exact: true, level: 1 })).toBeVisible();
    await expect(this.page.getByText('Enter your email address and we will send you instructions to reset your password.', { exact: true })).toBeVisible();
    await expect(this.email).toBeVisible();
    await expect(this.email).toHaveAttribute('type', 'email');
    await expect(this.email).toHaveValue('');
    await expect(this.sendButton).toBeVisible();
    await expect(this.sendButton).toBeDisabled();
    await expect(this.backButton).toBeVisible();
  }

  async exerciseValidation(validEmail: string): Promise<void> {
    await this.email.fill('invalid-email');
    await this.email.press('Tab');
    await expect(this.invalidMessage).toBeVisible();
    await expect(this.sendButton).toBeDisabled();
    await this.email.fill(validEmail);
    await this.email.press('Tab');
    await expect(this.invalidMessage).toHaveCount(0);
    await expect(this.sendButton).toBeEnabled(); // Never clicked: no reset email is requested.
    await this.email.fill('');
    await expect(this.sendButton).toBeDisabled();
  }

  async backToSignIn(): Promise<void> {
    await this.backButton.click();
    await expect(this.page).toHaveURL(`${origin}/login/`);
    await expect(this.page.getByRole('heading', { name: 'Sign in to your account', exact: true })).toBeVisible();
  }
}
