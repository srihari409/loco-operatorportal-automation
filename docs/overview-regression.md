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
Quick Actions, and the Active Streamers heading/View All button. The smoke
case checks these actions for visibility without clicking them.

The metrics `@regression @overview @readonly` case compares visible values with a successful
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

## 7 November validation

Cases are executed individually, each with authentication setup:

```bash
npx playwright test tests/features/overview/overview.spec.ts --project=chromium --grep @smoke --workers=1 --retries=0 --repeat-each=1
npx playwright test tests/features/overview/overview.spec.ts --project=chromium --grep 'matches analytics' --workers=1 --retries=0 --repeat-each=1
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

## 8 November navigation coverage

Added one `@regression @overview @readonly` navigation case. Starting on
Overview with approved Brand 100414, it clicks each action, checks the exact
destination URL and loaded page/form, verifies the approved Brand banner,
then returns through the Overview navigation link and verifies the Brand
again before the next action.

| Action | Destination | Loaded-page assertion |
|---|---|---|
| New Campaign | `/dashboard/campaigns/new/` | Create Campaign, Choose Campaign Type, Live Preview |
| Add Reward | `/dashboard/rewards/` | Rewards listing with Add Reward and Active/Deactivated filters |
| Manage Streamers | `/dashboard/streamers/` | Streamers listing with search, sort and status controls |
| Brand Settings | `/dashboard/brands/` | Brands listing with Add Brand and Active/Deactivated filters |
| Active Streamers → View All | `/dashboard/streamers/` | Streamers listing and approved Managing streamers banner |

Add Reward and Brand Settings open listing pages; they do not directly open
creation or editing forms. The New Campaign form is inspected without
selecting a type, entering data or submitting. All five actions return to
Overview. The existing API write guard remains active throughout navigation
and teardown. Teardown now first returns to Overview so original-Brand
restoration can also work if a navigation assertion fails on another page.

```bash
npx playwright test tests/features/overview/overview.spec.ts --project=chromium --grep 'navigates Quick Actions' --workers=1 --retries=0 --repeat-each=1
npx playwright test tests/features/overview/overview.spec.ts --project=chromium --workers=1 --retries=0 --repeat-each=1
npm run typecheck
npx playwright test tests/features/overview/overview.spec.ts --project=chromium --workers=1 --retries=0 --repeat-each=1 --list
npm run test:regression -- tests/features/overview --list
git diff --check
```

On 8 November, the new case passed alone: **2/2 including authentication
setup**, in 32.3 seconds. All five exact destinations above were confirmed,
with Brand 100414 retained at each destination and after each return to
Overview. The combined Overview selection then passed **4/4 including setup**
in 1.3 minutes: smoke, metrics/persistence regression and navigation regression.
Both runs used one worker, zero retries and one repetition. Every case restored
original Brand 100428; no portal API writes were attempted and no forms were
submitted. Destination evidence is attached as `overview-navigation-destinations`.

Final typecheck and `git diff --check` passed. Focused discovery lists **4 tests
in 2 files** (setup plus all three Overview cases). Overview-scoped routine
regression discovery lists **3 tests in 2 files** (setup plus the two regression
cases). No unrelated browser tests were executed and no changes were committed.

## Remaining gaps

- Form submission, creation/editing and permission-dependent navigation for
  other roles remain outside this read-only navigation case.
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
