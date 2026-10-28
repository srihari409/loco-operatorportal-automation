# Independent guarded Brand lifecycle

`OP-BRAND-TC-008 @regression @brands @mutation` creates exactly one independently
owned Brand. It reuses existing Brand creation, fixture-logo, targeting and
saved-details helpers. It does not change TC-002 or its retained Brand 100419,
shared Brand 100414 or existing business-smoke guards.

**Current status: the full isolated TC-008 lifecycle passed on 28 October 2026.** An earlier authorized
run created and edited **Brand 100421**, then reached the test-body deadline
during its second association preflight. A later, separately authorized
single-record continuation issued one successful deactivation: **100421 is now
deactivated**, confirmed by exact-ID GET, with edited Description/HEX retained.
The Deactivated listing API/UI omitted it at that time; read-only checks on
28 October 2026 now confirm the exact record in both.
This continuation does not turn TC-008 into a passing end-to-end run. Earlier
retained Brand 100420 remains outside this operation and was not modified.
The `@blocked` tag and static skip were removed after that verification. A
subsequent isolated attempt failed in listing setup before creating a new Brand;
the final one-time validation below is the complete passing run.

## Inspection and request contracts

Read-only inspection of the documented TC-002 Brand established live card-menu
View/Edit/Deactivate actions. Edit exposes Description and HEX, plus fields not
changed by this case. The deployed frontend's normal request contracts are POST
`/api/v1/operator/`, PUT `/api/v1/operator/{id}/` and DELETE at the same ID path.
Edit uses a separate `Brand Update Confirmation`; deactivation uses the named
`Deactivate Brand` dialog. No write to the inspected Brand is used to discover
these contracts.

Creation uploads the approved `brand-logo.png` using an authenticated dev
presigned-URL GET and one PUT of the exact fixture bytes to that returned URL.
No presigned URL, authorization header or session credential is logged.

Listing and detail schemas do **not** expose organization ID. The case checks
their exact ID/name/live status and separately binds that same Brand ID's normal
`/api/v1/operator/{id}/me/` response to organization `SSRJ2Q7SEBC2`. It does not
invent an organization property on listing/detail records.

## Guard review before the one-time execution

- Exact dev browser/API origins; approved organization verified through normal
  context selection before creation and again for the captured Brand.
- One worker, zero retries, first attempt only and one repetition enforced by
  fixture; a describe-level zero-retry override also prevents CI retries.
- Unique `Auto.Brand.Lifecycle.<UTC timestamp>.<random suffix>` name, at most one
  Brand POST and one exact approved logo upload. Creation requires approved
  description/HEX/URLs, Turkey/18+, English-default payload and live status.
- Ownership comes only from this run's successful creation response. A listing
  match or name prefix cannot authorize a later write. Existing IDs and explicit
  protected IDs 100414/100419 cannot become owned. Both Active and Deactivated
  existing-ID lists are checked; each deactivation decision resets permission.
- PUT is restricted to that captured ID, selected owned context and an exact
  payload retaining every creation field (using the persisted logo URL) except
  Description/HEX. No replacement file is uploaded during editing.
- Both API route guard and Page Object ownership map independently restrict
  lifecycle writes. Every other portal write, association mutation and duplicate
  submission is blocked. Unknown bodies fail closed.
- Complete association preflight is required before edit. It reads normal UI
  Campaign active/deactivated, Reward active/deactivated and exhaustive Streamer
  listings; null Campaign data is the inspected empty-list response. Unknown
  pagination fails closed. Zero summary counts alone do not authorize DELETE.
- Fresh association preflight is repeated after edit/reload, before deciding
  deactivation. Association identity/status/scope must remain unchanged.

## Conditional deactivation policy

The documented live-brand dialog offers deactivation, but does not explain its
effect on organization-wide consent. Therefore an inherited organization-wide
pending association always blocks DELETE. Any other campaign/reward/streamer
association also blocks DELETE. Nothing is removed to manufacture safety.

