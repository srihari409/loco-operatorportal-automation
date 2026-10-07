import { expect, type Page } from '@playwright/test';

export class StreamersPage {
  constructor(private readonly page: Page) {}

  get main() {
    return this.page.getByRole('main');
  }
  get heading() {
    return this.main.getByRole('heading', { name: 'Streamers', exact: true });
  }
  get addStreamerButton() {
    return this.main.getByRole('button', { name: 'Add streamer', exact: true });
  }
  get searchInput() {
    return this.main.getByPlaceholder('Search streamers...', { exact: true });
  }
  get sortDropdown() {
    return this.main.getByRole('combobox').filter({ hasText: /^Alphabetical$/ });
  }
  get statusDropdown() {
    return this.main.getByRole('combobox').filter({ hasText: /^All Status$/ });
  }

  async goto(): Promise<void> {
    await this.page.goto('/dashboard/streamers/');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(/\/dashboard\/streamers\/?(?:[?#].*)?$/);
    await expect(this.heading).toBeVisible();
    await expect(this.addStreamerButton).toBeVisible();
    await expect(this.searchInput).toBeVisible();
    await expect(this.sortDropdown).toBeVisible();
    await expect(this.statusDropdown).toBeVisible();
  }
}
