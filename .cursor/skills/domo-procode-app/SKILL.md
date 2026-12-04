---
name: domo-procode-app
description: >-
  Scaffold, style, and publish Domo Pro Code React/Vite apps (ryuu.js, manifest,
  datasetsMapping, Vite dist publish, Tailwind card UI). Use when creating a new
  Pro Code app, editing public/manifest.json, publishing with domo publish,
  setting up ryuu-proxy local dev, or styling Domo card layouts.
---

# Domo Pro Code app checklist

Load this skill when building or publishing a React Pro Code app in this monorepo.

## Layout

- Each app lives under `apps/<app-name>/` with its own Vite project.
- Stack: React + Vite + `ryuu.js` (+ optional `@domoinc/ryuu-proxy` for local data).
- Exemplars: `apps/domo-call-reporting`, `docs/GETTING-STARTED.md`, `templates/README.md`.

## Manifest checklist

- Put `manifest.json` in `public/` so Vite copies it into `dist/`.
- Use **`datasetsMapping`** (not `mapping`):

```json
{
  "name": "my-app",
  "version": "0.0.1",
  "fullpage": true,
  "datasetsMapping": [
    { "dataSetId": "<uuid>", "alias": "myAlias", "fields": [] }
  ],
  "ignore": ["**/src/**", "node_modules/**", "**/*.md", "scripts/**"]
}
```

- **You choose the alias** in code and manifest. Domo does not assign one after card creation. Keep `DATASET_ALIAS` ≡ `datasetsMapping[].alias`.
- After first `domo publish`, persist design `id` in source `public/manifest.json`.
- Bump **`manifest.json` `version`** before republish when you want version history (`package.json` version is unrelated).
- `ignore` must exclude `src/**` and `node_modules/**` so only built `dist/` assets ship.
- Local ryuu-proxy needs a UUID **`proxyId`** (the domoapps app-instance UUID), not the numeric card ID from `/kpis/details/{id}`. Find it in the app iframe's `name` attribute (`appFrame-<UUID-A>-<UUID-B>`). Both UUIDs appear there; for `domo-call-reporting-v2` card `1075833125`, `UUID-A` returned data and was used. Verify by calling the dev server's `/data/v1/<alias>?limit=1` and expecting 200 with a `columns` array. Keep it out of git: put it in the app's git-ignored `.env.local` as `DOMO_PROXY_ID` (copy `.env.example`); `domo-call-reporting-v2`'s `vite.config.js` reads it and overrides the manifest. Never commit it in `public/manifest.json`, and don't ship it in a published manifest.
- Without `proxyId`, the plugin creates a temporary instance from `manifest.id`. Its data calls returned 400 in our test. Don't use it for data.

## Local dev (Vite + ryuu-proxy)

Reference implementation: `apps/domo-call-reporting-v2` (its `vite.config.js` has the proxy plugin and `scripts/resolve-manifest.mjs` is the proxyId resolver).

1. `domo login` once per machine. Re-run if the dev server reports "No Domo CLI login found" or "Domo session expired".
2. `npm install` (at the **repo root** for workspace apps like `domo-call-reporting-v2`; inside the app folder for the others), then `npm run dev` from the app folder. The dev server runs in the foreground, so start it as a background process and don't wait for it to exit. It serves `http://localhost:5173`.
3. Set `proxyId` (above), restart, and check `/data/v1/<alias>?limit=1`.
4. To restart, free port 5173 first: `Get-NetTCPConnection -LocalPort 5173 -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }`.

Apps without the proxy plugin (for example `html-table-brick`) use `domo dev` instead.

## Publish / local data

```powershell
cd apps/<app-name>
npm run domo:publish   # vite build && domo publish -d dist
```

`domo:dev` / `scripts/domo-dev.ps1` runs `domo dev` against the built `dist/` output. Use it when you want to test the built bundle rather than the Vite dev server.

More workflow: `docs/GETTING-STARTED.md`. Dataset discovery: Domo MCP (`docs/DOMO-MCP.md`), do not embed tokens in app code.

## UI / styles (Domo card friendly)

From `apps/domo-call-reporting/src/index.css` — Tailwind v4 `@theme` tokens:

| Token | Typical use |
|-------|-------------|
| `bg-page` | App background |
| `bg-panel` | Cards / panels |
| `text-ink` | Primary text |
| `text-muted` | Secondary text |
| `border-border` | Hairline borders |
| `accent` | Links / focus |

Shell:

```html
<div class="min-h-screen bg-page px-4 py-6">
  <div class="mx-auto max-w-7xl">
    <!-- panels: rounded-xl border border-border bg-panel shadow-sm -->
  </div>
</div>
```

Prefer light Domo-card UI; Vite `base: './'` for relative Domo asset paths.

### Inputs must work in Chrome, Firefox, and Safari

- Never ship `<input type="month">`, `type="week"`, or `type="datetime-local"`. Firefox desktop and desktop Safari show an unvalidated text box and ignore `min`/`max`.
- Use `type="date"`, a native `<select>`, or a custom picker. For months, import `MonthGrid` from `@wts/domo-ui` (`shared/ui`; month-grid popover chosen in DATA-685, with arrow-key navigation and out-of-range months disabled).
- Shared components live in the `@wts/domo-ui` npm workspace package. To use it in another app: add the app to the root `package.json` `workspaces`, add `"@wts/domo-ui": "*"` to its dependencies, run `npm install` at the repo root, add `@source '../../../shared/ui/src'` to its CSS (Tailwind v4 skips node_modules), and set `resolve.dedupe: ['react', 'react-dom']` in `vite.config.js`. Full steps in `shared/ui/README.md`.
- Validate input values in the change handler (months: `^\d{4}-(0[1-9]|1[0-2])$`) before using them in queries or `Date` parsing.
- Check each input in Chrome, Firefox, and Safari before release.

## Related skills

- Data queries / large datasets → `domo-procode-data`
- Page filters, embeds, pfilters → `domo-procode-filters`
