# Operator Portal business smoke

Business smoke verifies intentional successful business actions. It is separate from read-only smoke, sanity and E2E. Every implemented selected action carries `@business-smoke @mutation`; none receives `@smoke`. Unimplemented blocked placeholders carry `@blocked` and static FIXME annotations. Implemented cases awaiting a complete passing validation also retain `@blocked`, but may be explicitly targeted for an authorized controlled run. A test may configure an unsaved campaign without qualifying as publication coverage.

## Safety and execution

The auto safety fixture is a no-op for other tests. Business smoke requires the exact dev web/API allowlist, approved operator 100414, verified organization identity and the exact automation brand from `businessSmokeData`. It waits for that selected operator's complete identity response rather than the transient default operator during hydration. Each API write checks the selected brand, including the aria-hidden background during confirmation dialogs. The origin allowlist rejects production. Lifecycle methods accept only records successfully created in that Page Object instance; the request guard also captures newly-created resource IDs and permits lifecycle writes only for those IDs. Missing ownership fails closed.

Commands enforce one worker, zero retries and one repetition. Do not overlap business-smoke runs. Existing second-resolution names remain unchanged; new Reward lifecycle names include a random suffix. Tests check exact names and do not select an arbitrary first record. Unless a new start-to-finish run is explicitly authorized, if creation/publication succeeds and later verification fails, do not rerun the mutation test: inspect the exact retained record and refine assertions/read-only checks. Do not silently clean up data.

## Feature map and retained records

| Action | Case | Implementation / retention |
|---|---|---|
| Brand create, details, reload | OP-BRAND-TC-002 | Reused original steps; adds suite tag and guard. Leaves one active automation Brand |
| Free Spins reward create, reload | OP-REWARD-TC-003 | Reused original steps; leaves one active automation Reward |
| Reward edit and deactivate | OP-REWARD-TC-004 | New independent flow creates its own reward, edits English value from 10 to 15 Free Spins, verifies reload, deactivates and verifies reload. Leaves that reward Deactivated |
| Brand-level whitelist | OP-STREAMER-TC-004 | **FIXME / BLOCKED**, no submission implementation: requires approved non-shared profile, expected UID, absence of prior brand request |
| Operator-level whitelist | OP-STREAMER-TC-005 | **FIXME / BLOCKED**, no submission implementation: requires a different approved profile/UID, absence of organization request, all-brand scope approval |
| Quest publication | OP-CAMPAIGN-TC-005 | Reused Link Account publication with dedicated compatible reward; leaves one scheduled campaign; starts at least 24h ahead and lasts 7 days |
| Campaign deactivation | OP-CAMPAIGN-TC-011 | New independent flow publishes its own Quest as setup, verifies saved details/status/reload, then deactivates only that campaign. Leaves it Deactivated |
| Drop publication and deactivation | OP-CAMPAIGN-TC-012 | **Passed complete lifecycle**: checks runtime eligibility, creates one unique Drop, verifies saved details/Live/reload, deactivates only its owned ID and verifies reload. Leaves it Deactivated and checks streamer eligibility again without publishing |
| Battle publication | OP-CAMPAIGN-TC-013 | **FIXME / BLOCKED**, no submission implementation: needs approved dev Tournament ID, criteria and expected fetched details |
| Campaign edit | No new case | Inspected scheduled Quest menu has only View and Deactivate. Editing another supported lifecycle state requires product source/inspection and an independently owned record; no edit action is invented |

All five business-smoke commands exclude `@blocked`; the Streamers command uses `--pass-with-no-tests` because it has no implemented runnable case yet. Static FIXME annotations prevent execution of the three unimplemented cases even when explicitly targeted. TC-012 passed its full owned lifecycle and no longer carries `@blocked`; the full and Campaigns business-smoke commands now include it. List blocked prerequisites separately with `npx playwright test --project=chromium --grep @blocked --list`.

The three remaining FIXME entries (Streamer TC-004/005 and Campaign TC-013) have empty bodies deliberately: they are visible gaps with prerequisites, not passing tests or claims of implemented automation. Do not remove their blocks until source data is approved and their actual flows are implemented and reviewed.

