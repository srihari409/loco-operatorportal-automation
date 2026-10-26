import { expect, type Page } from '@playwright/test';

export type CreateBrandDetails = {
  brandName: string;
  description: string;
  redirectionUrl: string;
  rewardsTermsUrl: string;
  themeColor: string;
};

export type ExpectedBrandDetails = CreateBrandDetails & {
  country: string;
  minimumAge: string;
  languages: string[];
};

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

  async selectBrandContext(brandName: string): Promise<void> {
    await this.goto();
    await this.expectLoaded();
    // Clicking the exact heading selects context without touching the overflow action.
    await this.main.getByRole('heading', { name: brandName, exact: true, level: 3 }).click();
    await this.expectBrandContextSelected(brandName);
  }

  async expectBrandContextSelected(brandName: string): Promise<void> {
    await expect(this.page.getByRole('banner').getByRole('button', {
      name: `${brandName} ${brandName} Logo Active Brand`, exact: true
    })).toBeVisible();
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

  private brandInput(field: 'name' | 'description' | 'redirectionUrl' | 'rewardsTermsUrl' | 'themeColor') {
    const placeholders = {
      name: 'e.g., Nexus Casino', description: 'Describe your brand identity and value proposition',
      redirectionUrl: 'e.g., https://example.com/campaign', rewardsTermsUrl: 'e.g., https://example.com', themeColor: 'B2B2B2'
    };
    return this.main.getByPlaceholder(placeholders[field], { exact: true });
  }

  async fillBrandField(field: 'name' | 'description' | 'redirectionUrl' | 'rewardsTermsUrl' | 'themeColor', value: string): Promise<void> {
    const input = this.brandInput(field);
    await input.fill(value);
    await input.press('Tab');
    await expect(input).toHaveValue(value);
  }

  private brandError(message: string) {
    const escaped = message.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Some inspected error elements include the warning icon in their text.
    return this.main.getByText(new RegExp(`^(?:⚠\\s*)?${escaped}$`));
  }

  async expectBrandError(message: string): Promise<void> {
    const errors = this.brandError(message);
    await expect.poll(() => errors.count()).toBeGreaterThan(0);
    // The current UI repeats the HEX error; require visible errors without choosing an arbitrary match.
    for (const error of await errors.all()) await expect(error).toBeVisible();
  }

  async expectBrandErrorCleared(message: string): Promise<void> {
    await expect(this.brandError(message)).toHaveCount(0);
  }

  async blurEmptyRequiredBrandFields(): Promise<void> {
    for (const field of ['name', 'redirectionUrl', 'themeColor'] as const) {
      const input = this.brandInput(field);
      await expect(input).toHaveValue('');
      await input.focus();
      await input.press('Tab');
    }
  }

  async discardCreateBrandForm(): Promise<void> {
    await this.closeCreateBrandButton.click();
    const confirmation = this.page.getByRole('dialog', { name: 'Do you want to save this brand as a Draft?', exact: true });
    await expect(confirmation).toBeVisible();
    // Inspected non-saving action: never click Save As Draft.
    await confirmation.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(confirmation).toHaveCount(0);
    await expect(this.createBrandHeading).toHaveCount(0);
    await this.expectLoaded();
  }

  async expectEmptyCreateBrandForm(): Promise<void> {
    await this.expectCreateBrandFormLoaded();
    for (const field of ['name', 'description', 'redirectionUrl', 'rewardsTermsUrl', 'themeColor'] as const) {
      await expect(this.brandInput(field)).toHaveValue('');
    }
    await expect(this.main.locator('input#logo-upload')).toHaveValue('');
    await expect(this.main.getByText('0 selected', { exact: true })).toBeVisible();
    await this.expectCreateBrandButtonDisabled();
  }

  async captureBrandListingAfter(filter: 'Active' | 'Deactivated', action: () => Promise<unknown>): Promise<{ id: string; name: string; status: string }[]> {
    const statuses = filter === 'Active' ? ['draft', 'live'] : ['deactivated'];
    let body: { success: boolean; data: { id: string; name: string; status: string }[] } | undefined;
    const response = this.page.waitForResponse(async result => {
      const url = new URL(result.url());
      if (result.request().method() !== 'GET' || url.pathname !== '/api/v1/operator/' ||
        url.searchParams.get('status') !== statuses.join(',')) return false;
      try { body = await result.json(); return true; } catch { return false; }
    });
    const [result] = await Promise.all([response, action()]);
    expect(result.ok()).toBe(true);
    expect(body?.success).toBe(true);
    expect(Array.isArray(body?.data)).toBe(true);
    const records = body!.data;
    for (const record of records) expect(statuses).toContain(record.status);
    await this.expectLoaded();
    await this.expectBrandListing(records);
    if (filter === 'Deactivated' && records.length === 0) {
      await expect(this.main.getByText('No deactivated brands', { exact: true })).toBeVisible();
    }
    return records;
  }

  async expectBrandListing(records: { name: string }[]): Promise<void> {
    const cards = this.main.getByRole('button').filter({
      has: this.page.getByRole('heading', { level: 3 })
    });
    // Empty-state headings are not cards and must not be counted as records.
    await expect(cards).toHaveCount(records.length);
    for (const record of records) {
      await expect(this.main.getByRole('heading', { name: record.name, exact: true, level: 3 })).toBeVisible();
    }
  }

  async fillCreateBrandDetails(data: CreateBrandDetails): Promise<void> {
    if (!data.brandName.startsWith('Auto.Brand.')) {
      throw new Error('Automation-created brand names must start with Auto.Brand.');
    }
    await this.main.getByPlaceholder('e.g., Nexus Casino', { exact: true }).fill(data.brandName);
    await this.main.getByPlaceholder('Describe your brand identity and value proposition', { exact: true }).fill(data.description);
    await this.main.getByPlaceholder('e.g., https://example.com/campaign', { exact: true }).fill(data.redirectionUrl);
    await this.main.getByPlaceholder('e.g., https://example.com', { exact: true }).fill(data.rewardsTermsUrl);
    await this.main.getByPlaceholder('B2B2B2', { exact: true }).fill(data.themeColor);
  }

  async uploadBrandLogo(path: string): Promise<void> {
    await this.main.locator('input#logo-upload').setInputFiles(path);
    await expect(this.main.getByRole('img', { name: 'Selected logo', exact: true })).toBeVisible();
  }

  async selectCountry(countryName: string): Promise<void> {
    await this.main.getByRole('button', { name: countryName, exact: true }).click();
  }

  async expectCountrySelected(countryName: string): Promise<void> {
    await expect(this.main.getByRole('button', { name: `${countryName} ✓`, exact: true })).toBeVisible();
  }

  async expectTurkeyAgeRestriction(): Promise<void> {
    await this.expectCountrySelected('Turkey');
    await expect(this.main.getByRole('combobox').filter({ hasText: /^18\+$/ })).toBeVisible();
  }

  async expectCreateBrandButtonEnabled(): Promise<void> {
    await expect(this.createBrandButton).toBeEnabled();
  }

  async submitCreateBrand(): Promise<void> {
    const brandName = await this.main.getByPlaceholder('e.g., Nexus Casino', { exact: true }).inputValue();
    if (!brandName.startsWith('Auto.Brand.')) {
      throw new Error('Only Auto.Brand. brands may be submitted by automation.');
    }
    await this.expectCreateBrandButtonEnabled();
    await this.createBrandButton.click();
    // Confirmation is rendered outside main, so scope its action to the named dialog.
    const confirmation = this.page.getByRole('dialog', { name: 'Brand Create Confirmation', exact: true });
    await expect(confirmation).toBeVisible();
    await confirmation.getByRole('button', { name: 'Confirm', exact: true }).click();
    await expect(confirmation).toHaveCount(0);
    await expect(this.createBrandHeading).toHaveCount(0);
  }

  async expectBrandVisibleOnListing(brandName: string): Promise<void> {
    const heading = this.main.getByRole('heading', { name: brandName, exact: true, level: 3 });
    const card = this.main.getByRole('button').filter({
      has: this.page.getByRole('heading', { name: brandName, exact: true, level: 3 })
    });
    await expect(heading).toBeVisible();
    await expect(card).toHaveCount(1);
    await expect(card).toBeVisible();
  }

  get brandDetailsDialog() {
    return this.page.getByRole('dialog', { name: 'Brand Details', exact: true });
  }

  private detailsField(label: string) {
    return this.brandDetailsDialog.getByRole('heading', { name: label, exact: true, level: 3 }).locator('..');
  }

  async openBrandDetails(brandName: string): Promise<void> {
    await this.expectBrandVisibleOnListing(brandName);
    const card = this.main.getByRole('button').filter({
      has: this.page.getByRole('heading', { name: brandName, exact: true, level: 3 })
    });
    await card.locator('button').click();
    await this.page.getByRole('menuitem', { name: 'View', exact: true }).click();
    await this.expectBrandDetailsLoaded(brandName);
  }

  async expectBrandDetailsLoaded(brandName: string): Promise<void> {
    await expect(this.brandDetailsDialog).toBeVisible();
    await expect(this.brandDetailsDialog.getByRole('heading', { name: 'Brand Details', exact: true, level: 2 })).toBeVisible();
    await expect(this.detailsField('Brand Name').locator('p')).toHaveText(brandName);
  }

  async expectBrandDetails(expected: ExpectedBrandDetails): Promise<void> {
    await this.expectBrandDetailsLoaded(expected.brandName);
    await expect(this.detailsField('Brand Description').locator('p')).toHaveText(expected.description);
    await expect(this.detailsField('Redirection URL').locator('p')).toHaveText(expected.redirectionUrl);
    await expect(this.detailsField('Rewards T&C URL').locator('p')).toHaveText(expected.rewardsTermsUrl);
    await expect(this.detailsField('Supported Languages').locator('span')).toHaveText(expected.languages);

    const logo = this.detailsField('Brand Logo').getByRole('img', { name: expected.brandName, exact: true });
    await expect(logo).toBeVisible();
    await expect.poll(() => logo.evaluate(image => {
      const element = image as HTMLImageElement;
      return element.complete && element.naturalWidth > 0;
    })).toBe(true);

    const hex = expected.themeColor.replace(/^#/, '');
    const rgb = [0, 2, 4].map(offset => parseInt(hex.slice(offset, offset + 2), 16));
    await expect(this.detailsField('Theme Color').locator('div'))
      .toHaveCSS('background-color', `rgb(${rgb.join(', ')})`);

    const ageSection = this.brandDetailsDialog.getByRole('heading', {
      name: /^(Age Restrictions by Country|Target Audience) \(1\)$/, level: 3
    }).locator('..');
    await expect(ageSection.getByText(expected.country, { exact: true })).toBeVisible();
    await expect(ageSection.getByText(expected.minimumAge, { exact: true })).toBeVisible();
  }

  async expectCreatedAtVisible(): Promise<void> {
    const metadata = this.detailsField('Metadata');
    const value = metadata.getByText('Created At', { exact: true }).locator('..').locator('p').last();
    await expect(value).toBeVisible();
    await expect(value).toHaveText(/\S+/);
  }

  async closeBrandDetails(): Promise<void> {
    // The visible X is unnamed; the separately named Close button is hidden.
    await this.brandDetailsDialog.getByRole('heading', { name: 'Brand Details', exact: true, level: 2 })
      .locator('..').getByRole('button').click();
    await expect(this.brandDetailsDialog).toHaveCount(0);
    await this.expectLoaded();
  }
}
