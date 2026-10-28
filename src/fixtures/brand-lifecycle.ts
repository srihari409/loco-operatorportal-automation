import { readFileSync } from 'fs';
import path from 'path';
import { isDeepStrictEqual } from 'util';
import { randomUUID } from 'crypto';
import type { Page, TestInfo } from '@playwright/test';
import { test as base, expect } from './test';
import { env } from '../config/env';
import { brandLifecycleData, businessSmokeData } from '../config/test-data';
import type { BrandAssociations, BrandRecord, BrandsPage } from '../pages/BrandsPage';

type Payload = Record<string, unknown>;

export class BrandLifecycleGuard {
  readonly name = `${brandLifecycleData.prefix}.${new Date().toISOString().replace(/[-:]/g, '').replace('T', '.').slice(0, 15)}.${randomUUID().slice(0, 8)}`;
  readonly logoPath = path.resolve(__dirname, '../../tests/fixtures/assets/brand-logo.png');
  readonly attempts = { create: 0, edit: 0, deactivate: 0, upload: 0 };
  readonly violations: string[] = [];
  readonly evidence: Record<string, unknown> = {};
  createdId?: string;
  private ownedId?: string;
  private existingIds = new Set<string>();
  private context?: { id: string; organization: string };
  private creationPayload?: Payload;
  private editPayload?: Payload;
  private mayDeactivate = false;
  private signedUpload?: { url: string; logoUrl: string };
  private captures: Promise<void>[] = [];

  constructor(private readonly page: Page, private readonly brands: BrandsPage) {}

