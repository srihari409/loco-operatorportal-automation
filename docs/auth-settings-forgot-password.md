# Repeatable Account Settings and Forgot Password checks

## 14 November 2026 results

Each case ran individually with one worker, zero retries and one repetition:

| Project | Selection | Result |
|---|---|---|
| chromium | Account Settings smoke | 1/1 passed |
| chromium | Account Settings regression | 1/1 passed |
| auth-flow | Forgot Password smoke | 1/1 passed |
| auth-flow | Forgot Password regression | 1/1 passed |

The subsequent combined review run passed **4/4 in 28.7 seconds**, using one
worker, zero retries and one repetition. Discovery first showed exactly these
four cases across auth-flow and chromium, with no setup, controlled or mutation
case selected. The exact selection was:

```bash
npx playwright test tests/features/account-settings/account-settings.spec.ts tests/auth/forgot-password.spec.ts --project=chromium --project=auth-flow --no-deps --grep '@readonly' --grep-invert '@controlled|@mutation' --workers=1 --retries=0 --repeat-each=1 --list
```

The combined execution used that command with only `--list` removed.
Source review found no embedded password/token/storage values or unguarded
portal writes in the four cases. Typecheck and tracked/new-file whitespace
checks passed. The controlled first-login source was reviewed without execution;
its documentation was clarified to make historical preparation notes and the
never-rerun requirement unambiguous. No secret or marker file was opened.

The Account Settings regression's initial development runs failed because
generated inputs exceeded the observed 20-character limit, and then because
the expected disabled state for a mismatch differed from the live UI. The
final case uses shorter generated dummy inputs and records the observed
pre-submit mismatch behavior. No development run submitted a form.

The completed controlled first-login reset is separately recorded as a
user-reported **1/1 passed** in `controlled-first-login-reset.md`. It was never
selected or rerun here. Its marker and secret file were left untouched.

## Account Settings coverage

The chromium cases reuse the existing admin session without rerunning setup
(`--no-deps`). A normal GET `/api/v1/operator/{brand-id}/me/` privately supplies
the displayed email and profile initial. The response must identify approved
organization `SSRJ2Q7SEBC2` and the `operator_admin` role. No email is hardcoded.
Account Settings and Change Password are dialogs over `/dashboard/`.

Smoke opens the profile menu, Account Settings and Change Password; checks
the saved email, Current Password, New Password, Confirm New Password,
three visibility controls, Cancel, Close and initially disabled Confirm.
It cancels, reopens Account Settings and checks the same response-backed email.
All three fields start empty, masked and limited to 20 characters. Rules:

- Minimum 8 characters
- Must include at least one number and one special character
- New password cannot be the same as the current password

Regression uses generated local dummy values only. It checks disabled Confirm
for fewer than eight characters, missing number/special character, same as
current, and empty confirmation. Policy-valid mismatched confirmation leaves
Confirm **enabled**, with no `Passwords do not match` message before submission.
The public UI implementation checks mismatch in its submit handler; that
handler is deliberately never exercised. Matching values also enable Confirm,
which is never clicked. Each visibility toggle reveals and remasks its own
unchanged input. Cancel and Close discard populated drafts; reopening verifies
empty masked fields and the unchanged saved email. Both actions close the
dialogs entirely, so the checks reopen Account Settings.

Stable locators use banner/menu/dialog roles, headings, visible rule text,
exact field placeholders and named buttons. The live input labels are not
programmatically associated and visibility buttons have no accessible name;
each visibility control is scoped to its input's immediate wrapper. No
generated IDs are used. Accessibility labeling remains a product gap.

## Forgot Password coverage

Each auth-flow case creates a fresh context with empty cookies and origins.
From `/login/`, button `Forgot password?` opens `/forgot-password/`.
Smoke checks heading `Forgot Password`, guidance, labeled Email textbox,
disabled `Send Reset Link`, and `Back to Sign In` returning to `/login/`.
Regression blurs an invalid email and checks `Please enter a valid email
address` and disabled Send Reset Link, then recovers using a unique reserved
`example.invalid` address. The message disappears and Send Reset Link enables;
it is never clicked. Clearing Email disables it again, then Back returns to
Sign In. No tokenized URL is opened.

## Guards, privacy and gaps

Browser work runs in a private child process outside Playwright Test's step
instrumentation. Parent tests receive only fixed stage labels and status
booleans. Child stdout/stderr are discarded; original errors, passwords,
tokens, response bodies and auth storage are never forwarded or attached.
Trace, video and screenshots are off; no HAR or storage export is created.
The child receives a minimal environment without account secrets or debug
controls. Existing admin storage is loaded privately for Account Settings;
neither the admin credentials nor first-login local secrets are read.

All non-GET/HEAD/OPTIONS requests are aborted; any portal write attempt fails
the case. Enabled Confirm and Send Reset Link clicks, and all form submits,
are additionally prevented and recorded across navigation as failures.
Service workers and downloads are disabled. Exact DEV origin, intended
project/session, one worker, zero retries, one repetition and artifacts off
are required. Contexts and browser are destroyed after each run.

Password changes, server-side current-password checks, submit-time mismatch
messages, reset-email delivery, token validity and tokenized reset forms are
outside this read-only coverage. No screenshots were attached to this request;
expectations were checked against live UI and public UI code instead.

## Reproduction and discovery

Run each command once with `--grep @smoke`, then once with `--grep @regression`:

```bash
npx playwright test tests/features/account-settings/account-settings.spec.ts --project=chromium --no-deps --workers=1 --retries=0 --repeat-each=1 --grep @smoke
npx playwright test tests/auth/forgot-password.spec.ts --project=auth-flow --workers=1 --retries=0 --repeat-each=1 --grep @smoke
```

Focused `--list` discovery (2 cases per file, 4 total; no controlled reset or setup):

```bash
npx playwright test tests/features/account-settings/account-settings.spec.ts --project=chromium --no-deps --workers=1 --retries=0 --repeat-each=1 --list
npx playwright test tests/auth/forgot-password.spec.ts --project=auth-flow --workers=1 --retries=0 --repeat-each=1 --list
```

Exact discovered titles:

- Account Settings @smoke @account-settings @readonly displays email and cancels Change Password
- Account Settings @regression @account-settings @readonly validates local password rules mismatch visibility and draft discard
- Forgot Password @smoke @forgot-password @auth @readonly loads form and returns to Sign In without requesting a link
- Forgot Password @regression @forgot-password @auth @readonly validates email and recovers without requesting a link

Typecheck and focused discovery passed. Whitespace checks covered tracked and
new source/documentation files. Changes remain uncommitted.
