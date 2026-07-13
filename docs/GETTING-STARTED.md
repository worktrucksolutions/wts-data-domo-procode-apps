# Getting Started — Local Pro Code Development

End-to-end workflow for building Domo apps in this workspace with the [Domo CLI](https://www.domo.com/docs/portal/Apps/App-Framework/Tools/domo-CLI).

## 1. One-time setup

```powershell
# From repo root
npm install -g ryuu
.\scripts\setup.ps1
```

Copy `.env.example` to `.env` for MCP (see [DOMO-MCP.md](./DOMO-MCP.md)).

## 2. Create a new app

**Option A — Official scaffold (recommended)**

```powershell
domo init apps/sales-dashboard
cd apps/sales-dashboard
```

Choose a template when prompted (hello world, map chart, etc.).

**Option B — Copy starter**

```powershell
Copy-Item -Recurse apps\_starter apps\my-app
cd apps\my-app
# Edit manifest.json — set name, version, mapping
```

## 3. Configure manifest.json

Minimal example:

```json
{
  "name": "My App",
  "version": "0.0.1",
  "size": { "width": 4, "height": 3 },
  "fullpage": false,
  "mapping": [],
  "ignore": ["**/*.md", "node_modules/**"]
}
```

After first publish, Domo adds an `id` field—copy it back into your source manifest.

### Dataset mapping

```json
"mapping": [
  {
    "alias": "sales",
    "dataSetId": "YOUR-DATASET-UUID",
    "fields": [
      { "alias": "amount", "columnName": "Sales Amount" },
      { "alias": "customer", "columnName": "Client Name" }
    ]
  }
]
```

Use Cursor + MCP to discover dataset IDs and column names, or find them in Domo **Data Center**.

## 4. Local development

```powershell
domo dev
# Open http://localhost:3000
```

- UI hot-reloads on file changes
- Data queries require a published app + `proxyId` (next section)

### Thumbnail

Add `thumbnail.png` (300×300) before creating cards from your app design.

## 5. First publish

```powershell
domo publish
```

- Copy `id` from published output into your source `manifest.json`
- Create a **card** from the app design in Domo
- Wire datasets to the card

## 6. Enable live data (proxyId)

1. Open the card in Domo
2. Copy the card ID from the URL: `/kpis/details/{proxyId}`
3. Add to manifest:

```json
{
  "id": "your-design-id",
  "proxyId": "your-card-id"
}
```

4. Restart `domo dev` — `domo.data.query('alias')` now proxies through the card

Required for AppDB, Workflows, and Code Engine during local dev.

## 7. Versioning

Increment **`manifest.json` → `version`**, not `package.json`, before publish when you want to keep prior versions:

```json
{ "version": "0.0.2" }
```

Same version → overwrites existing design version in Domo.

## 8. React / Vite apps

For SPA frameworks:

- Put `manifest.json` in `public/` so the build copies it to `dist/`
- Use `@domoinc/ryuu-proxy` with Express/Vite dev server
- Set GitHub Actions `publish-dir` to `dist`

See [templates/README.md](../templates/README.md).

## 9. Deploy from CI

Copy `.github/workflows/domo-publish.yml.example` and configure secrets. See root [README.md](../README.md).

## Checklist

- [ ] Domo CLI installed and logged in
- [ ] App scaffolded under `apps/`
- [ ] `manifest.json` name, version, size configured
- [ ] `thumbnail.png` added
- [ ] First `domo publish` completed; `id` saved
- [ ] Card created; `proxyId` set
- [ ] MCP configured for Cursor ([DOMO-MCP.md](./DOMO-MCP.md))
- [ ] Version bumped before each production publish
