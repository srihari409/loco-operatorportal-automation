import { randomUUID } from 'crypto';
import { businessSmokeData } from '../../../src/config/test-data';
import { test as base, expect } from '../../../src/fixtures/test';
import type { ExpectedBrandDetails } from '../../../src/pages/BrandsPage';
import { annotateZephyr } from '../../../src/utils/zephyr';

const test = base.extend<{ readOnlyBrandGuard: void }>({
  readOnlyBrandGuard: [async ({ page }, use) => {
    const writes: string[] = [];
    await page.route('**/api/**', async route => {
      const request = route.request();
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method())) {
        writes.push(`${request.method()} ${new URL(request.url()).pathname}`);
        await route.abort('blockedbyclient');
      } else await route.continue();
    });
    try { await use(); } finally {
      expect(writes, 'Read-only Brand tests must issue no API writes').toEqual([]);
    }
  }, { auto: true }]
});

// Retained approved fixture: verified read-only and originally documented in Brand creation coverage.
const fixture: ExpectedBrandDetails = {
  brandName: businessSmokeData.brandName,
  description: 'Automation brand created by Playwright sanity suite in dev environment.',
  redirectionUrl: 'https://dev.locoslot.com/', rewardsTermsUrl: 'https://dev.locoslot.com/',
  themeColor: 'FF6A00', country: 'Turkey', minimumAge: '18+', languages: ['English']
};
const unsavedBrand = () => ({ ...fixture, brandName: `Auto.Brand.Unsaved.${Date.now()}.${randomUUID().slice(0, 8)}` });

test('OP-BRAND-TC-003 @regression @brands @readonly Verify required Brand field errors recover without submission', async ({ brandsPage }, testInfo) => {
  annotateZephyr(testInfo, 'OP-BRAND-TC-003');
  await brandsPage.goto();
  await brandsPage.expectLoaded();
  await brandsPage.openCreateBrandForm();
  await brandsPage.blurEmptyRequiredBrandFields();
  for (const message of ['Brand Name is required', 'Redirection URL is required', 'Theme Color is required']) {
    await brandsPage.expectBrandError(message);
  }
  await brandsPage.expectCreateBrandButtonDisabled();
  await brandsPage.fillBrandField('name', unsavedBrand().brandName);
  await brandsPage.expectBrandErrorCleared('Brand Name is required');
  await brandsPage.fillBrandField('redirectionUrl', fixture.redirectionUrl);
  await brandsPage.expectBrandErrorCleared('Redirection URL is required');
  await brandsPage.fillBrandField('themeColor', fixture.themeColor);
  await brandsPage.expectBrandErrorCleared('Theme Color is required');
  await brandsPage.selectCountry(fixture.country);
  await brandsPage.expectCountrySelected(fixture.country);
  await brandsPage.expectTurkeyAgeRestriction();
  // No logo has been uploaded, so a partially configured form must remain non-submittable.
  await brandsPage.expectCreateBrandButtonDisabled();
  await brandsPage.discardCreateBrandForm();
});

test('OP-BRAND-TC-004 @regression @brands @readonly Verify observed Brand text URL and HEX boundaries without submission', async ({ brandsPage }, testInfo) => {
  annotateZephyr(testInfo, 'OP-BRAND-TC-004');
  const data = unsavedBrand();
  await brandsPage.goto();
  await brandsPage.expectLoaded();
  await brandsPage.openCreateBrandForm();
  await brandsPage.fillCreateBrandDetails(data);
  await brandsPage.fillBrandField('name', 'A');
  await brandsPage.expectBrandError('Brand Name must be 2-60 characters');
  for (const length of [2, 60]) {
    await brandsPage.fillBrandField('name', 'A'.repeat(length));
    await brandsPage.expectBrandErrorCleared('Brand Name must be 2-60 characters');
  }
  await brandsPage.fillBrandField('name', 'A'.repeat(61));
  await brandsPage.expectBrandError('Brand Name must be 2-60 characters');
  await brandsPage.fillBrandField('name', data.brandName);
  await brandsPage.expectBrandErrorCleared('Brand Name must be 2-60 characters');
  await brandsPage.fillBrandField('description', 'A'.repeat(500));
  await brandsPage.expectBrandErrorCleared('Description cannot exceed 500 characters');
  await brandsPage.fillBrandField('description', 'A'.repeat(501));
  await brandsPage.expectBrandError('Description cannot exceed 500 characters');
  await brandsPage.fillBrandField('description', '');
  await brandsPage.expectBrandErrorCleared('Description cannot exceed 500 characters');
  await brandsPage.fillBrandField('redirectionUrl', 'not-a-url');
  await brandsPage.expectBrandError('Please enter a valid URL');
  await brandsPage.fillBrandField('redirectionUrl', fixture.redirectionUrl);
  await brandsPage.expectBrandErrorCleared('Please enter a valid URL');
  await brandsPage.fillBrandField('rewardsTermsUrl', 'not-a-url');
  await brandsPage.expectBrandError('Please enter a valid URL');
  await brandsPage.fillBrandField('rewardsTermsUrl', '');
  await brandsPage.expectBrandErrorCleared('Please enter a valid URL');
  for (const color of ['FFF', 'GGGGGG']) {
    await brandsPage.fillBrandField('themeColor', color);
    await brandsPage.expectBrandError('Please enter a valid hex code');
  }
  await brandsPage.fillBrandField('themeColor', fixture.themeColor);
  await brandsPage.expectBrandErrorCleared('Please enter a valid hex code');
  await brandsPage.expectCreateBrandButtonDisabled();
  await brandsPage.discardCreateBrandForm();
});

