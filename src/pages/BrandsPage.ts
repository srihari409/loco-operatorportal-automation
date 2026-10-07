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
}
