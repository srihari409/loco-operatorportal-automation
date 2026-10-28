# Read-only Campaign listing regression — 28 October 2026

The listing under approved dev Brand 100414 exposes **All** and **Deactivated**
status tabs, campaign-type choices **All Types**, **Loco Rewards**, **Loco Drops**
and **Loco Battles**, and **Last 30/60/90 days** ranges. No listing search input
or search button is visible. Pagination appears when records exceed one page:
the observed Deactivated response contained 12 records and the UI rendered 10
on page one with Previous/Next controls. These are observations, not fixed
record-count fixtures.

| Case | Observed rule and assertion | Individual result |
|---|---|---|
| OP-CAMPAIGN-TC-022 `@regression @readonly` | All and Deactivated trigger separate GETs. Compare every returned ID, name, type and status with rows across all visible pages; check disjoint IDs and reload reset to All. | Passed, setup + case |
| OP-CAMPAIGN-TC-023 `@regression @readonly` | Type choices filter the captured list locally. Check exact IDs/statuses for all three choices under both status tabs, genuine empty states and reload reset. | Passed, setup + case |
| OP-CAMPAIGN-TC-024 `@regression @readonly` | Date changes request analytics with `date_range=60d` or `90d`; they update the summary but leave listing rows unchanged. Verify response total active count, unchanged exact rows and reload reset to 30 days. | Passed, setup + case |

Each case was run individually with one worker, zero retries and one repetition.
The local fixture blocked portal POST/PUT/PATCH/DELETE. The first TC-022 run
failed its ten-versus-twelve row assertion because pagination had not yet been
accounted for; no write occurred. After the helper traversed all pages, the
corrected case passed. No combined regression or mutation test was executed.

Response waits are registered before status changes, date selections and reloads
that issue requests. Type and pagination actions are local UI changes and have
no synthetic response wait. Empty results assert the portal's actual empty
heading. Tests derive expected row sets from the response; no count is fixed.

Remaining gaps: no search control exists in this listing; no custom date-range
picker is exposed. No test claims date ranges filter the campaign table, since
the inspected UI leaves its rows unchanged. Campaign status values beyond the
current returned fixtures need their own observed records before an exact
presentation assertion can be added.
