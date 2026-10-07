import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const baseURL = process.env.BASE_URL ?? 'https://operator-dev.loco.com';
const workers = process.env.CI ? 2 : undefined;
const operatorAdminAuthFile = path.join(__dirname, '.auth/operator-admin.json');

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: {
    timeout: 10_000
  },
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['junit', { outputFile: 'reports/junit/results.xml' }]
  ],
  use: {
    baseURL,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure'
  },
  outputDir: 'test-results',
  projects: [
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
      use: {
        ...devices['Desktop Chrome']
      }
    },
    {
      name: 'auth-flow',
      testMatch: '**/auth/*.spec.ts',
      use: {
        ...devices['Desktop Chrome']
      }
    },
    {
      name: 'chromium',
      dependencies: ['setup'],
      testIgnore: ['**/auth/*.spec.ts', '**/*.setup.ts'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: operatorAdminAuthFile
      }
    }
  ]
});