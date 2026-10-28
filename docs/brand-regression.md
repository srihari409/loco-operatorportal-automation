# Brand regression milestone

Reviewed and implemented on 26 October 2026. Sources: `BrandsPage`, the existing
Brand tests, approved data in `src/config/test-data.ts`, package scripts,
`automation-handover.md`, business-smoke execution evidence and read-only dev UI
inspection. No separate Brand PRD or detailed external Zephyr requirements were
found; the Zephyr utility supplies annotations, not business requirements.

## Reuse and safety

| Existing case | Treatment |
|---|---|
| OP-BRAND-TC-001 | Existing empty-form smoke remains unchanged; not duplicated or executed in this milestone |
| OP-BRAND-TC-002 | Added `@regression` only; retains `@sanity @brands @mutation @business-smoke`, all steps and guards; creation was not executed |

TC-002 already proves creation plus saved details and reload. The new read-only
saved-details case reuses its helpers against the approved retained fixture;
it does not create another Brand. Existing smoke/sanity tags, selection behavior,
package scripts and shared mutation guards remain unchanged.

Every new case carries `@regression @brands @readonly`. A feature-local auto
fixture blocks all POST/PUT/PATCH/DELETE API requests and fails on any attempted
write. Create Brand, creation confirmation, Save As Draft, Edit and Deactivate
are never clicked. There are no changes to Campaign fixtures or existing data.

## Cases and execution

| ID | Coverage | Individual result |
|---|---|---|
| OP-BRAND-TC-003 | Empty Name/Redirection URL/Theme Color errors; correction; Turkey default 18+; Create remains disabled without a logo | Passed |
| OP-BRAND-TC-004 | Name 1/2/60/61 characters; Description 500/501 and blank; invalid/valid redirect URL; invalid/blank optional T&C URL; short/non-HEX/valid HEX input; recovery | Passed |
| OP-BRAND-TC-005 | Dirty header close; non-saving draft confirmation; generated name absent from reloaded API/UI listing; blank inputs/logo/country defaults on reopen | Passed |
| OP-BRAND-TC-006 | Exact retained fixture View; text, URLs, languages, loaded logo, theme, country/age and Created At presence; close/reload/reopen and repeat | Passed |
| OP-BRAND-TC-007 | API-backed Active/Deactivated cards and statuses, empty-state handling, disjoint IDs, reload and return to Active | Passed |

Each case is executed separately with authentication setup, one worker, zero
retries and one repetition. A successful individual command reports **2 passed**
(setup plus its one case). No full regression or mutation suite is executed.
No Brand is created, saved as draft, edited or deactivated by these cases.

```sh
npm run typecheck
# Discovery only; includes mutating existing cases. Do not omit --list.
npm run test:regression -- --workers=1 --retries=0 --list
git diff --check

# Choose exactly one new read-only Brand ID (003, 004, 005, 006 or 007).
npx playwright test tests/features/brands/brand-regression.spec.ts --project=chromium --grep OP-BRAND-TC-003 --workers=1 --retries=0 --repeat-each=1 --headed
```

## Inspected UI contract

- **Name:** required, 2–60 characters. DOM `maxlength` is 70; the test uses the
  actual application error rather than assuming the DOM limit is the valid limit.
- **Description:** optional, at most 500 characters. The textarea DOM limit is
  550; the application rejects 501. Blank is accepted by UI validation.
- **Redirection URL:** required; malformed text gives `Please enter a valid URL`.
  The approved HTTPS URL clears the error.
- **Theme Color:** required, six HEX digits. Short and non-HEX values produce
  `Please enter a valid hex code`. The current UI repeats that message; the
  helper uses exact anchored text, tolerates multiple visible copies and asserts
  that all copies disappear on correction. It does not select a first match.
- **Rewards T&C URL:** optional. Malformed nonempty input errors; blank clears it.
  UI guidance says Loco's default Terms & Conditions apply when blank; backend
  fallback behavior is not verified by these non-submitting tests.
