# Operator Portal business smoke

Business smoke verifies intentional successful business actions. It is separate from read-only smoke, sanity and E2E. Every implemented selected action carries `@business-smoke @mutation`; none receives `@smoke`. Blocked placeholders additionally carry `@blocked` and retain their static FIXME annotations. A test may configure an unsaved campaign without qualifying as publication coverage.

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
| Drop publication | OP-CAMPAIGN-TC-012 | **FIXME / BLOCKED**, not publication coverage: exact unique name does not reach Preview; see inspection below |
| Battle publication | OP-CAMPAIGN-TC-013 | **FIXME / BLOCKED**, no submission implementation: needs approved dev Tournament ID, criteria and expected fetched details |
| Campaign edit | No new case | Inspected scheduled Quest menu has only View and Deactivate. Editing another supported lifecycle state requires product source/inspection and an independently owned record; no edit action is invented |

All five business-smoke commands exclude `@blocked`; the Streamers command uses `--pass-with-no-tests` because it has no implemented runnable case yet. Static FIXME annotations still prevent execution even when a blocked case is explicitly targeted. List blocked prerequisites separately with `npx playwright test --project=chromium --grep @blocked --list`.

The four FIXME entries have empty bodies deliberately: they are visible gaps with prerequisites, not passing tests or claims of implemented automation. Do not remove their blocks until source data is approved and their actual flows are implemented and reviewed.

Shared fixtures are never edited/deactivated. Big.Scythe943 remains the eligible campaign streamer. Grim.Enigma409 has retained pending requests and cannot serve as a fresh request account. The five unsaved Quest-type cases (Link Account, Watch, Follow, Chats, Stickers) and read-only suites keep their existing steps/tags and do not prove publication. No test depends on another business test's run order; lifecycle tests create their own setup record.

## Read-only product inspection

Reward Edit opens `Edit Reward`: name, English value and supply are editable; reward type and backend code are disabled. The exact card menu's accessible Edit name includes an icon label. UI deactivation uses HTTP DELETE but is a soft lifecycle operation: the record remains in Deactivated. The guard permits it only for a captured, newly-created owned resource, not arbitrary DELETEs.

Drop requires exact reward selection, eligible streamer, and a positive per-streamer Drops allocation before Continue. Allocation 1 was inspected. Cooldown defaults to 7 Days, watch threshold supports predefined minutes. Its Configuration has Turkey/18+ and no date inputs. Preview says Schedule Always Active, Campaign Type drop, Drop Mode engagement, allocation 1 / 100. **Despite filling and blurring Auto.Campaign.Drop.Inspect, Preview displays Campaign Name New Loco Drop. No Publish click was made.** Resolve unique-name propagation before implementing publication; use a flow-owned reward for its allocation.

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

Before full execution, supply both approved fresh streamer accounts/UIDs and the approved Battle tournament fixture, resolve the Drop unique-name propagation defect, implement/inspect those blocked happy paths, and review all lifecycle scopes. A single run of the full command creates multiple independent setup records, not just one record per feature; consult the retention table. Do not rerun successful mutations merely to turn a post-mutation assertion failure green without explicit authorization for the additional records.

## Pre-commit stabilization

The user explicitly authorized fresh end-to-end runs of Brand TC-002 and Reward TC-004. Earlier manual continuations remain historical evidence and are not counted as automated passes.

Safety review: the Brand country/age fallback is an assertion-only locator under the exact Brand Details dialog and an anchored heading for the two inspected labels. Reward changes require an exact card name created by the current Page Object instance. The network guard additionally authorizes lifecycle writes only for resource IDs captured from HTTP 201 creation responses on the exact approved API origin/operator. POST operations on existing Reward/Campaign resources also require ownership. The exact Deactivate Reward confirmation excludes Cannot Deactivate Reward error dialogs. A missing capture or ownership mismatch blocks the request; an Auto.Reward prefix alone never authorizes editing an existing record.

### Exact runnable discovery selections

| Command | Runnable business IDs | Setup |
|---|---|---|
| `test:business-smoke` | OP-BRAND-TC-002; OP-REWARD-TC-003; OP-REWARD-TC-004; OP-CAMPAIGN-TC-005; OP-CAMPAIGN-TC-011 | One authentication setup |
| `test:business-smoke:brands` | OP-BRAND-TC-002 | One authentication setup |
| `test:business-smoke:rewards` | OP-REWARD-TC-003; OP-REWARD-TC-004 | One authentication setup |
| `test:business-smoke:campaigns` | OP-CAMPAIGN-TC-005; OP-CAMPAIGN-TC-011 | One authentication setup |
| `test:business-smoke:streamers` | None; exits successfully with no tests, not passing submission coverage | None |

Discovery of every script was performed with `--list`; no batch was executed. All four placeholders carry `@blocked` and static FIXME, and all five scripts exclude `@blocked`. Separate blocked discovery retains OP-STREAMER-TC-004/005 and OP-CAMPAIGN-TC-012/013 with their prerequisite reasons.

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
