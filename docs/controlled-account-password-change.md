# Controlled Account Settings password change — implemented, unexecuted

This separate `@controlled @mutation @auth` case is for DEV account
`bharatpgtestuser02@gmail.com`. It does not import, select, run, read the secrets
of, or modify the completed first-login reset case. Its first-login secret and
one-time marker remain untouched. No smoke/regression tags are present.

## Read-only inspection and implementation validation

Live inspection used the existing admin session with all non-read requests
blocked. Account Settings → Change Password has Current Password, New Password
and Confirm New Password fields, each initially empty, masked and limited to
20 characters. Confirm starts disabled. The rules are minimum eight characters,
a number plus a supported special character, and a password different from the
current password. Cancel closed the form; no submission or portal API write
was attempted. This inspection did not log into the dedicated account.

Public UI code references `POST https://operator-dev.getloconow.com/api/v1/operator/password/change/`
with fields `current_password`, `new_password`, `confirm_password`. The new runner
guards that exact origin, path, method and key set, comparing values privately.
The endpoint was not called to inspect it. Its response status is checked at
execution; its response body is never read or logged.

The implementation has passed typecheck and focused discovery only; the new
mutation has **not run** and has no passing browser result. The account's latest
reported state remains the successful first-login reset (1/1), with that run's
replacement password current. This work does not independently reverify it.

## Dedicated local secret

Before any separately authorized execution, locally create
`.env.account-password-change.local` at repository root, owned by the current
user with exact mode `600`. The existing `.env.*` rule ignores it. Populate
these keys without putting values in chat, shell history, tracked files or logs:

```dotenv
ACCOUNT_PASSWORD_CHANGE_EMAIL=bharatpgtestuser02@gmail.com
ACCOUNT_PASSWORD_CHANGE_ORGANIZATION_ID=MYOEP5TTTCXK
ACCOUNT_PASSWORD_CHANGE_CURRENT_PASSWORD=
ACCOUNT_PASSWORD_CHANGE_NEXT_PASSWORD=
```

CURRENT must be the **replacement password from the successful first-login
reset**, not its temporary password. Supply it privately from the operator's
secure local record. This runner does not automatically copy or open the
first-login secret. NEXT must be distinct, 8–20 characters, include a digit and
one of the special characters supported by the observed form. CURRENT must
fit the form's 20-character limit too; truncation fails closed.

No dedicated secret file or marker is created during typecheck/discovery.
At execution the file must be regular, nonsymlinked, owner-only, ignored and
untracked. A nonempty CURRENT is validated by one login before mutation.

Organization `MYOEP5TTTCXK` / organization-user `KW2A9T3TL19O` is associated with
this email by the recorded HTTP 201 provisioning evidence. This is **not live
organization verification**; no Brand-dependent `/me/` assertion or comparison
between auth user ID and organization-user ID is made. Login must return the
exact email and `default_password_reset_complete: true`, and Account Settings
must display that same email before submission.

## Execution guards and intended result

- Separate opt-in `RUN_CONTROLLED_ACCOUNT_PASSWORD_CHANGE=1`, auth-flow project,
  exact DEV base URL `https://operator-dev.loco.com`, one worker, zero retries,
  one repetition, debugging and sensitive artifacts off.
- Private child process with a minimal environment; no inherited debug controls
  or NODE_OPTIONS. Parent receives only fixed stage labels, booleans and counts.
  Original exceptions and child stdout/stderr are discarded. No screenshot,
  trace, video, HAR, response-body logging, console forwarding or auth-storage
  export is enabled. No existing admin storage is loaded by this case.
- Two fresh contexts: one exact current-password login, followed by one exact
  next-password login after closing the first session. Each successful login
  must identify the exact email, completed first-login flag and dashboard.
- Only those two login POSTs and **one** armed password-change POST are allowed.
  Other portal writes fail closed; third-party traffic is blocked. Exact login
  payloads and password values are compared only in child memory. The change
  response body is not parsed; login replies are privately parsed for identity.
- Immediately before the sole Confirm click, exclusive `wx` creation of ignored
  `.env.account-password-change-bharatpgtestuser02.attempted` at mode `600`
  prevents concurrent/repeated consumption. Any existing marker, including a
  dangling symlink, blocks execution. It is never auto-deleted.
- No old-password rejection login is attempted: lockout policy is unknown.
  No automatic password restoration or second change is performed.

Intended success state: NEXT is the account password, a fresh NEXT login has
passed, first-login reset remains complete, and both contexts are closed.
The marker contains only fixed progress lines: `change_attempted`, then
`change_response_ok`, then `next_login_verified`. These are local checkpoints,
not credentials, and are not substitutes for the final test result.

After a confirmed full success, privately update this new local file so CURRENT
becomes the just-verified NEXT and clear NEXT. Keep mode `600` and Git ignore
coverage; never print or commit values. This update is manual, **not performed
by the test**. Leave the attempt marker in place so the same case cannot rerun.
Do not change the first-login local secret or marker. No local secret update
or final-password change is claimed by this implementation-only work.

## Partial failure

Stop; do not rerun or delete either one-time marker. A failure before this new
marker exists means this runner has not armed a password change, but a login
may have been attempted; do not repeat failed logins blindly. Once the marker
exists, assume the change may have succeeded even if the response was lost,
the dialog did not close or the next login failed. Keep both secret values
privately available until account state is reconciled. Do not automatically
promote NEXT, revert the password, try both passwords, or clear the marker.
Use authorized account recovery/support to establish the current state and
any lockout policy; additional login/change attempts need separate review.
Any later rotation should be explicitly authorized with a new reviewed plan.

## Discovery only — do not execute now

```bash
npm run typecheck
npx playwright test tests/auth/account-password-change.spec.ts --project=auth-flow --no-deps --grep 'DEV Account Settings password change' --grep-invert '@smoke|@regression' --workers=1 --retries=0 --repeat-each=1 --list
```

Expected discovery: one case in one file, no setup or first-login reset:
`DEV Account Settings password change @controlled @mutation @auth bharatpgtestuser02@gmail.com`.
Leave the opt-in unset and retain `--list` during review. Routine read-only
selections exclude `@controlled|@mutation`; this case is separately selectable.
