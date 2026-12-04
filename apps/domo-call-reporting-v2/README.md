# domo-call-reporting-v2

Dealer-scoped call reporting dashboard (React + Vite + Tailwind + Recharts) for Domo Pro Code — Title Case column remap of `domo-call-reporting`.

**Dataset:** `aaa0438d-bcc3-45f3-90aa-9dc07c3e80b5`  
**Manifest alias:** `calls` (chosen in code — not assigned by Domo after card creation)

Column names are remapped in `src/lib/columns.js` (logical snake_case → Domo Title Case). Manifest `fields` aliases keep `/data/v1` queries on snake aliases; SQL uses backtick-quoted physical names.

## Skills

Project skills for agents (under `.cursor/skills/`):

- `domo-procode-app` — scaffold, manifest, publish, Tailwind shell
- `domo-procode-data` — `/data/v1`, SQL, selective queries
- `domo-procode-filters` — page filters vs embed pfilters

## Query flow

1. On load: distinct `dealer_code` + `dealer_name` via `groupby` (no full dataset pull)
2. Host filters via `domo.onFiltersUpdated`:
   - Page filter on `dealer_name` / `Dealer Name` (single) → auto-load, lock dropdown
   - Embed filter on `dealer_code` / `Dealer Code` (single) → auto-load, lock dropdown
   - Single visible dealer (PDP) → auto-select
3. After dealer scope: KPI aggregations + monthly stacked volume + call log (`limit=1000`)

Date filters and log timestamps use **`CalledAt`** (local). Month grain uses **`Year Month`**.

## Local development

```powershell
domo login
npm install          # at the repo root: this app is an npm workspace member
cd apps/domo-call-reporting-v2
npm run dev
```

The month pickers come from the shared `@wts/domo-ui` package (`shared/ui`).

Dev server: `http://localhost:5173`. It runs in the foreground, so run it as a background process.

Data calls need the app-instance UUID from the live card's iframe (`name="appFrame-<UUID-A>-<UUID-B>"`). Use `UUID-A` for the Call Reporting v2 card (`1075833125`). Do not use the numeric card ID. Copy `.env.example` to `.env.local` (git-ignored) and set `DOMO_PROXY_ID=<UUID-A>`; `vite.config.js` reads it. Keep it out of `public/manifest.json`, which is published. Check with `/data/v1/calls?limit=1`, which should return 200. Without `proxyId`, the plugin creates a temporary instance from the design `id`, and its data calls return 400.

Before restarting, free port 5173: `Get-NetTCPConnection -LocalPort 5173 -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }`.

See [docs/GETTING-STARTED.md](../../docs/GETTING-STARTED.md) section 6.

## Publish

```powershell
npm run domo:publish
```

### After publish (your steps in Domo)

1. Open the design in Asset Library
2. Create a **card** from the design
3. Confirm dataset mapping: alias **`calls`** → dataset `aaa0438d-bcc3-45f3-90aa-9dc07c3e80b5`
4. Open the card — select a dealer to load KPIs / chart / log
5. Copy published design `id` back into `public/manifest.json`

Bump `manifest.json` `version` before later publishes when you want to keep prior versions.
