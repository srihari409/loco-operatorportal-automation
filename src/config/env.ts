import dotenv from 'dotenv';

dotenv.config();

function numberFromEnv(name: string, fallback: number): number {
  const rawValue = process.env[name];
  if (!rawValue) {
    return fallback;
  }

  const parsedValue = Number(rawValue);
  return Number.isFinite(parsedValue) ? parsedValue : fallback;
}

export const env = {
  baseUrl: process.env.BASE_URL ?? 'https://operator-dev.loco.com',
  apiBaseUrl: process.env.API_BASE_URL ?? process.env.BASE_URL ?? 'https://operator-dev.loco.com',
  operatorAdminEmail: process.env.OPERATOR_ADMIN_EMAIL ?? '',
  operatorAdminPassword: process.env.OPERATOR_ADMIN_PASSWORD ?? '',
  defaultBrandName: process.env.DEFAULT_BRAND_NAME ?? '',
  defaultOperatorName: process.env.DEFAULT_OPERATOR_NAME ?? '',
  runId: process.env.RUN_ID ?? '',
  defaultTimeoutMs: numberFromEnv('DEFAULT_TIMEOUT_MS', 30_000)
};

export function hasOperatorAdminCredentials(): boolean {
  return Boolean(env.operatorAdminEmail && env.operatorAdminPassword);
}
