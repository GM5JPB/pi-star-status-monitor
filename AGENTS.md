# Project Guidance

## User Preferences

- Public status dashboard with no sign-in: never add a sign-in button or protected route.
- Show status as text badges (Online/Offline) plus last-seen text, not colour alone.
- No sign-in: the app stays open to anyone; never wire InternetIdentity sign-in UI.
- Status comes from polling each device's configured status endpoint over HTTP.
- Status comes from reports the devices push to the app; each installation shows its own report URL for device setup.
- An installation with no report for 5 minutes shows Offline while keeping its last successful report time.
- Show the report URL as a complete, copyable cron command on each installation card.
- No sign-in: anyone can add, edit and remove installations.
- The report URL must be reachable over the public internet by a device or cron job.
- The public status dashboard stays visible without sign-in; only management and the report URL/cron command are owner-only.
- The report URL must remain reachable by devices and cron jobs without sign-in.
- Offline alerts are delivered by email only; no SMS or push channel.
- The public status dashboard stays visible without sign-in and unchanged; the report URL keeps accepting unauthenticated POSTs.
- Alerts are delivered by email only; no SMS or push channel.
- The public status dashboard (online/offline badge, last-seen, uptime graph) stays visible without sign-in and unchanged.
- The per-installation report URL keeps accepting unauthenticated POSTs from devices and cron jobs.
- Keep the public status dashboard visible without sign-in and unchanged when working on alerts.
- Alerts are delivered by email only; no SMS or push channels.
- The SMTP gateway settings belong in the owner-gated alerts area next to the alert email address and Test Alert; the password is never shown back.
- The alert email "from" address belongs in the owner-gated alerts area next to the alert email address, SMTP gateway and Test Alert; leaving it empty keeps the app's default sender.
- Keep the public status dashboard, owner sign-in gating, per-installation report URLs and cron commands, and the uptime graph intact in every change.
- The app does not use email alerting; the email extension may stay enabled on the project but must not be used for alerts.

## Accepted Requirements

[Filled after each deployed build — what the user asked for and the build delivered]

## Verified Commands

- **typecheck**: `pnpm typecheck`
- **fix**: `pnpm fix`
- **build**: `pnpm build`

## Learnings

- Alert settings success/error feedback is inline text in AlertSettingsForm.tsx (output + role=alert paragraph), not a toast.
- A test-alert mutation needs no query invalidation; render its outcome from the mutation result.
- Alert emails go through the platform email extension: src/backend/lib/alerts.mo calls EmailClient.sendServiceEmail("no-reply", [recipient], subject, body); delivery needs the platform-injected integrations gateway, so surface #err as a failed send instead of trapping.
- Offline alert evaluation is owner-driven: the dashboard calls evaluateAlerts on each installations refresh (no canister timer), and alertedAt is set only on a successful send so failed sends retry.
- Test Alert success text comes from the backend result message (it already embeds the recipient address); render result.message rather than rebuilding the address in the form.
- Local e2e specs persist in tests/e2e/specs; check the exact on-screen copy (the app header is "Pi-Star Status", not the project name) before writing expectText checks.
- SMTP gateway settings live on AlertSettings (smtpHost, smtpPort, smtpUsername, smtpPassword) with migration 00000006; AlertSettingsView exposes host/port/username plus hasPassword and gatewayConfigured and never the password.
- saveSmtpGateway keeps the stored password when the submitted password is empty, which is how the masked form only replaces it on a new entry; clearSmtpGateway falls back to the platform email sender.
- SMTP delivery uses caffeineai-http-outcalls to an SMTP-over-HTTP relay with Basic auth and a shared transform declared in main.mo; wrap OutCall.httpRequest in try/catch so an unreachable gateway returns #err instead of trapping the canister call.
- A canister reject reaches the frontend mutation onError as a generic message; returning TestAlertResult { sent=false; message } shows the owner the real reason.
- e2e flows that press Test Alert with an SMTP gateway saved must check the outcome message prefix (e.g. "Test alert failed:"), not the button label, and the local sandbox cannot reach a real relay so the failure reason is the expected outcome.
- AlertSettings.fromAddress (empty = not set) is added by migration 00000007; AlertSettingsView exposes it and the owner-only setFromAddress(fromAddress) setter clears on empty and traps 'Invalid email address' on bad input.
- The platform email sender is <localpart>@<app domain>, so deliver() in lib/alerts.mo derives the local part from the configured from address for the platform path and passes the full address to the SMTP relay; empty falls back to 'no-reply'.
- The from-address field lives in AlertSettingsForm.tsx with its own save button and inline 'From address saved.' output; the existing alert email, SMTP gateway and Test Alert copy must stay unchanged.
- A Test Alert flow needs an alert email address saved first, otherwise the backend returns 'No alert email address is configured.' and no send outcome is shown.
- A signed-out visitor flow cannot open /alerts: the app renders only the public dashboard with a sign-in button, so a visitor flow must check the dashboard screen instead of navigating to the alerts page.
- Removing alert stable vars and Installation.alertedAt needs a new migration whose OldActor matches the previous migration's NewActor; keep earlier migrations in the chain (check-limit 1, check-stable deployed/backend.most).
- The api-documentation feature template refuses a customized api-doc.mo; write the escaped Markdown literal directly in src/backend/mixins/api-doc.mo.
- Generated bindings (src/frontend/src/backend.ts, backend.d.ts, declarations/backend.did.*, src/backend/dist/backend.did) are regenerated with pnpm bindgen after backend changes; never hand-edit them.
- Frontend routing is a manual pathname check in src/frontend/src/App.tsx; there is no TanStack Router.
- The ui/alert-dialog and ui/alert components are generic UI primitives, unrelated to email alerts.
- The uptime graph buckets InstallationView.history (public listInstallations) into 96 fifteen-minute segments over 24 hours in src/frontend/src/lib/uptime.ts; segments with no report render as unknown, never offline.
- hasEnoughHistory now requires at least 2 reports, so a device that reported twice within the last hour renders the graph instead of the not-enough-history state.
- The uptime graph caption must keep the literal text "15-minute segments" and the window label "Last 24 hours"; an existing e2e spec asserts "Last 24 hours".
- The backend only stores online=true report entries; offline is inferred from gaps in report history, so graph states are derived entirely on the frontend.
