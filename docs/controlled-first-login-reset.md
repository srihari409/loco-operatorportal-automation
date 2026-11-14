# Controlled first-login password reset — completed, never rerun

## 14 November 2026 final result

The user reported the controlled first-login reset **passed 1/1**. This is the
completed one-time result, not a run performed for the repeatable Account
Settings/Forgot Password work. The case is state-consuming and must **never
be rerun**. Leave its existing ignored one-time marker and local secret file
untouched; do not delete, recreate, rearm or repopulate them. The reset and
replacement-password access check are recorded as passed by that supplied
result; no credentials, tokens, bodies or storage are reproduced here.

The remaining sections retain the earlier implementation and review history.

This is a single state-consuming `@controlled @mutation @auth` case for DEV
user `bharatpgtestuser02@gmail.com`, organization `MYOEP5TTTCXK` only. It uses
the existing `auth-flow` project, which has no admin setup dependency.
`LoginPage`, the admin setup, `.env`, admin credentials, shared fixtures,
Playwright configuration and package scripts are unchanged.

## Review findings

GET-only inspection of the public DEV JavaScript found a mandatory **Set Your
Password** dialog, not a separate Update Password route. The URL may already
be `/dashboard/`, but the guard replaces dashboard content until completion.
The test requires no dashboard navigation/main content while the dialog is
present, including after Escape. Fields are New Password and Confirm New Password; the submit button
is Confirm. Rules are minimum eight characters, a number and supported special
character, and a password different from the current password.

The reset is a single UI submission to the password-change endpoint. The test
checks the resulting dashboard, destroys that browser context, then signs in
once with the replacement password in another completely fresh context. It
does not attempt another temporary-password login, avoiding a failed attempt
or account lockout risk.

## Local secrets — never put values in chat or version control

Historical preparation used `.env.first-login-reset.local` in the repository
root with owner-only permissions (`chmod 600`). The existing `.env.*` ignore
rule covers both this file and the one-time marker. The run is complete: leave
both untouched and never prepare another execution. Discovery/typecheck does
not create, open or populate either file.

Required keys (password values intentionally omitted):

```dotenv
FIRST_LOGIN_RESET_EMAIL=bharatpgtestuser02@gmail.com
FIRST_LOGIN_RESET_ORGANIZATION_ID=MYOEP5TTTCXK
FIRST_LOGIN_RESET_TEMPORARY_PASSWORD=
FIRST_LOGIN_RESET_NEW_PASSWORD=
```

The runtime refuses tracked, nonignored, symlinked or group/world-readable
secret files. It reads only this dedicated file, not the admin `.env`. The
new password must differ from the temporary one and satisfy the observed rules.

## Guards and sensitive-artifact isolation

- Explicit `RUN_CONTROLLED_FIRST_LOGIN_RESET=1` opt-in; otherwise skipped.
- Exact auth-flow project, DEV origin, email and organization; one worker,
  zero retries and one repetition, with debugging and artifacts off.
- Fresh contexts with empty storage and no admin storage-state loading.
- Live account preflight requires the exact DEV UI and API origins, a successful
  login for the exact email, and `default_password_reset_complete: false`
  before consumption. Missing/different email or reset flag fails closed.
  The recorded HTTP 201 creation response supplies the organization association
  for `MYOEP5TTTCXK` / organization-user `KW2A9T3TL19O`; it is not reverified
  by a live `/me/` response. This Brand-less organization has no Brand for the
  old `/me/` fallback. Auth `user_id` is not an organization-user ID and is not
  compared with `KW2A9T3TL19O`. The exact organization configuration guard remains,
  but it is a provisioning-evidence binding, not live organization verification.
- Network writes allow one exact temporary login, one exact password-change
  POST, and one replacement login only. Credentials and payload keys must match
  in memory. Other writes and third-party traffic are blocked.
- Immediately before the reset click, exclusive creation of ignored
  `.env.first-login-reset-bharatpgtestuser02.attempted` blocks concurrent/rerun
  consumption. The marker has no sensitive content and is never auto-deleted.
  The run is now complete: retain the marker and never rerun this case.
