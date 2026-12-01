// Private process: no runner steps, output forwarding, screenshots, trace, video,
// response-body logging, HAR, downloads accepted or auth-storage export.
import { chromium, type Browser, type Page } from 'playwright';
import { lstatSync, readFileSync, openSync, closeSync, writeFileSync, appendFileSync } from 'fs';
import { execFileSync } from 'child_process';
import { parse } from 'dotenv';

const origin = 'https://operator-dev.loco.com';
const apiOrigin = 'https://operator-dev.getloconow.com';
const email = 'bharatpgtestuser02@gmail.com';
const secretFile = '.env.account-password-change.local';
const marker = '.env.account-password-change-bharatpgtestuser02.attempted';
let browser: Browser | undefined;
let stage = 'preflight';
let changes = 0;
let logins = 0;
let violation = false;
let armed = false;

function requireSafe(value: unknown): void {
  if (!value) throw new Error('Private account change guard failed.');
}
function executionGuard(): void {
  const guard = JSON.parse(process.env.ACCOUNT_PASSWORD_CHANGE_GUARD ?? '{}');
  requireSafe(process.send && guard.origin === origin && guard.email === email && guard.project === 'auth-flow' &&
    guard.workers === 1 && guard.retries === 0 && guard.repeatEach === 1 &&
    !process.env.DEBUG && !process.env.PWDEBUG && !process.env.DEBUG_FILE && !process.env.NODE_OPTIONS);
}
function ignoredUntracked(file: string): void {
  execFileSync('git', ['check-ignore', '--quiet', '--no-index', '--', file], { stdio: 'ignore' });
  let tracked = true;
  try { execFileSync('git', ['ls-files', '--error-unmatch', '--', file], { stdio: 'ignore' }); }
  catch { tracked = false; }
  requireSafe(!tracked);
}
function markerAbsent(): boolean {
  try { lstatSync(marker); return false; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return true; throw error; }
}
async function dashboard(page: Page): Promise<void> {
  await page.getByRole('navigation').getByRole('link', { name: 'Overview', exact: true }).waitFor();
  await page.getByRole('main').waitFor();
  const url = new URL(page.url());
  requireSafe(url.origin === origin && /^\/dashboard\/?$/.test(url.pathname) &&
    await page.getByRole('dialog', { name: 'Set Your Password', exact: true }).count() === 0 && !violation);
}