Shared fixtures are never edited/deactivated. Big.Scythe943 remains the eligible campaign streamer. Grim.Enigma409 has retained pending requests and cannot serve as a fresh request account. The five unsaved Quest-type cases (Link Account, Watch, Follow, Chats, Stickers) and read-only suites keep their existing steps/tags and do not prove publication. No test depends on another business test's run order; lifecycle tests create their own setup record.

## Read-only product inspection

Reward Edit opens `Edit Reward`: name, English value and supply are editable; reward type and backend code are disabled. The exact card menu's accessible Edit name includes an icon label. UI deactivation uses HTTP DELETE but is a soft lifecycle operation: the record remains in Deactivated. The guard permits it only for a captured, newly-created owned resource, not arbitrary DELETEs.

Drop requires exact reward selection, eligible streamer, and a positive per-streamer Drops allocation before Continue. Allocation 1 was inspected. Cooldown defaults to 7 Days, watch threshold supports predefined minutes. Its Configuration has Turkey/18+ and no date inputs. Preview says Schedule Always Active, Campaign Type drop, Drop Mode engagement, allocation 1 / 100. **Despite filling and blurring Auto.Campaign.Drop.Inspect, Preview displays Campaign Name New Loco Drop. No Publish click was made.** This was the original blocking observation; the controlled follow-up below establishes that the custom name does persist and the discrepancy is in display. The controlled run uses the exact approved shared general reward with explicit authorization for allocation 1.

Battle requires Tournament ID (placeholder e.g., HFC864), Tournament Criteria, Campaign Name, optional Recurring Tournament, Fetch Details and streamer selection. No approved tournament fixture exists in the repository. No ID or account was invented and no Fetch/Publish action was attempted.

Brand details now labels the country/age section Target Audience (1); its locator accepts this and the former Age Restrictions by Country (1), preserving the existing country/age assertions.

## Commands

Always review discovery first. The complete suite has **not** been run; it is partial while FIXME prerequisites remain and must not be used as evidence of full requested feature coverage.

```bash
npm run typecheck
npx playwright test --project=chromium --grep @business-smoke --grep-invert @blocked --workers=1 --retries=0 --list
git diff --check

# Run only an individually reviewed feature/action:
npm run test:business-smoke:brands
npm run test:business-smoke:rewards
npm run test:business-smoke:streamers  # No runnable tests; both placeholders are excluded
npm run test:business-smoke:campaigns # Includes publication/lifecycle; do not run as a batch yet

# Full command exists, but do not run until every prerequisite/flow is reviewed:
npm run test:business-smoke
```

Existing `test:smoke`, `test:sanity`, `test:e2e` and targeted scripts are unchanged. Brand/Reward creations were already tagged `@mutation`, so routine sanity continues excluding them. Existing publication zero-retry/one-worker restrictions remain.

## Controlled implementation validation

- Brand guard preflight attempts stopped before any Brand POST reached the server. One dev logo asset upload occurred before a blocked submission; it was not silently deleted.
- The eventual Brand run created **Auto.Brand.20261019.182712**, then failed on the renamed Target Audience section. No creation rerun followed. After the compatible locator change, an independent read-only check verified all details, metadata and reload persistence for that same Brand. Original test result remains failed; read-only follow-up passed.
- OP-REWARD-TC-003 passed setup + test, creating **Auto.Reward.20261019.183012**, with **Reward created successfully** and reload persistence. It remains active.
- OP-REWARD-TC-004 created **Auto.Reward.Lifecycle.20261019.131116.e022e151**, edited it to **15 Free Spins** and verified reload; its original deactivation was blocked by the initial blanket DELETE guard. After restricting lifecycle permission to captured owned IDs, a separate exact-ID/name/bonus-code guarded UI continuation issued one deactivation request (HTTP 200) and verified the same record in Deactivated after reload. No creation rerun occurred. Original automated result remains failed; continuation passed.
- OP-CAMPAIGN-TC-005 passed setup + test. It published **Auto.Campaign.LinkAccount.20261019.132000**, notification **Campaign created successfully**, status **scheduled**, start **2026-10-20T13:21**, end **2026-10-27T13:21**, UTC. View/schedule/reload checks passed. Available actions were View and Deactivate; this record remains scheduled.
- OP-CAMPAIGN-TC-011 passed setup + test. It published **Auto.Campaign.LinkAccount.20261019.132815**, verified saved scheduled details/reload, deactivated that same record and verified **deactivated** status after reload. The lifecycle setup creates a separate campaign intentionally; it does not change the retained TC-005 campaign.

