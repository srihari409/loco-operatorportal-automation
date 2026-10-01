import type { TestInfo } from '@playwright/test';

export function annotateZephyr(testInfo: TestInfo, testCaseId: string): void {
  testInfo.annotations.push({
    type: 'zephyr',
    description: testCaseId
  });
}
