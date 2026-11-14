// No test-runner instrumentation, screenshots, trace, video, HAR or output forwarding.
import { chromium, type Browser } from 'playwright';
import { expect } from '@playwright/test';
import { randomUUID } from 'crypto';
import { AccountSettingsPage } from '../../src/pages/AccountSettingsPage';
import { ForgotPasswordPage } from '../../src/pages/ForgotPasswordPage';

const origin = 'https://operator-dev.loco.com';
const apiOrigin = 'https://operator-dev.getloconow.com';
let browser: Browser | undefined;
let stage = 'preflight';

async function run(): Promise<void> {
  const scenario = process.argv[2];
  let ok = false;
  let apiWriteAttempted = false;
  let submissionAttempted = false;
  try {
    if (!process.send || !['account-smoke', 'account-regression', 'forgot-smoke', 'forgot-regression'].includes(scenario)) throw new Error();
    const account = scenario.startsWith('account-');
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ baseURL: origin, serviceWorkers: 'block', acceptDownloads: false,
      storageState: account ? '.auth/operator-admin.json' : { cookies: [], origins: [] } });
    context.setDefaultTimeout(20_000);
    await context.route('**/*', async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.isNavigationRequest() && (url.origin !== origin || url.searchParams.has('token') || /\/reset-password\/?$/.test(url.pathname))) {
        apiWriteAttempted = true;
        return route.abort('blockedbyclient');
      }
      if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method())) {
        if (url.origin === apiOrigin || url.origin === origin || url.pathname.startsWith('/api/')) apiWriteAttempted = true;
        return route.abort('blockedbyclient');
      }
      await route.continue();
    });
    await context.exposeBinding('__recordReadonlyAttempt', () => { submissionAttempted = true; });
    await context.addInitScript(() => {
      const state = window as unknown as Window & { __authReadonlyAttempt?: boolean; __recordReadonlyAttempt: () => Promise<void> };
      state.__authReadonlyAttempt = false;
      document.addEventListener('submit', event => {
        state.__authReadonlyAttempt = true;
        void state.__recordReadonlyAttempt();
        event.preventDefault();
        event.stopImmediatePropagation();
      }, true);
      document.addEventListener('click', event => {
        const button = event.target instanceof Element ? event.target.closest('button') : null;
        if (button && !button.disabled && ['Confirm', 'Send Reset Link'].includes(button.textContent?.trim() ?? '')) {
          state.__authReadonlyAttempt = true;
          void state.__recordReadonlyAttempt();
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }, true);
    });
    const page = await context.newPage();
    if (account) {
      stage = 'account-load';
      let email = '';
      let initial = '';
      const identityReady = page.waitForResponse(async response => {
        const url = new URL(response.url());
        if (response.request().method() !== 'GET' || url.origin !== apiOrigin ||
          !/^\/api\/v1\/operator\/[^/]+\/me\/$/.test(url.pathname)) return false;
        try {
          const body = await response.json();
          if (!response.ok() || body.success !== true || body.data?.operator_organization_id !== 'SSRJ2Q7SEBC2' ||
            !body.data.role_permission_mapping?.some((role: { role_id: string }) => role.role_id === 'operator_admin') ||
            typeof body.data.email_id !== 'string') return false;
          email = body.data.email_id;
          initial = (body.data.name || email).trim().charAt(0).toUpperCase();
          return true;
        } catch { return false; }
      });
      await Promise.all([identityReady, page.goto(`${origin}/dashboard/`)]);
      await expect(page.getByRole('banner').getByRole('heading', { name: 'Overview', exact: true })).toBeVisible();
      const settings = new AccountSettingsPage(page, initial);
      await settings.openChange(email);
      if (scenario === 'account-smoke') {
        stage = 'account-smoke';
        await settings.discard('Cancel');
        await settings.verifyEmailAfterDiscard(email);
      } else {
        stage = 'account-validation';
        const current = randomUUID().replace(/-/g, '').slice(0, 10) + '9!';
        const replacement = randomUUID().replace(/-/g, '').slice(0, 10) + '8!';
        await settings.exerciseLocalValidation(current, replacement, value => { stage = value; });
        stage = 'account-discard';
        await settings.discard('Cancel');
        await settings.verifyEmailAfterDiscard(email);
        await settings.openChange(email); // All fields and visibility states must reset.
        await settings.current.fill(current);
        await settings.fresh.fill(replacement);
        await settings.confirmation.fill(replacement);
        await expect(settings.confirmButton).toBeEnabled(); // Never clicked.
        await settings.discard('Close');
        await settings.verifyEmailAfterDiscard(email);
        await settings.openChange(email);
        await settings.discard('Cancel');
      }
    } else {
      stage = 'forgot-load';
      const forgot = new ForgotPasswordPage(page);
      await forgot.openFromSignIn();
      if (scenario === 'forgot-smoke') stage = 'forgot-smoke';
      else {
        stage = 'forgot-validation';
        await forgot.exerciseValidation(`readonly.${randomUUID()}@example.invalid`);
      }
      await forgot.backToSignIn();
    }
    submissionAttempted ||= await page.evaluate(() => !!(window as Window & { __authReadonlyAttempt?: boolean }).__authReadonlyAttempt);
    // The binding preserves attempted submissions across document navigation.
    if (apiWriteAttempted || submissionAttempted) throw new Error();
    await context.close();
    ok = true;
  } catch {
    // Original errors may contain dummy inputs or session data: never serialize them.
  } finally {
    try { await browser?.close(); } catch { ok = false; stage = 'cleanup'; }
  }
  if (ok) stage = 'complete';
  process.send?.({ ok, stage, noApiWrites: !apiWriteAttempted, noSubmissions: !submissionAttempted });
  process.disconnect?.();
  process.exitCode = ok ? 0 : 1;
}

process.once('SIGTERM', () => { void browser?.close().finally(() => process.exit(1)); });
void run();
