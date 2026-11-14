import { test } from '@playwright/test';
import { runSensitiveUi } from '../../support/sensitive-auth-ui';

test.use({ trace: 'off', screenshot: 'off', video: 'off', serviceWorkers: 'block' });
test.describe.configure({ retries: 0, timeout: 150_000 });

test('Account Settings @smoke @account-settings @readonly displays email and cancels Change Password', async ({ baseURL, trace, screenshot, video }, info) => {
  await runSensitiveUi('account-smoke', info, { baseURL, trace, screenshot, video });
});

test('Account Settings @regression @account-settings @readonly validates local password rules mismatch visibility and draft discard', async ({ baseURL, trace, screenshot, video }, info) => {
  await runSensitiveUi('account-regression', info, { baseURL, trace, screenshot, video });
});
