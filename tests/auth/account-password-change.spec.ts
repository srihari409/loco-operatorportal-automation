import { test } from '@playwright/test';
import { spawn } from 'child_process';
import { readFileSync } from 'fs';
import path from 'path';
import ts from 'typescript';

const stages = new Set(['preflight', 'current-login', 'account-settings', 'password-change',
  'resulting-screen', 'next-login', 'cleanup', 'complete']);

test.use({ trace: 'off', screenshot: 'off', video: 'off', serviceWorkers: 'block',
  storageState: { cookies: [], origins: [] } });
test.describe.configure({ retries: 0, timeout: 180_000 });

test('DEV Account Settings password change @controlled @mutation @auth bharatpgtestuser02@gmail.com',
  async ({ baseURL, trace, screenshot, video }, info) => {
    test.skip(process.env.RUN_CONTROLLED_ACCOUNT_PASSWORD_CHANGE !== '1', 'Separate one-time password change requires explicit opt-in.');
    if (info.project.name !== 'auth-flow' || baseURL !== 'https://operator-dev.loco.com' ||
      info.config.workers !== 1 || info.project.retries !== 0 || info.retry !== 0 ||
      info.project.repeatEach !== 1 || info.repeatEachIndex !== 0 ||
      trace !== 'off' || screenshot !== 'off' || video !== 'off' ||
      process.env.DEBUG || process.env.PWDEBUG || process.env.DEBUG_FILE || process.env.NODE_OPTIONS) {
      throw new Error('Controlled account change requires exact DEV, auth-flow, one worker, zero retries, one repetition, no debugging, and artifacts off.');
    }
    const source = readFileSync(path.join(__dirname, 'support/account-password-change-runner.ts'), 'utf8');
    const script = ts.transpileModule(source, { compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true
    } }).outputText;
    const childEnv: NodeJS.ProcessEnv = {};
    for (const key of ['PATH', 'HOME', 'TMPDIR', 'TMP', 'TEMP', 'LANG', 'LC_ALL',
      'SystemRoot', 'WINDIR', 'PLAYWRIGHT_BROWSERS_PATH', 'NODE_EXTRA_CA_CERTS', 'SSL_CERT_FILE', 'SSL_CERT_DIR']) {
      if (process.env[key]) childEnv[key] = process.env[key];
    }
    childEnv.ACCOUNT_PASSWORD_CHANGE_GUARD = JSON.stringify({ origin: baseURL,
      email: 'bharatpgtestuser02@gmail.com', project: info.project.name, workers: 1, retries: 0, repeatEach: 1 });
    await new Promise<void>((resolve, reject) => {
      let passed = false;
      let stage = 'preflight';
      const child = spawn(process.execPath, ['-e', script], {
        cwd: path.resolve(__dirname, '../..'), env: childEnv, stdio: ['ignore', 'ignore', 'ignore', 'ipc']
      });
      const timeout = setTimeout(() => child.kill('SIGTERM'), 150_000);
      const forceStop = setTimeout(() => child.kill('SIGKILL'), 160_000);
      const clearTimers = () => { clearTimeout(timeout); clearTimeout(forceStop); };
      child.on('message', (message: unknown) => {
        if (!message || typeof message !== 'object') return;
        const value = message as Record<string, unknown>;
        if (typeof value.stage === 'string' && stages.has(value.stage)) stage = value.stage;
        passed = value.ok === true && value.changes === 1 && value.logins === 2 &&
          value.violation === false && stage === 'complete';
      });
      child.on('error', () => { clearTimers(); reject(new Error('Private account change worker could not start.')); });
      child.on('close', code => {
        clearTimers();
        if (code === 0 && passed) resolve();
        else reject(new Error(`Controlled account change stopped at ${stage}; sensitive details suppressed. Retain marker and reconcile account state before further action.`));
      });
    });
  });
