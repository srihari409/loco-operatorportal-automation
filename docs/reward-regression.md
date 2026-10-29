# Reward regression coverage

The next Bonus Cash, Virtual Currency and Voucher lifecycle scope is documented
in [Reward type lifecycle plan](reward-type-lifecycle-plan.md). All three remain
blocked pending approved type-specific data and saved-record contracts; the
existing type-picker test proves only unsaved form behavior.

## Coverage map and reuse

Reviewed on 26 October 2026: Reward specs, `RewardsPage`, shared fixtures,
`src/config/test-data.ts`, business-smoke evidence, and the automation handover.
No separate Reward PRD or detailed external Zephyr case definitions were found.
The repository's Zephyr utility annotates IDs; it does not provide requirements.

| Existing ID | Behavior already covered | Treatment |
|---|---|---|
| OP-REWARD-TC-001 | Empty form controls, default Free Spins, four type options, disabled Create, empty-form Cancel | Preserved smoke; no duplicate form test |
| OP-REWARD-TC-002 | Four exact required-field errors after blur; disabled Create; Cancel | Added `@regression @readonly`; steps unchanged |
| OP-REWARD-TC-003 | Free Spins create under approved brand, success notification, exact value/code/supply listing, reload persistence | Preserved existing mutation/business smoke; not rerun |
| OP-REWARD-TC-004 | Own unique reward create, English value edit, reload, deactivate, reload and Deactivated listing | Added `@regression`; existing `@mutation @business-smoke`, steps and ID guard unchanged; not rerun |

TC-002 also passed individually in this pass (authentication setup plus case,
2 passed). TC-004 is reused for saved-edit/persistence/lifecycle coverage. A second creation
or edit test was not added merely for the regression tag. Its guard verifies the
approved dev origin, organization and brand, one worker, zero retries and no
repetitions. Lifecycle writes require the exact resource ID captured from this
run's successful creation. Its Page Object also restricts changes to names it
created. None of these ownership rules were changed.

## New non-submitting cases

All new cases carry `@regression @rewards @readonly`. Their local auto fixture
blocks POST/PUT/PATCH/DELETE API requests and fails if any write is attempted.
They never click Create Reward, Update Reward or Save As Draft.

| ID | Checks | Result |
|---|---|---|
| OP-REWARD-TC-005 | Supply 0, -1 and 1.5 rejected; 1 and 10,000,000 accepted; 10,000,001 rejected; correction clears errors | Passed individually |
| OP-REWARD-TC-006 | Name 2/3/80/81 characters; English value 1/60/61 characters; disabled/enabled Create and validation recovery | Passed individually |
| OP-REWARD-TC-007 | Dirty Cancel and header Close; non-saving confirmation; generated name absent after reload; reopened inputs empty and defaults restored | Passed individually |
| OP-REWARD-TC-008 | Each of Bonus Cash, Virtual Currency, Voucher and Free Spins can be selected without losing unsaved fields; discard restores empty defaults | Passed individually |
| OP-REWARD-TC-009 | Exact retained Active/Deactivated records stay exclusive to their filters before and after reload; returns to Active | Passed individually |
| OP-REWARD-TC-010 | Exact retained active Free Spins ID/name/value/0-of-100 baseline; Edit field states, invalid values and Update gating; dirty Cancel/Close discard and unchanged reload | Passed individually after a close-animation assertion fix |

Every new case passed in its own command with authentication setup, one worker,
zero retries and one repetition. No combined regression or business-smoke suite
was run. No Reward record was created, edited, saved as draft or deactivated in
this work. Shared Campaign rewards/fixtures and Streamer requests were untouched.

### Inspected UI behavior and limitations

- Visible Reward Name validation is **3–80 characters**; English display value is
  **1–60 characters**. These are observed UI rules, not inferred server contracts.
- Supply's visible maximum is **10,000,000** and minimum is **1**. Supply is a text
  input; tests use application errors rather than inventing native min/max rules.
- The current fractional-value error is **Total supply must be at least 1** even
  for `1.5`. The test preserves observed behavior; the misleading message needs
  product review rather than a fabricated integer-specific message.
- Dirty Cancel/Close opens **Do you want to save this reward as a Draft?**.
  Its **Cancel** button discards changes; **Save As Draft** is not clicked.
  A new `discardRewardDraft()` handles this path. Existing empty-form cancel/close
  methods and creation/edit/deactivation behavior are unchanged.
- TC-005's first run passed the boundary checks but failed at the old direct
  cancel assumption. Read-only inspection established the new confirmation;
  after adding the separate discard helper, the complete individual test passed.
  No write or mutation retry occurred.
- TC-008 proves only type-picker and unsaved field-state behavior. It does not
  prove server acceptance or financial semantics for Bonus Cash/Voucher/Currency.

### Read-only Edit validation addition — 29 October 2026

TC-010 uses only existing automation-owned active Free Spins Reward
`Auto.Reward.20261019.183012`, ID `UkY9zYW6nEAh78oeMQ3vf9BPD1iqEY3p`, under
approved Brand 100414. The normal active listing response and exact card show
`live`, `10 Free Spins`, and Supply Usage **0 / 100** before Edit and after
each reload. The case never calls TC-004's create, saved edit or deactivation
methods. The read-only fixture blocks POST/PUT/PATCH/DELETE API requests;
the case separately asserts that no Reward write request was sent.