Only a fully empty, freshly read association state allows the captured-ID
deactivation path. The Page Object rechecks the same ID/name/live detail, opens
its exact card menu, checks the named dialog and confirms once. That same ID must
appear Deactivated after reload. Reactivation and dependency cascades are not
covered. The nonempty path retains the edited live Brand, adds a
`partial-coverage` annotation and reports partial coverage explicitly; a passing
create/edit test must not be described as a passing deactivation lifecycle.

## Retention and failure handling

No automatic cleanup or resubmission exists. After any failure, only read-only
listing diagnosis runs. The successful POST's returned ID is captured before
receipt assertions; the final attachment/console record contains its ID,
creation/edit/deactivation attempts, HTTP evidence, association snapshots,
coverage decision and retained state. A diagnostic listing-discovered ID is
never promoted to ownership. If creation succeeded, do not rerun this test to
fix a later assertion; inspect the exact retained record read-only.

## Validation commands

```sh
npm run typecheck
npm run test:regression -- --list
git diff --check
# Exactly one intentional run, after guard review:
npx playwright test tests/features/brands/brand-lifecycle-regression.spec.ts --project=chromium --grep OP-BRAND-TC-008 --workers=1 --retries=0 --repeat-each=1
```

The regression script selects mutations. No combined regression or other
mutation test is authorized by this milestone. Execution results are recorded
after the single controlled run; `.env` must remain unchanged.

## Initial controlled execution — 27 October 2026

**Result: 1 passed (authentication setup), 1 failed (TC-008), 39.4s.** The new
case was executed exactly once, with one worker, zero retries and one repetition.
It was not rerun, including after correcting the guard.

| Operation | Actual outcome |
|---|---|
| Intended name | `Auto.Brand.Lifecycle.20261027.151956.5a18fa25` |
| Initial organization | `/operator/100414/me/` verified `SSRJ2Q7SEBC2` |
| Logo upload | One approved PNG upload completed; dev object `operator-portal-service/dev/images/1793114405.png` remains; no automatic asset deletion |
| Creation | One attempted POST was blocked locally before reaching the server; no successful creation response, captured ID or new Brand |
| Association preflight | Not reached: no owned Brand exists; no new-Brand association state is claimed |
| Edit | Not reached; zero PUT attempts to any Brand |
| Deactivation | Not reached; zero DELETE attempts |
| Retained Brand ID/state | None; independent read-only GET/UI checks found the exact attempted name absent from all nine active Brands and the empty Deactivated listing |

The guard initially compared the submitted logo URL to the presign response's
relative storage key. Trace inspection established the normal payload uses
`https://dev-static.loco.com/` plus that key. The guard correctly blocked the
unrecognized POST, but this was an implementation mismatch, not a product error.
The same all-write guard incorrectly recorded Amplitude telemetry POSTs as
portal-write violations. Those analytics requests were also blocked.

Both issues were corrected without another portal mutation execution:

- Resolve the trusted storage key against the exact approved dev-static origin,
  require the dev image path, then compare the complete submitted public URL.
- Abort only the observed Amplitude telemetry endpoint without treating it as a
  portal-write violation. Unknown writes still fail closed; no telemetry is sent.
- Final diagnostics now explicitly report no matching active/deactivated Brand
  even when no successful creation ID was captured.

Offline fake-route checks passed for the corrected logo normalization, single
creation/edit limits, wrong-organization rejection, protected 100414/100419
writes, unexpected edit fields, pending-consent DELETE denial, association-write
denial and telemetry suppression. These checks made no browser/network calls and
are not a successful portal lifecycle execution.

Final typecheck, discovery and diff checks passed. Regression discovery is
**30 tests in 13 files**, adding only Brand TC-008 to the previous 29 selections.
No other mutation test, full regression or Streamer TC-004/005 ran. No existing
Brand or association was modified. `.env` and package scripts remain unchanged.
No commit was made.

## Separately authorized corrected run — 27 October 2026

