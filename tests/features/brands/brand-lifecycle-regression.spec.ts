import { test, expect } from '../../../src/fixtures/brand-lifecycle';
import { brandLifecycleData, businessSmokeData } from '../../../src/config/test-data';
import type { BrandAssociations, ExpectedBrandDetails } from '../../../src/pages/BrandsPage';
import { annotateZephyr } from '../../../src/utils/zephyr';

function associationIdentity(records: BrandAssociations) {
  return {
    campaigns: records.campaigns.map(r => ({ id: r.id ?? r.campaign_id, status: r.status })),
    rewards: records.rewards.map(r => ({ id: r.id ?? r.reward_id, status: r.status })),
    streamers: records.streamers.map(r => ({ id: r.id, operator: r.operator_id,
      status: r.whitelist_status, scope: r.whitelist_level }))
  };
}

test.describe('Independent guarded Brand lifecycle', () => {
  test.describe.configure({ retries: 0 });
  test('OP-BRAND-TC-008 @regression @brands @mutation Verify one owned Brand creation edit and association-gated deactivation', async ({ brandLifecycle: guard, brandsPage, authenticatedPage: page }, testInfo) => {
    // The guard has its own fixture timeout; set the separate test-body budget
    // here so both complete association preflights and reload checks can finish.
    test.setTimeout(180_000);
    annotateZephyr(testInfo, 'OP-BRAND-TC-008');
    const data: ExpectedBrandDetails = {
      brandName: guard.name, description: brandLifecycleData.description,
      redirectionUrl: brandLifecycleData.redirectionUrl, rewardsTermsUrl: brandLifecycleData.rewardsTermsUrl,
      themeColor: brandLifecycleData.themeColor, country: brandLifecycleData.country,
      minimumAge: brandLifecycleData.minimumAge, languages: [...brandLifecycleData.languages]
    };
    console.log('Independent Brand name:', guard.name);
    await brandsPage.openCreateBrandForm();
    await brandsPage.fillCreateBrandDetails(data);
    await brandsPage.uploadBrandLogo(guard.logoPath);
    await brandsPage.selectCountry(data.country);
    await brandsPage.expectTurkeyAgeRestriction();
    const created = await brandsPage.submitOwnedBrandCreation(guard.name);
    const id = await guard.ownedCreation();
    expect(created.id).toBe(id);
    console.log('Created owned Brand receipt:', JSON.stringify({ id, name: guard.name }));

    // Listing/detail schemas omit organization ID. Bind both exact-ID records
    // to the same Brand's successful /me/ organization response instead.
    await guard.verifyContext(id, guard.name);
    expect(guard.evidence[`organizationFor${id}`]).toBe(businessSmokeData.organizationId);
    await brandsPage.expectOwnedBrandListing(id, guard.name, 'live');
    const before = await brandsPage.readOwnedBrandDetails(id, guard.name, data);
    expect(before.status).toBe('live');
    expect(before.description).toBe(data.description);
    expect(before.hex_color_code).toBe(`#${data.themeColor}`);

    const associations = await brandsPage.readOwnedBrandAssociations(id, guard.name);
    console.log('Owned Brand association preflight:', JSON.stringify(associationIdentity(associations)));
    guard.armEdit(before, associations);
    guard.evidence.editHttpStatus = await brandsPage.editOwnedBrandDescriptionAndHex(id, guard.name,
      brandLifecycleData.updatedDescription, brandLifecycleData.updatedThemeColor);

    await page.reload();
    await brandsPage.expectLoaded();
    await brandsPage.expectOwnedBrandListing(id, guard.name, 'live');
    const updated = { ...data, description: brandLifecycleData.updatedDescription, themeColor: brandLifecycleData.updatedThemeColor };
    const after = await brandsPage.readOwnedBrandDetails(id, guard.name, updated);
    expect(after.status).toBe('live');
    expect(after.description).toBe(updated.description);
    expect(after.hex_color_code).toBe(`#${updated.themeColor}`);
    // The form submits a complete representation; the guard enforces its exact
    // unchanged fields as well as these two permitted changes.
    for (const key of ['name', 'logo', 'redirection_url', 'tnc_redirect_url', 'geo_configs', 'allowed_countries', 'excluded_countries', 'supported_languages']) {
      expect(after[key], `Brand ${key} must remain unchanged`).toEqual(before[key]);
    }
    guard.evidence.editVerifiedAfterReload = true;
    expect(guard.attempts.create).toBe(1);
    expect(guard.attempts.edit).toBe(1);

    // Read again immediately before any possible deactivation. Never remove an
    // association, assume empty counts imply safety, or manufacture eligibility.
    const fresh = await brandsPage.readOwnedBrandAssociations(id, guard.name);
    expect(associationIdentity(fresh)).toEqual(associationIdentity(associations));
    const reason = guard.deactivationDecision(fresh);
    if (reason) {
      testInfo.annotations.push({ type: 'partial-coverage', description: reason });
      guard.evidence.coverage = 'partial: creation and edit verified; deactivation blocked';
      guard.evidence.deactivation = { performed: false, reason };
      console.log('PARTIAL Brand lifecycle:', JSON.stringify({ id, name: guard.name, status: 'live', reason }));
      expect(guard.attempts.deactivate).toBe(0);
      return;
    }

    guard.evidence.deactivationHttpStatus = await brandsPage.deactivateOwnedBrand(id, guard.name);
    await page.reload();
    await brandsPage.expectLoaded();
    await brandsPage.expectOwnedBrandListing(id, guard.name, 'deactivated');
    const finalDetails = await brandsPage.readOwnedBrandDetailsById(id, guard.name);
    expect(finalDetails.status).toBe('deactivated');
    expect(finalDetails.description).toBe(updated.description);
    expect(finalDetails.hex_color_code).toBe(`#${updated.themeColor}`);
    guard.evidence.coverage = 'creation, edit and dependency-free deactivation verified';
    guard.evidence.deactivation = { performed: true, id, status: 'deactivated', listingAndDetailsVerifiedAfterReload: true };
    expect(guard.attempts.deactivate).toBe(1);
  });
});
