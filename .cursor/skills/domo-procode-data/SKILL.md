---
name: domo-procode-data
description: >-
  Domo Pro Code data access with ryuu.js — /data/v1 queries, SQL API, aggregate-first
  patterns, limits, and response normalization for large datasets. Use when writing
  Domo dataset queries, KPIs, charts, catalogs, call logs, or when the user mentions
  /data/v1, SQL API, groupby, or pulling too many rows.
---

# Domo Pro Code data access

Reference recipes: [reference-queries.md](reference-queries.md).  
Exemplar: `apps/domo-call-reporting/src/lib/callsApi.js`.

## Choose the API

| API | Applies page/embed filters? | Use for |
|-----|----------------------------|---------|
| `GET /data/v1/{alias}?…` | Yes | Host-scoped KPIs, charts, logs |
| SQL `domo.data.sql` / `POST /sql/v1/{alias}` | **No** | Full catalogs; manual picks after sticky All Dealers |

Prefer:

```js
domo.get(`/data/v1/${alias}?…`, { format: 'array-of-objects' })
// SQL:
await domo.data.sql(alias, sql)
// or: domo.post(`/sql/v1/${alias}`, sql, { contentType: 'text/plain', format: 'array-of-objects' })
```

Always run results through `normalizeDomoRows` and read columns via `pickField` (snake_case vs title case). See `apps/domo-call-reporting/src/lib/normalizeDomoRows.js`.

## Selective queries (large datasets)

Never pull the full fact table.

1. **Catalogs** — distinct keys only (`GROUP BY` / `groupby`), hard `limit` (e.g. 10000).
2. **KPIs / charts** — aggregates (`count`, `avg`, `sum`) + `groupby` + date/dealer `filter`.
3. **Detail** — projected `fields`, `orderby`, hard `limit` (call-reporting log uses `1000`).
4. **Gate heavy work** — require a business scope (e.g. dealer code/name) before KPI/chart/log queries.
5. Prefer dataset period columns (`year_month`) over Domo `dategrain` when the column exists — grain fields often rename and break parsing.

## Alias contract

`DATASET_ALIAS` in code must match `public/manifest.json` → `datasetsMapping[].alias`. You choose the alias; Domo does not invent it after publish.

## Related skills

- App scaffold / publish / styles → `domo-procode-app`
- Page vs embed filter scoping → `domo-procode-filters`
