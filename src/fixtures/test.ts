import { request, test as base, expect, type APIRequestContext, type Page } from '@playwright/test';
import { PortalApiClient } from '../api/PortalApiClient';
import { env } from '../config/env';
import { LoginPage } from '../pages/LoginPage';
import { OperatorPortalPage } from '../pages/OperatorPortalPage';

type LocoFixtures = {
  loginPage: LoginPage;
  operatorPortalPage: OperatorPortalPage;
  authenticatedPage: Page;
  portalApi: PortalApiClient;
};

export const test = base.extend<LocoFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  operatorPortalPage: async ({ page }, use) => {
    await use(new OperatorPortalPage(page));
  },

  authenticatedPage: async ({ page, loginPage, operatorPortalPage }, use) => {
    await loginPage.goto();
    await loginPage.login(env.operatorAdminEmail, env.operatorAdminPassword);
    await operatorPortalPage.expectShellVisible();
    await use(page);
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
