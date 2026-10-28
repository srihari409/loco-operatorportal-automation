# Read-only Campaign targeting regression — 29 October 2026

The approved dev fixture remains Brand `Auto.Brand.20261012.230024`
(ID 100414), its Link Account Reward, and a unique unsaved Quest name per case.
The existing draft fixture blocks POST/PUT/PATCH/DELETE, backs out without
saving, reloads the listing, and verifies the exact draft name is absent and
the listing baseline unchanged. Neither case publishes or saves a campaign.

| Case | Observed behavior asserted | Individual result |
|---|---|---|
| OP-CAMPAIGN-TC-025 `@regression @readonly` | Removing the selected Turkey chip shows `Please select at least one country` and removes the age control. Re-selecting Turkey restores targeting; country and age survive Back/Continue and appear in Preview. | Passed, setup + case |
| OP-CAMPAIGN-TC-026 `@regression @readonly` | The age dropdown offers 18+ through 40+. Selecting 21+ survives Back/Continue and appears in Preview; changing it to 22+ updates Preview. | Passed, setup + case |

The first TC-025 attempt failed on an overly scoped assertion for a separate
validation-summary list item. A second read-only attempt found that item was
not consistently rendered. The stable country-field error and missing age
control are now asserted; the corrected individual case passed. Every attempt
used one worker, zero retries and the non-saving draft cleanup fixture.

The selected Brand's country selector exposes **only Turkey**. There is no
second approved country in the repository fixture or that UI, so alternate
country/age combinations are blocked pending an approved Brand/context that
offers another country. The Live Preview language dropdown exposes only
**English (default)**; it provides no alternate language to select or retain.
Existing tests already cover that default. No viewer eligibility or backend
targeting enforcement is claimed by these unsaved UI cases.