test('OP-BRAND-TC-005 @regression @brands @readonly Verify dirty Brand close and draft cancellation discard unsaved details', async ({ brandsPage, authenticatedPage: page }, testInfo) => {
  annotateZephyr(testInfo, 'OP-BRAND-TC-005');
  const data = unsavedBrand();
  const before = await brandsPage.captureBrandListingAfter('Active', () => brandsPage.goto());
  expect(before.some(record => record.name === data.brandName)).toBe(false);
  await brandsPage.openCreateBrandForm();
  await brandsPage.expectEmptyCreateBrandForm();
  await brandsPage.fillCreateBrandDetails(data);
  await brandsPage.selectCountry(data.country);
  await brandsPage.expectTurkeyAgeRestriction();
  await brandsPage.expectCreateBrandButtonDisabled();
  await brandsPage.discardCreateBrandForm();
  const after = await brandsPage.captureBrandListingAfter('Active', () => page.reload());
  expect(after.some(record => record.name === data.brandName)).toBe(false);
  await expect(brandsPage.main.getByRole('heading', { name: data.brandName, exact: true, level: 3 })).toHaveCount(0);
  await brandsPage.openCreateBrandForm();
  await brandsPage.expectEmptyCreateBrandForm();
  await brandsPage.closeCreateBrandForm();
  await brandsPage.expectLoaded();
});

test('OP-BRAND-TC-006 @regression @brands @readonly Verify approved persisted Brand details after reload', async ({ brandsPage, authenticatedPage: page }, testInfo) => {
  annotateZephyr(testInfo, 'OP-BRAND-TC-006');
  await brandsPage.goto();
  await brandsPage.expectLoaded();
  await brandsPage.expectBrandVisibleOnListing(fixture.brandName);
  await brandsPage.openBrandDetails(fixture.brandName);
  await brandsPage.expectBrandDetails(fixture);
  await brandsPage.expectCreatedAtVisible();
  await brandsPage.closeBrandDetails();
  await page.reload();
  await brandsPage.expectLoaded();
  await brandsPage.openBrandDetails(fixture.brandName);
  await brandsPage.expectBrandDetails(fixture);
  await brandsPage.expectCreatedAtVisible();
  await brandsPage.closeBrandDetails();
});

test('OP-BRAND-TC-007 @regression @brands @readonly Verify Active and Deactivated Brand listings against responses after reload', async ({ brandsPage, authenticatedPage: page }, testInfo) => {
  annotateZephyr(testInfo, 'OP-BRAND-TC-007');
  const verifyFiltersAfter = async (load: () => Promise<unknown>) => {
    let active: { id: string; name: string; status: string }[] = [];
    // Both lists are prefetched. Register both waits before navigation/reload,
    // rather than expecting a cached filter click to issue another request.
    const deactivated = await brandsPage.captureBrandListingAfter('Deactivated', async () => {
      active = await brandsPage.captureBrandListingAfter('Active', async () => {
        await load();
        await brandsPage.expectLoaded();
        await brandsPage.activeFilter.click();
      });
      expect(active.some(record => record.id === businessSmokeData.operatorId && record.name === fixture.brandName)).toBe(true);
      await brandsPage.deactivatedFilter.click();
    });
    const activeIds = new Set(active.map(record => record.id));
    expect(deactivated.filter(record => activeIds.has(record.id))).toHaveLength(0);
    await brandsPage.activeFilter.click();
    await brandsPage.expectBrandListing(active);
  };
  await verifyFiltersAfter(() => brandsPage.goto());
  await verifyFiltersAfter(() => page.reload());
});