The user authorized one additional isolated TC-008 run after reviewing the final
diff and guards. It ran once with `--workers=1 --retries=0 --repeat-each=1`.
**Result: setup passed; TC-008 failed; 40.4s total.** No automatic retry,
additional mutation test or manual write continuation occurred.

| Stage | Observed result |
|---|---|
| Name | `Auto.Brand.Lifecycle.20261027.153815.15eae160` |
| Creation | Exactly one POST returned **HTTP 200**, `success:true`, message `Operator created successfully`, captured ID **100420** |
| Receipt fields | `id`, `name`, `created_at`, `tnc_redirect_url`; **no status** is returned |
| Initial dev organization | Verified `SSRJ2Q7SEBC2` using Brand 100414's normal `/me/` response before creation |
| New-Brand organization/listing/detail validation stage | Not reached; the receipt assertion stopped the test first |
| Association preflight | Not reached. Teardown listing counts are zero campaigns/rewards, but streamer state was not checked and no dependency-free claim is made |
| Edit/reload verification | Not reached; zero edit attempts |
| Deactivation | Not allowed/attempted; zero DELETEs; no association decision was reached |
| Final state | Read-only teardown listing confirmed exact ID/name **100420**, status **live**, original Description and HEX **#FF6A00** |
| Logo | One approved upload; `operator-portal-service/dev/images/1793115512.png` belongs to this retained Brand |

The public-logo identity guard worked in this run. Analytics was suppressed
without portal-write violations. The failure was an incorrect assumption in both
creation-receipt assertions that the API returns `status:live`; the full live
record is instead available from the listing/detail APIs.

Without any further portal writes, receipt handling was corrected to accept the
observed minimal successful ID/name response. If a status is returned it must be
live; otherwise exact-ID listing/detail checks still must prove live status, and
the owned Brand's `/me/` must prove its organization before edit is armed. The
test remains tagged `@unvalidated`. Typecheck and diff check passed after these
corrections. The corrected flow was not rerun.

## Remaining validation and product question

The corrected case is **implemented but not fully portal-validated**. Creation,
organization verification, initial association preflight and saved edit/reload
have passed inside the failed TC-008 run for ID 100421. A separate continuation
subsequently reverified empty dependencies and deactivated that record, but the
normal Deactivated list still omits it. The full automated lifecycle has not
passed. Do not run another fresh mutation merely to repeat this known listing
failure; resolve the listing inconsistency or confirm the supported verification
contract first. Any association must continue to block deactivation. Effects on
organization-wide consent remain untested because this Brand had no associations.

## Latest isolated execution — 27 October 2026

After final guard review the user authorized one additional fresh TC-008 run.
Only TC-008 ran, with `--workers=1 --retries=0 --repeat-each=1`.
**Result: authentication setup passed; TC-008 failed at its 60-second test-body
deadline; command total 1.5m.** No retry or manual write continuation occurred.

| Stage | Actual outcome |
|---|---|
| Exact new record | **100421**, `Auto.Brand.Lifecycle.20261027.173503.5befd048` |
| Creation | One POST, HTTP 200, minimal successful ID/name receipt; one approved logo upload |
| Organization and live status | The captured Brand's `/me/` verified `SSRJ2Q7SEBC2`; exact-ID listing/detail checks verified live |
| Pre-edit associations | Campaigns `[]`, Rewards `[]`, Streamers `[]`; no inherited pending request |
| Edit | One PUT to `/api/v1/operator/100421/`, HTTP 200, `success:true`, message `Operator updated successfully` |
| Reload verification | Passed exact Description and HEX plus unchanged name/logo/URLs/country/language fields |
| Fresh pre-deactivation associations | Campaign/Reward GETs completed, but the overall test timed out waiting for the fresh Streamer response; no complete new snapshot or safety decision was returned |
| Deactivation | Zero DELETEs; the named confirmation was not reached |
| Final read-only diagnosis | Exact ID/name found in Active with status **live**, updated Description and HEX **#1E90FF** |
| Guard violations | None; existing Brands/associations were not modified |

