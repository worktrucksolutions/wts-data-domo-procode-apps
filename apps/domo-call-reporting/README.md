# domo-call-reporting

Dealer-scoped call reporting dashboard (React + Vite + Tailwind + Recharts) for Domo Pro Code.

**Dataset:** `bac69870-29b8-4382-acf3-6e19ec117faf`  
**Manifest alias:** `calls` (chosen in code — not assigned by Domo after card creation)

## Skills

Project skills for agents (under `.cursor/skills/`):

- `domo-procode-app` — scaffold, manifest, publish, Tailwind shell
- `domo-procode-data` — `/data/v1`, SQL, selective queries
- `domo-procode-filters` — page filters vs embed pfilters

## Query flow

1. On load: distinct `dealer_code` + `dealer_name` via `groupby` (no full dataset pull)
2. Host filters via `domo.onFiltersUpdated`:
   - Page filter on `dealer_name` (single) → auto-load, lock dropdown
   - Embed filter on `dealer_code` (single) → auto-load, lock dropdown
   - Single visible dealer (PDP) → auto-select
3. After dealer scope: KPI aggregations + monthly stacked volume + call log (`limit=1000`)

## Local development

```powershell
cd apps/domo-call-reporting
domo login
npm install
npm run dev
```

Requires a published design `id` in `public/manifest.json` so `@domoinc/ryuu-proxy` can create a temporary instance.

## Publish

```powershell
npm run domo:publish
```

Design id is already in `public/manifest.json`: `12ac2d84-b9ee-4906-8296-c54743b09c38`  
Asset Library: https://worktrucksolutions.domo.com/assetlibrary?designId=12ac2d84-b9ee-4906-8296-c54743b09c38

### After publish (your steps in Domo)

1. Open the design in Asset Library (link above)
2. Create a **card** from the design
3. Confirm dataset mapping: alias **`calls`** → dataset `bac69870-29b8-4382-acf3-6e19ec117faf`
4. Open the card — select a dealer to load KPIs / chart / log
5. Optional for local proxy: copy numeric card id from the URL into `public/manifest.json` as `cardId`

Bump `manifest.json` `version` before later publishes when you want to keep prior versions.
