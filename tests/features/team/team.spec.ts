import { randomUUID } from 'crypto';
import { test as base, expect } from '../../../src/fixtures/test';
import { businessSmokeData } from '../../../src/config/test-data';
import { OverviewPage } from '../../../src/pages/OverviewPage';
import { TeamPage, teamStatuses, visibleTeamAssignments,
  type TeamAssignment, type TeamBrand, type TeamIdentity } from '../../../src/pages/TeamPage';

type TeamState = { team: TeamPage; members: TeamAssignment[]; brands: TeamBrand[]; identity: TeamIdentity };
const originalBrand = { id: '100428', name: 'Auto.Brand.20261031.114942' };
const draftEmail = () => `readonly.team.${randomUUID()}@example.invalid`;
const canonical = (records: TeamAssignment[]) => [...records].sort((a, b) =>
  `${a.operator_organization_user_id}:${a.operator_id}`.localeCompare(`${b.operator_organization_user_id}:${b.operator_id}`));

const test = base.extend<{ teamState: TeamState }>({
  teamState: async ({ page, context }, use, testInfo) => {
    const writes: string[] = [];
    await context.route('**/api/**', async route => {
      const request = route.request();
      if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method())) {
        writes.push(`${request.method()} ${new URL(request.url()).pathname}`);
        await route.abort('blockedbyclient');
      } else await route.continue();
    });
    const overview = new OverviewPage(page);
    const team = new TeamPage(page);
    const { identity, brands } = await team.captureContextAfter(() => overview.open());
    const selected = await overview.selectedBrand(brands);
    try {
      expect(identity.operator_organization_id).toBe(businessSmokeData.organizationId);
      expect(selected).toMatchObject(originalBrand);
      expect(brands.filter(brand => brand.id === originalBrand.id)).toEqual([expect.objectContaining(originalBrand)]);
      const members = await team.captureMembersAfter(() => team.open());
      await use({ team, members, brands, identity });
    } finally {
      try {
        await team.discardInvite();
        await overview.open();
        await overview.selectBrand(originalBrand);
        await overview.captureAnalyticsAfter(originalBrand.id, '30d', () => page.reload());
        await overview.expectLoaded();
        await overview.expectBrand(originalBrand);
        await testInfo.attach('restored-team-brand', { body: JSON.stringify(originalBrand), contentType: 'application/json' });
        console.log('Team original Brand restored:', JSON.stringify(originalBrand));
      } finally {
        await testInfo.attach('team-readonly-writes', { body: JSON.stringify(writes), contentType: 'application/json' });
        expect(writes, 'Team cases must attempt no portal API writes, including restoration').toEqual([]);
      }
    }
  }
});

test.use({ serviceWorkers: 'block' });
test.describe.configure({ retries: 0, timeout: 180_000 });

test('Team smoke @smoke @team @readonly loads page and cancels Invite Member', async ({ teamState: { team } }) => {
  await team.expectLoaded();
  await expect(team.search).toHaveValue('');
  await expect(team.statusControl).toHaveText('All');
  for (const name of ['Manage Brand Access', 'Remove']) {
    await expect(team.main.getByRole('button', { name, exact: true })).toBeDisabled();
  }
  await team.openInvite();
  await expect(team.emailInput).toHaveValue('');
  await expect(team.nextButton).toBeEnabled();
  await team.discardInvite();
  await team.expectLoaded();
});

test('Team assignments @regression @team @readonly displays response-backed user Brand assignments and self locks', async ({ teamState: { team, members, brands, identity }, page }, testInfo) => {
  await team.expectAssignments(members, brands, identity.operator_organization_user_id);
  const displayed = visibleTeamAssignments(members);
  const uniqueUsers = new Set(displayed.map(record => record.operator_organization_user_id));
  expect(displayed.length).toBeGreaterThan(0);
  // Assignment rows are not a user count: the same user can have many Brand rows.
  const evidence = { assignmentCount: displayed.length, uniqueUserCount: uniqueUsers.size,
    assignments: displayed.map(record => ({ userId: record.operator_organization_user_id,
      brandId: record.operator_id, brand: team.brandName(record, brands), roles: record.roles, status: record.status })) };
  console.log('Team assignment evidence:', JSON.stringify(evidence));
  await testInfo.attach('team-assignment-evidence', { body: JSON.stringify(evidence), contentType: 'application/json' });
  if (displayed.every(record => record.operator_organization_user_id === identity.operator_organization_user_id)) {
    await expect(team.main.getByRole('checkbox', { name: 'Select all', exact: true })).toBeDisabled();
    for (const name of ['Manage Brand Access', 'Remove']) {
      await expect(team.main.getByRole('button', { name, exact: true })).toBeDisabled();
    }
  }
  const reloaded = await team.captureMembersAfter(() => page.reload());
  await team.expectLoaded();
  await team.expectAssignments(reloaded, brands, identity.operator_organization_user_id);
});

