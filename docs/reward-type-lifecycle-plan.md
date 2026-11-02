# Reward type lifecycle plan — 28 October 2026

## 1 November 2026 controlled cases and first run

The user approved these **test combinations**, without asserting a required
product mapping: Bonus Cash / `LOCO_BONUS_DROP` / `100 Bonus Cash`, Virtual
Currency / `LOCO_FOLLOW_STREAMER` / `100 Virtual Currency`, and Voucher /
`LOCO_WATCH_STREAMER` / `100 Voucher`, each with supply 100. This supersedes
the earlier pairing-approval blocker. Code uniqueness and reuse remain
unverified. The three new cases, TC-012–014, are individually selectable with
`@controlled @unvalidated @mutation`; none has `@regression`.

The first TC-012 attempt stopped locally before a portal write: the guard
incorrectly expected `value`, while the intercepted POST body in the trace
contained `primary_language_value: "100 Bonus Cash"` alongside exact name,
`type: "bonus-cash"`, `total_supply: 100` and
`op_type_id: "LOCO_BONUS_DROP"`. Its network status was -1 and it issued no
creation ID. The guard was corrected to check the observed field without
relaxing type, code, value, supply, name, Brand or one-write checks.

The subsequent **headed TC-012-only** run used one worker and zero retries and
passed setup plus TC-012. Creation returned HTTP 201 for
`bRU27f1BcDA1pmyE58z3TCduHHTnoGWb`, name
`Auto.Reward.BonusCash.20261101.144557.26ab53e3`. The exact type
`bonus-cash`, English value `100 Bonus Cash`, code `LOCO_BONUS_DROP`, supply
0/100 and live status were verified after reload. Own-ID deactivation returned
HTTP 200; that same ID and saved values appeared under Deactivated after
reload. The record remains deactivated. At that point, TC-013 and TC-014 had
not run.
All three cases retain `@controlled @unvalidated @mutation` and remain outside
routine regression because code reuse on subsequent runs is unverified.

On 2 November 2026, headed TC-013 ran once with one worker and zero retries.
Setup and TC-013 passed. Creation returned HTTP 201 for
`wYmrbbHJc3sb4lIwxPa1SuN4WHdNjKyn`, name
`Auto.Reward.VirtualCurrency.20261102.061357.8b131db6`. After reload, the
test verified exact `virtual-currency` type, `100 Virtual Currency` English
value, `LOCO_FOLLOW_STREAMER` code, live status and 0/100 supply. Own-ID
deactivation returned HTTP 200; that same ID appeared under Deactivated after
reload. This record remains deactivated. TC-014 was not run. TC-013 remains
controlled and unvalidated for routine repeatability.

Also on 2 November 2026, headed TC-014 ran once with one worker and zero
retries. Setup and TC-014 passed. Creation returned HTTP 201 for
`oZNuHZ5CgE9xs6roOeiJY3sJ1X15Sq8p`, name
`Auto.Reward.Voucher.20261102.062646.35948123`. After reload, the test
verified exact `voucher` type, `100 Voucher` English value,
`LOCO_WATCH_STREAMER` code, live status and 0/100 supply. Own-ID deactivation
returned HTTP 200; that same ID appeared under Deactivated after reload. This
record remains deactivated. TC-014 remains controlled and unvalidated for
routine repeatability.

## Historical read-only contract check with supplied operator IDs

The user supplied `LOCO_BONUS_DROP`, `LOCO_FOLLOW_STREAMER` and
`LOCO_WATCH_STREAMER` as possible operator backend type IDs. Read-only
authenticated inspection on 28 October 2026 selected the approved dev Brand
100414, opened each visible Reward type and blocked every POST/PUT/PATCH/DELETE.
All four forms show the same required labels: Reward Name, English reward value,
Reward Type, Total Supply and Operator Backend Bonus Code (`op_type_id`). The
visible supply maximum is 10,000,000 and backend code counter is 0/50. Switching
types shows no additional input or code-to-type hint. These shared fields do
not establish valid Bonus Cash, Virtual Currency or Voucher values.

`GET /api/v1/operator/rewards/reward-types/` returned HTTP 200 with
`Free Spins` ID 1 (`free-spins`), `Bonus Cash` ID 2 (`bonus-cash`),
`Virtual Currency` ID 3 (`virtual-currency`) and `Voucher` ID 4 (`voucher`).
Those numeric **Reward type** IDs are distinct from `op_type_id` backend codes.
Active and Deactivated Reward listing GETs for Brand 100414 contained no
record with any of the three supplied operator IDs. No source in the repository
or these read-only portal responses maps any supplied operator ID to a visible
Reward type, proves server acceptance, or provides approved type-specific
display values and backend mapping. At that time no pairing was confirmed.
The later user approval above authorizes three controlled test combinations;
it does not establish backend acceptance or a required product mapping.

