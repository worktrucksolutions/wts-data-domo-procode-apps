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

Import from a relative path:

```typescript
import { formatCurrency } from '../../shared/lib/format';
```

Ensure your bundler resolves paths above the app root, or publish shared code as a local npm package.

## Domo SDK

Shared code should **not** assume `domo` is global unless the consuming app imports `ryuu.js`. Keep helpers pure when possible.
