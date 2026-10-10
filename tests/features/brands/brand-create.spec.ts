import { hasOperatorAdminCredentials } from '../../../src/config/env';
import { test } from '../../../src/fixtures/test';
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
});