- **Logo/country/language:** logo stays unuploaded; no upload POST occurs. Turkey
  selection and its 18+ default are staged only in unsaved forms. English is the
  inspected default. Required logo/country submission errors are not fabricated:
  the tests verify gating/controls, not a disabled-button submission.
- **Close/Cancel:** the Brand form has a header X, not a separate form Cancel
  button. Dirty close opens `Do you want to save this brand as a Draft?`.
  Its Cancel discards changes; Save As Draft is not clicked. New
  `discardCreateBrandForm()` handles this path, preserving the existing helper
  used to close the empty form.

## Retained saved-details fixture

TC-006 uses `Auto.Brand.20261012.230024`, approved record ID `100414`, with the
original automation description, `https://dev.locoslot.com/` for both URLs,
English, Turkey 18+ and theme `FF6A00`. The fixture was inspected read-only before
implementation. Existing `expectBrandDetails()` verifies image completion, positive natural width
and computed color without hardcoding asset URLs; Created At is checked for
presence rather than pinning a historical date. If the retained fixture is
removed or deliberately changed, review its contract separately. Tests must not
create or modify a replacement.

## Listing behavior and reliability

- No listing search or sort control is exposed. The form's Search for countries
  input is not a Brand-list search. No unsupported search test was invented.
- Active requests `status=draft,live`; Deactivated requests `status=deactivated`.
  Both lists are prefetched. TC-007 registers both response waits before the
  navigation/reload that triggers them. It does not wait for a new response from
  a cached filter click. Response bodies are consumed before validating the UI.
- The helper compares actual card counts and exact names with each response,
  validates response statuses and tests disjoint IDs. Counts are dynamic.
- Deactivated currently has no records and shows `No deactivated brands` as a
  level-3 empty-state heading. Actual Brand cards are scoped separately, so that
  heading cannot be mistaken for a record. No deactivated fixture was created.
- Initial TC-007 attempts exposed the prefetch wait assumption and then the
  overly broad heading count. Only the new test/helper were refined; no timeout,
  fixed sleep or mutation was added. Final execution result is recorded above.

## Remaining requirements and coverage gaps

| Gap | Needed source/precondition |
|---|---|
| Positive populated Deactivated-list/details verification | Approved retained deactivated Brand fixture; none available in this inspection; do not manufacture one in a read-only milestone |
| Save As Draft/resume/status rules | Confirmed PRD/Zephyr lifecycle, ID/status response contract and a separate approved mutation milestone |
| Invalid logo size, shape, dimensions, MIME/content | UI guidance says PNG/JPEG, square, at least 256x256 and 10KB–2MB; confirm boundary/inclusivity/format rules and approved test files; no upload-side mutation assumed |
| Whitespace/Unicode/name uniqueness and URL schemes/length | Confirmed field and server contract; only the observed ASCII/UI boundaries and malformed-vs-approved HTTPS examples are asserted |
| Other countries/age defaults and language combinations | Confirmed targeting rules and approved fixture matrix |
| Search/sort/pagination beyond current UI | Product requirements and a supported control/locator; not assumed from other features |
| Edit/deactivate/reactivate lifecycle | Explicit authorization, supported UI inspection and own-ID guarded records; outside this read-only milestone |

## Final static validation and exact regression selection

All five new Brand cases passed individually, each reporting 2 passed including
setup. TC-007's initial two read-only failures were confined to new response-wait
and count assumptions; its corrected complete individual run passed. Typecheck,
regression discovery and `git diff --check` passed. No mutation case or full
regression suite ran. No files were staged or committed.

The unchanged `test:regression` script selects these exact IDs as of this
milestone (verified with `--list`):

| Feature | Read-only IDs | Mutation IDs (not executed here) |
|---|---|---|
| Brands | OP-BRAND-TC-003, OP-BRAND-TC-004, OP-BRAND-TC-005, OP-BRAND-TC-006, OP-BRAND-TC-007 | OP-BRAND-TC-002 |
| Rewards | OP-REWARD-TC-002, OP-REWARD-TC-005, OP-REWARD-TC-006, OP-REWARD-TC-007, OP-REWARD-TC-008, OP-REWARD-TC-009 | OP-REWARD-TC-004 |
| Campaigns | OP-CAMPAIGN-TC-006 | OP-CAMPAIGN-TC-014, OP-CAMPAIGN-TC-015, OP-CAMPAIGN-TC-016, OP-CAMPAIGN-TC-017 |

