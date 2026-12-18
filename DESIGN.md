# Design Brief

## Direction

Control-Room Ledger — a compact, precise Pi-Star reachability console that reads like a well-built network status board, not a marketing page.

## Tone

Utilitarian precision with editorial calm: hairline borders, mono data accents, and a single deep-ocean primary keep attention on status, not decoration.

## Differentiation

Each installation card carries a colored status rail plus a text-labeled pill, so online vs offline is legible at a glance even for color-blind viewers.

## Color Palette

| Token      | OKLCH           | Role                                   |
| ---------- | --------------- | -------------------------------------- |
| background | 0.975 0.006 240 | cool off-white page                    |
| foreground | 0.19 0.02 250   | near-black slate text                  |
| card       | 1.0 0 0         | white installation cards               |
| primary    | 0.44 0.11 245   | deep ocean buttons, focus ring         |
| accent     | 0.55 0.1 195    | cool teal highlights, active states    |
| muted      | 0.955 0.008 240 | summary strip, footer, secondary fills |
| success    | 0.55 0.15 155   | Online badge + rail                    |
| destructive| 0.55 0.2 25     | Offline badge + rail, Remove action    |

## Typography

- Display: Space Grotesk — app title, installation names, dialog titles
- Body: DM Sans — subtitles, notes, buttons, labels
- Mono: Geist Mono — HTTP addresses, last-seen timestamps, summary counts
- Scale: title `text-3xl md:text-4xl font-bold tracking-tight`, card name `text-lg font-semibold`, label `text-xs font-semibold uppercase tracking-widest text-muted-foreground`, body `text-sm`

## Elevation & Depth

Flat base with two shadow tiers: `shadow-subtle` on cards and header, `shadow-elevated` on dialogs and the primary button hover; depth comes from hairline borders, not heavy blur.

## Structural Zones

| Zone    | Background      | Border        | Notes                                              |
| ------- | --------------- | ------------- | -------------------------------------------------- |
| Header  | `bg-card`       | `border-b`    | sticky top bar, title+summary left, actions right  |
| Content | `bg-background` | —             | centered max-w-3xl column, summary strip `bg-muted/50` |
| Footer  | `bg-muted/40`   | `border-t`    | info icon + polling cadence line, small muted text |

## Spacing & Rhythm

Centered `max-w-3xl` column with `px-4 sm:px-6`; 24px gap between header and list, 12px between cards, 16–20px inner card padding, 8px micro-gaps inside rows.

## Component Patterns

- Buttons: `rounded-md`, primary deep-ocean solid, secondary white ghost with border, destructive outline red; hover lifts to `shadow-elevated`, `transition-smooth`
- Cards: `rounded-xl` white, 1px `border-border`, `shadow-subtle`, 4px status rail via inset shadow
- Badges: full pill, `bg-success/12 text-success` or `bg-destructive/12 text-destructive`, leading dot, always text "Online"/"Offline"
- Dialogs: `rounded-xl`, `shadow-elevated`, title in display font, inline field errors in `text-destructive text-xs`

## Motion

- Entrance: list cards `animate-fade-in` staggered 0.35s ease
- Hover: card border darkens + `shadow-elevated`, 0.3s smooth
- Decorative: online dot `animate-pulse-dot`, refresh icon `animate-spin-slow` while polling

## Constraints

- No sign-in, account menu, avatars, or protected routes anywhere
- Status color never the only signal — always paired with text label
- Token-only styling: no hex/rgb literals or arbitrary color classes in components
- Light and dark themes both fully tuned; AA+ contrast in each

## Copy Deck (verbatim, for frontend + tests)

- Title: `Pi-Star Status` · Subtitle: `Live reachability for your Pi-Star installations`
- Summary: `{n} installations · {m} online` (singular: `1 installation`)
- Header actions: `Check now` (secondary), `Add installation` (primary)
- Badges: `Online`, `Offline` · Last seen: `Last seen {relative}` / `Never seen`
- Card actions: `Edit`, `Remove`
- Empty state: `No installations yet` / `Add your first Pi-Star installation to start monitoring it.`
- Add dialog: title `Add installation`, desc `Track a Pi-Star device by its HTTP address.`
- Edit dialog: title `Edit installation`, desc `Update this installation's details.`
- Fields: `Name` (placeholder `e.g. Kitchen Pi-Star`), `HTTP address` (placeholder `https://pistar.local`), `Note (optional)`
- Dialog buttons: `Save`, `Cancel`
- Validation: `Name is required.` / `HTTP address is required.` / `Enter a valid HTTP address.`
- Remove dialog: title `Remove installation?`, body `This will stop monitoring "{name}". This action cannot be undone.`, buttons `Remove`, `Cancel`
- Footer: `Status comes from polling each device's address about once a minute.`

## Signature Detail

The left status rail — a 4px vertical inset stripe on every card — turns the list into a scannable status ledger at a glance.

## Offline Alerts Surface (w-offline-alerts)

Owner-only settings surface. Reuses every token above; introduces NO new colors, fonts, or shadows. Route `/alerts`; no router today, so render it from `App.tsx` on `window.location.pathname === "/alerts"` (or a small hash/state switch), keeping `/` as the dashboard.

### Entry point (dashboard header)

