import { spawn } from 'child_process';
import path from 'path';
import type { TestInfo } from '@playwright/test';

export type SensitiveUiScenario = 'account-smoke' | 'account-regression' | 'forgot-smoke' | 'forgot-regression';
const stages = new Set(['preflight', 'account-load', 'account-smoke', 'account-validation',
  'forgot-load', 'forgot-smoke', 'forgot-validation', 'cleanup', 'complete',
  'account-rule-0', 'account-rule-1', 'account-rule-2', 'account-rule-3',
  'account-same-password', 'account-mismatch', 'account-valid-draft', 'account-visibility', 'account-discard']);

export async function runSensitiveUi(scenario: SensitiveUiScenario, info: TestInfo,
  options: { baseURL?: string; trace: unknown; video: unknown; screenshot: unknown }): Promise<void> {
  const root = path.resolve(__dirname, '../..');
  const account = scenario.startsWith('account-');
  if (new URL(options.baseURL ?? '').origin !== 'https://operator-dev.loco.com' ||
    info.project.name !== (account ? 'chromium' : 'auth-flow') || info.config.workers !== 1 ||
    info.project.retries !== 0 || info.retry !== 0 || info.project.repeatEach !== 1 || info.repeatEachIndex !== 0 ||
    options.trace !== 'off' || options.video !== 'off' || options.screenshot !== 'off' ||
    (account && info.project.use.storageState !== path.join(root, '.auth/operator-admin.json'))) {
    throw new Error('Sensitive read-only UI cases require DEV, the intended project/session, one worker, zero retries/repeats, and artifacts off.');
  }
  const loader = `const fs=require('fs'),ts=require('typescript');require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);require(process.argv[1]);`;
  // Do not inherit account secrets or debug/logging controls into the private worker.
  const childEnv: NodeJS.ProcessEnv = {};
  for (const key of ['PATH', 'HOME', 'TMPDIR', 'TMP', 'TEMP', 'LANG', 'LC_ALL', 'SystemRoot',
    'WINDIR', 'DISPLAY', 'XAUTHORITY', 'PLAYWRIGHT_BROWSERS_PATH', 'NODE_EXTRA_CA_CERTS',
    'SSL_CERT_FILE', 'SSL_CERT_DIR']) {
    if (process.env[key]) childEnv[key] = process.env[key];
  }
  await new Promise<void>((resolve, reject) => {
    let passed = false;
    let stage = 'preflight';
    const child = spawn(process.execPath, ['-e', loader,
      path.join(__dirname, 'sensitive-auth-ui-runner.ts'), scenario], {
      cwd: root, env: childEnv, stdio: ['ignore', 'ignore', 'ignore', 'ipc']
    });
    const timeout = setTimeout(() => child.kill('SIGTERM'), 120_000);
    const forceStop = setTimeout(() => child.kill('SIGKILL'), 130_000);
    const clearTimers = () => { clearTimeout(timeout); clearTimeout(forceStop); };
    child.on('message', (message: unknown) => {
      if (!message || typeof message !== 'object') return;
      const value = message as Record<string, unknown>;
      if (typeof value.stage === 'string' && stages.has(value.stage)) stage = value.stage;
      passed = value.ok === true && value.noApiWrites === true && value.noSubmissions === true && stage === 'complete';
    });
    child.on('error', () => { clearTimers(); reject(new Error('Private UI worker could not start.')); });
    child.on('close', code => {
      clearTimers();
      if (code === 0 && passed) resolve();
      else reject(new Error(`Sensitive read-only UI check failed at ${stage}; details suppressed.`));
    });
  });
}
