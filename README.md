# LOCO Operator Portal Automation

Playwright TypeScript automation framework for LOCO Operator Portal.

This framework is the automation side of the Zephyr suites already prepared for Operator Portal features. Test titles start with the Zephyr test case ID, and suite tags such as `@smoke`, `@sanity`, `@regression`, and `@e2e` are used to execute focused cycles without duplicating cases.

## Setup

```bash
cd loco-operator-automation
npm install
npm run install:browsers
cp .env.example .env
```

Update `.env` with the correct dev portal URL and Operator Admin credentials.

Never commit `.env` or real credentials.

## Run Commands

```bash
npm test
npm run test:auth
npm run test:smoke
npm run test:sanity
npm run test:regression
npm run test:e2e
npm run test:headed
npm run typecheck
npm run report
```

## Framework Structure

```text
loco-operator-automation/
  src/
    api/              API helpers for setup, validation, and cleanup
    config/           Environment config
    fixtures/         Playwright fixtures
    pages/            Page object models
    utils/            Run IDs, Zephyr annotations, shared helpers
  tests/
    auth/             Login and auth health checks
    smoke/            Global P0 portal smoke checks
    features/         Feature-wise tests
```

## Automation Order

1. Auth health and login/logout.
2. Global P0 smoke: portal shell, brand selector, core navigation.
3. Brand Management and Branding Scalability.
4. Rewards.
5. Streamer Management and Streamer Consent.
6. Campaigns: Quest, Drops, Battles, Recurring Battles.
7. Geo and Age Gating, Multi-language.
8. Loco Play Phase 1 and Phase 2.
9. RBAC permission guards in each feature, then full Team Management/RBAC flows.
10. Cross-feature E2E regression.

## Test Naming Rules

Use this format:

```ts
test('OP-AUTH-TC-001 @smoke @auth Verify if operator is able to login with valid credentials', async ({ page }) => {
  // test steps
});
```

Keep the Zephyr ID stable. Add only meaningful tags:

- `@smoke` for P0 health checks.
- `@sanity` for feature acceptance checks.
- `@regression` for stable full-coverage cases.
- `@e2e` for cross-feature user journeys.
- Feature tags such as `@auth`, `@brands`, `@rewards`, `@streamers`, `@campaigns`, `@loco-play`, and `@rbac`.

## Data Strategy

- Use `.env` for environment and credentials.
- Use API setup/cleanup wherever possible for prerequisite data.
- Use `RUN_ID` or generated run IDs to avoid duplicate names.
- Keep test data deterministic and reusable.
- Start with Dev. Add staging/prod sanity config only after Dev smoke is stable.

## Current Starter Coverage

The first scaffold includes:

- Auth login starter test.
- Authenticated portal smoke starter test.
- Page objects for login and portal shell.
- API client placeholder for future setup and cleanup flows.
- Zephyr annotation helper.

Selectors may need one quick adjustment after the first real run against the portal DOM. That is expected for the first automation pass.