Secrets, environment values, tokens, cookies and session-state contents are not documented here. No .env changes or Retool configuration changes are part of this implementation.

Final static validation passed: `npm run typecheck`, full discovery (**32 tests in 11 files**) and `git diff --check`. Runnable business discovery selects **5 implemented business cases + authentication setup**. Separate blocked discovery lists **4 FIXME placeholders**, excluded from every business-smoke script. No complete business-suite execution was performed. Existing test bodies/call order and existing package-script values were compared against the original revision and preserved; only the three qualifying titles gained `@business-smoke`. The only compatibility adjustment to an existing Page Object locator is the Brand country/age heading fallback described above.

Before full execution, supply both approved fresh streamer accounts/UIDs and the approved Battle tournament fixture, review the Drop validation limitation below, implement/inspect the remaining blocked happy paths, and review all lifecycle scopes. A single run of the full command creates multiple independent setup records, not just one record per feature; consult the retention table. Do not rerun successful mutations merely to turn a post-mutation assertion failure green without explicit authorization for the additional records.

## Pre-commit stabilization

The user explicitly authorized fresh end-to-end runs of Brand TC-002 and Reward TC-004. Earlier manual continuations remain historical evidence and are not counted as automated passes.

Safety review: the Brand country/age fallback is an assertion-only locator under the exact Brand Details dialog and an anchored heading for the two inspected labels. Reward changes require an exact card name created by the current Page Object instance. The network guard additionally authorizes lifecycle writes only for resource IDs captured from HTTP 201 creation responses on the exact approved API origin/operator. POST operations on existing Reward/Campaign resources also require ownership. The exact Deactivate Reward confirmation excludes Cannot Deactivate Reward error dialogs. A missing capture or ownership mismatch blocks the request; an Auto.Reward prefix alone never authorizes editing an existing record.

### Current runnable discovery selections (updated after Drop lifecycle validation)

| Command | Runnable business IDs | Setup |
|---|---|---|
| `test:business-smoke` | OP-BRAND-TC-002; OP-REWARD-TC-003; OP-REWARD-TC-004; OP-CAMPAIGN-TC-005; OP-CAMPAIGN-TC-011; OP-CAMPAIGN-TC-012 | One authentication setup |
| `test:business-smoke:brands` | OP-BRAND-TC-002 | One authentication setup |
| `test:business-smoke:rewards` | OP-REWARD-TC-003; OP-REWARD-TC-004 | One authentication setup |
| `test:business-smoke:campaigns` | OP-CAMPAIGN-TC-005; OP-CAMPAIGN-TC-011; OP-CAMPAIGN-TC-012 | One authentication setup |
| `test:business-smoke:streamers` | None; exits successfully with no tests, not passing submission coverage | None |

Discovery uses `--list`; no batch was executed. All five scripts exclude `@blocked`. Three unimplemented placeholders remain blocked with static FIXME: OP-STREAMER-TC-004/005 and OP-CAMPAIGN-TC-013. TC-012 is included only after the complete passing lifecycle described below.

Brand stabilization command:

```bash
npx playwright test tests/features/brands/brand-create.spec.ts --project=chromium --grep OP-BRAND-TC-002 --workers=1 --retries=0 --trace=on
```

Result: **2 passed (48.7s)**, setup plus Brand TC-002. New **Auto.Brand.20261019.191355** remains active. Its own automated run verified saved fields, logo, theme color, Turkey/18+, language, Created At and reload persistence; no manual continuation was used.

Reward stabilization command:

```bash
npx playwright test tests/features/rewards/reward-business-smoke.spec.ts --project=chromium --grep OP-REWARD-TC-004 --workers=1 --retries=0 --trace=on
```

