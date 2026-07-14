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
- Local ryuu-proxy needs a UUID **`proxyId`** (domoapps instance), not the numeric Domo card URL id — see `apps/domo-call-reporting/scripts/resolve-manifest.mjs`.

## Publish / local data

```powershell
cd apps/<app-name>
npm run domo:publish   # vite build && domo publish -d dist
```

Local pattern in this repo: build to `dist/`, then `domo:dev` / `scripts/domo-dev.ps1` against built output with ryuu-proxy.

More workflow: `docs/GETTING-STARTED.md`. Dataset discovery: Domo MCP (`docs/DOMO-MCP.md`) — do not embed tokens in app code.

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

## Related skills

- Data queries / large datasets → `domo-procode-data`
- Page filters, embeds, pfilters → `domo-procode-filters`