Saved Description:
`Automation-owned Brand lifecycle: description and HEX updated by its creating test.`
Logo: `https://dev-static.loco.com/operator-portal-service/dev/images/1793122516.png`.
The attachment `brand-lifecycle-result` records one creation, one edit, zero
deactivations, initial association evidence and the retained record. This is
successful creation/edit coverage inside a failed full-lifecycle run; it is not
a passing deactivation lifecycle.

The intended 180-second timeout had been set inside a fixture with its own
timeout; it did not extend the separate test body's default 60-second deadline.
That concrete declaration defect was corrected by setting `test.setTimeout`
explicitly inside TC-008, leaving the guard's setup/teardown timeout separate.
No locator, response assertion or ownership rule was weakened. The corrected
timeout was not validated by another portal run; `@unvalidated` remains.

Final typecheck, regression discovery (30 tests in 13 files) and diff check
passed. No combined regression, other mutation test, Streamer TC-004/005,
existing-Brand write, `.env` change or commit occurred.

## Authorized single-record deactivation continuation — 27 October 2026

The user explicitly authorized one continuation only for retained **100421**,
`Auto.Brand.Lifecycle.20261027.173503.5befd048`. TC-008 was not executed, no new
Brand was created and no edit/upload was performed. A standalone temporary
browser script used its own exact-ID authorization; the normal creation-owned
guard and Page Object ownership map were not bypassed or broadened.

### Pre-write evidence

- Reloaded listing and GET `/api/v1/operator/100421/` matched exact ID/name,
  live status, the saved lifecycle Description and HEX `#1E90FF`.
- Normal `/api/v1/operator/100421/me/` confirmed `SSRJ2Q7SEBC2`.
- Campaign normal/deactivated, Reward active/deactivated and exhaustive Streamer
  GETs all completed HTTP 200 with no records. Null Campaign data was normalized
  as the inspected empty-list response. No inherited pending request existed.
- Individual response waits were bounded at 15 seconds and navigation at 20
  seconds. A final live listing/detail recheck occurred before the write; the
  empty-association authorization expired after 30 seconds.
- The script permitted only one DELETE to the exact approved API URL, with the
  exact selected Brand, verified organization and completed empty preflight.
  All creation/edit/upload/association writes were blocked. No guard violation
  occurred. The named Deactivate Brand confirmation was clicked once.

### Exact write and final record evidence

`DELETE /api/v1/operator/100421/` returned **HTTP 200**:

```json
{"message":"Operator deactivated successfully","success":true}
```

Read-only GET `/api/v1/operator/100421/` after reload returned HTTP 200,
`success:true`, exact ID/name and **status `deactivated`**, with
`updated_at: 2026-10-27T17:50:37Z`. Description and HEX `#1E90FF` were retained.
Exactly one DELETE occurred; no retry or second confirmation was made.

Post-write authenticated GETs for the same Brand also completed HTTP 200:
Campaigns (normal and deactivated) were null/empty, Rewards (both lists) empty,
and Streamers empty with `next:""`. **No retained dependency was found**, and no
streamer request was removed to achieve this state. Brands 100420/100414 were
not written to.

### Listing verification remains blocked

The immediate and subsequent reloaded Deactivated UI displayed **No deactivated
brands**. The normal `GET /api/v1/operator/?status=deactivated` also returned
HTTP 200, `success:true`, `data:[]`, despite the exact-ID detail showing
`deactivated`. Active excluded 100421 as expected. This is a detail/listing
inconsistency requiring product/API investigation; no unsupported query or
assertion fallback was added to make the UI requirement pass.

**Outcome: deactivation write and exact-ID API state verified; Deactivated-list
verification blocked.** This is a separate controlled continuation, not a passing
TC-008 execution. `@unvalidated` remains.

Local diagnostic artifacts: `/private/tmp/brand-100421-deactivation-result.json`
and `/private/tmp/brand-100421-deactivated-empty.png`. They contain no credentials
or presigned upload URL. The standalone helper is outside project source and is
not an executable regression case.

### Timeout review and checks

