import { expect, type Locator, type Page, type Request } from '@playwright/test';
import { businessSmokeData } from '../config/test-data';

export type TeamBrand = { id: string; name: string; status: string };
export type TeamAssignment = {
  operator_organization_user_id: string;
  email_id: string;
  name: string;
  operator_id: number;
  roles: string[];
  status: string;
  created_at: number;
  inherit_future_operators?: boolean;
  future_brand_default_roles?: string[];
  is_loco_support?: boolean;
};
export type TeamIdentity = {
  operator_organization_user_id: string;
  operator_organization_id: string;
  email_id: string;
};

export const teamStatuses = {
  All: undefined,
  Joined: 'joined',
  Invited: 'invited',
  'Invite Expired': 'invite_expired',
  'Sending Invitation': 'pending',
  'Invite Failed': 'invite_failed'
} as const;
const roleLabels: Record<string, string> = {
  operator_admin: 'Operator Admin', brand_manager: 'Brand Manager',
  campaign_manager: 'Campaign Manager', viewer: 'Viewer'
};
const roleRanks = ['viewer', 'campaign_manager', 'brand_manager', 'operator_admin'];
const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function visibleTeamAssignments(records: TeamAssignment[]): TeamAssignment[] {
  return records.filter(record => record.status !== 'deleted' && !record.is_loco_support &&
    record.roles.length > 0 && record.roles[0] !== 'no_access');
}

export class TeamPage {
  constructor(private readonly page: Page) {}

  get main() { return this.page.getByRole('main'); }
  get search() { return this.main.getByRole('textbox', { name: 'Search name or email', exact: true }); }
  get statusControl() { return this.main.getByRole('combobox'); }
  get inviteButton() { return this.main.getByRole('button', { name: 'Invite Member', exact: true }); }
  get inviteDialog() { return this.page.getByRole('dialog', { name: /^Invite members?$/ }); }
  get emailInput() { return this.inviteDialog.getByRole('textbox', { name: 'Email address(es)', exact: true }); }
  get nextButton() { return this.inviteDialog.getByRole('button', { name: 'Next', exact: true }); }
  get overallRole() {
    return this.inviteDialog.getByText('Role', { exact: true }).locator('..').getByRole('combobox');
  }
  get futureSwitch() {
    return this.inviteDialog.getByRole('switch', { name: 'Assign selected users to future brands', exact: true });
  }
  get futureRole() { return this.futureSwitch.locator('..').getByRole('combobox'); }
  get assignmentControls() {
    return this.main.getByRole('checkbox', { name: /^Select .+ on .+/ })
      .or(this.main.getByRole('button', { name: / on .+ — locked\./ }));
  }

  async open(): Promise<void> {
    await this.page.goto('/dashboard/team/');
    await this.expectLoaded();
  }

  async expectLoaded(): Promise<void> {
    await expect(this.page).toHaveURL(`${businessSmokeData.origin}/dashboard/team/`);
    await expect(this.main.getByRole('heading', { name: 'Team Management', exact: true, level: 1 })).toBeVisible();
    await expect(this.main.getByText('Invite teammates and manage their brand access', { exact: true })).toBeVisible();
    await expect(this.inviteButton).toBeVisible();
    await expect(this.search).toBeVisible();
    await expect(this.statusControl).toBeVisible();
    for (const name of ['Manage Brand Access', 'Remove']) {
      await expect(this.main.getByRole('button', { name, exact: true })).toBeVisible();
    }
  }

  private async captureGetAfter<T>(path: string | RegExp, action: () => Promise<unknown>,
    query: Record<string, string> = {}): Promise<T> {
    const started = new Set<Request>();
    let body: { success: boolean; data: T } | undefined;
    const track = (request: Request) => {
      const url = new URL(request.url());
      if (request.method() === 'GET' && url.origin === businessSmokeData.apiOrigin &&
        (typeof path === 'string' ? url.pathname === path : path.test(url.pathname)) &&
        Object.entries(query).every(([key, value]) => url.searchParams.get(key) === value)) started.add(request);
    };
    this.page.on('request', track);
    try {
      const ready = this.page.waitForResponse(async response => {
        if (!started.has(response.request())) return false;
        if (!response.ok()) return true;
        try { body = await response.json(); return true; } catch { return false; }
      });
      const [response] = await Promise.all([ready, action()]);
      expect(response.ok(), `Team inspection GET ${response.url()}`).toBe(true);
      expect(body?.success).toBe(true);
      expect(body?.data).toBeDefined();
      return body!.data;
    } finally {
      this.page.off('request', track);
    }
  }

  async captureContextAfter(action: () => Promise<unknown>) {
    const [identity, brands] = await Promise.all([
      this.captureGetAfter<TeamIdentity>(/^\/api\/v1\/operator\/[^/]+\/me\/$/, async () => {}),
      this.captureGetAfter<TeamBrand[]>('/api/v1/operator/', action, { status: 'draft,live' })
    ]);
    expect(Array.isArray(brands)).toBe(true);
    return { identity, brands };
  }

  async captureMembersAfter(action: () => Promise<unknown>): Promise<TeamAssignment[]> {
    const data = await this.captureGetAfter<{ members: TeamAssignment[] }>('/api/v1/team/members/', action);
    expect(Array.isArray(data.members)).toBe(true);
    return data.members;
  }