  async install(): Promise<void> {
    const logo = readFileSync(this.logoPath);
    this.page.on('response', response => {
      const url = new URL(response.url());
      if (url.origin !== businessSmokeData.apiOrigin) return;
      const request = response.request();
      if (request.method() === 'GET' && url.pathname === '/api/v1/operator/presigned-url/' &&
        url.searchParams.get('file_name') === path.basename(this.logoPath)) {
        this.captures.push((async () => {
          expect(response.ok()).toBe(true);
          const body = await response.json();
          const data = body.data ?? body;
          expect(new URL(data.presigned_url).protocol).toBe('https:');
          expect(typeof data.file_path).toBe('string');
          // The API returns a storage key; the portal submits its public dev URL.
          const logoUrl = new URL(data.file_path, `${brandLifecycleData.assetOrigin}/`);
          expect(logoUrl.origin).toBe(brandLifecycleData.assetOrigin);
          expect(logoUrl.pathname.startsWith('/operator-portal-service/dev/images/')).toBe(true);
          this.signedUpload = { url: data.presigned_url, logoUrl: logoUrl.href };
          this.evidence.uploadedAsset = logoUrl.href;
        })().catch(error => { this.violations.push(`Upload receipt: ${error.message}`); }));
      }
      if (request.method() === 'POST' && url.pathname === '/api/v1/operator/') {
        this.captures.push((async () => {
          this.evidence.creationHttpStatus = response.status();
          const body = await response.json();
          const record = body.data;
          // Capture the returned ID before assertions so a failed run reports it.
          if (record?.id !== undefined) this.createdId = String(record.id);
          this.evidence.creationStatus = record?.status ?? 'not returned by creation endpoint';
          expect(response.ok()).toBe(true);
          expect(body.success).toBe(true);
          expect(record?.name).toBe(this.name);
          // The observed HTTP 200 creation receipt omits status. A later exact-ID
          // listing/detail check must establish live status before armEdit().
          if (record?.status !== undefined) expect(record.status).toBe('live');
          expect(this.createdId).toMatch(/^\d+$/);
          expect(this.existingIds.has(this.createdId!)).toBe(false);
          expect(['100414', '100419']).not.toContain(this.createdId);
          expect(this.attempts.create).toBe(1);
          this.ownedId = this.createdId;
        })().catch(error => { this.violations.push(`Creation receipt: ${error.message}`); }));
      }
    });

    await this.page.route('**/*', async route => {
      const request = route.request();
      if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method())) return route.continue();
      const url = new URL(request.url());
      if (request.method() === 'POST' && url.origin === 'https://api2.amplitude.com' && url.pathname === '/2/httpapi') {
        // Suppress analytics without treating it as a portal-record write or
        // sending telemetry. All unrecognized writes still fail closed below.
        this.evidence.suppressedTelemetry = Number(this.evidence.suppressedTelemetry ?? 0) + 1;
        return route.abort('blockedbyclient');
      }
      let allowed = false;
      await Promise.all(this.captures);
      if (request.method() === 'PUT' && request.url() === this.signedUpload?.url) {
        allowed = this.context?.organization === businessSmokeData.organizationId &&
          this.context.id === businessSmokeData.operatorId && this.attempts.create === 0 &&
          new URL(this.page.url()).origin === businessSmokeData.origin &&
          ++this.attempts.upload === 1 && request.headers()['content-type'] === 'image/png' &&
          request.postDataBuffer()?.equals(logo) === true;
      } else if (url.origin === businessSmokeData.apiOrigin &&
        new URL(this.page.url()).origin === businessSmokeData.origin &&
        this.context?.organization === businessSmokeData.organizationId) {
        const contextName = this.context.id === businessSmokeData.operatorId ? businessSmokeData.brandName : this.name;
        const selected = await this.page.getByRole('banner', { includeHidden: true }).getByRole('button', {
          name: `${contextName} ${contextName} Logo Active Brand`, exact: true, includeHidden: true
        }).isVisible();
        if (selected && request.method() === 'POST' && url.pathname === '/api/v1/operator/' &&
          this.context.id === businessSmokeData.operatorId && !this.createdId && ++this.attempts.create === 1) {
          try {
            const body = request.postDataJSON();
            allowed = body.name === this.name && body.status === 'live' &&
              body.description === brandLifecycleData.description && body.hex_color_code === `#${brandLifecycleData.themeColor}` &&
              body.redirection_url === brandLifecycleData.redirectionUrl && body.tnc_redirect_url === brandLifecycleData.rewardsTermsUrl &&
              body.logo === this.signedUpload?.logoUrl && this.attempts.upload === 1 &&
              body.geo_restriction_type === 'INCLUDED' && isDeepStrictEqual(body.excluded_countries, []) &&
              isDeepStrictEqual(body.supported_languages, []) &&
              isDeepStrictEqual(body.allowed_countries, ['TR']) && isDeepStrictEqual(body.geo_configs, [{ country_code: 'TR', minimum_age: 18 }]);
            if (allowed) this.creationPayload = body;
          } catch { /* Unrecognized request bodies never authorize a write. */ }
        } else if (selected && this.ownedId && this.context.id === this.ownedId &&
          !['100414', '100419'].includes(this.ownedId) && url.pathname === `/api/v1/operator/${this.ownedId}/`) {
          if (request.method() === 'PUT' && this.editPayload && ++this.attempts.edit === 1) {
            try { allowed = isDeepStrictEqual(request.postDataJSON(), this.editPayload); } catch { /* Fail closed. */ }
          } else if (request.method() === 'DELETE' && this.mayDeactivate && ++this.attempts.deactivate === 1) {
            allowed = true;
          }
        }
      }
      if (!allowed) {
        this.violations.push(`Blocked ${request.method()} ${url.origin}${url.pathname}`);
        return route.abort('blockedbyclient');
      }
      return route.continue();
    });
  }

  async verifyContext(id: string, name: string): Promise<void> {
    this.context = undefined;
    let organization: string | undefined;
    const identity = this.page.waitForResponse(async response => {
      if (response.request().method() !== 'GET' || response.url() !== `${businessSmokeData.apiOrigin}/api/v1/operator/${id}/me/`) return false;
      try {
        const body = await response.json();
        expect(response.ok()).toBe(true);
        organization = body.data?.operator_organization_id;
        return true;
      } catch { return false; }
    });
    await Promise.all([identity, this.brands.selectBrandContext(name)]);
    expect(organization).toBe(businessSmokeData.organizationId);
    this.context = { id, organization: organization! };
    this.evidence[`organizationFor${id}`] = organization;
  }

  async initialize(): Promise<void> {
    await this.verifyContext(businessSmokeData.operatorId, businessSmokeData.brandName);
    const records = await this.brands.captureBrandListingAfter('Active', () => this.brands.goto());
    const inactive = await this.brands.captureBrandListingAfter('Deactivated', async () => {
      await this.brands.goto();
      await this.brands.expectLoaded();
      await this.brands.deactivatedFilter.click();
    });
    const existing = [...records, ...inactive];
    this.existingIds = new Set(existing.map(record => String(record.id)));
    expect(existing.filter(record => record.name === this.name)).toHaveLength(0);
    await this.brands.activeFilter.click();
  }

  async ownedCreation(): Promise<string> {
    await Promise.all(this.captures);
    expect(this.violations).toEqual([]);
    expect(this.ownedId, 'Only an ID captured from this run’s successful POST can be owned').toBeTruthy();
    return this.ownedId!;
  }

  armEdit(before: BrandRecord, associations: BrandAssociations): void {
    expect(String(before.id)).toBe(this.ownedId);
    expect(before.name).toBe(this.name);
    expect(before.status).toBe('live');
    expect(associations.brandId).toBe(this.ownedId);
    expect(this.context?.id).toBe(this.ownedId);
    expect(this.creationPayload).toBeTruthy();
    const { status: _status, ...unchanged } = this.creationPayload!;
    this.editPayload = { ...unchanged, logo: before.logo,
      description: brandLifecycleData.updatedDescription, hex_color_code: `#${brandLifecycleData.updatedThemeColor}` };
    this.evidence.associationsBeforeEdit = associations;
  }

  deactivationDecision(associations: BrandAssociations): string | undefined {
    this.mayDeactivate = false;
    expect(associations.brandId).toBe(this.ownedId);
    this.evidence.associationsBeforeDeactivation = associations;
    if (associations.streamers.some(record => record.whitelist_level === 'org' && record.whitelist_status === 'whitelisting_pending')) {
      return 'Inherited organization-wide pending consent: Brand deactivation effect is undocumented; retain the edited Brand.';
    }
    if (associations.campaigns.length || associations.rewards.length || associations.streamers.length) {
      return 'Associated records exist; no destructive dependency behavior is authorized. Retain the edited Brand.';
    }
    // Only the documented empty-association policy permits one owned-ID DELETE.
    this.mayDeactivate = true;
    return undefined;
  }

  async report(testInfo: TestInfo): Promise<void> {
    await Promise.all(this.captures);
    // Diagnostic GETs/UI navigation only, including after a post-creation failure.
    // A listing-discovered ID is reported but never promoted to ownership.
    try {
      const records = await this.brands.captureBrandListingAfter('Active', () => this.brands.goto());
      const active = records.filter(record => record.name === this.name);
      if (active.length === 1) this.evidence.retained = active[0];
      else {
        const inactive = await this.brands.captureBrandListingAfter('Deactivated', async () => {
          await this.brands.goto(); await this.brands.deactivatedFilter.click();
        });
        this.evidence.retained = inactive.find(record => this.createdId ? String(record.id) === this.createdId : record.name === this.name) ??
          { id: this.createdId ?? null, name: this.name, status: 'not found in active/deactivated listings' };
      }
    } catch (error) {
      this.evidence.diagnosticError = error instanceof Error ? error.message : String(error);
    }
    const result = { name: this.name, createdId: this.createdId, attempts: this.attempts, violations: this.violations, ...this.evidence };
    console.log('Owned Brand lifecycle result:', JSON.stringify(result));
    await testInfo.attach('brand-lifecycle-result', { body: JSON.stringify(result, null, 2), contentType: 'application/json' });
    expect(this.violations).toEqual([]);
    expect(this.attempts.create).toBeLessThanOrEqual(1);
    expect(this.attempts.edit).toBeLessThanOrEqual(1);
    expect(this.attempts.deactivate).toBeLessThanOrEqual(1);
  }
}

export const test = base.extend<{ brandLifecycle: BrandLifecycleGuard }>({
  brandLifecycle: [async ({ page, brandsPage }, use, testInfo) => {
    expect(new URL(env.baseUrl).origin).toBe(businessSmokeData.origin);
    expect(testInfo.config.workers).toBe(1);
    expect(testInfo.project.retries).toBe(0);
    expect(testInfo.retry).toBe(0);
    expect(testInfo.project.repeatEach).toBe(1);
    const guard = new BrandLifecycleGuard(page, brandsPage);
    await guard.install();
    try { await guard.initialize(); await use(guard); }
    finally { await guard.report(testInfo); }
  }, { timeout: 60_000 }]
});

export { expect };
