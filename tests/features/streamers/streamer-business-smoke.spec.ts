import { test } from '../../../src/fixtures/test';

// These entries expose missing prerequisites in discovery; they are not implemented coverage.
test.describe('Blocked Brand-level whitelist business smoke', () => {
  test.fixme(true, 'Supply an approved non-shared streamer profile and expected UID with no existing request in the automation brand.');
  test('OP-STREAMER-TC-004 @business-smoke @blocked @mutation @streamers Submit and persist an approved Brand-level whitelist request', async () => {});
});

test.describe('Blocked Operator-level whitelist business smoke', () => {
  test.fixme(true, 'Supply a different approved non-shared streamer profile and expected UID, with no existing organization request and approval for all-brand scope.');
  test('OP-STREAMER-TC-005 @business-smoke @blocked @mutation @streamers Submit and persist an approved Operator-level whitelist request', async () => {});
});
