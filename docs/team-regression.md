# Read-only Team Management coverage

Implemented on 8 November 2026 from the inspected dev UI at
`/dashboard/team/` and its normal GET responses. `TeamPage` and the local
fixture in `tests/features/team/team.spec.ts` leave shared fixtures and
package scripts unchanged.

## Scope and data model

The fixture verifies organization `SSRJ2Q7SEBC2`, the approved dev origin,
and original selected Brand `100428` / `Auto.Brand.20261031.114942` before
opening Team Management. Team Management is organization-wide and hides the
Brand selector; that does not remove the underlying selected Brand context.

`GET /api/v1/team/members/` returns `{success, data: {members: [...]}}`.
Each record is a user/Brand assignment, keyed by
`operator_organization_user_id` plus `operator_id`, not a distinct member.
The observed fixture has **19 assignments for one unique user**,
`atchala.srihari+dualorbitadmin@loco.gg`, with Operator Admin / Joined on
every assignment. Counts and displayed roles/statuses are derived from the
response rather than fixed to those observed values.

Brand names come from `GET /api/v1/operator/?status=draft,live`; when an
assignment's ID is absent from that catalog, the UI shows `Brand <ID>`.
The tests preserve that fallback instead of inventing names or treating
unlisted IDs as missing assignments. `GET /api/v1/operator/{id}/me/` supplies
the organization and current-user identity used to check self locks.

The invitation wizard's overall Role sets defaults for Brand assignments.
Operator Admin automatically grants all listed Brands and future Brands;
other roles allow individual Brand selection and overrides. Feature
permissions are separate capabilities in `/me/`'s `role_permission_mapping`;
the wizard does not expose individual permission switches. The tests change
only local invitation drafts, not existing member roles or permissions.

## Cases

| Case | Tags | Coverage |
|---|---|---|
| Team smoke | `@smoke @team @readonly` | Page heading, search/status and action controls; Invite Member dialog, email field, Next/Cancel/Close; Cancel returns to listing |
| Team assignments | `@regression @team @readonly` | Every visible response-backed user/Brand row, Brand-name fallback, role/status labels, self locks, unique-user versus assignment counts, fresh GET after reload |
| Team filters | `@regression @team @readonly` | All six status choices, response-derived subsets, case-insensitive name/email searches, genuine empty state and recovery |
| Team email validation | `@regression @team @readonly` | Empty, malformed, existing-access and duplicate email validation; disabled Next; valid-chip recovery; local Next to role step; discard and clean reopening |
| Team unsaved access | `@regression @team @readonly` | Four overall roles, Operator Admin's locked all-Brand/future access, local Brand exclusion and role override, future-role selection, discard, unchanged member GET, clean draft reopening |

Email drafts use unique addresses under reserved `example.invalid`. The tests
never click **Send Invite**, **Save Changes**, **Remove**, or management
confirmation actions. Empty-email validation uses Next on the first wizard
step; valid Next advances only local form state.

## Safety, restoration and locators

Every non-GET/HEAD/OPTIONS request matching `**/api/**` is blocked, recorded,
and makes the test fail. Service workers are blocked. Authentication setup
is a separate prerequisite and performs login; the Team cases do not submit
business-data writes. `team-readonly-writes` is attached for every case.

The fixture's `finally` block closes any open role listbox, explicitly
cancels/closes the invitation draft, opens Overview, selects Brand 100428,
reloads, and requires that Brand's matching 30d analytics GET and banner.
Restoration evidence is attached as `restored-team-brand`, including on test
failures. This restores the Brand, with Overview's default date range.

Locators use the scoped main heading, `Search name or email`, dialog
`Invite member`/`Invite members`, `Email address(es)`, exact status/role
options, `Select <Brand name>` buttons, and switch
`Assign selected users to future brands`. The member grid lacks row roles;
each row is scoped through its accessible selection/lock control's parent.
The overall Role combobox is scoped by the exact Role label, per-Brand
comboboxes by their named Brand button's parent, and the future-role combobox
by the labeled switch's parent. No generated Radix IDs or positional role
dropdown selectors are used.

## Validation commands and actual results

Each case runs alone with authentication setup before the combined selection:

```bash
npx playwright test tests/features/team/team.spec.ts --project=chromium --grep 'Team smoke ' --workers=1 --retries=0 --repeat-each=1
npx playwright test tests/features/team/team.spec.ts --project=chromium --grep 'Team assignments ' --workers=1 --retries=0 --repeat-each=1
npx playwright test tests/features/team/team.spec.ts --project=chromium --grep 'Team filters ' --workers=1 --retries=0 --repeat-each=1
npx playwright test tests/features/team/team.spec.ts --project=chromium --grep 'Team email validation ' --workers=1 --retries=0 --repeat-each=1
npx playwright test tests/features/team/team.spec.ts --project=chromium --grep 'Team unsaved access ' --workers=1 --retries=0 --repeat-each=1
npx playwright test tests/features/team/team.spec.ts --project=chromium --workers=1 --retries=0 --repeat-each=1
npm run typecheck
npx playwright test tests/features/team/team.spec.ts --project=chromium --workers=1 --retries=0 --repeat-each=1 --list
npm run test:regression -- tests/features/team --list
git diff --check
```

The isolated smoke passed **2/2 including setup** in 28.8 seconds. Isolated
assignments, filters and email-validation cases each passed **2/2 including
setup**, in 31.4, 30.5 and 25.5 seconds respectively.

The first unsaved-access run passed setup but did not advance from the email
step after direct fill/Next. Teardown restored Brand 100428 and recorded no
portal API writes. The case now commits the address with Tab and waits for
the removable email chip and empty input before clicking Next; no fixed
delay is used. Its isolated rerun passed **2/2 including setup** in 35.1 seconds.

The combined Team selection passed **6/6 including setup** in 1.8 minutes:
one smoke case and four regression cases. All individual and combined runs
used one worker, zero retries and one repetition. Every case restored Brand
100428 and attached an empty portal-write-attempt list. Send Invite was never
clicked. The unsaved-access case confirmed the complete member GET was
unchanged after discard and that a reopened draft had no saved selections.

Final typecheck and `git diff --check` passed, including separate whitespace
checks for the new files. Focused discovery lists **6 tests in 2 files**
(setup plus five Team cases). Team-scoped routine regression discovery lists
**5 tests in 2 files** (setup plus four regression cases). No unrelated browser
tests were run and no changes were committed.

## Self-locked management gaps

All observed assignments belong to the signed-in user. Their controls say
`You cannot manage your own access`; Select all, Manage Brand Access and
Remove are disabled. The tests verify these locks but do not force-enable
controls, fabricate another member, or create an invitation to obtain a fixture.

Existing-member role editing, No Access assignments, removal and the Grant /
Remove Operator Admin confirmation dialogs remain untested in the live UI.
Invitation delivery, server validation, partial invitation failures, expiry,
persisted access changes, other-role permission behavior, no-Brands/loading/
error states and cross-session behavior also remain outside this selection.
The current display name equals the email address, so a name-only match
distinct from an email-only match is not demonstrated by this fixture.
Only Joined has positive rows; the other status selections currently verify
response-backed empty subsets rather than positive invited/expired/failed rows.
