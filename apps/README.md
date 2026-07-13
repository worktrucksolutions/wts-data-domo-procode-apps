# Apps

Each subdirectory is one **Domo Pro Code App** with its own `manifest.json`, publish lifecycle, and version history.

## Add a new app

```powershell
# From repository root — creates apps/<name>/ automatically
domo init apps/my-app-name
cd apps/my-app-name
domo dev
```

## Reference starter

`apps/_starter/` is a minimal vanilla JS template. Copy it when you want a lightweight starting point without running `domo init`.

```powershell
Copy-Item -Recurse _starter my-app-name
```

> **Note:** Replace `domo.js` with the SDK from `domo init` or install `ryuu.js` for npm-based builds. The starter references the SDK via CDN for simplicity.

## Per-app workflow

```powershell
cd apps/my-app-name
domo dev          # local server + live reload
domo publish      # deploy to your Domo instance
```

## Monorepo conventions

| File / folder | Purpose |
|---------------|---------|
| `manifest.json` | App metadata, dataset mapping, `id`, `proxyId` |
| `index.html` | Entry HTML (vanilla apps) |
| `public/manifest.json` | For Vite/React — copied to build output |
| `thumbnail.png` | 300×300 required for card creation |
| `.domo/` | Local CLI state (gitignored) |

## Shared code

Put cross-app utilities in [`../shared/`](../shared/) and copy or symlink into apps as needed. Domo apps are typically self-contained bundles unless you use a bundler.

## Ignoring files on publish

Add glob patterns to `manifest.json`:

```json
"ignore": ["**/*.md", "src/**/*.test.js", "node_modules/**"]
```

`node_modules/` is ignored by default when present.
