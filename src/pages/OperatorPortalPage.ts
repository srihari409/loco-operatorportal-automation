import { expect, type Locator, type Page } from '@playwright/test';

const CORE_NAVIGATION_PATTERNS = [
  /overview/i,
  /brand/i,
  /reward/i,
  /streamer/i,
  /campaign/i,
  /team/i,
  /loco play/i
];

export class OperatorPortalPage {
  constructor(private readonly page: Page) {}

  async expectShellVisible(): Promise<void> {
    await expect(this.page.locator('body')).toBeVisible();
    await expect(this.page).not.toHaveURL(/\/login/i);
    await expect(this.page.locator('body')).toContainText(/overview|brand|reward|streamer|campaign|team|loco play/i);
  }

  async expectOverviewLoaded(): Promise<void> {
    await this.expectShellVisible();
    await expect(this.page).toHaveURL(/\/dashboard\/?(?:[?#].*)?$/);
    await expect(this.page.getByRole('banner').getByRole('heading', {
      name: 'Overview', exact: true, level: 1
    })).toBeVisible();
    await expect(this.page.getByRole('navigation').getByRole('link', {
      name: 'Overview', exact: true
    })).toBeVisible();
    const main = this.page.getByRole('main');
    await expect(main).toBeVisible();
    await expect(main.getByText('Loading...', { exact: true })).toBeHidden();
  }

  async expectAnyCoreNavigationVisible(): Promise<void> {
    const navigationItems = CORE_NAVIGATION_PATTERNS.map((pattern) => this.navigationItem(pattern));

    for (const item of navigationItems) {
      if (await item.isVisible().catch(() => false)) {
        await expect(item).toBeVisible();
        return;
      }
    }

    throw new Error('No expected Operator Portal navigation item is visible.');
  }

  async openNavigationItem(name: RegExp | string): Promise<void> {
    await this.navigationItem(name).click();
  }

  private navigationItem(name: RegExp | string): Locator {
    return this.page
      .getByRole('link', { name })
      .or(this.page.getByRole('button', { name }))
      .or(this.page.getByText(name))
      .first();
  }
}
