import path from 'path';
import { hasOperatorAdminCredentials } from '../../../src/config/env';
import { test } from '../../../src/fixtures/test';
import type { ExpectedBrandDetails } from '../../../src/pages/BrandsPage';
import { annotateZephyr } from '../../../src/utils/zephyr';

test.describe('Operator Portal Add Brand form', () => {
  test.skip(!hasOperatorAdminCredentials(), 'Set OPERATOR_ADMIN_EMAIL and OPERATOR_ADMIN_PASSWORD in .env to run brand tests.');

  test('OP-BRAND-TC-001 @smoke @brands Verify if operator admin is able to view Add Brand form without submitting data', async ({ brandsPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-BRAND-TC-001');

    await brandsPage.goto();
    await brandsPage.expectLoaded();
    await brandsPage.openCreateBrandForm();
    await brandsPage.expectCreateBrandFormLoaded();
    await brandsPage.expectCreateBrandButtonDisabled();
    await brandsPage.closeCreateBrandForm();
    await brandsPage.expectLoaded();
  });

  test('OP-BRAND-TC-002 @sanity @regression @brands @mutation @business-smoke Verify if operator admin is able to create a brand with valid required details', async ({ brandsPage, authenticatedPage }, testInfo) => {
    annotateZephyr(testInfo, 'OP-BRAND-TC-002');
    const now = new Date();
    const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
      .map(value => String(value).padStart(2, '0')).join('');
    const time = [now.getHours(), now.getMinutes(), now.getSeconds()]
      .map(value => String(value).padStart(2, '0')).join('');
    const brandName = `Auto.Brand.${date}.${time}`;
    const data: ExpectedBrandDetails = {
      brandName,
      description: 'Automation brand created by Playwright sanity suite in dev environment.',
      redirectionUrl: 'https://dev.locoslot.com/',
      rewardsTermsUrl: 'https://dev.locoslot.com/',
      themeColor: 'FF6A00',
      country: 'Turkey',
      minimumAge: '18+',
      languages: ['English']
    };

    await brandsPage.goto();
    await brandsPage.expectLoaded();
    await brandsPage.openCreateBrandForm();
    await brandsPage.fillCreateBrandDetails(data);
    await brandsPage.uploadBrandLogo(path.resolve(__dirname, '../../fixtures/assets/brand-logo.png'));
    await brandsPage.selectCountry(data.country);
    await brandsPage.expectCountrySelected(data.country);
    await brandsPage.expectTurkeyAgeRestriction();
    await brandsPage.expectCreateBrandButtonEnabled();
    await brandsPage.submitCreateBrand();
    await brandsPage.expectLoaded();
    await brandsPage.expectBrandVisibleOnListing(brandName);
    await brandsPage.openBrandDetails(brandName);
    await brandsPage.expectBrandDetails(data);
    await brandsPage.expectCreatedAtVisible();
    await brandsPage.closeBrandDetails();

    await authenticatedPage.reload();
    await brandsPage.expectLoaded();
    await brandsPage.expectBrandVisibleOnListing(brandName);
    await brandsPage.openBrandDetails(brandName);
    await brandsPage.expectBrandDetails(data);
    await brandsPage.expectCreatedAtVisible();
    await brandsPage.closeBrandDetails();
  });
});
