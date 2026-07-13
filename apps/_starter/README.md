# Starter App

Minimal vanilla JS reference for Domo Pro Code Apps.

## Use

```powershell
# Copy to a new app folder
Copy-Item -Recurse ..\_starter ..\my-app
cd ..\my-app

# Or replace this folder after domo init
domo dev
domo publish
```

## Files

| File | Role |
|------|------|
| `manifest.json` | App config — name, version, mapping, id, proxyId |
| `index.html` | Shell UI |
| `app.js` | App logic — wire `domo.data.query()` here |
| `app.css` | Styles |
| `thumbnail.png` | Add 300×300 PNG before creating cards |

## SDK

This starter loads `ryuu.js` from unpkg for convenience. Production apps from `domo init` include a local `domo.js`. Bundled apps should `npm install ryuu.js`.

## Next steps

1. Set `name` and `version` in `manifest.json`
2. Add `mapping` for your datasets
3. Add `thumbnail.png`
4. `domo publish` → save `id`
5. Create card → set `proxyId`
6. Uncomment `loadSampleData()` in `app.js`

See [docs/GETTING-STARTED.md](../../docs/GETTING-STARTED.md).