Result: **2 passed (48.5s)**, setup plus Reward TC-004. New **Auto.Reward.Lifecycle.20261019.134619.b278d840** was created, edited to **15 Free Spins**, verified after reload, deactivated and verified after another reload in the same automated test. It remains Deactivated. No manual continuation or rerun was needed in this stabilization pass.

Typecheck, diff check and per-command discovery passed. No full business-smoke suite, blocked flow, Campaign mutation, retained shared-fixture mutation or .env modification ran in this pass. The four blocked prerequisites remain unchanged.

## Controlled Drop publication follow-up

Product expectation is confirmed: Drop campaigns must persist the custom Campaign Name entered in Mechanics. Read-only inspection established that Mechanics retains the exact name through Back/Continue navigation. The deployed Live Preview is passed an empty name for Drop, and Preview's summary hardcodes `New Loco Drop`. This is a known display discrepancy, not an accepted expected campaign name.

OP-CAMPAIGN-TC-012 now implements a controlled publication using the approved brand, exact general reward and Big.Scythe943, engagement threshold 20 minutes, cooldown 7 Days, allocation 1, Turkey/18+ and Always Active scheduling. Before publication it returns to Mechanics and verifies the retained unique name and selections. It records the discrepant Preview display without asserting that display is correct. Existing dev/operator/organization/brand guards remain, plus a per-test guard allowing at most one campaign creation request.

At this initial publication-only stage, the test remained `@business-smoke @blocked @mutation` pending its first complete passing run (superseded by the lifecycle validation below). Its static FIXME is removed so an explicitly targeted controlled run can execute; all routine business-smoke scripts continue excluding it. If publication succeeds and later verification fails, inspect only the created immutable ID; do not republish, rename, deactivate or delete it. The test must fail if the persisted name differs from Mechanics. No read-only suite selects this case.

### Actual controlled Drop result

- First validation attempt stopped on lowercase DOM values `drop` / `engagement` (CSS visually capitalizes them). Trace inspection confirmed **zero campaign POSTs**. Assertions were corrected before the controlled publication attempt.
- The publication run created exactly **one** campaign: **Auto.Campaign.Drop.20261019.154414.447801a2**, ID **0LD1VuigJMAoPn4ZqQOjfRNau5ewNmVp**. Exactly one campaign-creation POST returned HTTP 201. Notification: **Campaign created successfully**. Persisted type: **Loco Drops**; status: **Live** (`live` in API).
- The exact custom Mechanics name appeared in the resulting listing. Preview still displayed **New Loco Drop**; the test records this discrepancy and never treats it as the correct campaign name.
- The original automated test failed after creation because its status assertion expected `active` rather than the observed `live`. The assertion was corrected. **TC-012 was not rerun after publication**, and this run is not reported as an end-to-end pass.
- Independent read-only follow-ups verified exact saved name/ID/brand, reward **Auto.Reward.20261018.151318 (10 Free Spins)**, streamer **Big.Scythe943**, allocation **1**, engagement threshold **20 minutes**, cooldown **168 Hours (7 Days)** and **Turkey 18+**, before and after reload. The refined `expectSavedDrop` assertions passed in both read-only checks; all writing API methods were blocked and no write was attempted.
- The saved Drop details modal has no Schedule section or start/end controls. The persisted detail response omits start/end dates and records timezone **UTC**, consistent with **Always Active** scheduling and Live status. Schedule checks therefore use the saved detail GET response as well as the pre-publication Preview, without inventing a dated schedule or treating missing list-projection fields as evidence.
- The record remains **Live**. No rename, deactivation, deletion, second publication, reward mutation or streamer mutation was performed. A successful manual/read-only continuation does not turn the original automated run green. `@blocked` remains until a separately authorized complete end-to-end run passes; do not create a second record merely to make this result green.

Latest static checks: typecheck, targeted TC-012 discovery, routine business-smoke discovery and diff check passed. Routine discovery still excludes TC-012. The full business-smoke suite was not run.

### Additional authorized end-to-end attempt: streamer eligibility blocked

