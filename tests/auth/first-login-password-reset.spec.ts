import { test } from '@playwright/test';
import { spawn } from 'child_process';
import { readFileSync } from 'fs';
import path from 'path';
import ts from 'typescript';

const origin = 'https://operator-dev.loco.com';
const email = 'bharatpgtestuser02@gmail.com';
const organization = 'MYOEP5TTTCXK';
const stages = new Set(['preflight', 'temporary-login', 'mandatory-screen', 'identity',
  'password-change', 'resulting-screen', 'new-login', 'cleanup', 'complete']);

test.use({ trace: 'off', screenshot: 'off', video: 'off', serviceWorkers: 'block',
  storageState: { cookies: [], origins: [] } });
test.describe.configure({ retries: 0, timeout: 180_000 });

test('DEV first-login password reset @controlled @mutation @auth bharatpgtestuser02@gmail.com', async ({ baseURL, trace, screenshot, video }, testInfo) => {
  test.skip(process.env.RUN_CONTROLLED_FIRST_LOGIN_RESET !== '1', 'One-time account mutation requires explicit opt-in.');
  const valid = testInfo.project.name === 'auth-flow' && new URL(baseURL ?? '').origin === origin &&
    testInfo.config.workers === 1 && testInfo.project.retries === 0 && testInfo.retry === 0 &&
    testInfo.project.repeatEach === 1 && testInfo.repeatEachIndex === 0 &&
    trace === 'off' && screenshot === 'off' && video === 'off' &&
    !process.env.DEBUG && !process.env.PWDEBUG && !process.env.DEBUG_FILE;
  if (!valid) throw new Error('Controlled reset requires auth-flow, DEV, one worker, no retries/repeats/debugging, and artifacts off.');

  // No secret is loaded in the Playwright worker. The child has no runner
  // instrumentation; its stdout/stderr are discarded and IPC is status-only.
  const source = readFileSync(path.join(__dirname, 'support/first-login-reset-runner.ts'), 'utf8');
  const script = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true }
  }).outputText;
  await new Promise<void>((resolve, reject) => {
    let result: { ok: boolean; stage: string; changes: number; logins: number } | undefined;
    const child = spawn(process.execPath, ['-e', script], {
      cwd: path.resolve(__dirname, '../..'),
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
      env: { ...process.env, CONTROLLED_RESET_GUARD: JSON.stringify({ origin, email, organization,
        project: testInfo.project.name, workers: 1, retries: 0, repeatEach: 1 }) }
    });
    const timeout = setTimeout(() => child.kill('SIGTERM'), 150_000);
    const forceStop = setTimeout(() => child.kill('SIGKILL'), 160_000);
    child.on('message', (message: unknown) => {
      // Do not forward arbitrary child messages, errors, URLs or content.
      if (!message || typeof message !== 'object') return;
      const data = message as Record<string, unknown>;
      if (typeof data.ok === 'boolean' && typeof data.stage === 'string' && stages.has(data.stage) &&
        typeof data.changes === 'number' && typeof data.logins === 'number') {
        result = { ok: data.ok, stage: data.stage, changes: data.changes, logins: data.logins };
      }
    });
    const clearTimers = () => { clearTimeout(timeout); clearTimeout(forceStop); };
    child.on('error', () => { clearTimers(); reject(new Error('Controlled reset runner could not start.')); });
    child.on('close', code => {
      clearTimers();
      if (code === 0 && result?.ok && result.stage === 'complete' && result.changes === 1 && result.logins === 2) resolve();
      else reject(new Error(`Controlled reset stopped at ${result?.stage ?? 'cleanup'}; details intentionally suppressed. Check account state before any rerun.`));
    });
  });
});