| Supplied operator ID | Confirmed visible Reward type pairing | Current decision |
|---|---|---|
| `LOCO_BONUS_DROP` | Bonus Cash, approved test combination | TC-012 passed once in a headed controlled run; repeatability unverified |
| `LOCO_FOLLOW_STREAMER` | Virtual Currency, approved test combination | TC-013 passed once in a headed controlled run; repeatability unverified |
| `LOCO_WATCH_STREAMER` | Voucher, approved test combination | TC-014 passed once in a headed controlled run; repeatability unverified |

The three controlled cases use only their approved combinations and guard one
POST per case. Their successful responses supplied string IDs; DELETE is
restricted to the ID captured by the same test. This confirms portal CRUD for
the three combinations, without establishing required product mappings,
redemption behavior, or whether the fixed codes can be reused.

This repository-only assessment uses the Reward specs, `RewardsPage`, fixtures,
test data, Reward regression notes, business-smoke notes and automation handover.
No browser test or portal write was performed. No separate Reward PRD or
detailed external test-case definitions are available in this repository.

## Proven baseline

- TC-001 observes all four type choices. TC-002/005/006 prove field validation
  only on the default **Free Spins** form. TC-003 saves Free Spins; TC-004
  creates, edits, reloads and deactivates its own Free Spins record.
- TC-008 switches to Bonus Cash, Virtual Currency and Voucher with unsaved
  Name, English display value, total supply and operator backend bonus code
  retained. It does not prove type-specific required fields, server acceptance,
  saved values, edit, deactivation, mapping or redemption.
- The observed Free Spins card menu has Edit/Deactivate. Its Edit form permits
  Name, English value and supply, with type and backend code disabled. No
  equivalent saved-record action is confirmed for the other three types. No
  separate saved-details modal is established; verify exact card/listing and
  API responses instead.
- `RewardsPage` creation accepts Free Spins with numeric `AUTO_FS_` codes and
  the three approved controlled combinations. The shared safety fixture
  captures creation-response **IDs** and restricts later writes to those IDs;
  the cases also verify the approved dev organization and Brand context.
- Approved data covers Free Spins and the three controlled combinations under
  dev organization `SSRJ2Q7SEBC2` and Brand 100414. `LOCO_NEW_ACCOUNT` is a manually mapped Link Account
  fixture, unavailable for a new lifecycle record. Existing notes use
  `op_type_id` for the operator backend bonus code, not a numeric type ID.

## Type decisions

| Type | Known fields and actions | Exact prerequisite | Status |
|---|---|---|---|
| Bonus Cash | TC-012 created, reloaded and deactivated its own record | Confirm code reuse before routine regression; saved Edit, financial and redemption semantics remain unverified | **Controlled pass** |
| Virtual Currency | TC-013 created, reloaded and deactivated its own record | Confirm code reuse before routine regression; saved Edit, conversion and redemption semantics remain unverified | **Controlled pass** |
| Voucher | TC-014 created, reloaded and deactivated its own record | Confirm code reuse before routine regression; saved Edit, inventory and redemption semantics remain unverified | **Controlled pass** |

Do not invent codes, denominations, conversions, voucher inventory or type
mapping. Whether external mapping is required for portal CRUD itself needs a
confirmed product contract; redemption and cross-system outcomes are separate.

## Implemented controlled lifecycle shape

TC-012–014 are separately selectable guarded cases for Bonus Cash, Virtual
Currency and Voucher. The earlier provisional TC-010 slot is the implemented
read-only Free Spins Edit case. Each controlled case:

1. Verify dev origin, organization `SSRJ2Q7SEBC2`, Brand 100414 and the
   approved type/code/value/supply payload before a write.
2. Create one unique unused record with approved values. Capture its exact ID
   from that case's successful creation response; bind ID to exact name, type,
   code, organization/Brand and live status. Never resubmit after a failure.
3. Reload and verify saved values, status, zero usage and the same ID via
   normal listing/card and API reads.
4. Use only the captured ID and exact owned card to confirm Deactivate once;
   verify response and that ID under Deactivated after reload. Retain the
   soft-deactivated record and report its ID/status.

These cases do not cover saved Edit, code reuse, redemption, campaign links or
cross-system outcomes. Type-specific edit tests require a separately observed
Edit contract. If a future run stops after creation, report the retained
ID/status and stop without automatic cleanup.
