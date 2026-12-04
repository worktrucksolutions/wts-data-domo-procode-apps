# @wts/domo-ui

Shared React components for WTS Domo Pro Code apps. Source-only npm workspace package: there is no build step, the consuming app's Vite build compiles it.

## Components

### `MonthGrid`

Month picker (year arrows plus a 12-month grid in a popover). Replaces `<input type="month">`, which Firefox and desktop Safari render as an unvalidated text box.

```jsx
import { MonthGrid } from '@wts/domo-ui'

<MonthGrid label="From" value="2026-03" min="2025-05" max="2026-12" onChange={setFrom} disabled={!ready} />
```

| Prop | Type | Notes |
|---|---|---|
| `label` | string | Visible label and part of the accessible names |
| `value` | `YYYY-MM` | Controlled. Must be inside `min`..`max` |
| `min`, `max` | `YYYY-MM` | Inclusive. Months outside are disabled |
| `onChange` | `(key) => void` | Only called with a key inside `min`..`max` |
| `disabled` | boolean | Optional |

Keyboard: arrows move a month (left/right) or a row (up/down), PageUp/PageDown move a year, Home/End jump to the start/end of the year, Escape closes. Tabbing out closes it.

### Helpers

`isMonthKey`, `parseMonthKey`, `formatMonthKey`, `shiftMonthKey`, `MONTH_SHORT`, `MONTH_LONG`. Month keys are `YYYY-MM` strings and compare lexicographically.

## Using it in an app

1. Add the app's folder to `workspaces` in the repo root `package.json`.
2. Add `"@wts/domo-ui": "*"` to the app's `dependencies`, then run `npm install` **at the repo root**.
3. Tailwind v4 skips `node_modules`, so add this to the app's main CSS (adjust the relative path):
   ```css
   @source '../../../shared/ui/src';
   ```
4. In `vite.config.js`, keep one React copy: `resolve: { dedupe: ['react', 'react-dom'] }`.
5. Define the theme tokens the components use in the app's `@theme`: `--color-border`, `--color-panel`, `--color-muted`, `--color-ink`, `--color-accent`.

Reference consumer: `apps/domo-call-reporting-v2`.

## Working on the package

- `npm test --workspace shared/ui` runs the helper tests (Node's built-in runner, no extra dependencies).
- Keep components props-only and controlled. No Domo SDK calls and no imports from any app.
- Bump `version` and add a `CHANGELOG.md` entry for every change an app could notice. Prefer additive changes; a breaking prop change needs every consumer updated in the same commit.
- Apps outside the `workspaces` list are unaffected and keep their own install.
