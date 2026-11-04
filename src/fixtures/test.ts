import { request, test as base, expect, type APIRequestContext, type Page } from '@playwright/test';
import { PortalApiClient } from '../api/PortalApiClient';
import { env } from '../config/env';
import { businessSmokeData } from '../config/test-data';
import { LoginPage } from '../pages/LoginPage';
import { OperatorPortalPage } from '../pages/OperatorPortalPage';
import { BrandsPage } from '../pages/BrandsPage';
import { RewardsPage } from '../pages/RewardsPage';
import { StreamersPage } from '../pages/StreamersPage';
import { CampaignsPage } from '../pages/CampaignsPage';

type LocoFixtures = {
  businessSmokeSafety: void;
  loginPage: LoginPage;
  operatorPortalPage: OperatorPortalPage;
  authenticatedPage: Page;
  brandsPage: BrandsPage;
  rewardsPage: RewardsPage;
  streamersPage: StreamersPage;
  campaignsPage: CampaignsPage;
  portalApi: PortalApiClient;
};

export const test = base.extend<LocoFixtures>({
  businessSmokeSafety: [async ({ page }, use, testInfo) => {
    const guardedQuestRegression = ['@regression', '@campaigns', '@mutation'].every(tag => testInfo.title.includes(tag));
    const guardedRewardNameSupply = /\bOP-REWARD-TC-011\b/.test(testInfo.title) &&
      ['@regression', '@rewards', '@mutation'].every(tag => testInfo.title.includes(tag));
    const controlledRewardId = testInfo.title.match(/\bOP-REWARD-TC-(012|013|014)\b/)?.[1];
    const controlledReward = Boolean(controlledRewardId) &&
      ['@controlled', '@rewards', '@mutation'].every(tag => testInfo.title.includes(tag));
    const streamerLifecycle = /\bOP-STREAMER-TC-01[01]\b/.test(testInfo.title) &&
      ['@regression', '@streamers', '@mutation'].every(tag => testInfo.title.includes(tag));
    const orgStreamerLifecycle = streamerLifecycle && testInfo.title.includes('OP-STREAMER-TC-011');
    const streamerLifecycleAccount = streamerLifecycle ?
      (orgStreamerLifecycle ? businessSmokeData.streamerRequests.operatorLevel : businessSmokeData.streamerRequests.brandLevel) : undefined;
    if (!testInfo.title.includes('@business-smoke') && !guardedQuestRegression && !guardedRewardNameSupply && !controlledReward && !streamerLifecycle) {
      await use();
      return;
    }
    testInfo.setTimeout(Math.max(testInfo.timeout, 180_000));
    expect(new URL(env.baseUrl).origin, 'Business smoke is allowed only on the approved dev origin').toBe(businessSmokeData.origin);
    expect(testInfo.config.workers, 'Business smoke requires one worker').toBe(1);
    expect(testInfo.project.repeatEach, 'Business smoke must not repeat mutations').toBe(1);
    expect(testInfo.project.retries, 'Business smoke requires zero retries').toBe(0);
    const brands = new BrandsPage(page);
    await brands.goto();
    await brands.expectLoaded();
    const approvedBrand = brands.main.getByRole('heading', {
      name: businessSmokeData.brandName, exact: true, level: 3
    });
    await expect(approvedBrand).toBeVisible({ timeout: 45_000 });
    let organizationId: unknown;
    const identityResponse = page.waitForResponse(async response => {
      const url = new URL(response.url());
      if (response.request().method() !== 'GET' || url.origin !== businessSmokeData.apiOrigin ||
        url.pathname !== `/api/v1/operator/${businessSmokeData.operatorId}/me/` || !response.ok()) return false;
      try {
        organizationId = (await response.json()).data.operator_organization_id;
        return true;
      } catch {
        return false; // Ignore an interrupted hydration response; require a complete identity.
      }
    }, { timeout: 45_000 });
    await approvedBrand.click();
    await identityResponse;
    expect(organizationId).toBe(businessSmokeData.organizationId);
    await brands.expectBrandContextSelected(businessSmokeData.brandName);
    const ownedIds = new Set<string>();
    const captures: Promise<void>[] = [];
    let ownedStreamerRequestId = '';
    let safeOrgDeleteIds: number[] = [];
    page.on('response', response => {
      const url = new URL(response.url());
      if (streamerLifecycle && streamerLifecycleAccount && response.request().method() === 'POST' &&
        response.ok() && url.origin === businessSmokeData.apiOrigin &&
        url.pathname === (orgStreamerLifecycle ? '/api/v1/operator-org/streamers/' :
          `/api/v1/operator/${businessSmokeData.operatorId}/streamers/`)) {
        captures.push((async () => {
          const body = await response.json();
          const id = body.data?.request_id ?? body.data?.whitelist_request_id;
          if (typeof id === 'string' && /^[0-9a-f-]{36}$/i.test(id)) ownedStreamerRequestId = id;
        })().catch(() => {}));
      }
      if (orgStreamerLifecycle && streamerLifecycleAccount && response.request().method() === 'GET' && response.ok() &&
        url.origin === businessSmokeData.apiOrigin && url.pathname ===
          `/api/v1/operator/${businessSmokeData.operatorId}/streamers/${streamerLifecycleAccount.uid}/delete-options/`) {
        captures.push((async () => {
          const body = await response.json();
          const data = body.data;
          if (body.success === true && data?.streamer_id === streamerLifecycleAccount.uid &&
            data?.whitelist_scope === 'org' && Array.isArray(data.operators) && data.operators.length > 0 &&
            data.operators.every((operator: { operator_id: unknown; is_active_campaign: unknown }) =>
              Number.isInteger(operator.operator_id) && operator.is_active_campaign === false)) {
            safeOrgDeleteIds = data.operators.map((operator: { operator_id: number }) => operator.operator_id).sort((a: number, b: number) => a - b);
          }
        })().catch(() => {}));
      }
      const resource = url.pathname.match(new RegExp(`^/api/v1/operator/${businessSmokeData.operatorId}/(rewards|campaigns)/$`))?.[1];
      if (response.request().method() !== 'POST' || response.status() !== 201 ||
        url.origin !== businessSmokeData.apiOrigin || !resource) return;
      captures.push((async () => {
        const data = (await response.json()).data;
        const id = data?.reward_id ?? data?.campaign_id ?? data?.id;
        if (typeof id === 'string') ownedIds.add(`${resource}/${id}`);
      })().catch(() => { /* A missing creation ID cannot authorize a later lifecycle write. */ }));
    });
    const violations: string[] = [];
    let streamerSubmissions = 0;
    let streamerDeletions = 0;
    let rewardNameSupplyCreations = 0;
    let rewardNameSupplyEdits = 0;
    let rewardNameSupplyDeactivations = 0;
    let controlledRewardCreations = 0;
    let controlledRewardDeactivations = 0;
    // Fail closed before any business-data write if context or destination changes.
    await page.route('**/api/**', async route => {
      const request = route.request();
      if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method())) {
        await route.continue();
        return;
      }
      const url = new URL(request.url());
      const streamerCase = /\bOP-STREAMER-TC-00[45]\b/.test(testInfo.title) || streamerLifecycle;
      const orgStreamerCase = testInfo.title.includes('OP-STREAMER-TC-005') || orgStreamerLifecycle;
      let approvedStreamerWrite = !streamerCase;
      let ownedStreamerDelete = false;
      if (streamerCase) {
        const account = orgStreamerCase ? businessSmokeData.streamerRequests.operatorLevel : businessSmokeData.streamerRequests.brandLevel;
        const path = orgStreamerCase ? '/api/v1/operator-org/streamers/' : `/api/v1/operator/${businessSmokeData.operatorId}/streamers/`;
        try {
          const body = request.postDataJSON();
          approvedStreamerWrite = request.method() === 'POST' && url.pathname === path &&
            body.streamer_id === account.uid &&
            (orgStreamerCase ? body.scope === 'org' : body.scope === undefined || body.scope === 'operator');
          if (approvedStreamerWrite) approvedStreamerWrite = ++streamerSubmissions === 1;
        } catch { approvedStreamerWrite = false; }
        if (streamerLifecycle && request.method() === 'DELETE') {
          await Promise.all(captures);
          const expectedPath = orgStreamerCase ? `/api/v1/operator-org/streamers/${account.uid}/` :
            `/api/v1/operator/${businessSmokeData.operatorId}/streamers/${account.uid}/`;
          ownedStreamerDelete = Boolean(ownedStreamerRequestId) && ++streamerDeletions === 1 &&
            url.pathname === expectedPath && (orgStreamerCase ? (() => {
              const ids = request.postDataJSON()?.operator_ids;
              return Array.isArray(ids) && safeOrgDeleteIds.length > 0 &&
                JSON.stringify([...ids].sort((a, b) => a - b)) === JSON.stringify(safeOrgDeleteIds);
            })() : true);
          approvedStreamerWrite = ownedStreamerDelete;
        }
      }
      const permittedPath = url.pathname.startsWith(`/api/v1/operator/${businessSmokeData.operatorId}/`) ||
        (request.method() === 'POST' && url.pathname === '/api/v1/operator/') ||
        (streamerCase && orgStreamerCase && approvedStreamerWrite);
      const brandSelected = await page.getByRole('banner', { includeHidden: true }).getByRole('button', {
        name: `${businessSmokeData.brandName} ${businessSmokeData.brandName} Logo Active Brand`, exact: true, includeHidden: true
      }).isVisible();
      await Promise.all(captures);
      const lifecycleResource = url.pathname.match(new RegExp(`^/api/v1/operator/${businessSmokeData.operatorId}/((?:rewards|campaigns)/[^/]+)/$`))?.[1];
      const rewardCollection = url.pathname === `/api/v1/operator/${businessSmokeData.operatorId}/rewards/`;
      if (controlledReward) {
        const approvedCodes: Record<string, { label: string; type: string; code: string; value: string }> = {
          '012': { label: 'BonusCash', type: 'bonus-cash', code: 'LOCO_BONUS_DROP', value: '100 Bonus Cash' },
          '013': { label: 'VirtualCurrency', type: 'virtual-currency', code: 'LOCO_FOLLOW_STREAMER', value: '100 Virtual Currency' },
          '014': { label: 'Voucher', type: 'voucher', code: 'LOCO_WATCH_STREAMER', value: '100 Voucher' }
        };
        const approved = approvedCodes[controlledRewardId!];
        let allowed = false;
        if (request.method() === 'POST' && rewardCollection) {
          const body = request.postDataJSON() as Record<string, unknown>;
          const serialized = JSON.stringify(body);
          allowed = ++controlledRewardCreations === 1 &&
            typeof body.name === 'string' && body.name.startsWith(`Auto.Reward.${approved.label}.`) &&
            body.op_type_id === approved.code && body.primary_language_value === approved.value &&
            body.total_supply === 100 &&
            (body.type === approved.type || body.reward_type === approved.type ||
              body.reward_type_id === ({ '012': 2, '013': 3, '014': 4 }[controlledRewardId!])) &&
            serialized.includes(approved.code);
        } else if (request.method() === 'DELETE' && lifecycleResource?.startsWith('rewards/')) {
          allowed = ++controlledRewardDeactivations === 1 && ownedIds.has(lifecycleResource);
        }
        if (!allowed) {
          violations.push(`Blocked controlled Reward ${request.method()} ${url.pathname}`);
          await route.abort('blockedbyclient');
          return;
        }
      }
      if (guardedRewardNameSupply) {
        const rewardRecord = lifecycleResource?.startsWith('rewards/') === true;
        const allowedRewardWrite =
          request.method() === 'POST' && rewardCollection && ++rewardNameSupplyCreations === 1 ||
          request.method() === 'PUT' && rewardRecord && ++rewardNameSupplyEdits === 1 ||
          request.method() === 'DELETE' && rewardRecord && ++rewardNameSupplyDeactivations === 1;
        if (!allowedRewardWrite) {
          violations.push(`Blocked TC-011 ${request.method()} ${url.pathname}: one owned Reward lifecycle only`);
          await route.abort('blockedbyclient');
          return;
        }
      }
      const isRecordPost = request.method() === 'POST' &&
        new RegExp(`^/api/v1/operator/${businessSmokeData.operatorId}/(?:rewards|campaigns)/.+`).test(url.pathname);
      const requiresOwnership = ['PUT', 'PATCH', 'DELETE'].includes(request.method()) || isRecordPost;
      const ownedDeactivation = !requiresOwnership || ownedStreamerDelete ||
        (lifecycleResource !== undefined && ownedIds.has(lifecycleResource));
      if (![businessSmokeData.origin as string, businessSmokeData.apiOrigin as string].includes(url.origin) || !permittedPath || !brandSelected || !ownedDeactivation || !approvedStreamerWrite) {
        violations.push(`Blocked ${request.method()} ${url.origin}${url.pathname}: approvedBrand=${brandSelected}, approvedPath=${permittedPath}`);
        await route.abort('blockedbyclient');
        return;
      }
      await route.continue();
    });
    try {
      await use();
    } finally {
      await Promise.all(captures);
      await testInfo.attach('business-smoke-owned-ids', {
        body: JSON.stringify([...ownedIds]), contentType: 'application/json'
      });
      expect(violations).toEqual([]);
    }
  }, { auto: true }],

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  operatorPortalPage: async ({ page }, use) => {
    await use(new OperatorPortalPage(page));
  },

  authenticatedPage: async ({ page, operatorPortalPage }, use) => {
    await page.goto('/');
    await operatorPortalPage.expectShellVisible();
    await use(page);
  },

  brandsPage: async ({ authenticatedPage }, use) => {
    await use(new BrandsPage(authenticatedPage));
  },

  rewardsPage: async ({ authenticatedPage }, use) => {
    await use(new RewardsPage(authenticatedPage));
  },

  streamersPage: async ({ authenticatedPage }, use) => {
    await use(new StreamersPage(authenticatedPage));
  },

  campaignsPage: async ({ authenticatedPage }, use) => {
    await use(new CampaignsPage(authenticatedPage));
  },

  portalApi: async ({}, use) => {
    const apiContext: APIRequestContext = await request.newContext({
      baseURL: env.apiBaseUrl
    });

    await use(new PortalApiClient(apiContext));
    await apiContext.dispose();
  }
});

export { expect };
