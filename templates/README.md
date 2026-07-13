# Templates

Domo CLI ships official scaffolds—prefer these over hand-rolling structure.

## Built-in templates (`domo init`)

Run from repo root:

```powershell
domo init apps/<app-name>
```

| Template | Description |
|----------|-------------|
| **hello world** | Vanilla HTML/JS/CSS + local `domo.js` |
| **map chart** | Multi-screen app with navigation patterns |

Templates include `manifest.json`, `index.html`, assets, and the Domo SDK stub.

## React + Vite (community pattern)

For component-rich apps:

1. Scaffold with Vite: `npm create vite@latest apps/my-react-app -- --template react-ts`
2. Add `ryuu.js`: `npm install ryuu.js`
3. Place `manifest.json` and `thumbnail.png` in `public/`
4. Add `@domoinc/ryuu-proxy` for local dev with live Domo data
5. Publish `dist/` (manifest must exist in output)

Example `vite.config.ts` proxy setup: [ryuu-proxy README](https://github.com/DomoApps/ryuu-proxy)

## App Catalyst exports

If you generated an app with **App Catalyst** in Domo:

1. Download/export the project into `apps/<name>/`
2. Run `domo dev` from that folder
3. Commit and iterate in Cursor

## When to use `apps/_starter`

Use the repo starter only for:

- Documentation examples
- Minimal experiments
- Custom tooling where `domo init` output is too heavy

For production apps, start with `domo init`.
