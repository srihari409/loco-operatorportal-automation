# Streamer regression

## 5 November 2026: TC-011 isolated pass and absent request fixtures

The existing JUnit report records authentication setup and the isolated
`OP-STREAMER-TC-011` Operator lifecycle passing (**2/2**, no failures or skips).
The case captured request ID `1eef8237-ec5e-47aa-8c09-53cfc8647332` for
Brazen.Hellcat409 / `5X5MWG811F`, scope `org`. Create and own-request DELETE
both returned HTTP 200; pending/reload checks and final absence checks across
live Brand contexts passed. This is evidence from the completed run; TC-011
was not rerun for this documentation update. Its `@blocked @unvalidated` tags
are removed. Routine regression discovery now includes both TC-010 and TC-011;
the combined regression has not been run.

Current expected state: Supreme.Gunner703 and Brazen.Hellcat409 are absent.
TC-003 checks the separate Grim.Enigma409 pending fixture and is unchanged.
TC-008 retains listing/filter/search/reload coverage but expects Brazen absent
by exact UID/name and empty search results. TC-009 checks both protected
accounts absent in listing responses and rendered searches before/after reload.
No replacement request is submitted for read-only coverage.

Validation commands for this update (the first command executes only read-only
cases plus authentication setup; the second performs discovery only):

```bash
npx playwright test tests/features/streamers/streamer-create.spec.ts tests/features/streamers/streamer-regression.spec.ts --project=chromium --grep '(?=.*@regression)(?=.*@readonly)' --grep-invert '@mutation|@business-smoke|@blocked|@unvalidated' --workers=1 --retries=0 --repeat-each=1
npm run test:regression -- tests/features/streamers --list
```

Discovery lists setup, TC-002, TC-003, TC-006, TC-007, TC-008, TC-009,
TC-010 and TC-011: **9 tests in 4 files**. TC-010 and TC-011 are listed only;
neither is executed in this update. Business smoke is excluded.
The read-only selection passed **7/7** in 1.6 minutes: authentication setup
and TC-002, TC-003, TC-006, TC-007, TC-008 and TC-009, with one worker,
zero retries and one repetition. Typecheck and `git diff --check` passed.
No Streamer request was submitted and no mutation case was executed.

## 4 November 2026: read-only suite after TC-010

TC-002, TC-003, TC-006 and TC-007 do not assume Supreme.Gunner703 is pending.
TC-008 previously searched Supreme's pending row; it now checks Brazen's exact
UID `5X5MWG811F`, `org` scope and pending status, plus Supreme's exact UID/name
absence before and after reload. TC-009 now verifies Brazen's pending UID/scope
and Supreme's absence in both normal listing responses and rendered rows
before and after reload. No request is created to supply a read-only fixture.
The current approved-Brand state is Supreme absent and Brazen org-wide
`whitelisting_pending`.

The file-scoped read-only Streamer regression selection passed **7/7** with one
worker and zero retries: authentication setup and TC-002, TC-003, TC-006,
TC-007, TC-008 and TC-009. TC-010's prior complete isolated pass justifies
removing `@blocked @unvalidated` from that case; routine `@regression`
discovery now includes TC-010. TC-011 retains both quarantine tags.
The combined selection was not executed because it would submit and delete
another Supreme request, contrary to the no-new-request instruction. This is
not a claim of a combined suite pass. The historical sections below record
the state at their respective inspection dates.

## 2 November 2026: request lifecycle implementation, pending reset

`OP-STREAMER-TC-010` (Brand) and `OP-STREAMER-TC-011` (Operator) are independent
`@regression @mutation @blocked @unvalidated` cases. They require the exact
approved UID to be absent before one submission, capture that run's request
UUID from the successful response, verify pending UID/scope after reload, and
permit only a matching own-UID deletion. TC-011 checks all currently live
Brand contexts for absence before submission, uses the portal's org-scope
delete-options response to identify associated Brands, and verifies absence
across the live contexts after deletion. TC-011 has not run.

