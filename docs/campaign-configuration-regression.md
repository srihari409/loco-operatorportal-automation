# Read-only Campaign configuration regression

Inspected and implemented on 27 October 2026 against the dev portal. Sources:
current Campaign specs/Page Object, `campaignTestData`, automation handover and
the repository coverage review. No separate PRD or detailed Zephyr requirement
export is available. Assertions describe observed UI behavior, not inferred
server validation or viewer completion.

## Reuse and scope

TC-003 already covers empty schedule fields, required-field messages, targeting
defaults and timezone options. TC-007–010 already cover single-task mechanics,
invalid custom duration, quantity boundaries and streamer-mode controls. Those
cases are unchanged and were not rerun. New cases use their existing selection,
configuration, Live Preview and draft-discard helpers as prerequisites rather
than adding duplicate empty-form/boundary tests.

| New ID | Focus |
|---|---|
| OP-CAMPAIGN-TC-018 | Observed past-start and reversed-date behavior; native end-date constraint; recovery to valid future dates and exact Preview dates |
| OP-CAMPAIGN-TC-019 | Istanbul UTC+03 selection; unchanged entered wall-clock values; exact date-only Preview; timezone/input retention on Back |
| OP-CAMPAIGN-TC-020 | Confirm valid custom Watch duration 7; retention through Configuration, Back to Mechanics and Preview; exact duration/progress |
| OP-CAMPAIGN-TC-021 | Configure Watch Task 1 and Follow Task 2; unconfigured/configured two-task gating; tab retention; remove Task 2; remaining Watch task and one-task Preview |

All four carry `@regression @campaigns @readonly`. Unique temporary names use
`Auto.Campaign.ConfigRegression.<timestamp>.<random suffix>`. No fixed existing
campaign is edited. The existing approved reward and Big.Scythe943 are selected
without changing their records.

## Observed rules and product gaps

- **Past start:** the start input has no nonempty `min`, is natively valid and
  leaves Continue enabled. Past-start dates reach Preview. No past-date rejection
  is claimed. TC-018 deliberately records this current UI gap.
- **End before start:** the end input's native `min` equals the start input.
  A reversed range sets `validity.rangeUnderflow`, but the portal still enables
  Continue and reaches Preview. No reliable application rejection message was
  observed. Correcting dates restores native validity; the existing
  `continueToPreview()` validity checks are reused for the corrected range.
- **Date rendering:** Preview Schedule uses unpadded US dates, e.g.
  `10/29/2026 - 11/5/2026`. The shared summary now delegates to one date assertion
  matching that observed format; saved-details date formatting is unchanged.
- **Alternate timezone:** selecting `UTC+03:00 - Istanbul, Turkey` does not alter
  either datetime-local value. Preview displays only `M/D/YYYY - M/D/YYYY`, with
  no time or timezone. Back retains the selected timezone and both values.
  **UTC/offset conversion cannot be verified from this read-only Preview.** No
  synthetic conversion assertion, intercepted publication payload, or saved-record
  claim is added. A visible timestamp/contract or separately authorized saved
  campaign is needed to verify actual conversion.
- **Custom Watch:** the modal's Confirm accepts 7 minutes. Live Preview retains
  the exact streamer instruction and `0/7 min`; final summary says `7 minutes`.
- **Two tasks:** Add Task selects Task 2; Continue is disabled until both tasks
  are configured. Tabs preserve Task 1's Watch state. `Remove task 2` removes it
  directly, with no confirmation, leaves Task 1 selected and removes task-removal
  controls when only one remains. Final summary/Live Preview show one Watch task.
  No multi-task completion, publication or viewer outcome is claimed.
- **Discard:** Back through wizard steps returns to listing without a save.
  Top-level Back from a dirty step opens `Do you want to save this campaign as a
  Draft?`; its **Cancel** discards. TC-019 exercises that cleanup route. Save As
  Draft and Publish are never clicked.

## Safety and cleanup

A local automatic fixture blocks POST/PUT/PATCH/DELETE under `**/api/**` and fails
on any attempted write. No eligibility POST is needed for these Quest drafts.
Each case captures listing rows/active count before opening its unique draft.
Cleanup runs in `finally`, including failed assertions, discards any remaining
wizard and reloads the listing. Exact temporary-name absence, unchanged listing
baseline and selected brand are checked. A successful cleanup attaches
`discarded-campaign-draft` with the exact name and verification result.