- Signed-in owner sees a ghost text link labelled exactly `Alerts` in the header actions row, placed between `Check now` and `Add installation`: `<a href="/alerts">Alerts</a>` styled as secondary ghost button (`rounded-md border border-border bg-card text-sm font-medium text-foreground hover:bg-muted transition-smooth`). Active state on `/alerts` uses `text-accent` + `underline underline-offset-4`.
- Signed-out visitor sees NO `Alerts` link at all (not disabled, not hidden-with-text — simply absent). Public dashboard badge/last-seen/uptime graph unchanged.

### Signed-out on `/alerts` (gated view)

- Centered card, `max-w-md`, `rounded-xl border border-border bg-card shadow-subtle p-8 text-center`.
- Title (display font, `text-xl font-semibold`): `Owner sign-in required`
- Body (`text-sm text-muted-foreground`): `Alerts are only available to the signed-in owner. The public status dashboard stays open to everyone.`
- Action: `Sign in` button (primary) — reuses the existing SignInButton; if the app exposes none, render a plain link back to dashboard.
- Secondary link (`text-sm text-muted-foreground underline underline-offset-4`): `Back to dashboard` → `/`.
- Copy is stable e2e text: `Owner sign-in required`, `Sign in`, `Back to dashboard`.

### Page shell (owner view)

- Same header as dashboard (title, summary, `Check now`, `Add installation`, `Alerts` active) so the surface feels continuous.
- Content column `max-w-3xl px-4 sm:px-6 py-8`, `animate-fade-in`.
- Page heading (display, `text-3xl md:text-4xl font-bold tracking-tight`): `Alerts`
- Subtitle (`text-sm text-muted-foreground`): `Email notifications when an installation goes offline.`
- Two stacked cards, 20px gap.

### Section 1 — Alert email card

- Card `rounded-xl border border-border bg-card shadow-subtle p-6`.
- Eyebrow label (`text-xs font-semibold uppercase tracking-widest text-muted-foreground`): `Alert email`
- Field label (`text-sm font-medium`): `Email address`
- Input: `type="email"`, placeholder `owner@example.com`, full width, `rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-ring`.
- Helper text (`text-xs text-muted-foreground`): `We send one email when a device has not reported for more than 30 minutes.`
- Primary button (`rounded-md bg-primary text-primary-foreground text-sm font-medium px-4 py-2 hover:shadow-elevated transition-smooth`): `Save email`
- States (all inline, below the input):
  - Saving: button shows `Saving…`, disabled.
  - Success (green): `Email saved.` — `text-sm text-success`, rendered with a leading check; also `role="status"`.
  - Invalid empty: `Enter an email address.` — `text-xs text-destructive`.
  - Invalid format: `Enter a valid email address.` — `text-xs text-destructive`.
  - Save failure: `Could not save email. Try again.` — `text-xs text-destructive`.
- When no address is set yet, input empty and helper reads the same; success line hidden.

### Section 2 — Alert history card

- Card same treatment. Header row: eyebrow `Alert history` + muted count on the right (`text-xs font-mono text-muted-foreground`), e.g. `3 alerts`.
- Table (rows separated by `border-b border-border/60`, no vertical rules):
  - Column headers (`text-xs font-semibold uppercase tracking-widest text-muted-foreground`): `Installation` · `Went offline` · `Email`
  - Row: installation name (`text-sm font-semibold`), went-offline timestamp (`text-sm font-mono tabular-nums text-muted-foreground`), status pill.
  - Status pills (full pill, leading dot, always text — never color alone):
    - Sent: `bg-success/12 text-success` → `Sent`
    - Failed: `bg-destructive/12 text-destructive` → `Failed`
    - Pending: `bg-muted text-muted-foreground` → `Pending`
- Empty state (centered, `py-10 text-center`): title `No alerts yet` (`text-sm font-semibold`), body `We'll list each offline alert here once a device misses the 30-minute window.` (`text-xs text-muted-foreground`).
- Footer note (`text-xs text-muted-foreground`): `One alert per offline episode. A new alert fires only after the device reports again.`

### Copy deck (verbatim, stable e2e targets)

- Entry link: `Alerts`
- Gate title: `Owner sign-in required` · Gate action: `Sign in` · Gate back: `Back to dashboard`
- Page heading: `Alerts` · Subtitle: `Email notifications when an installation goes offline.`
- Email card: eyebrow `Alert email` · label `Email address` · helper `We send one email when a device has not reported for more than 30 minutes.` · button `Save email`
- Email states: `Email saved.` / `Enter an email address.` / `Enter a valid email address.` / `Could not save email. Try again.`
- History card: eyebrow `Alert history` · columns `Installation`, `Went offline`, `Email` · pills `Sent`, `Failed`, `Pending`
- History empty: `No alerts yet` / `We'll list each offline alert here once a device misses the 30-minute window.`
- History footer: `One alert per offline episode. A new alert fires only after the device reports again.`

### Constraints for this surface

- Owner-only: gate on admin role; signed-out visitors never see the `Alerts` link and get the gate card on `/alerts`.
- Public dashboard markup/behavior must not change (badge, last-seen, uptime graph stay identical).
- Token-only styling; reuse existing success/destructive/accent tokens; no new hex or arbitrary color classes.
- Email-only channel; no SMS/push controls anywhere in this surface.