Plus authentication setup: **19 executions discovered**, consisting of 12
read-only business cases, 6 mutation cases and setup. Discovery is not execution.
For read-only regression selection additionally exclude `@mutation`. No package
script was changed to conceal or silently execute mutation coverage.

## Independent lifecycle addition — 27 October 2026

See [Brand lifecycle regression](brand-lifecycle-regression.md) for TC-008's
captured-ID/dev-organization guards and association-gated deactivation policy.
Its single controlled run failed before creation because of an overly strict
logo guard; no Brand was created. The corrected implementation passed static
and offline guard checks but was not rerun. This is not passing edit/deactivation
coverage. Regression discovery now includes mutating TC-008; read-only selection
must still exclude `@mutation`.

A separately authorized corrected TC-008 run created Brand **100420**
(`Auto.Brand.Lifecycle.20261027.153815.15eae160`, HTTP 200), then failed because
the creation receipt omits status. It remains live with original Description/HEX;
association preflight, edit and deactivation were not reached. Receipt handling
was corrected without another run or manual write continuation. `@unvalidated`
remains until a complete automated lifecycle passes; see the lifecycle document.

The next separately authorized isolated TC-008 run created **100421**, verified
its organization/live identity and empty initial associations, then successfully
edited Description/HEX and verified reload. It failed at the default 60-second
test-body deadline during the second association preflight, before deactivation.
Brand 100421 remains live with HEX `#1E90FF`; no manual continuation or rerun was
performed. The intended 180-second budget is now declared in the test body;
`@unvalidated` remains. Full evidence is in the lifecycle document.

A later explicitly authorized single-record continuation reloaded and verified
100421's exact identity, organization, edited values and empty dependencies,
then issued one successful deactivation (HTTP 200). Exact-ID GET now reports
**deactivated** and post-write dependency reads remain empty. However the
Deactivated listing API/UI returns no records after reload. This is separate
deactivation evidence, not a passing TC-008 run. Keep `@unvalidated`; investigate
the listing inconsistency before another fresh lifecycle execution.

## Lifecycle milestone closure — 28 October 2026

**Blocked, not passed.** Exact-ID details report Brand 100421 as deactivated,
while the Deactivated UI is empty and `status=deactivated` listing returns
`data: []` after reload. Creation and edit/persistence passed as stages of one
failed TC-008 run; deactivation passed only in a separate controlled
continuation. TC-008 retains `@unvalidated`, adds `@blocked`, and is statically
skipped. Routine `test:regression` discovery excludes `@blocked` until the
listing defect is resolved. No Brand write is authorized by this closure.

## Listing fix follow-up — 28 October 2026

Read-only checks now show exact Brand 100421 in the `status=deactivated` API
and rendered Deactivated card; exact-ID details retain the edited values and
Active excludes it. TC-008 was unblocked but its one isolated run failed before
creation because the shared listing helper did not account for the card
heading's **Deactivated** suffix. The helper is corrected; no rerun occurred.
TC-008 remains `@unvalidated` and has no complete passing lifecycle run.

## Complete lifecycle validation — 28 October 2026

The next user-authorized isolated TC-008 run passed setup and test (2 passed).
It created only Brand **100422**, `Auto.Brand.Lifecycle.20261028.172915.096d0f5b`,
under dev organization `SSRJ2Q7SEBC2`; both campaign/reward/streamer preflights
were empty. One own-ID edit persisted the Description and HEX `#1E90FF` after
reload. One own-ID deactivation returned HTTP 200 and the same ID appeared in
the Deactivated response and rendered card; exact-ID details reported
`deactivated` with edited values. No guard violations occurred. This complete
run validates TC-008; `@unvalidated` was removed and routine regression
discovery includes it. Earlier failures and the separate 100421 continuation
remain historical evidence, not part of this passing run.