The listing reader consumes complete response bodies before navigation finishes
and excludes requests started on the previous page. This fixes the observed
reload cancellation without adding retries, sleeps or changing its assertions.
Task helpers now scope to the exposed selected tabpanel, preserving existing
single-Task-1 behavior and allowing the same helpers to configure Task 2.

## Blocked and unsupported coverage

| Scenario | Status / prerequisite |
|---|---|
| Genuine multiple-streamer selection | Blocked: only Big.Scythe943 is approved in campaign test data. No second approved eligible identity exists in repository sources. Grim has pending requests; Supreme/Brazen are protected pending-request fixtures. None is substituted, approved or reset. Supply a second approved, already-consented, eligible identity before implementing this case. |
| Rejection of past/reversed schedules | Product gap: current UI allows Preview; desired server validation is not probed by publishing. Confirm required UX and fix product before changing these observed-behavior assertions. |
| Alternate-zone UTC conversion | Unsupported by date-only Preview; requires a supported visible timestamp or separately approved saved-record evidence and conversion contract. |
| Multi-task completion | Out of scope; this milestone proves configuration/removal only. |

## Validation

Run each new case alone, sequentially; no combined regression execution:

```sh
npx playwright test tests/features/campaigns/campaign-configuration-regression.spec.ts --project=chromium --grep OP-CAMPAIGN-TC-018 --workers=1 --retries=0 --repeat-each=1
# Repeat separately for 019, 020 and 021.
npm run typecheck
npm run test:regression -- --list
git diff --check
```

Regression discovery: **29 tests in 12 files**, including authentication setup.
Campaign regression IDs are **006, 014, 015, 016, 017, 018, 019, 020, 021**.
TC-014–017 are mutations; discovery is not authorization to execute them.
Other regression selection is unchanged: Brand 002–007; Reward 002, 004–009;
Streamer 002, 003, 006–009. Setup + 22 read-only cases + 6 mutations = 29.

### Initial read-only failures

TC-018 initially failed because a new assertion padded Preview's date with a
leading zero. Its failure cleanup exposed the top-level draft confirmation;
the browser context then closed without a write. The format and non-saving
Cancel cleanup were corrected. A subsequent run completed the scenario/discard
but failed while reading a reload response body canceled by navigation. The
listing reader was corrected to consume complete bodies before resolving waits.
These are read-only test failures, not passing runs or mutation retries.

### Final individual execution results

Each command ran sequentially with `--workers=1 --retries=0 --repeat-each=1`.
Each reported **2 passed**, authentication setup plus its one selected case.

| ID | Final result | Command duration |
|---|---|---|
| OP-CAMPAIGN-TC-018 | Passed; schedule observations/recovery, discard and reloaded unchanged listing | 48.2s |
| OP-CAMPAIGN-TC-019 | Passed; timezone/input/Preview retention and top-level draft prompt Cancel cleanup | 47.7s |
| OP-CAMPAIGN-TC-020 | Passed; custom 7-minute retention, exact summary/progress, discard/reload | 41.6s |
| OP-CAMPAIGN-TC-021 | Passed; two configured tasks, removal, remaining one-task summary, discard/reload | 35.4s |

All four final runs attached successful draft-discard/reloaded-list evidence.
No portal API writes were attempted. No campaign was created or saved as draft;
no existing record was edited or deactivated. Inspection drafts also returned
through the non-saving wizard flow. The first failed TC-018 attempt's unsaved
context closed after its unhandled draft prompt; that historical attempt is not
counted as a successful UI discard. Its write guard recorded no attempted write.

Typecheck, `npm run test:regression -- --list` (29 tests in 12 files) and
`git diff --check` passed. No combined suite, mutation test, Streamer TC-004/005
or existing Campaign TC-003/007–010 was run. Package scripts, test-data config,
shared mutation guards and `.env` were unchanged. No commit was made.

The later country-removal and minimum-age read-only cases TC-025/026, including
their unsupported alternate-country/language controls, are recorded in
[Campaign targeting regression](campaign-targeting-regression.md).
