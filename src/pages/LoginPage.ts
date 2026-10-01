import { expect, type Locator, type Page } from '@playwright/test';

export class LoginPage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/login');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page.locator('body')).toBeVisible();
    await expect(this.emailInput()).toBeVisible();
    await expect(this.passwordInput()).toBeVisible();
  }

  async login(email: string, password: string): Promise<void> {
    await this.expectLoaded();
    await this.emailInput().fill(email);
    await this.passwordInput().fill(password);
    await this.submitButton().click();
  }

  private emailInput(): Locator {
    return this.page
      .getByLabel(/email/i)
      .or(this.page.getByPlaceholder(/email/i))
      .or(this.page.locator('input[type="email"]'))
      .first();
  }

  private passwordInput(): Locator {
    return this.page
      .getByLabel(/password/i)
      .or(this.page.getByPlaceholder(/password/i))
      .or(this.page.locator('input[type="password"]'))
      .first();
  }

  private submitButton(): Locator {
    return this.page
      .getByRole('button', { name: /log in|login|sign in|continue/i })
      .or(this.page.locator('button[type="submit"]'))
      .first();
  }
}
