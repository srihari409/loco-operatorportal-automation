# Operator Portal business smoke

Business smoke verifies intentional successful business actions. It is separate from read-only smoke, sanity and E2E. Every implemented selected action carries `@business-smoke @mutation`; none receives `@smoke`. Unimplemented blocked placeholders carry `@blocked` and static FIXME annotations. Implemented cases awaiting a complete passing validation also retain `@blocked`, but may be explicitly targeted for an authorized controlled run. A test may configure an unsaved campaign without qualifying as publication coverage.

## Streamer milestone: current retained state

TC-004 and TC-005 **passed individually**, each with authentication setup, one worker and zero retries. These results do **not** establish a passing full business-smoke suite. The full command has never been executed or passed.

| Test | Account / UID | Current request ID | Scope | Last verified status |
|---|---|---|---|---|
| OP-STREAMER-TC-004 | Supreme.Gunner703 / I7HUOA164L | 39b4f440-0c00-4c24-bf5a-885b60acaed0 | Brand Auto.Brand.20261012.230024 / 100414 | Whitelisting Pending |
| OP-STREAMER-TC-005 | Brazen.Hellcat409 / 5X5MWG811F | 381d1c74-9aaf-430c-ad72-15fa8baf345d | Organization SSRJ2Q7SEBC2, across its brands | Whitelisting Pending |

**Neither creation test is immediately repeatable.** Before another TC-004 creation run, an explicitly approved person must manually reset only Supreme's Brand association. Before another TC-005 creation run, an explicitly approved person must manually reset Brazen's organization-wide request/associations across the affected brands. Verify the exact account, request and scope; never delete either Loco user account or another streamer's records. For organization reset, use the supported scope-aware portal flow with its affected-brand selection; if the UI blocks it or the scope is unclear, stop for approved product/admin resolution. No automated cleanup/reset is implemented or authorized.

After each approved manual reset, repeat read-only UID, absence and scope checks before any separately authorized creation run. Existing requests must cause preflight failure, not be bypassed or treated as permission to resubmit. The historical attempts below preserve their original results; the older Supreme request 923e74ac-9fc2-4cc3-bf08-a0958a829d80 was manually removed by the user before the final passing run and is not the current retained Brand association.

## Safety and execution

The auto safety fixture is a no-op for other tests. Business smoke requires the exact dev web/API allowlist, approved operator 100414, verified organization identity and the exact automation brand from `businessSmokeData`. It waits for that selected operator's complete identity response rather than the transient default operator during hydration. Each API write checks the selected brand, including the aria-hidden background during confirmation dialogs. The origin allowlist rejects production. Lifecycle methods accept only records successfully created in that Page Object instance; the request guard also captures newly-created resource IDs and permits lifecycle writes only for those IDs. Missing ownership fails closed.

Commands enforce one worker, zero retries and one repetition. Do not overlap business-smoke runs. Existing second-resolution names remain unchanged; new Reward lifecycle names include a random suffix. Tests check exact names and do not select an arbitrary first record. Unless a new start-to-finish run is explicitly authorized, if creation/publication succeeds and later verification fails, do not rerun the mutation test: inspect the exact retained record and refine assertions/read-only checks. Do not silently clean up data.

## Feature map and retained records

| Action | Case | Implementation / retention |
|---|---|---|
| Brand create, details, reload | OP-BRAND-TC-002 | Reused original steps; adds suite tag and guard. Leaves one active automation Brand |
| Free Spins reward create, reload | OP-REWARD-TC-003 | Reused original steps; leaves one active automation Reward |
| Reward edit and deactivate | OP-REWARD-TC-004 | New independent flow creates its own reward, edits English value from 10 to 15 Free Spins, verifies reload, deactivates and verifies reload. Leaves that reward Deactivated |
| Brand-level whitelist | OP-STREAMER-TC-004 | **Passed** after user-approved manual reset. Creates one request for Supreme.Gunner703 / I7HUOA164L under brand/operator 100414, verifies pending/Brand scope after reload and retains it. Brazen.Hellcat409 state unchanged; no automatic reset |
| Operator-level whitelist | OP-STREAMER-TC-005 | **Passed** with Brazen.Hellcat409 / 5X5MWG811F. Creates one organization-wide consent request, verifies pending/org scope after reload, and retains it. No automatic reset; Supreme.Gunner703 state unchanged |
| Quest publication | OP-CAMPAIGN-TC-005 | Reused Link Account publication with dedicated compatible reward; leaves one scheduled campaign; starts at least 24h ahead and lasts 7 days |
| Campaign deactivation | OP-CAMPAIGN-TC-011 | New independent flow publishes its own Quest as setup, verifies saved details/status/reload, then deactivates only that campaign. Leaves it Deactivated |
| Drop publication and deactivation | OP-CAMPAIGN-TC-012 | **Passed complete lifecycle**: checks runtime eligibility, creates one unique Drop, verifies saved details/Live/reload, deactivates only its owned ID and verifies reload. Leaves it Deactivated and checks streamer eligibility again without publishing |
| Battle publication | OP-CAMPAIGN-TC-013 | **FIXME / BLOCKED**, no submission implementation: needs approved dev Tournament ID, criteria and expected fetched details |
| Campaign edit | No new case | Inspected scheduled Quest menu has only View and Deactivate. Editing another supported lifecycle state requires product source/inspection and an independently owned record; no edit action is invented |