The observed Edit dialog enables Name, English value and Total Supply, while
Reward Type and backend bonus code (`op_type_id`) are disabled. Blank Name and
value show their required errors; two-character Name, 61-character value,
supply `0`, `-1`, `1.5` and `10000001` show the observed range messages and
disable **Update Reward**. Restoring valid fields and setting supply `101`
enables Update, but it is never clicked. Dirty **Cancel** and header **Close**
both exit Edit into an empty **Add New Reward** dialog, which is closed without
saving. The first TC-010 attempt failed when that transient Add dialog detached
during its Cancel click; after the close helper accepted only a fully closed
dialog, the complete individual run passed (setup plus case, one worker, zero
retries). No portal write occurred in either run.

This proves unsaved Edit validation and discard only. It does not prove saved
Name/Supply edits, rules for supply below prior usage, or Reactivate behavior.
The inspected automation-owned rewards all had zero used supply, and their
Deactivated cards exposed no Edit or Reactivate action.

### Independent saved Name and Supply lifecycle — 29 October 2026

OP-REWARD-TC-011 `@regression @mutation` passed once in isolation with one worker,
zero retries and one new Free Spins Reward. It created
`Auto.Reward.Lifecycle.20261029.060614.3a20ed00` (HTTP 201), captured ID
`7Plsv6nuOq1AY0oCR2Kn1KfuTF0bY2Ex` from that creation response, and verified
the exact live listing/card after reload: `10 Free Spins`, approved `AUTO_FS_`
backend code, supply `0 / 100`, and zero usage. The own-ID PUT (HTTP 200) saved
Name `Auto.Reward.Lifecycle.20261029.060614.3a20ed00.Edited` and Total Supply
`101`; reload confirmed the same ID, unchanged type, code and English value,
and `0 / 101`. A fresh listing still showed zero usage before the only own-ID
DELETE (HTTP 200). After reload, the same ID and edited values appeared in
Deactivated. Final state: **deactivated**.

The shared dev-origin, organization and Brand guard permits this case only one
Reward POST, one owned-ID PUT and one owned-ID DELETE. TC-011 does not change
the retained TC-010 fixture or any shared Reward. It proves saved Name/Supply
editing only for an unused Free Spins Reward; used-supply restrictions and
Reactivate remain unverified.

### Retained filter fixtures

TC-009 uses exact records already documented in `business-smoke.md`:

| Expected listing | Reward |
|---|---|
| Active | `Auto.Reward.20261019.183012` |
| Deactivated | `Auto.Reward.Lifecycle.20261019.134619.b278d840` |

Positive exact-heading assertions establish rendered data before testing the
other record's absence. There are no fixed counts or arbitrary first-card
selections. Both filters are rechecked after reload. These are retained fixture
dependencies: if removed or changed externally, review/restore the approved
fixture separately; this test must not create, edit or deactivate a replacement.

## Individual commands

Execute one chosen ID at a time; do not substitute a broad regression command:

```sh
npm run typecheck
npx playwright test tests/features/rewards --project=chromium --grep @regression --workers=1 --retries=0 --list
git diff --check

# Replace 005 with one chosen new case: 005, 006, 007, 008 or 009.
npx playwright test tests/features/rewards/reward-regression.spec.ts --project=chromium --grep OP-REWARD-TC-005 --workers=1 --retries=0 --repeat-each=1 --headed
```

Reward regression discovery includes mutating TC-004. Do not execute all selected
tests just to validate selection. Read-only selection can additionally use
`--grep-invert @mutation`; no package scripts were changed.

## Remaining gaps and required sources

| Gap | Required source/precondition before implementation |
|---|---|
| Duplicate bonus codes and invalid code characters/length/case | PRD or approved Zephyr cases specifying uniqueness scope (brand/org), normalization, allowed reuse, mapping rules and exact errors; do not assume duplicates are invalid |
| Whitespace trimming, Unicode and string-count semantics | Confirmed field contract, especially differences between DOM maxlength and visible counters |
| Saved Bonus Cash/Virtual Currency/Voucher details | Approved valid type/value/op_type_id fixtures, expected server semantics, own-ID guards and explicit retained-record policy |
| Save As Draft, resume and draft status/filter behavior | Draft lifecycle contract, ID/status response inspection and a separately controlled mutation case; no cleanup action is assumed |
| Edit name/supply, supply below usage, or consumed reward limits | Approved owned record/consumption fixture and rules for editable fields and minimum available supply; never use shared Campaign rewards |
| Duplicate name behavior | Confirm whether names must be unique and in which scope; approved expected error |
| Deactivation restrictions for in-use rewards; reactivation | Confirm supported UI actions, applicable rules and isolated owned dependencies; no shared Campaign setup may be changed |
| Search/sort/pagination, roles and cross-brand access | Portal inspection and approved role/account/requirements sources |
