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
cd apps/domo-call-reporting-v2
domo login
npm install
npm run dev
```

Requires a published design `id` in `public/manifest.json` so `@domoinc/ryuu-proxy` can create a temporary instance (added after first `domo publish`).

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