All five business-smoke commands exclude `@blocked`; the Streamers command now selects TC-004 and TC-005. Its existing `--pass-with-no-tests` option is unchanged. Static FIXME prevents only the unimplemented Battle TC-013 from executing even when explicitly targeted. TC-004 and TC-005 were unblocked only after complete passing automated runs; their retained requests must be resolved manually with explicit approval before reuse. TC-012 passed its full owned lifecycle and no longer carries `@blocked`; the full and Campaigns business-smoke commands now include it. List blocked prerequisites separately with `npx playwright test --project=chromium --grep @blocked --list`.

Only Campaign TC-013 remains an unimplemented blocked/static FIXME case. Both Streamer business cases now have complete passing runs; previous failed attempts remain documented as failures.

Shared fixtures are never edited/deactivated. Big.Scythe943 remains the eligible campaign streamer. Grim.Enigma409 has retained pending requests and cannot serve as a fresh request account. The five unsaved Quest-type cases (Link Account, Watch, Follow, Chats, Stickers) and read-only suites keep their existing steps/tags and do not prove publication. No test depends on another business test's run order; lifecycle tests create their own setup record.

## Read-only product inspection

Reward Edit opens `Edit Reward`: name, English value and supply are editable; reward type and backend code are disabled. The exact card menu's accessible Edit name includes an icon label. UI deactivation uses HTTP DELETE but is a soft lifecycle operation: the record remains in Deactivated. The guard permits it only for a captured, newly-created owned resource, not arbitrary DELETEs.

Drop requires exact reward selection, eligible streamer, and a positive per-streamer Drops allocation before Continue. Allocation 1 was inspected. Cooldown defaults to 7 Days, watch threshold supports predefined minutes. Its Configuration has Turkey/18+ and no date inputs. Preview says Schedule Always Active, Campaign Type drop, Drop Mode engagement, allocation 1 / 100. **Despite filling and blurring Auto.Campaign.Drop.Inspect, Preview displays Campaign Name New Loco Drop. No Publish click was made.** This was the original blocking observation; the controlled follow-up below establishes that the custom name does persist and the discrepancy is in display. The controlled run uses the exact approved shared general reward with explicit authorization for allocation 1.

Battle requires Tournament ID (placeholder e.g., HFC864), Tournament Criteria, Campaign Name, optional Recurring Tournament, Fetch Details and streamer selection. No approved tournament fixture exists in the repository. No ID or account was invented and no Fetch/Publish action was attempted.

Brand details now labels the country/age section Target Audience (1); its locator accepts this and the former Age Restrictions by Country (1), preserving the existing country/age assertions.

## Commands

Always review discovery first. The complete suite has **not** been run; it is partial while FIXME prerequisites remain and must not be used as evidence of full requested feature coverage. Execution commands below are references, not authorization: both Streamer creation tests currently require approved manual association resets and fresh read-only preflight. The Streamers feature command and the full command must not be run in the current pending state. Discovery with `--list` is safe and does not execute tests.