TC-008 explicitly declares `test.setTimeout(180_000)` in its test body; the
guard's 60-second setup/teardown fixture budget is separate. The continuation's
full reload/identity/association preflight took about 44 seconds. The previous
TC-008 completed creation/edit/persistence and most of its second preflight by
the old 60-second deadline. A 180-second body budget provides reasonable margin
for both association checks and normal lifecycle navigation; it is not a claim
of a passing full run or a guarantee against portal outages. No further timeout
or source-code change was necessary. At that point, listing visibility was the
blocker.

Typecheck and `git diff --check` passed after documenting the continuation. No
TC-008 rerun, other mutation test, `.env` change or commit occurred.

## Listing fix verification and isolated attempt — 28 October 2026

Read-only Chromium navigation selected approved organization `SSRJ2Q7SEBC2`,
reloaded Brands, and opened Deactivated. HTTP 200
`GET /api/v1/operator/?status=deactivated` returned exact Brand **100421**,
`Auto.Brand.Lifecycle.20261027.173503.5befd048`, status `deactivated`.
The rendered card is visible with a heading that appends **Deactivated** to
the name. The Active (`status=draft,live`) API/UI exclude it. HTTP 200 exact-ID
details GET still reports `deactivated`, the edited Description and `#1E90FF`.
Every POST/PUT/PATCH/DELETE was blocked during inspection; none occurred.

The `@blocked` tag and static `test.fixme` were removed, while `@unvalidated`
was retained. Routine regression discovery now excludes `@unvalidated` until a
complete passing run. The one authorized TC-008 command used one worker, zero retries
and one repetition. Authentication setup passed; TC-008 **failed before
creation** in `BrandLifecycleGuard.initialize()`: the preexisting
`expectBrandListing()` asserted a bare exact heading for deactivated records,
but the UI appends **Deactivated**. Its diagnostic reported generated name
`Auto.Brand.Lifecycle.20261028.172203.2698995f`, zero create/edit/deactivate/
upload attempts and no guard violations. **No new Brand ID or record was
created.** The listing helper now asserts the observed status suffix and the
owned listing check also requires the exact rendered card after API matching.
The test was not rerun at that point. TC-008 was still `@unvalidated`; its
complete automated create/edit/deactivate path had not passed yet.

## Complete isolated validation — 28 October 2026

After reviewing the Active bare-name and Deactivated name-plus-status headings,
captured-ID/organization/association/one-write guards, response handling and
180-second test-body budget, the user authorized one isolated TC-008 run.
Authentication setup and TC-008 both passed (2 passed, 2.2 minutes total;
case 1.7 minutes), with one worker, zero retries and one repetition.

| Stage | Exact result |
|---|---|
| Owned creation | One approved logo upload and one Brand POST, HTTP 200; ID **100422**, name `Auto.Brand.Lifecycle.20261028.172915.096d0f5b` captured from the successful response |
| Identity | Exact ID/name/live listing and details, same-ID organization `SSRJ2Q7SEBC2` |
| First association preflight | Campaigns `[]`, Rewards `[]`, Streamers `[]` |
| Edit and reload | One PUT, HTTP 200; Description changed to `Automation-owned Brand lifecycle: description and HEX updated by its creating test.`, HEX `#1E90FF`; saved values and unchanged fields verified after reload |
| Fresh association preflight | Campaigns `[]`, Rewards `[]`, Streamers `[]`; one own-ID deactivation permitted |
| Deactivation and reload | One DELETE, HTTP 200; exact ID/name/status in Deactivated response and rendered card, and exact-ID details report `deactivated` with edited values |
| Retained state | Brand **100422** is deactivated; zero campaigns/rewards and no streamer association observed; no guard violations |

The Deactivated card has no View menu. The final detail check makes an exact-ID
authenticated GET using the normal listing request's authorization header in
memory; the header is never logged or attached. `@unvalidated` was removed
only after this complete pass. Routine regression discovery now includes TC-008.
No other Brand, association, `.env` file or shared record was changed.
