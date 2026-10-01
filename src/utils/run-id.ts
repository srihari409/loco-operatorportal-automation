function timestampRunId(): string {
  return new Date().toISOString().replace(/\D/g, '').slice(0, 14);
}

export const runId = process.env.RUN_ID || timestampRunId();

export function uniqueName(prefix: string): string {
  return `${prefix}-${runId}`;
}