  brandName(record: TeamAssignment, brands: TeamBrand[]): string {
    return brands.find(brand => brand.id === String(record.operator_id))?.name ?? `Brand ${record.operator_id}`;
  }

  async expectAssignments(records: TeamAssignment[], brands: TeamBrand[], selfId: string): Promise<void> {
    const expected = visibleTeamAssignments(records);
    const keys = expected.map(record => `${record.operator_organization_user_id}:${record.operator_id}`);
    expect(new Set(keys).size, 'One UI row per unique user/Brand assignment').toBe(keys.length);
    await expect(this.assignmentControls).toHaveCount(expected.length);
    if (!expected.length) {
      await expect(this.main.getByText('No members match this filter.', { exact: true })).toBeVisible();
      return;
    }
    await expect(this.main.getByText('No members match this filter.', { exact: true })).toHaveCount(0);
    for (const record of expected) {
      const name = record.name || record.email_id;
      const brand = this.brandName(record, brands);
      const control = this.main.getByRole('checkbox', { name: `Select ${name} on ${brand}`, exact: true })
        .or(this.main.getByRole('button', { name: new RegExp(`^${escapeRegex(name)} on ${escapeRegex(brand)} — locked\\.`) }));
      await expect(control).toHaveCount(1);
      // The grid has no row role; its accessible selection/lock control is a direct child.
      const row = control.locator('..');
      await expect(row.getByText(name, { exact: true })).toBeVisible();
      const self = record.operator_organization_user_id === selfId;
      await expect(row.getByText(`${brand}${self ? ' · You' : ''}`, { exact: true })).toBeVisible();
      const role = [...record.roles].sort((a, b) => roleRanks.indexOf(b) - roleRanks.indexOf(a))[0];
      expect(roleLabels[role], `Known displayed role for ${record.operator_id}`).toBeDefined();
      await expect(row.getByText(roleLabels[role], { exact: true })).toBeVisible();
      const status = Object.entries(teamStatuses).find(([, value]) => value === record.status)?.[0];
      expect(status, `Known displayed status ${record.status}`).toBeDefined();
      await expect(row.getByText(status!, { exact: true })).toBeVisible();
      if (self) {
        await expect(control).toBeDisabled();
        await expect(control).toHaveAccessibleName(`${name} on ${brand} — locked. You cannot manage your own access`);
      }
    }
  }

  async choose(control: Locator, label: string): Promise<void> {
    await control.click();
    await this.page.getByRole('listbox').getByRole('option', { name: label, exact: true }).click();
    await expect(control).toHaveText(label);
  }

  async expectOptions(control: Locator, labels: string[]): Promise<void> {
    await control.click();
    await expect(this.page.getByRole('listbox').getByRole('option')).toHaveText(labels);
    await this.page.getByRole('listbox').press('Escape');
    await expect(this.page.getByRole('listbox')).toBeHidden();
  }

  async openInvite(): Promise<void> {
    await this.inviteButton.click();
    await this.expectEmailStep();
  }

  async expectEmailStep(): Promise<void> {
    await expect(this.inviteDialog).toBeVisible();
    await expect(this.inviteDialog.getByRole('heading', { name: /^Invite members?$/, level: 2 })).toBeVisible();
    await expect(this.emailInput).toBeVisible();
    await expect(this.inviteDialog.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
    await expect(this.inviteDialog.getByRole('button', { name: 'Close', exact: true })).toBeVisible();
    await expect(this.nextButton).toBeVisible();
  }

  async expectRoleStep(): Promise<void> {
    await expect(this.overallRole).toBeVisible();
    await expect(this.inviteDialog.getByText('Brand(s) & Role', { exact: true })).toBeVisible();
    await expect(this.futureSwitch).toBeVisible();
    await expect(this.inviteDialog.getByRole('button', { name: '← Back', exact: true })).toBeVisible();
    // Deliberately no helper to click this submission button.
    await expect(this.inviteDialog.getByRole('button', { name: 'Send Invite', exact: true })).toBeVisible();
  }

  brandSelector(brand: TeamBrand) {
    return this.inviteDialog.getByRole('button', { name: `Select ${brand.name}`, exact: true });
  }

  brandRole(brand: TeamBrand) {
    return this.inviteDialog.getByRole('button', { name: brand.name, exact: true })
      .locator('..').getByRole('combobox');
  }

  async expectCleanRoleDraft(brands: TeamBrand[]): Promise<void> {
    await this.expectRoleStep();
    await expect(this.overallRole).toHaveText('Role…');
    for (const brand of brands) {
      await expect(this.brandSelector(brand)).toBeEnabled();
      await expect(this.brandRole(brand)).toBeDisabled();
      await expect(this.brandRole(brand)).toHaveText('Role…');
    }
    await expect(this.futureSwitch).not.toBeChecked();
    await expect(this.futureRole).toBeDisabled();
    await expect(this.futureRole).toHaveText('Role…');
  }

  async discardInvite(): Promise<void> {
    if (await this.page.getByRole('listbox').isVisible()) {
      await this.page.getByRole('listbox').press('Escape');
      await expect(this.page.getByRole('listbox')).toBeHidden();
    }
    if (await this.inviteDialog.isVisible()) {
      const cancel = this.inviteDialog.getByRole('button', { name: 'Cancel', exact: true });
      if (await cancel.count()) await cancel.click();
      else await this.inviteDialog.getByRole('button', { name: 'Close', exact: true }).click();
      await expect(this.inviteDialog).toHaveCount(0);
    }
  }
}