On 3 November 2026, a fresh read-only preflight verified Supreme absent from
Brand 100414 in the exhaustive HTTP 200 listing and rendered UI; Brazen's
org-scope pending row remained. TC-010 then ran **once** in isolation with one
worker and zero retries. Setup and TC-010 passed. Its POST returned HTTP 200
and new request ID `57ac0ea6-b753-4727-a767-6959e833e715`; exact UID,
Brand scope (`operator` in the API), pending status and reload persistence
passed. Own-UID Brand DELETE returned HTTP 200. The same UID was absent in the
listing and rendered UI after reload, and Brazen's baseline row was unchanged.
TC-010 remains excluded from routine regression while the older read-only
pending-fixture assertions are reconciled. TC-011 remains blocked on Brazen's
earlier association reset; it was not run.

At the 2 November inspection, read-only listing GETs under Brand 100414 showed
`Supreme.Gunner703 / I7HUOA164L` as `whitelisting_pending` with
`whitelist_level: operator`, and `Brazen.Hellcat409 / 5X5MWG811F` as
`whitelisting_pending` with `whitelist_level: org`. Their last captured
creation-response request IDs are respectively
`39b4f440-0c00-4c24-bf5a-885b60acaed0` and
`381d1c74-9aaf-430c-ad72-15fa8baf345d`; normal listing responses expose
the UID, not the request UUID. The org association is also visible under
Azure Orbit and Emerald Orbit. `/me/` reported organization `SSRJ2Q7SEBC2`.

Live UI inspection opened and canceled both exact-row delete dialogs with
write methods blocked. Supreme's dialog says deletion removes whitelist for
**this brand**. Brazen's dialog offers **This brand only** or **Select brands**;
it has no literal Operator-level radio. Its read-only delete-options GET
reported `whitelist_scope: org` and eight Brand IDs, all without active
campaign blockers. Loaded portal code routes **Select brands** to DELETE
`/api/v1/operator-org/streamers/{uid}/` with `operator_ids`, while **This
brand only** uses the Brand-scoped endpoint. Selecting all listed Brands is
the matching org-path action, but full request withdrawal remains unverified
until an owned lifecycle run completes. `OP-STREAMER-TC-012 @inspection
@readonly @blocked` passed once with setup: it checked both dialogs and
canceled them; no Streamer write occurred. It is excluded from routine
regression because its pending fixtures will disappear after reset.

**Historical one-time reset gate before TC-010/011:** An authorized person must inspect
the exact UID and pending scope first. For Supreme, use only its Brand 100414
trash action and confirm the Brand-only dialog. For Brazen, choose **Select
brands**, review the org-scope delete-options response and every selected
Brand ID, then confirm only if all intended associations are covered and no
dependency warning appears. Do not use **This brand only** for Brazen. After
each reset, reload and verify absence by exact UID/name in the normal listing;
for Brazen check every live Brand context. If the org-scope delete leaves a
pending request or any Brand association, stop and resolve that product
behavior before running TC-011. The automation never removes these earlier
requests as setup. Existing read-only TC-003/008/009 assert pending fixtures
and will need fixture review after the resets; their previous passes remain
historical evidence, not a claim that they pass after removal.

Implemented and inspected on 26 October 2026. Sources: `StreamersPage`, existing
Streamer specs, fixtures/approved data, package scripts, business-smoke evidence,
automation handover and the dev portal's normal read-only UI/API responses.
No separate Streamer PRD or detailed external Zephyr requirements were found.

## Existing coverage and reuse

| ID | Existing behavior | Treatment |
|---|---|---|
| OP-STREAMER-TC-001 | Empty form heading/controls, profile input and disabled Validate User; cancel | Unchanged smoke, not duplicated |
| OP-STREAMER-TC-002 | Profile lookup resolves Grim.Enigma409 / C6VJCS0U72; default Brand scope; no submission | Added `@regression @readonly` only; steps unchanged; not rerun here |
| OP-STREAMER-TC-003 | Existing Grim pending request across three brands, searches and reloads | Added `@regression @readonly` only; steps unchanged; not rerun here |
| OP-STREAMER-TC-004 | Creates a Brand-level request for Supreme.Gunner703 | Unchanged; not selected or executed |
| OP-STREAMER-TC-005 | Creates an organization-wide request for Brazen.Hellcat409 | Unchanged; not selected or executed |