```bash
npm run typecheck
npx playwright test --project=chromium --grep @business-smoke --grep-invert @blocked --workers=1 --retries=0 --list
git diff --check

# Run only an individually reviewed feature/action:
npm run test:business-smoke:brands
npm run test:business-smoke:rewards
npm run test:business-smoke:streamers # Creates requests; approved manual resets required first
npm run test:business-smoke:campaigns # Includes publication/lifecycle; do not run as a batch yet

# Reference only: full suite has NOT passed; approved resets/prerequisite review required:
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

### Current runnable discovery selections (updated after both Streamer validations)

| Command | Runnable business IDs | Setup |
|---|---|---|
| `test:business-smoke` | OP-BRAND-TC-002; OP-REWARD-TC-003; OP-REWARD-TC-004; OP-CAMPAIGN-TC-005; OP-CAMPAIGN-TC-011; OP-CAMPAIGN-TC-012; OP-STREAMER-TC-004; OP-STREAMER-TC-005 | One authentication setup |
| `test:business-smoke:brands` | OP-BRAND-TC-002 | One authentication setup |
| `test:business-smoke:rewards` | OP-REWARD-TC-003; OP-REWARD-TC-004 | One authentication setup |
| `test:business-smoke:campaigns` | OP-CAMPAIGN-TC-005; OP-CAMPAIGN-TC-011; OP-CAMPAIGN-TC-012 | One authentication setup |
| `test:business-smoke:streamers` | OP-STREAMER-TC-004; OP-STREAMER-TC-005 | One authentication setup |

Discovery uses `--list`; no batch was executed. All five scripts exclude `@blocked`. Battle TC-013 remains statically FIXME. TC-012 and Streamer TC-004/005 are included only after their complete passing runs described below.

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

## Controlled Streamer request preparation and preflight

Only two accounts are approved; neither is a disposable account. Fixtures are centralized in `businessSmokeData.streamerRequests`. Do not invent replacements, delete the Loco accounts, automatically withdraw requests, or remove whitelist associations as cleanup.

| Case / UI scope | Exact account | Resolved UID | Intended API scope |
|---|---|---|---|
| TC-004 / Brand level | Supreme.Gunner703 | I7HUOA164L | Operator/brand 100414, Auto.Brand.20261012.230024; create at `/api/v1/operator/100414/streamers/` with only the exact `streamer_id`; persisted whitelist level `operator` |
| TC-005 / Operator level | Brazen.Hellcat409 | 5X5MWG811F | Organization-wide across its brands; `/api/v1/operator-org/streamers/` with exact UID and `scope: org`; persisted whitelist level `org` |

Read-only preflight resolved both exact profiles through Validate User, showed **User found!**, and enabled the intended whitelist level without conflict. No request was submitted during preflight. Neither UID/username existed in any of the **nine active visible brands**; every API listing was pagination-exhausted. The Brands Deactivated section showed **No deactivated brands**. These are the accessible organization contexts, not an assertion about hidden/inaccessible tenants. Existing shared accounts were untouched.

The test bodies use exact resolved identity, selected Brand/Operator radio state, a fresh exhaustive target listing before submission, and one final click. The existing dev/operator/organization/brand guard is preserved. Streamer-specific guards additionally permit only one exact-account POST to the selected scope; they reject DELETE, PATCH, PUT, other UIDs, different scopes, and repeated submissions. The organization endpoint exception applies only to TC-005, its approved UID and `scope: org`, under the verified dev context. No ownership permission for removing streamer records is added.

Current frontend success messages differ by scope:

- Brand level: **Request has been sent to the streamer**.
- Operator level: **Whitelist request sent — pending streamer approval**.

### Initial TC-004 execution before any submission

Requested command ran **once**, with one worker, zero retries, one repetition and only TC-004 plus setup. **Setup passed; TC-004 failed before submission** (43.6s overall, test 31.6s). After the modal opened and validated Supreme.Gunner703, a standard visible-banner locator could not find the aria-hidden background header. It failed before the final Whitelist Streamer click. Trace inspection confirmed **zero streamer mutation requests**. No association/request ID was created or exposed.

The pre-submit banner assertion was corrected to use the exact banner/button with `includeHidden: true`, matching the already-established mutation guard. **TC-004 was not rerun**, honoring the one-execution limit. Typecheck/discovery/diff checks pass; no automated happy-path pass is claimed. TC-004 remains `@blocked`. TC-005 remains `@blocked` with static FIXME, and was not executed.

Independent read-only reload checks confirmed **both Supreme.Gunner703 and Brazen.Hellcat409 remain absent** in the approved brand with no request/whitelist record; no write was attempted. Thus neither account was consumed by this attempt. Pending-row persistence assertions are implemented but not reached in this run. A future authorized TC-004 run must first repeat the existing-request check, not rely on this historical absence.

### Manual reset procedure — never performed automatically

**No reset was needed for the initial pre-submit attempt. The later validation below created a retained pending request, so reuse now requires a separately approved manual removal of only that Brand association:**

1. Select **Auto.Brand.20261012.230024**, open Streamers, search **Supreme.Gunner703**, verify UID **I7HUOA164L** and scope operator/brand **100414**.
2. Use that exact row's trash action. The inspected supported dialog is **Are you sure you want to delete this streamer?**, with description **Once you delete, this streamer will no longer be whitelisted for this brand.** The **Delete** confirmation removes the Brand whitelist/request association, not the Loco user account. Its scoped resource is `/api/v1/operator/100414/streamers/I7HUOA164L/`.
3. Only an explicitly approved person should confirm that association removal. Do not use organization-wide removal, delete either Loco account, or touch Brazen.Hellcat409/shared accounts. If the UI blocks removal, stop and obtain a supported resolution.
4. Reload, verify the exact association is absent, revalidate the same username/UID, and repeat read-only conflict checks before an independently authorized test run.

No reset action was clicked or performed during this work. The full business-smoke suite was not run. TC-005 must remain unexecuted until the user reviews TC-004 and explicitly authorizes the organization-wide request.

### Corrected TC-004 validation: one retained Brand request

A separately authorized read-only preflight again resolved **Supreme.Gunner703 / I7HUOA164L**, confirmed absence in **Auto.Brand.20261012.230024**, verified Brand radio selection and passed the corrected `includeHidden` banner assertion with the dialog open. Existing guards restricted the upcoming POST to this exact UID and operator/brand **100414**.

TC-004 then ran **once**, one worker / zero retries / one repetition, with no TC-005 or full-suite execution. **Setup passed; TC-004 failed after successful submission** (40.8s overall, test 31.3s). Trace confirms exactly **one** Brand whitelist POST, HTTP **200**. Notification: **Request has been sent to the streamer**. Created request ID: **923e74ac-9fc2-4cc3-bf08-a0958a829d80**. No separate association ID was exposed; the Brand association is identified by operator **100414** and streamer UID **I7HUOA164L**.

The post-submit failure was `response.json: Protocol error (Network.getResponseBody): No resource with given identifier found`. The listener could capture a previous in-flight SWR listing response, then navigation canceled its body before it was read. `loadWhitelistRecords` now tracks requests initiated after the reader starts, consumes matching response JSON inside the wait predicate, ignores interrupted hydration responses, and unregisters its listener. It keeps the exhaustive-listing check and all existing scope/identity assertions; it does not retry submission or use a fixed wait.

Independent read-only checks against the **same retained request** passed before and after reload with all write methods blocked:

- Exact row **Supreme.Gunner703**, UID **I7HUOA164L**.
- **Whitelisting Pending** / API `whitelisting_pending`, scope `operator` (UI Brand level).
- Live Viewers **0**; Active Features **No features active**.
- **Brazen.Hellcat409 / 5X5MWG811F** remains absent from the approved brand; no request for it was submitted.

The corrected reader passed these read-only checks and typecheck/diff checks. **TC-004 was not rerun and remains `@blocked`**, because the complete automated run did not pass. TC-005 remains statically FIXME and unexecuted pending review. No request or account was deleted. This account is now consumed by the pending request; do not rerun TC-004 without a separately approved manual reset of this exact Brand association, followed by fresh preflight. The reset procedure above was not performed.

### Authorized Operator-level TC-005 validation — 20 October 2026

The user explicitly authorized the organization-wide run after reviewing the retained TC-004 request. Read-only preflight again resolved **Brazen.Hellcat409 / 5X5MWG811F**, found no matching request or whitelist in any of the nine available active brand contexts, verified organization **SSRJ2Q7SEBC2**, and confirmed the portal choice **Operator level — Whitelist across all brands** with Brand level unchecked and submission enabled. No preflight request was submitted.

Review confirmed the corrected listing reader tracks requests started by its navigation and consumes response bodies inside its wait predicate. Both guard layers restrict TC-005 to one POST at `/api/v1/operator-org/streamers/`, exact UID **5X5MWG811F**, and `scope: org`, under the verified dev/org/approved-brand context. Removal writes, different UIDs/scopes and repeated submissions are blocked. A read-only snapshot comparison now checks that Supreme.Gunner703's existing Brand association retains its identity, status and scope; it does not submit or modify that account.

Controlled command:

```bash
npx playwright test tests/features/streamers/streamer-business-smoke.spec.ts --project=chromium --grep OP-STREAMER-TC-005 --workers=1 --retries=0 --repeat-each=1 --trace=on
```

**Result: 2 passed (56.3s), setup plus TC-005 (45.2s).** One automated run, one request; no continuation or resubmission was needed.

- Account/UID: **Brazen.Hellcat409 / 5X5MWG811F**.
- Created request ID: **381d1c74-9aaf-430c-ad72-15fa8baf345d**; HTTP **200**.
- API confirms organization ID **SSRJ2Q7SEBC2**, `scope_type: org`, `consent_status: whitelisting_pending`.
- Exact notification: **Whitelist request sent — pending streamer approval**.
- Exact row and API identity/scope verified before and after reload in the approved brand: **Whitelisting Pending**, **0** viewers, **No features active**, `whitelist_level: org`.
- Trace inspection confirms exactly **one** organization whitelist POST. The nine-brand inventory was a preflight absence check; the automated post-submit persistence assertions ran in the approved brand and verified the organization-scope API field.
- **Supreme.Gunner703 / I7HUOA164L** and its existing Brand-level request **923e74ac-9fc2-4cc3-bf08-a0958a829d80** were not changed. TC-004 was not executed and remains `@blocked`.
- TC-005's static FIXME was removed for this explicitly authorized run; `@blocked` was removed only after the complete automated pass. Tags remain `@business-smoke @mutation @streamers`.

The new organization-wide request is retained pending consent. Neither account nor any request/association was deleted or reset. A repeat run must fail the existing-request precondition rather than resubmit; repeatability requires an explicit approved resolution/reset, never automatic removal. Feature discovery now selects TC-005 plus setup, excludes TC-004, and the full business-smoke selection has seven business cases plus setup. Only discovery/static checks were run afterward; no full business-smoke suite or second mutation test ran. Typecheck and diff check passed.

### Completed Brand-level TC-004 validation after manual reset — 20 October 2026

The user manually removed Supreme.Gunner703's earlier pending Brand association before this step. Automation performed **no removal/reset**. Read-only preflight confirmed **Supreme.Gunner703 / I7HUOA164L** was absent under **Auto.Brand.20261012.230024 / operator 100414**. The same preflight resolved the exact UID through Validate User and confirmed the default Brand radio and enabled submit. **Brazen.Hellcat409 / 5X5MWG811F** still had its retained organization-scope pending association.

The old TC-004 postcondition expected the other account to be absent; that was obsolete after TC-005's successful request. It was replaced before execution with a read-only snapshot comparison of the other account's UID, status and whitelist level, for both scope variants. No account/request mutation is used to satisfy that postcondition. All exact UID/scope, approved dev/org/brand, one-submission and zero-retry guards remain.

Controlled command:

```bash
npx playwright test tests/features/streamers/streamer-business-smoke.spec.ts --project=chromium --grep OP-STREAMER-TC-004 --workers=1 --retries=0 --repeat-each=1 --trace=on
```

**Result: 2 passed (1.2m), setup plus TC-004 (59.9s).** One complete automated run; no retry or continuation was needed.

- New request ID: **39b4f440-0c00-4c24-bf5a-885b60acaed0** for **Supreme.Gunner703 / I7HUOA164L**.
- Scope: **Brand level**, exact **Auto.Brand.20261012.230024**, operator/brand **100414**. API confirms `scope_type: operator`, `operator_id: 100414`, `consent_status: whitelisting_pending`; this API term represents the UI Brand level, not the UI organization-wide Operator level.
- Exactly **one** POST returned HTTP **200**. Notification: **Request has been sent to the streamer**.
- Exact UID/name, Brand scope, **Whitelisting Pending**, **0** viewers and **No features active** verified before and after reload. The new request remains retained pending consent.
- The existing Brazen organization-wide association, request **381d1c74-9aaf-430c-ad72-15fa8baf345d**, was untouched. Its read-only before/after identity, scope and status comparison passed.
- TC-005 and the full business-smoke suite were **not executed** in this step. No deletion, automatic reset, other account write or .env change occurred.

`@blocked` was removed from TC-004 only after the full pass. Streamers business discovery now selects **TC-004, TC-005 and setup**; full business selection contains eight business cases plus setup. Discovery is not execution. Typecheck and diff check passed. Both fixed accounts have retained requests; subsequent mutation runs must stop on existing associations until a separately approved manual reset/resolution has been completed. Do not automatically remove either request or infer that the user approved another run from this successful result.
