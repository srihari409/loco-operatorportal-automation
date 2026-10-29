# Reward type lifecycle plan — 28 October 2026

## Read-only contract check with supplied operator IDs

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
display values and backend mapping. Therefore **no pairing is confirmed and
no new lifecycle case is ready to implement or run**. The supplied strings are
not treated as approval for a guessed Reward type or financial value.

| Supplied operator ID | Confirmed visible Reward type pairing | Current decision |
|---|---|---|
| `LOCO_BONUS_DROP` | None | Blocked pending approved mapping and values |
| `LOCO_FOLLOW_STREAMER` | None | Blocked pending approved mapping and values |
| `LOCO_WATCH_STREAMER` | None | Blocked pending approved mapping and values |

Obtain the operator-side mapping/approved fixture for each intended pairing,
including exact English value, supply and whether redemption setup is needed,
before creating a record. The current guard also assumes HTTP 201 plus a
string creation ID and permits any guarded Brand-scoped Reward POST. Before
implementing a new case, verify its actual creation response and narrow the
guard to one approved type/code/name payload and one POST per case. Then bind
any DELETE to that captured ID and exact saved identity. Do not run an
experimental POST to discover the mapping.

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
- `RewardsPage` creation accepts literally `Free Spins`, `Auto.Reward.` names
  and numeric `AUTO_FS_` codes. It records owned **names**; the shared
  business-smoke guard separately captures creation-response **IDs** to
  restrict writes. New cases need both exact-ID ownership and the approved
  dev organization/Brand guard.
- Approved data is Free Spins only, under dev organization `SSRJ2Q7SEBC2`
  and Brand 100414. `LOCO_NEW_ACCOUNT` is a manually mapped Link Account
  fixture, unavailable for a new lifecycle record. Existing notes use
  `op_type_id` for the operator backend bonus code, not a numeric type ID.

## Type decisions

| Type | Known fields and actions | Exact prerequisite | Status |
|---|---|---|---|
| Bonus Cash | Common unsaved fields above; saved Edit/Deactivate unconfirmed | Approve type payload/response mapping, valid display value and amount/currency semantics if applicable, supply, a scoped backend code and required mapping—or an expressly approved nonredeemable CRUD fixture contract. Inspect own saved card/menu and deactivation rule. | **Blocked** |
| Virtual Currency | Common unsaved fields; unit/conversion and saved actions unconfirmed | Approve type payload/response mapping, unit/token/display value and conversion semantics if applicable, supply, scoped backend code and mapping or nonredeemable CRUD fixture contract. Inspect saved actions/rule. | **Blocked** |
| Voucher | Common unsaved fields; inventory/expiry/redemption and saved actions unconfirmed | Approve type payload/response mapping, display value, supply, scoped backend code and mapping or nonredeemable CRUD fixture contract. Confirm whether inventory, expiry or redemption setup is required; inspect saved actions/rule. | **Blocked** |

Do not invent codes, denominations, conversions, voucher inventory or type
mapping. Whether external mapping is required for portal CRUD itself needs a
confirmed product contract; redemption and cross-system outcomes are separate.

## Smallest independent implementation after approval

Plan separately selectable guarded cases for Bonus Cash, Virtual Currency and
Voucher. Assign their IDs when approved contracts are available; the earlier
provisional TC-010 slot is now the implemented read-only Free Spins Edit case.
No alternate-type lifecycle test or fixture has been added. Each case should:

1. Verify dev origin, organization `SSRJ2Q7SEBC2`, Brand 100414 and the
   approved type-specific form/response contract before a write.
2. Create one unique unused record with approved values. Capture its exact ID
   from that case's successful creation response; bind ID to exact name, type,
   code, organization/Brand and live status. Never resubmit after a failure.
3. Reload and verify saved values and the same ID via normal listing/card and
   API reads. Confirm no campaign/consumption dependency and the documented
   rule permits deactivation.
4. Use only the captured ID and exact owned card to confirm Deactivate once;
   verify response and that ID under Deactivated after reload, absent from
   Active. Retain the soft-deactivated record and report its ID/status.

Extend typed fixtures and form filling in `RewardsPage`, strengthen exact-ID
ownership in the fixture/PO, then implement the three independent cases. Reuse
TC-004's flow without repeating its Free Spins edit assertions. Type-specific
edit tests require a separately observed Edit contract. If a case stops after
creation, report the retained ID/status and stop without automatic cleanup.
