---
name: domo-procode-filters
description: >-
  Domo Pro Code page filters vs private/CBI embed pfilters — onFiltersUpdated,
  dealer_code/dealer_name locks, picker hide/show, sticky All Dealers, and manual
  SQL bypass. Use when wiring Domo page filters, embed programmatic filters,
  pfilters URL seeds, external embeds, or dealer/scope pickers that flash or stick.
---

# Domo Pro Code page & embed filters

Reference matrix: [reference-filter-matrix.md](reference-filter-matrix.md).  
Exemplar: `apps/domo-call-reporting/src/lib/pageFilters.js` + `App.jsx`.

## Flow

```mermaid
flowchart TD
  seed[URL pfilters seed once]
  live[onFiltersUpdated live payload]
  scope[resolveDealerScope]
  ui[shouldShowDealerSelect]
  seed --> live
  live --> scope
  scope --> ui
  scope --> queries[Scoped data or manual SQL]
```

## Subscribe correctly

- Listen to **both** `domo.onFiltersUpdated` and legacy `domo.onFiltersUpdate`.
- Seed embeds from URL `pfilters` / `filters` (search **and** hash) **once** when values exist.
- After a **non-empty** live dealer filter, treat empty live payloads (`[]`) as a real clear — **do not** re-merge stale URL pfilters (that caused Domo All Dealers stickiness).
- Before any non-empty live filter arrives, empty live events may keep the URL seed (CBI embeds often put `dealer_code` only on the URL).
- Deduplicate identical emissions to avoid reload flicker.

## Parse filter payloads

- Column: `column` | `columnName` | `key` | `field` | `name`
- Values: `values` or `value` (array or scalar)
- Operators: only IN / EQUALS-style (`IN`, `EQUALS`, `EQ`, `=`, …)

## Scope + UI rules (dealer example)

| Host signal | Source | Picker |
|-------------|--------|--------|
| Single `dealer_code` | `embed` | **Hide** |
| Single `dealer_name` on Domo page | `page` | Show **locked** |
| Single `dealer_name` on external embed | `embed` | **Hide** |
| External embed + exactly one `/data/v1` page-scoped dealer | `embed` | **Hide** |
| Multi values / cleared / no lock | none | Show when catalog has >1 (user must pick) |

**External embed** = card iframe with **cross-origin** parent (CBI/private). Domo dashboard cards are same-origin iframes — do **not** treat those as external embeds.

## Manual pick after All Dealers

- `source: 'manual'` for dropdown selections.
- Clear manual only when host re-applies a single-dealer lock — not on empty clear events.
- Load KPIs/charts/logs for manual scope via **SQL** (`domo-procode-data`) so sticky `/data/v1` page filters do not return empty rows.

## UX stability

- Soft-refresh catalogs on `domo.onDataUpdated` — do not wipe dealer list or drop host locks mid-reload (avoids flicker loops).
- Keep host locks active while catalogs reload; don’t force `resolve` to null solely because `dealersLoading` is true.
- Hidden by default until a pick is needed or a Domo page `dealer_name` lock should show the control.

## Related skills

- App scaffold / styles → `domo-procode-app`
- `/data/v1` vs SQL + limits → `domo-procode-data`
