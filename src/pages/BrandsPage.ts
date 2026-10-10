import { expect, type Page } from '@playwright/test';

export class BrandsPage {
  constructor(private readonly page: Page) {}

  get main() {
    return this.page.getByRole('main');
  }
  get heading() {
    return this.main.getByRole('heading', { name: 'Brands', exact: true });
  }
  get addBrandButton() {
    return this.main.getByRole('button', { name: 'Add Brand', exact: true });
  }
  get activeFilter() {
    return this.main.getByRole('button', { name: /^active$/i });
  }
  get deactivatedFilter() {
    return this.main.getByRole('button', { name: /^deactivated$/i });
  }

  get createBrandHeading() {
    return this.main.getByRole('heading', { name: '+ Create New Brand', exact: true });
  }

  get createBrandButton() {
    return this.main.getByRole('button', { name: 'Create Brand', exact: true });
  }

  get closeCreateBrandButton() {
    // The inspected X button has no accessible name and shares the heading's parent.
    return this.createBrandHeading.locator('..').getByRole('button');
  }

  async goto(): Promise<void> {
    await this.page.goto('/dashboard/brands/');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/dashboard\/brands\/?(?:[?#].*)?$/);
    await expect(this.heading).toBeVisible();
    await expect(this.addBrandButton).toBeVisible();
    await expect(this.activeFilter).toBeVisible();
    await expect(this.deactivatedFilter).toBeVisible();
  }

  async openCreateBrandForm(): Promise<void> {
    await this.addBrandButton.click();
    await expect(this.createBrandHeading).toBeVisible();
  }

  async expectCreateBrandFormLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/dashboard\/brands\/?(?:[?#].*)?$/);
    await expect(this.createBrandHeading).toBeVisible();
    await expect(this.main.getByPlaceholder('e.g., Nexus Casino', { exact: true })).toBeVisible();
    await expect(this.main.getByPlaceholder('Describe your brand identity and value proposition', { exact: true })).toBeVisible();
    await expect(this.main.getByPlaceholder('e.g., https://example.com/campaign', { exact: true })).toBeVisible();
    // The upload input is intentionally hidden; assert its presence rather than visibility.
    await expect(this.main.locator('input#logo-upload')).toBeAttached();
    await expect(this.main.getByPlaceholder('B2B2B2', { exact: true })).toBeVisible();
    await expect(this.main.getByPlaceholder('Search for countries', { exact: true })).toBeVisible();
    await expect(this.main.getByRole('combobox').filter({ hasText: /^English$/ })).toBeVisible();
    await expect(this.main.getByPlaceholder('e.g., https://example.com', { exact: true })).toBeVisible();
    await expect(this.createBrandButton).toBeVisible();
    await expect(this.closeCreateBrandButton).toBeVisible();
  }

  async expectCreateBrandButtonDisabled(): Promise<void> {
    await expect(this.createBrandButton).toBeDisabled();
  }

  async closeCreateBrandForm(): Promise<void> {
    await this.closeCreateBrandButton.click();
    await expect(this.createBrandHeading).toHaveCount(0);
    await expect(this.addBrandButton).toBeVisible();
  }
}
