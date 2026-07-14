# Domo Pro Code — query recipes

Patterns from `apps/domo-call-reporting/src/lib/callsApi.js`. Replace `calls` with your alias.

## Dealer / dimension catalog (SQL — ignores page filters)

```sql
SELECT dealer_code, dealer_name
FROM calls
GROUP BY dealer_code, dealer_name
```

Fallback `/data/v1` (filter-aware):

```
/data/v1/calls?fields=dealer_code,dealer_name&groupby=dealer_code,dealer_name&limit=10000
```

## Page-scoped dealers (what Domo filters currently expose)

```
/data/v1/calls?fields=dealer_code,dealer_name&groupby=dealer_code,dealer_name&limit=10000
```

Use for embed fallback when pfilters never arrive as events.

## KPI aggregates (host-scoped `/data/v1`)

Dealer + datetime filters, then:

```
fields=call_category&count='ctm_id'&groupby=call_category&filter=…&limit=500
fields=call_status&count='ctm_id'&avg=talk_time&groupby=call_status&filter=…&limit=500
```

Same logic via SQL (page-filter bypass for `source: 'manual'`):

```sql
SELECT call_category, COUNT(ctm_id) AS ctm_id
FROM calls
WHERE dealer_code = 'corning'
  AND call_datetime >= '2025-07-01 00:00:00'
  AND call_datetime <= '2026-07-31 23:59:59'
GROUP BY call_category
```

## Stacked monthly volume

Prefer `year_month`:

```
fields=year_month,call_category&count='ctm_id'&groupby=year_month,call_category&filter=…&limit=2000
```

Fallback: `dategrain='call_datetime' by month` only if `year_month` is empty.

## Detail log (hard capped)

```
fields=ctm_id,call_datetime,…&filter=…&orderby=call_datetime descending&limit=1000
```

## Filter clause shape (`/data/v1`)

Comma-separated predicates:

```
dealer_code = 'corning',call_datetime >= '2025-07-01 00:00:00',call_datetime <= '2026-07-31 23:59:59'
```

Escape single quotes in string values by doubling (`'` → `''`).
