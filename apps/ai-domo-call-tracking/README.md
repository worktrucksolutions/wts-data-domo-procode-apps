# domo-call-tracking

Dealer-scoped call tracking dashboard (React + Vite + Tailwind + Recharts) for Domo Pro Code. Copy of `domo-call-reporting-v2` repointed at a new dataset with Domo's default upper-snake column aliases.

**Dataset:** `c6ee2869-8010-4b01-87af-4c9e2e218559`  
**Manifest alias:** `calls` (chosen in code — not assigned by Domo after card creation)

## Column mapping

`src/lib/columns.js` maps logical snake_case keys (used across the app) to physical dataset columns. `/data/v1` uses the Domo default alias (`Call Category` → `Call_Category`); SQL uses backtick-quoted physical names. `public/manifest.json` `fields` lists every dataset column with that alias.

| Logical key | Physical column | Manifest alias |
|---|---|---|
| `call_datetime` | `CalledAt` | `CalledAt` |
| `year_month` | `Year Month` | `Year_Month` |
| `contact_name` / `contact_phone` / `contact_city` | `Contact Name` / `Contact Phone` / `Contact City` | `Contact_Name` / `Contact_Phone` / `Contact_City` |
| `ctm_id` | `CTM ID` | `CTM_ID` |
| `dealer_code` / `dealer_name` | `Dealer Code` / `Dealer Name` | `Dealer_Code` / `Dealer_Name` |
| `call_category` / `call_status` | `Call Category` / `Call Status` | `Call_Category` / `Call_Status` |
| `talk_time`, `summary`, `contact_state` | same names | `Talk_Time`, `Summary`, `Contact_State` |

## Columns not in the manifest

Unused by the code and absent from the dataset (vs `domo-call-reporting-v2`): `dealer_id`, `audio_url`, `transcription_url`, `months_ago`, `days_ago`.

## Skills

Project skills for agents (under `.cursor/skills/`):

- `domo-procode-app` — scaffold, manifest, publish, Tailwind shell
- `domo-procode-data` — `/data/v1`, SQL, selective queries
- `domo-procode-filters` — page filters vs embed pfilters

## Query flow

1. On load: distinct `dealer_code` + `dealer_name` via `groupby` (no full dataset pull)
2. Host filters via `domo.onFiltersUpdated`:
   - Page filter on `Dealer_Name` (single) → auto-load, lock dropdown
   - Embed filter on `Dealer_Code` (single) → auto-load, lock dropdown
   - Single visible dealer (PDP) → auto-select
3. After dealer scope: KPI aggregations + monthly stacked volume + call log (`limit=1000`)

Date filters and log timestamps use **`CalledAt`**. Month grain uses **`Year Month`**.

## Local development

```powershell
cd apps/ai-domo-call-tracking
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
3. Confirm dataset mapping: alias **`calls`** → dataset `c6ee2869-8010-4b01-87af-4c9e2e218559`
4. Open the card — select a dealer to load KPIs / chart / log
5. Copy published design `id` back into `public/manifest.json`

Bump `manifest.json` `version` before later publishes when you want to keep prior versions.