The two creation cases still require separately approved association resets and
fresh preflight before any future mutation run. This milestone does not reset,
remove, approve or consume either account. It does not change shared guards,
fixtures, approved data, smoke/sanity behavior or package scripts.

## New cases and results

All new cases carry `@regression @streamers @readonly`. A local auto fixture
aborts POST/PUT/PATCH/DELETE portal API calls and fails if any are attempted.
No final Whitelist/Submit, trash or feature-information action is clicked.

| ID | Behavior proved | Individual result |
|---|---|---|
| OP-STREAMER-TC-006 | Empty lookup gating; malformed and well-formed missing-profile failures; exact username/UID recovery; cancel without submission | 2 passed including setup |
| OP-STREAMER-TC-007 | Brand/Operator radio exclusivity; enabled final button inspected only; profile value retained; Cancel and Close discard scope/lookup state; reopened Brand default | 2 passed including setup |
| OP-STREAMER-TC-008 | Exact username search; actual status options; Pending filter against loaded data; pending username excluded by Offline; no-results recovery; actual reload/data persistence | 2 passed including setup |
| OP-STREAMER-TC-009 | Existing Supreme/Brazen pending rows; exact UID/username/API scope before and after actual reload; selected brand persists | 2 passed including setup |

Each new case ran alone, sequentially, with one worker, zero retries and one
repetition. No combined regression/business-smoke suite or mutation case ran.
No portal record or request was created, changed, approved, removed or reset.

## Observed behavior and locator design

### Validation and lookup

The modal is `Whitelist New Streamer`; input placeholder is
`e.g loco.com/streamers/LuckyAce`. Empty input disables Validate User. Nonempty
malformed input can still be validated and returns **Streamer not found**; there
is no separate inspected client-side URL-format error. A well-formed generated
missing profile also returns **Streamer not found**, with no Whitelist action.
The successful approved lookup displays **User found!** and exactly
`Username: Grim.Enigma409 | UID: C6VJCS0U72`.

TC-006 adds failure/recovery coverage rather than duplicating TC-002's simple
positive lookup. Error/result/button assertions wait for UI state, without fixed
sleeps. Protected Supreme/Brazen accounts are used only in existing-listing checks,
never entered into the Add-streamer form by this milestone.

The form exposes a profile-link input, not a dedicated UID input. UID is visible
in a successful lookup result. Direct UID-only lookup/search semantics are not
claimed and need a confirmed requirement/source.

### Scope and discard

After validation the form defaults to Brand level. Existing native-radio helpers
verify both selected and unselected states for:

- `Brand level Whitelist for a specific brand only`
- `Operator level Whitelist across all brands`

Scope changes are staged only. The inspected UI adds no separate brand-count or
scope-warning panel beyond those descriptions. An enabled Whitelist button is
not proof that another request may safely be submitted.

Cancel and the named Close button both discard the unsaved form directly; no
draft-save confirmation was observed. Reopening clears profile/result/radios;
after another successful lookup Brand level is the default again. There is no
Save As Draft behavior claimed for this form.

### Listing and filters

Search uses `Search streamers...`. The exact username is matched to exactly one
row. UI options are All Status, Live, Offline, Whitelisting Pending and Rejected.
The new filter helper scopes the changing combobox to the exact `Filters:`
wrapper instead of relying on its original All Status text or a textbox index.

Expected Pending names/counts come from the normal listing response, not a fixed
count. Searching a known pending account under Offline provides a deterministic
empty result. Generated missing search text also shows **No streamers found**.
Clearing search/restoring All recovers the loaded rows. TC-008 clears search and
restores All before reload; it proves records/context persist, not that filter or
search settings persist across reload. Positive Live/Rejected datasets were not
manufactured or claimed as tested.

The existing exhaustive listing reader now accepts an optional navigation action
for an actual reload; its default remains the original `goto()`. Request tracking,
body consumption before navigation completion, response checks and pagination
fail-closed assertion are unchanged. The existing pending assertion accepts an
optional already-loaded snapshot to check both accounts without redundant
navigations; omitted snapshots preserve its original behavior for TC-004/TC-005.
Existing row assertions and exact UID/name/status/scope checks are reused.