async function run(): Promise<void> {
  let ok = false;
  try {
    executionGuard();
    ignoredUntracked(secretFile);
    ignoredUntracked(marker);
    requireSafe(markerAbsent());
    const stat = lstatSync(secretFile);
    requireSafe(stat.isFile() && !stat.isSymbolicLink() && (stat.mode & 0o777) === 0o600 && stat.uid === process.getuid?.());
    const secrets = parse(readFileSync(secretFile));
    requireSafe(secrets.ACCOUNT_PASSWORD_CHANGE_EMAIL === email &&
      secrets.ACCOUNT_PASSWORD_CHANGE_ORGANIZATION_ID === 'MYOEP5TTTCXK');
    // Organization binding is recorded provisioning evidence, not a live /me/ assertion.
    // The current value must be copied locally from the successful first-login NEW password.
    // This runner never opens that first-login secret or its one-time marker.
    const current = secrets.ACCOUNT_PASSWORD_CHANGE_CURRENT_PASSWORD;
    const next = secrets.ACCOUNT_PASSWORD_CHANGE_NEXT_PASSWORD;
    requireSafe(typeof current === 'string' && current.length > 0 && current.length <= 20 &&
      typeof next === 'string' && next !== current && next.length >= 8 && next.length <= 20 &&
      /[0-9]/.test(next) && /[!@#$%^&*(),.?":{}|<>]/.test(next));
    browser = await chromium.launch({ headless: true });
    const createContext = async (phase: 'current' | 'next') => {
      const context = await browser!.newContext({ baseURL: origin, serviceWorkers: 'block',
        acceptDownloads: false, storageState: { cookies: [], origins: [] } });
      context.setDefaultTimeout(20_000);
      await context.route('**/*', async route => {
        const request = route.request();
        const url = new URL(request.url());
        if (![origin, apiOrigin].includes(url.origin)) return route.abort('blockedbyclient');
        if (request.isNavigationRequest() && (url.origin !== origin || url.search || url.hash || /reset-password/.test(url.pathname))) {
          violation = true;
          return route.abort('blockedbyclient');
        }
        if (['GET', 'HEAD', 'OPTIONS'].includes(request.method())) return route.continue();
        let allowed = false;
        try {
          const body = request.postDataJSON(); // Private comparison only; never serialize.
          if (request.method() === 'POST' && url.origin === apiOrigin && !url.search) {
            if (url.pathname === '/api/v1/operator/login/') {
              allowed = stage === (phase === 'current' ? 'current-login' : 'next-login') &&
                logins === (phase === 'current' ? 0 : 1) && body.email === email &&
                body.password === (phase === 'current' ? current : next) &&
                Object.keys(body).sort().join(',') === 'email,password';
              if (allowed) ++logins;
            } else if (url.pathname === '/api/v1/operator/password/change/') {
              executionGuard();
              allowed = stage === 'password-change' && phase === 'current' && armed &&
                changes === 0 && logins === 1 && !violation && !markerAbsent() &&
                body.current_password === current && body.new_password === next && body.confirm_password === next &&
                Object.keys(body).sort().join(',') === 'confirm_password,current_password,new_password';
              if (allowed) { ++changes; armed = false; }
            }
          }
        } catch { allowed = false; }
        if (!allowed) { violation = true; return route.abort('blockedbyclient'); }
        await route.continue();
      });
      return context;
    };
    const login = async (page: Page, password: string): Promise<string> => {
      await page.goto(`${origin}/login/`);
      requireSafe(new URL(page.url()).origin === origin);
      await page.getByRole('textbox', { name: 'Email', exact: true }).fill(email);
      const passwordField = page.getByLabel(/^password$/i).or(page.locator('input[type="password"]')).first();
      await passwordField.fill(password);
      requireSafe(await passwordField.inputValue() === password);
      const [reply] = await Promise.all([
        page.waitForResponse(r => r.request().method() === 'POST' && r.url() === `${apiOrigin}/api/v1/operator/login/`),
        page.getByRole('button', { name: /^(log in|login|sign in|continue)$/i }).click()
      ]);
      const body = await reply.json(); // Only identity fields escape this function, never the token/body.
      requireSafe(reply.status() === 201 && body.success === true && body.data?.operator?.email_id === email &&
        body.data.operator.default_password_reset_complete === true && !violation);
      await dashboard(page);
      return (body.data.operator.name || email).trim().charAt(0).toUpperCase();
    };

    stage = 'current-login';
    const firstContext = await createContext('current');
    const page = await firstContext.newPage();
    const initial = await login(page, current);
    stage = 'account-settings';
    await page.getByRole('banner').getByRole('button', { name: initial, exact: true }).click();
    await page.getByRole('menuitem', { name: /Account Settings$/ }).click();
    const settings = page.getByRole('dialog', { name: 'Account Settings', exact: true });
    await settings.getByText(email, { exact: true }).waitFor();
    await settings.getByRole('button', { name: 'Change Password', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Change Password', exact: true });
    await dialog.waitFor();
    for (const text of ['Current Password', 'New Password', 'Confirm New Password', 'Minimum 8 characters',
      'Must include at least one number and one special character', 'New password cannot be the same as the current password']) {
      await dialog.getByText(text, { exact: true }).waitFor();
    }
    const fields = [dialog.getByPlaceholder('Enter current password', { exact: true }),
      dialog.getByPlaceholder('Enter new password', { exact: true }), dialog.getByPlaceholder('Confirm new password', { exact: true })];
    const submit = dialog.getByRole('button', { name: 'Confirm', exact: true });
    requireSafe(await submit.isDisabled());
    for (const field of fields) requireSafe(await field.inputValue() === '' &&
      await field.getAttribute('type') === 'password' && await field.getAttribute('maxlength') === '20');
    await fields[0].fill(current);
    await fields[1].fill(next);
    await fields[2].fill(next);
    requireSafe(await fields[0].inputValue() === current && await fields[1].inputValue() === next &&
      await fields[2].inputValue() === next && await submit.isEnabled() && !violation);
    executionGuard();
    requireSafe(new URL(page.url()).origin === origin && changes === 0 && logins === 1);
    // Exclusive acquisition immediately before the single click; never deleted on failure.
    const fd = openSync(marker, 'wx', 0o600);
    try { writeFileSync(fd, 'change_attempted\n'); } finally { closeSync(fd); }
    stage = 'password-change';
    armed = true;
    const [reply] = await Promise.all([
      page.waitForResponse(r => r.request().method() === 'POST' && r.url() === `${apiOrigin}/api/v1/operator/password/change/`),
      submit.click() // Exactly once; no automatic retry or restoration mutation.
    ]);
    requireSafe(reply.ok() && changes === 1 && !violation); // Do not read the change response body.
    appendFileSync(marker, 'change_response_ok\n');
    stage = 'resulting-screen';
    await dialog.waitFor({ state: 'hidden' });
    await dashboard(page);
    await firstContext.close();
    stage = 'next-login';
    const secondContext = await createContext('next');
    await login(await secondContext.newPage(), next);
    requireSafe(changes === 1 && logins === 2 && !violation);
    await secondContext.close();
    appendFileSync(marker, 'next_login_verified\n');
    // Old-password rejection deliberately omitted: lockout policy is unknown.
    ok = true;
  } catch {
    // Original errors may include secrets: never log, attach or send them.
  } finally {
    try { await browser?.close(); } catch { ok = false; stage = 'cleanup'; }
  }
  if (ok) stage = 'complete';
  process.send?.({ ok, stage, changes, logins, violation });
  process.disconnect?.();
  process.exitCode = ok ? 0 : 1;
}

process.once('SIGTERM', () => { void browser?.close().finally(() => process.exit(1)); });
void run();
