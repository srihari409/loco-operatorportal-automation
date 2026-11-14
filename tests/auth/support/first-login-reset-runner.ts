// Sensitive browser operations run outside Playwright Test's instrumentation.
// Never print errors, credentials, URLs, bodies, tokens or browser storage here.
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { existsSync, lstatSync, readFileSync, writeFileSync } from 'fs';
import { execFileSync } from 'child_process';
import { parse } from 'dotenv';

const origin = 'https://operator-dev.loco.com';
const apiOrigin = 'https://operator-dev.getloconow.com';
const email = 'bharatpgtestuser02@gmail.com';
const organization = 'MYOEP5TTTCXK';
const secretFile = '.env.first-login-reset.local';
const attemptFile = '.env.first-login-reset-bharatpgtestuser02.attempted';
type Stage = 'preflight' | 'temporary-login' | 'mandatory-screen' | 'identity' |
  'password-change' | 'resulting-screen' | 'new-login' | 'cleanup' | 'complete';
let stage: Stage = 'preflight';
let browser: Browser | undefined;
let changes = 0;
let logins = 0;
let violation = false;
let identityPreflightPassed = false;
let armed = false;

function requireSafe(value: unknown): void {
  if (!value) throw new Error('Controlled reset guard failed.');
}

function executionGuard(): void {
  const guard = JSON.parse(process.env.CONTROLLED_RESET_GUARD ?? '{}');
  requireSafe(typeof process.send === 'function' && process.env.RUN_CONTROLLED_FIRST_LOGIN_RESET === '1' &&
    guard.origin === origin && guard.email === email && guard.organization === organization &&
    guard.project === 'auth-flow' && guard.workers === 1 && guard.retries === 0 && guard.repeatEach === 1 &&
    !process.env.DEBUG && !process.env.PWDEBUG && !process.env.DEBUG_FILE);
}

function requireIgnoredUntracked(file: string): void {
  execFileSync('git', ['check-ignore', '--quiet', '--no-index', '--', file], { stdio: 'ignore' });
  let tracked = true;
  try { execFileSync('git', ['ls-files', '--error-unmatch', '--', file], { stdio: 'ignore' }); }
  catch { tracked = false; }
  requireSafe(!tracked);
}

type LoginIdentity = Readonly<{ responseOrigin: string; email: unknown; resetComplete: unknown }>;

function checkIdentityPreflight(page: Page, login: LoginIdentity, resetComplete: boolean): void {
  // Organization association comes from the recorded HTTP 201 creation response:
  // MYOEP5TTTCXK / organization-user KW2A9T3TL19O / the exact email above.
  // Live organization verification is unavailable before this Brand-less reset.
  // Auth user_id is a different identifier; do not compare it to the organization-user ID.
  requireSafe(new URL(page.url()).origin === origin && login.responseOrigin === apiOrigin &&
    login.email === email && login.resetComplete === resetComplete);
}

