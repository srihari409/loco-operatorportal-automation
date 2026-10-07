import { request, test as base, expect, type APIRequestContext, type Page } from '@playwright/test';
import { PortalApiClient } from '../api/PortalApiClient';
import { env } from '../config/env';
import { LoginPage } from '../pages/LoginPage';
import { OperatorPortalPage } from '../pages/OperatorPortalPage';
import { BrandsPage } from '../pages/BrandsPage';
import { RewardsPage } from '../pages/RewardsPage';
import { StreamersPage } from '../pages/StreamersPage';
import { CampaignsPage } from '../pages/CampaignsPage';

type LocoFixtures = {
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