test('Team filters @regression @team @readonly searches names emails and status assignments with empty state recovery', async ({ teamState: { team, members, brands, identity } }) => {
  const records = visibleTeamAssignments(members);
  expect(records.length).toBeGreaterThan(0);
  await team.expectOptions(team.statusControl, Object.keys(teamStatuses));
  for (const [label, status] of Object.entries(teamStatuses)) {
    await team.choose(team.statusControl, label);
    await team.expectAssignments(status ? records.filter(record => record.status === status) : records,
      brands, identity.operator_organization_user_id);
  }
  await team.choose(team.statusControl, 'All');
  for (const query of [records[0].name.toUpperCase(), records[0].email_id.toUpperCase()]) {
    await team.search.fill(query);
    const matched = records.filter(record => (record.name || record.email_id).toLowerCase().includes(query.toLowerCase()) ||
      record.email_id.toLowerCase().includes(query.toLowerCase()));
    await team.expectAssignments(matched, brands, identity.operator_organization_user_id);
  }
  await team.search.fill(`NoMatchingMember.${randomUUID()}`);
  await team.expectAssignments([], brands, identity.operator_organization_user_id);
  await team.search.clear();
  await team.expectAssignments(records, brands, identity.operator_organization_user_id);
});

test('Team email validation @regression @team @readonly rejects empty invalid existing duplicate emails and recovers without inviting', async ({ teamState: { team, members } }) => {
  const email = draftEmail();
  const existing = visibleTeamAssignments(members)[0];
  expect(existing, 'An existing member supplies the duplicate-access fixture').toBeDefined();
  await team.openInvite();
  await team.nextButton.click();
  await expect(team.inviteDialog.getByText('Enter at least one email address', { exact: true })).toBeVisible();
  await team.emailInput.fill('not-an-email');
  await team.emailInput.press('Tab');
  await expect(team.inviteDialog.getByText('“not-an-email” is not a valid email address.', { exact: true })).toBeVisible();
  await expect(team.nextButton).toBeDisabled();
  await team.emailInput.fill(existing.email_id);
  await team.emailInput.press('Tab');
  await expect(team.inviteDialog.getByText(`“${existing.email_id}” already has a pending invite or access — edit their access instead of re-inviting.`, { exact: true })).toBeVisible();
  await expect(team.nextButton).toBeDisabled();
  await team.emailInput.fill(email);
  await team.emailInput.press('Tab');
  await expect(team.inviteDialog.getByRole('button', { name: `Remove ${email}`, exact: true })).toBeVisible();
  await expect(team.nextButton).toBeEnabled();
  await team.emailInput.fill(email);
  await team.emailInput.press('Tab');
  await expect(team.inviteDialog.getByText(`“${email}” has already been added.`, { exact: true })).toBeVisible();
  await expect(team.nextButton).toBeDisabled();
  await team.emailInput.fill('');
  await expect(team.nextButton).toBeEnabled();
  await team.nextButton.click();
  await team.expectRoleStep();
  await team.discardInvite();
  await team.openInvite();
  await expect(team.emailInput).toHaveValue('');
  await expect(team.inviteDialog.getByRole('button', { name: `Remove ${email}`, exact: true })).toHaveCount(0);
  await expect(team.nextButton).toBeEnabled();
  await team.discardInvite();
});

test('Team unsaved access @regression @team @readonly selects organization Brand and future roles then discards all changes', async ({ teamState: { team, members, brands }, page }) => {
  const live = brands.filter(brand => brand.status === 'live');
  const approved = live.find(brand => brand.id === businessSmokeData.operatorId);
  const original = live.find(brand => brand.id === originalBrand.id);
  expect(approved).toBeDefined();
  expect(original).toBeDefined();
  const openDraft = async () => {
    const email = draftEmail();
    await team.openInvite();
    await team.emailInput.fill(email);
    // Commit the chip before Next so the input's blur handler cannot race the step change.
    await team.emailInput.press('Tab');
    await expect(team.emailInput).toHaveValue('');
    await expect(team.inviteDialog.getByRole('button', { name: `Remove ${email}`, exact: true })).toBeVisible();
    await expect(team.nextButton).toBeEnabled();
    await team.nextButton.click();
    await team.expectCleanRoleDraft(live);
  };
  await openDraft();
  await team.expectOptions(team.overallRole, ['Operator Admin', 'Brand Manager', 'Campaign Manager', 'Viewer']);
  await team.choose(team.overallRole, 'Operator Admin');
  await expect(team.inviteDialog.getByText(/Operator Admins have full access to/)).toBeVisible();
  for (const brand of live) {
    await expect(team.brandSelector(brand)).toBeDisabled();
    await expect(team.brandRole(brand)).toHaveText('Operator Admin');
    await expect(team.brandRole(brand)).toBeDisabled();
  }
  await expect(team.futureSwitch).toBeChecked();
  await expect(team.futureSwitch).toBeDisabled();
  await expect(team.futureRole).toHaveText('Operator Admin');
  await expect(team.futureRole).toBeDisabled();
  await team.choose(team.overallRole, 'Brand Manager');
  await expect(team.futureSwitch).not.toBeChecked();
  await expect(team.futureSwitch).toBeEnabled();
  await team.brandSelector(original!).click();
  await expect(team.brandRole(original!)).toBeDisabled();
  await team.expectOptions(team.brandRole(approved!), ['Brand Manager', 'Campaign Manager', 'Viewer']);
  await team.choose(team.brandRole(approved!), 'Campaign Manager');
  await expect(team.overallRole).toHaveText('Brand Manager');
  await team.futureSwitch.click();
  await expect(team.futureSwitch).toBeChecked();
  await team.expectOptions(team.futureRole, ['Brand Manager', 'Campaign Manager', 'Viewer']);
  await team.choose(team.futureRole, 'Viewer');
  await team.discardInvite();
  const after = await team.captureMembersAfter(() => page.reload());
  expect(canonical(after), 'Discarded invitation drafts must not change member assignments').toEqual(canonical(members));
  await team.expectLoaded();
  await openDraft();
  await team.discardInvite();
});