async function run(): Promise<void> {
  let ok = false;
  try {
    executionGuard();
    requireIgnoredUntracked(secretFile);
    requireIgnoredUntracked(attemptFile);
    requireSafe(!existsSync(attemptFile));
    const stat = lstatSync(secretFile);
    requireSafe(stat.isFile() && !stat.isSymbolicLink() && (stat.mode & 0o077) === 0);
    const secrets = parse(readFileSync(secretFile)); // Deliberately not dotenv.config / admin .env.
    requireSafe(secrets.FIRST_LOGIN_RESET_EMAIL === email && secrets.FIRST_LOGIN_RESET_ORGANIZATION_ID === organization);
    const temporary = secrets.FIRST_LOGIN_RESET_TEMPORARY_PASSWORD;
    const replacement = secrets.FIRST_LOGIN_RESET_NEW_PASSWORD;
    requireSafe(typeof temporary === 'string' && temporary.length > 0 && typeof replacement === 'string' &&
      replacement !== temporary && replacement.length >= 8 && /[0-9]/.test(replacement) &&
      /[!@#$%^&*(),.?":{}|<>]/.test(replacement));

    browser = await chromium.launch({ headless: true });
    const createContext = async (phase: 'temporary' | 'replacement'): Promise<BrowserContext> => {
      // No admin storageState, HAR, video, trace, screenshots, console forwarding,
      // downloads or storage export. App session storage dies with the context.
      const context = await browser!.newContext({ baseURL: origin, serviceWorkers: 'block',
        storageState: { cookies: [], origins: [] }, acceptDownloads: false });
      context.setDefaultTimeout(20_000);
      await context.route('**/*', async route => {
        const request = route.request();
        const url = new URL(request.url());
        if (![origin, apiOrigin].includes(url.origin)) return route.abort('blockedbyclient');
        if (['GET', 'HEAD', 'OPTIONS'].includes(request.method())) return route.continue();
        let permitted = false;
        try {
          const body = request.postDataJSON();
          if (request.method() === 'POST' && url.origin === apiOrigin && url.search === '') {
            if (url.pathname === '/api/v1/operator/login/') {
              permitted = body.email === email && body.password === (phase === 'temporary' ? temporary : replacement) &&
                Object.keys(body).sort().join(',') === 'email,password' &&
                logins === (phase === 'temporary' ? 0 : 1);
              if (permitted) ++logins;
            } else if (url.pathname === '/api/v1/operator/password/change/') {
              executionGuard();
              permitted = phase === 'temporary' && armed && identityPreflightPassed && changes === 0 && logins === 1 &&
                existsSync(attemptFile) && body.current_password === temporary && body.new_password === replacement &&
                body.confirm_password === replacement &&
                Object.keys(body).sort().join(',') === 'confirm_password,current_password,new_password';
              if (permitted) { ++changes; armed = false; }
            }
          }
        } catch { permitted = false; }
        if (!permitted) { violation = true; return route.abort('blockedbyclient'); }
        await route.continue();
      });
      return context;
    };

    const login = async (page: Page, password: string, resetComplete: boolean) => {
      await page.goto('/login/');
      requireSafe(new URL(page.url()).origin === origin);
      const address = page.getByLabel(/email/i).or(page.getByPlaceholder(/email/i))
        .or(page.locator('input[type="email"]')).first();
      const input = page.getByLabel(/^password$/i).or(page.getByPlaceholder(/password/i))
        .or(page.locator('input[type="password"]')).first();
      await address.fill(email);
      await input.fill(password);
      requireSafe(await input.inputValue() === password);
      const responseWait = page.waitForResponse(response => response.request().method() === 'POST' &&
        response.url() === `${apiOrigin}/api/v1/operator/login/`);
      const [response] = await Promise.all([responseWait,
        page.getByRole('button', { name: /^(log in|login|sign in|continue)$/i }).click()]);
      const body = await response.json();
      requireSafe(response.status() === 201 && body.success === true && body.data?.operator?.email_id === email &&
        body.data.operator.default_password_reset_complete === resetComplete && !violation);
      // Return only the fields needed for the live account preflight, not the body or token.
      return { responseOrigin: new URL(response.url()).origin,
        email: body.data.operator.email_id,
        resetComplete: body.data.operator.default_password_reset_complete } satisfies LoginIdentity;
    };
    const dashboard = async (page: Page) => {
      await page.getByRole('navigation').getByRole('link', { name: 'Overview', exact: true }).waitFor();
      await page.getByRole('main').waitFor();
      const url = new URL(page.url());
      requireSafe(url.origin === origin && /^\/dashboard\/?$/.test(url.pathname));
      requireSafe(await page.getByRole('dialog', { name: 'Set Your Password', exact: true }).count() === 0);
    };

    stage = 'temporary-login';
    const firstContext = await createContext('temporary');
    const firstPage = await firstContext.newPage();
    const firstLogin = await login(firstPage, temporary, false);
    stage = 'mandatory-screen';
    const dialog = firstPage.getByRole('dialog', { name: 'Set Your Password', exact: true });
    await dialog.waitFor();
    await firstPage.keyboard.press('Escape');
    await dialog.waitFor(); // Mandatory: Escape must not expose dashboard content.
    requireSafe(await firstPage.getByRole('navigation').count() === 0 && await firstPage.getByRole('main').count() === 0);
    const fresh = dialog.getByPlaceholder('Enter new password', { exact: true });
    const confirm = dialog.getByPlaceholder('Confirm new password', { exact: true });
    const submit = dialog.getByRole('button', { name: 'Confirm', exact: true });
    for (const label of ['New Password', 'Confirm New Password', 'Minimum 8 characters',
      'Must include at least one number and one special character',
      'New password cannot be the same as the current password']) {
      await dialog.getByText(label, { exact: true }).waitFor();
    }
    requireSafe(await fresh.getAttribute('type') === 'password' && await confirm.getAttribute('type') === 'password' &&
      await fresh.inputValue() === '' && await confirm.inputValue() === '' && await submit.isDisabled());
    stage = 'identity';
    checkIdentityPreflight(firstPage, firstLogin, false);
    identityPreflightPassed = true;
    await fresh.fill(temporary);
    await confirm.fill(temporary);
    requireSafe(await submit.isDisabled());
    await fresh.fill(replacement);
    await confirm.fill('');
    requireSafe(await submit.isDisabled());
    await confirm.fill(replacement);
    requireSafe(await fresh.inputValue() === replacement && await confirm.inputValue() === replacement);
    await submit.waitFor();
    requireSafe(await submit.isEnabled() && !violation);

    stage = 'password-change';
    executionGuard();
    checkIdentityPreflight(firstPage, firstLogin, false);
    requireSafe(identityPreflightPassed && changes === 0 && logins === 1);
    // Exclusive, gitignored marker survives failed clicks/timeouts/partial success.
    // It deliberately contains no password, token, body or browser storage.
    writeFileSync(attemptFile, 'Password change may have been attempted. Verify account state before another run.\n',
      { flag: 'wx', mode: 0o600 });
    armed = true;
    const changed = firstPage.waitForResponse(response => response.request().method() === 'POST' &&
      response.url() === `${apiOrigin}/api/v1/operator/password/change/`);
    const [reply] = await Promise.all([changed, submit.click()]); // Exactly one reset click.
    requireSafe(reply.ok() && changes === 1 && !violation); // No reset response body read/logged.
    stage = 'resulting-screen';
    await dialog.waitFor({ state: 'hidden' });
    await dashboard(firstPage);
    // Dispose the entire authenticated session instead of exporting auth storage.
    await firstContext.close();

    stage = 'new-login';
    const secondContext = await createContext('replacement');
    const secondPage = await secondContext.newPage();
    const newLogin = await login(secondPage, replacement, true);
    await dashboard(secondPage);
    checkIdentityPreflight(secondPage, newLogin, true);
    requireSafe(changes === 1 && logins === 2 && !violation);
    await secondContext.close();
    ok = true;
  } catch {
    // Never serialize the original exception: it may contain request or field data.
  } finally {
    try { await browser?.close(); } catch { ok = false; stage = 'cleanup'; }
  }
  if (ok) stage = 'complete';
  process.send?.({ ok, stage, changes, logins });
  process.disconnect?.();
  process.exitCode = ok ? 0 : 1;
}

process.once('SIGTERM', () => { void browser?.close().finally(() => process.exit(1)); });
void run();
