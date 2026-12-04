# Shared

Cross-app utilities, design tokens, or copy-paste snippets used by multiple Pro Code apps.

## Suggested contents

```
shared/
├── styles/           # Common CSS variables, Domo-safe theme tokens
├── lib/              # Pure JS/TS helpers (no Domo SDK dependency)
├── manifest-snippets/  # Reusable mapping or collections JSON fragments
└── assets/           # Logos, icons shared across apps
```

## Usage in vanilla apps

Copy files into your app folder before publish, or reference during dev and add to `manifest.json` `ignore` for dev-only paths.

## Usage in bundled apps (Vite/Webpack)

Shared React components live in `shared/ui` as the npm workspace package `@wts/domo-ui`. See [shared/ui/README.md](./ui/README.md) for how an app opts in.

Avoid relative imports above the app root (`../../shared/...`): `react` resolves from the wrong folder, Vite blocks files outside the app root in dev, and Tailwind v4 does not scan them.

## Domo SDK

Shared code should **not** assume `domo` is global unless the consuming app imports `ryuu.js`. Keep helpers pure when possible.
