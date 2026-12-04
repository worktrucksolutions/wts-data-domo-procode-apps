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

Two patterns, depending on the app:

- **Vite apps with the ryuu-proxy plugin** (`vite.config.js` imports `@domoinc/ryuu-proxy`): `npm install` (at the repo root for workspace apps such as `domo-call-reporting-v2`, which use the shared `@wts/domo-ui` package; inside the app folder otherwise), then `npm run dev` in the app folder → `http://localhost:5173`. Data queries go through the plugin, so they need `proxyId` (section 6). Current examples: `domo-call-reporting-v2`, `domo-call-reporting`, `react-charts`, `ai-domo-call-tracking`.
- **Apps without the plugin** (for example `html-table-brick`, `"dev": "domo dev"`): `domo dev` → `http://localhost:3000`.

- UI hot-reloads on file changes
- Data queries need a published app + `proxyId` (section 6)
- The Vite dev server stays running in the foreground. Stop it before restarting; on Windows, `Get-NetTCPConnection -LocalPort 5173 -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }`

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

`proxyId` is the **domoapps app-instance UUID**, not the numeric card ID from `/kpis/details/{id}`. The proxy rejects the card ID; its error hint says the value must be the domoapps iframe UUID.

1. Open the live card in Domo (`/kpis/details/{cardId}`) and open browser devtools
2. Find the app `<iframe>` in the Elements panel. Its `name` attribute looks like `appFrame-<UUID-A>-<UUID-B>`
3. Set it to one of the UUIDs and test it. Prefer the git-ignored env file so it never lands in a commit or a published manifest. Copy `.env.example` to `.env.local` in the app folder:

```
DOMO_PROXY_ID=UUID-A
```

`domo-call-reporting-v2` reads `DOMO_PROXY_ID` in `vite.config.js` and uses it over the manifest. Apps whose `vite.config.js` doesn't read it yet still take `"proxyId": "UUID-A"` from the manifest (next to `"id"`); don't commit that.

4. Restart the dev server, then check the proxy directly. Use your dataset alias from `datasetsMapping`:

```powershell
Invoke-WebRequest -UseBasicParsing 'http://localhost:5173/data/v1/calls?limit=1'
```

A 200 response with a JSON `columns` array means it's working. If you get 400 with an empty body, try the other UUID. If neither works, the instance may not have the dataset mapped.

**Without `proxyId`** the Vite plugin creates a temporary app instance from `manifest.id` and logs its UUID. In our test, every data call against that temporary instance returned 400, so don't rely on it for data.

Required for data, AppDB, Workflows, and Code Engine during local dev. Run `domo login` first. If the dev server reports "No Domo CLI login found" or "Domo session expired", log in again.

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
