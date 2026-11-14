import { test } from '@playwright/test';
import { runSensitiveUi } from '../support/sensitive-auth-ui';

test.use({ trace: 'off', screenshot: 'off', video: 'off', serviceWorkers: 'block',
  storageState: { cookies: [], origins: [] } });
test.describe.configure({ retries: 0, timeout: 150_000 });

test('Forgot Password @smoke @forgot-password @auth @readonly loads form and returns to Sign In without requesting a link', async ({ baseURL, trace, screenshot, video }, info) => {
  await runSensitiveUi('forgot-smoke', info, { baseURL, trace, screenshot, video });
});

test('Forgot Password @regression @forgot-password @auth @readonly validates email and recovers without requesting a link', async ({ baseURL, trace, screenshot, video }, info) => {
  await runSensitiveUi('forgot-regression', info, { baseURL, trace, screenshot, video });
});