- Sensitive browser work runs in an isolated child process, outside the test
  runner's API-step, error-context and reporting instrumentation. No trace,
  screenshot, video, HAR, storage export or console forwarding is enabled.
  Child stdout/stderr are discarded; IPC carries only fixed stage/status/counts.
  Original exceptions, request/response bodies, passwords and tokens are never
  forwarded or attached. Browser state is destroyed on context/browser close.

Only the two login replies are parsed privately for email/reset flags; the
password-change response body is not read. No secret or browser storage reaches the
parent Playwright worker. No sensitive fixture, trace or attachment is produced.

## Selection and validation

Discovery only (safe; does not load secrets or start the child/browser):

```bash
npx playwright test tests/auth/first-login-password-reset.spec.ts --project=auth-flow --workers=1 --retries=0 --repeat-each=1 --list
npm run typecheck
git diff --check
```

Exact case: `DEV first-login password reset @controlled @mutation @auth bharatpgtestuser02@gmail.com`.
It has no smoke/regression tags and auth files are excluded from the routine
chromium project. An earlier run stopped at `identity`; the later completed
run is recorded above as **1/1 passed**. Live organization verification before
the first reset was unavailable; the organization association remains based
on the recorded provisioning evidence, not a live `/me/` verification.

Historical preparation checks passed: TypeScript typecheck, tracked/new-file whitespace
checks, and focused discovery (**1 test in 1 file**, auth-flow only, with no
admin setup selected). Discovery of this file with `@smoke|@regression` selected
**0 tests**. During those preparation-only checks, the dedicated secret file
was not read or created and no browser, account login, password change or
credential verification was executed. These historical checks precede the
completed 1/1 run reported above.

The one-time run is complete. Do not remove `--list` from discovery commands,
enable its opt-in flag again, or include this case in repeatable test runs.

## 13 November identity-binding review — do not reset

The recorded HTTP 201 provisioning response identified for this review binds
organization-user ID `KW2A9T3TL19O` to organization `MYOEP5TTTCXK` and the
dedicated email above. This is provisioning-record provenance supplied for
the review, not an organization association established by a live `/me/` read.
It must not be used to authorize a different login identity.

A separate isolated, login-only preflight privately compared response fields
without printing the response body, password, token, storage or observed ID:

| Check | Boolean |
|---|---|
| `login_succeeded` | true |
| `email_matches_expected` | true |
| `default_password_reset_complete_is_false` | true |
| `data.operator.user_id.present` | true |
| `data.operator.user_id.matches_provisioned_user_id` | false |
| `data.operator.operator_organization_user_id.present` | false |
| `data.operator_organization_user_id.present` | false |
| `password_change_submitted` | false |
| `one_time_test_rerun` | false |

At that review, the conditional authorization for an exact-ID guard was not
satisfied, so no such comparison was added. The mismatch must not be treated
as an equivalence between login user IDs and organization-user IDs. No actual
password-reset or replacement-password verification was performed in that review.

This review supersedes the earlier preparation-only execution notes: an
earlier controlled run was reported stopped at `identity`; it was not rerun
here. Typecheck and one-case auth-flow discovery passed after this documentation
update; no browser test was executed.

## Authorized provisioning-backed preflight update

The subsequent instruction explicitly authorizes reliance on the recorded
HTTP 201 creation response for the exact email, organization `MYOEP5TTTCXK`
and organization-user ID `KW2A9T3TL19O`. Accordingly, the unavailable live
organization lookup is removed. No auth-user/organization-user ID comparison
is made, and no live organization verification is claimed.

The guard checks the exact DEV origins, successful login, exact email and
first-login flag. It repeats the pre-reset account preflight immediately before
the existing exclusive marker and Confirm click. The single-write counter,
one-time marker, one-worker/no-retry/no-repeat guards and sensitive-output
isolation remain intact. Replacement login still requires the same exact email
and DEV origins and `default_password_reset_complete: true`; it no longer
requires a Brand-dependent `/me/` lookup either.

Only typecheck and focused `--list` discovery were run for this update. They
passed, with one auth-flow case selected and no admin setup dependency. The
browser test was not run, no additional login preflight was performed, and no
password change was submitted. No secret file or runtime response was read.