The user explicitly authorized one additional unique Drop publication to validate the corrected Live assertion. TC-012 was run alone with one worker, zero retries and one repetition. Guard review confirmed the exact approved dev web/API origins, operator/organization/brand checks, exact general reward/streamer, unique timestamp/random name, owned-resource lifecycle restriction and single-creation-request guard were retained.

Result: **authentication setup passed; TC-012 failed before publication** (47.8s overall). Temporary draft name: **Auto.Campaign.Drop.20261019.155243.3e0133de**. The first Mechanics → Configuration transition did not complete: the eligibility-check response was HTTP 200 with `eligible: false`, and the portal displayed **This streamer cannot be added as they are a part of another campaign**. The test timed out after 10 seconds waiting for **Targeting & Schedule**.

Trace inspection confirmed **zero campaign-creation POSTs**. No additional campaign was created, no Publish click occurred, and no rerun or bypass was attempted. The prior Live Drop was not reused, edited or deactivated. This is an eligibility prerequisite failure, not another status-assertion failure. TC-012 remains `@blocked` and excluded from business-smoke script discovery. A future repeatable run needs an approved eligible streamer or a separately approved product-supported resolution of the existing campaign association; never silently deactivate retained records to free the streamer.

### Completed repeatable owned Drop lifecycle

Before this run, a separate explicitly authorized portal operation deactivated the earlier Drop **0LD1VuigJMAoPn4ZqQOjfRNau5ewNmVp** and confirmed **Big.Scythe943 eligible: true**. That was a prerequisite resolution, not a passing TC-012 run. The lifecycle test never reuses or changes that earlier record.

TC-012 now verifies runtime eligibility responses rather than assuming the shared streamer remains eligible. It selects the exact approved reward/streamer, verifies the custom name and selections survive Back navigation, records the known incorrect Preview name without asserting it is correct, and publishes once. Saved UI/API checks verify the custom name, immutable ID, reward/value, allocation 1, streamer, targeting, Always Active schedule and Live status, including reload. A Page Object ownership map binds the newly-created ID to its generated name; deactivation checks that pair plus exact row ID/type/Live status. The existing network guard independently permits lifecycle writes only for IDs captured from this test's successful creation response.

The supported Drop confirmation is **Are you sure you want to deactivate this Loco Drops?**. The test confirms it once, checks the exact record in Deactivated, reloads and verifies again. It then configures another **unsaved eligibility-check draft**, checks the eligibility response, discards it, and verifies unchanged listing counts and temporary-name absence. There is only one campaign POST. No reward/streamer record or earlier campaign is edited, deactivated or removed.

Controlled command:

```bash
npx playwright test tests/features/campaigns/campaign-business-smoke.spec.ts --project=chromium --grep OP-CAMPAIGN-TC-012 --workers=1 --retries=0 --repeat-each=1
```

**Result: 2 passed (1.2m), authentication setup plus TC-012 (59.4s).** This was one complete automated create → verify → reload → deactivate → reload run, not manual continuation.

- New record: **Auto.Campaign.Drop.20261019.163339.84175f9a**
- ID: **GbXhcT3xQcw1p5SPXlwTBUHQwyE2vUjc**
- Creation: HTTP 201, **Campaign created successfully**, initially **Live**.
- Final persisted state: **Deactivated**; only that newly captured ID was deactivated.
- Publication count: **1**. Runtime eligibility for **Big.Scythe943** was **true** before publication and **true** again after deactivation.
- `@blocked` was removed only after this complete pass. Tags remain `@business-smoke @mutation @campaigns`; no read-only smoke/sanity tag was added.
- Failure diagnostics retain the created ID, last observed status and submission count. A failed post-publication assertion must never trigger another publication or unverified cleanup. If it fails while Live, obtain explicit authorization before resolving that retained record; the next run must fail the eligibility precondition rather than bypass it.

Latest discovery selects **6 implemented business cases plus authentication setup**; Campaigns business discovery includes **TC-005, TC-011 and TC-012**. The three unimplemented Streamer/Battle placeholders remain excluded. Typecheck and diff check passed after removing the block. No full business-smoke suite was run. Eligibility and supply remain runtime dependencies; do not overlap mutation runs or assume the streamer is permanently free.