## Existing pending requests: UI versus API-backed evidence

| Account | Exact UID | Expected status | API level | Meaning |
|---|---|---|---|---|
| Supreme.Gunner703 | I7HUOA164L | whitelisting_pending | operator | Brand-level request under approved brand 100414 |
| Brazen.Hellcat409 | 5X5MWG811F | whitelisting_pending | org | Organization-wide request visible under the approved brand |

Both are checked in `Auto.Brand.20261012.230024`. The visible row verifies username,
Whitelisting Pending, 0 Live Viewers and No features active using the existing
assertion. UID/scope are **API-backed assertions from the normal UI listing GET**,
not values falsely claimed to appear in a details modal. Matching by UID or name
must yield exactly one record and that record must match both exact values.

The inspected row exposes an Active Features information button (`Click for
details`) and a trash icon, not a dedicated request View control. Neither was
clicked. No request-details modal containing UID/scope was inspected. The listing
record ID is the streamer UID and must not be mislabeled as an association UUID;
historical association IDs in business-smoke documentation are not fabricated
from it. Future UI-only request details require a confirmed supported control.

These retained pending fixtures are prerequisites, not setup that can recreate
itself. If either account is approved, removed or changes scope externally, the
read-only case should report the mismatch rather than submit a replacement.

## Validation commands

```sh
npm run typecheck
npm run test:regression -- --list
git diff --check

# Choose exactly one new ID: 006, 007, 008 or 009.
npx playwright test tests/features/streamers/streamer-regression.spec.ts --project=chromium --grep OP-STREAMER-TC-006 --workers=1 --retries=0 --repeat-each=1 --headed
```

Discovery is not execution. The default regression command also selects existing
Brand/Reward/Campaign mutations; do not omit `--list` for discovery. For deliberate
read-only selection exclude `@mutation`. No package script was changed.

## Remaining gaps and sources

| Gap | Required source/precondition |
|---|---|
| Direct UID lookup, raw username entry, whitespace/URL normalization and length rules | PRD/Zephyr contract and observed supported input controls; no assumed limits |
| Duplicate/already-pending lookup or submission blocking semantics | Confirmed product requirement; no final submit is used to discover duplicate behavior |
| Live/Rejected positive filtering, sorting/pagination boundaries | Approved representative records, observed control behavior and exhaustive-list contract; no account/request changes to manufacture a fixture |
| Persisting search/status preferences across reload | Confirm intended UX; current case verifies data with All/search cleared |
| Request-level UID/scope/details/association UUID displayed in UI | Confirmed request View/details control; normal listing currently supplies API evidence only |
| Feature details, approval/rejection or removal lifecycle | Separate source/authorization and owned records; current scarce pending accounts must not be consumed or reset automatically |

## Final exact regression discovery

Typecheck, `npm run test:regression -- --list` and `git diff --check` passed.
The unchanged script selects these exact IDs:

| Feature | Read-only IDs | Mutation IDs (not executed) |
|---|---|---|
| Brands | OP-BRAND-TC-003, OP-BRAND-TC-004, OP-BRAND-TC-005, OP-BRAND-TC-006, OP-BRAND-TC-007 | OP-BRAND-TC-002 |
| Rewards | OP-REWARD-TC-002, OP-REWARD-TC-005, OP-REWARD-TC-006, OP-REWARD-TC-007, OP-REWARD-TC-008, OP-REWARD-TC-009 | OP-REWARD-TC-004 |
| Campaigns | OP-CAMPAIGN-TC-006 | OP-CAMPAIGN-TC-014, OP-CAMPAIGN-TC-015, OP-CAMPAIGN-TC-016, OP-CAMPAIGN-TC-017 |
| Streamers | OP-STREAMER-TC-002, OP-STREAMER-TC-003, OP-STREAMER-TC-006, OP-STREAMER-TC-007, OP-STREAMER-TC-008, OP-STREAMER-TC-009 | None |

Plus authentication setup: **25 executions discovered** (18 read-only business
cases, 6 mutation cases and setup), in 11 files. Streamer creation TC-004 and
TC-005 are absent from regression discovery and were not run. No files were
staged or committed by this milestone.
