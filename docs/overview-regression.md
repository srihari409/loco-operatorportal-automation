# Read-only Overview coverage

Implemented on 7 November 2026 from the inspected dev Overview UI and its
normal analytics GET responses. Coverage lives in `OverviewPage` and
`tests/features/overview/overview.spec.ts`; shared fixtures and package scripts
are unchanged.

## Scope and fixtures

- Approved organization: `SSRJ2Q7SEBC2`.
- Approved populated Brand: `100414` / `Auto.Brand.20261012.230024`.
- Designated empty Brand: `100428` / `Auto.Brand.20261031.114942`.
- Both exact IDs/names must exist in the normal Brand listing. Identity must
  report the approved organization and the UI must be on the approved dev origin.

`@smoke @overview @readonly` verifies the approved Brand, Overview heading,
three metric cards, the date combobox and its 30/60/90-day options, all four
Quick Actions, and the Active Streamers heading/View All button. Quick Actions
and View All are never clicked.

`@regression @overview @readonly` compares the visible values with a successful
matching GET to
`/api/v1/operator/{brandId}/analytics/?metrics=campaigns,rewards,streamers&date_range={range}`:

| UI value | Response field |
|---|---|
| Total Rewards Created | `reward_metrics.total_rewards` |
| Total Reward Supply | `reward_metrics.reward_supply` |
| Free Spins | `reward_metrics.free_spins_count` |
| Virtual Currency | `reward_metrics.virtual_currency_count` |
| Vouchers | `reward_metrics.vouchers_count` |
| Bonus Cash | `reward_metrics.bonus_cash_count` |
| Online / Offline | `streamer_metrics.online_streamers` / `offline_streamers` |
| Total Streamers | Sum of online and offline response counts |

The type breakdown contains reward counts, not allocated supply amounts.
No populated-Brand metric value is fixed in the tests. Required numeric fields
must exist and be nonnegative integers; missing fields cannot pass as fallback
zeros. No undisplayed campaign totals or last-updated timestamp are asserted.

The regression requires real GETs for `30d`, `60d` and `90d` under Brand 100414.
It reloads before selecting 60d again to avoid relying on an in-memory cached
response. Switching to Brand 100428 must preserve 60d and request that Brand's
analytics. Every displayed metric is compared to the response, which must
actually contain zeros for this designated empty fixture. The UI must show
`No active streamers`. Reload must retain Brand 100428, reset the date to 30d,
and return matching zero metrics again. Fixture drift fails the test rather
than modifying data to recreate the expected state.

## Read-only guard and restoration

The spec blocks and records every non-GET/HEAD/OPTIONS request matching
`**/api/**` and fails if any portal API write is attempted. Service workers are
blocked. Authentication setup is a separate prerequisite and performs login;
the Overview cases do not create, edit or delete portal records.

Before changing context, the fixture resolves the original selected Brand
against the listing response. Its `finally` block selects that Brand again,
reloads, and verifies the restored banner and a 30d analytics GET using the
original ID. Restoration runs on assertion failures as well as passes, and
attaches `restored-overview-brand` evidence. This restores Brand context and
leaves the date at its default; it does not preserve a pre-test nondefault date.

Locators use roles, exact headings and visible labels. Metric cards have no
accessible container label, so the Page Object scopes from the exact level-3
heading through its three parent containers. Quick-action accessible names
include the tooltip image's `tooltip` label. Generated Radix IDs and metric
positions are not used.

## Validation

Cases are executed individually, each with authentication setup:

```bash
npx playwright test tests/features/overview/overview.spec.ts --project=chromium --grep @smoke --workers=1 --retries=0 --repeat-each=1
npx playwright test tests/features/overview/overview.spec.ts --project=chromium --grep @regression --workers=1 --retries=0 --repeat-each=1
npm run typecheck
npx playwright test tests/features/overview/overview.spec.ts --project=chromium --workers=1 --retries=0 --repeat-each=1 --list
git diff --check
```

The initial smoke execution passed setup but failed on an implementation
locator that scoped Online/Offline to the card header. Its teardown restored
Brand 100428 and the write guard reported no portal API writes. After correcting
the scope to the full card, the isolated smoke run passed **2/2 including setup**
in 22.9 seconds, with one worker, zero retries and one repetition.

The isolated regression run passed **2/2 including setup** in 37.3 seconds,
with one worker, zero retries and one repetition. All visible metrics matched
their Brand/range GET responses. Brand 100414 returned 8 rewards, supply 750,
8 Free Spins rewards, 0 other reward types, 0 online and 1 offline streamer
for all three ranges; these are observed results, not fixed expectations.
Brand 100428 returned and displayed zeros at 60d and again at 30d after reload.
The 60d selection survived switching Brands; reload retained Brand 100428 and
reset the date to 30d. Both passing cases restored original Brand 100428 after
reload and reported no attempted portal API writes.

Typecheck and whitespace checks passed. Focused discovery lists **3 tests in
2 files**: authentication setup, one Overview smoke case and one Overview
regression case. Routine regression discovery scoped to Overview lists setup
and the regression case (**2 tests in 2 files**). The two cases also passed together with setup: **3/3 in 52.7 seconds**, one worker and zero retries. No unrelated browser tests were run.

## Gaps

- Quick Action navigation and View All behavior are intentionally untested.
- Neither inspected Brand currently supplies a live-streamer fixture, so
  populated Active Streamers cards, viewer counts and the four-card limit are
  not covered. The empty Brand's displayed empty state is covered.
- Transient loading, provisional metric zeros, failed API responses, and the
  no-Brands welcome state are not automated by these cases.
- There are no charts or custom date inputs in the inspected Overview UI.
- Range checks prove the requested parameters and response/UI agreement;
  existing data need not produce different counts across the three ranges.
- Persistence is checked within the test browser context after reload, not
  across logouts or separate devices. Broader suites are not run here.
