# react-charts

React + Vite + Recharts stacked bar for **Call Tracking Scored**.

## Local development (with Domo data)

React apps need the Vite Domo proxy — plain `domo:dev` often 404s on `/data/v1/*`.

```powershell
cd apps/react-charts
domo login          # required — proxy uses your CLI session
npm run dev         # http://localhost:5173
```

`vite.config.js` uses [`@domoinc/ryuu-proxy`](https://github.com/DomoApps/ryuu-proxy) to forward `/data/v1/*` and `/domo/*` to your instance.

Manifest must include design `id` (from first publish). `proxyId` (card id `698920971`) helps for card-scoped features.

## Publish to Domo

```powershell
npm run domo:publish
```

## Chart

- **X:** Year (`CalledAt`)
- **Y:** Count of Calls (`CTM ID`)
- **Series:** Lead Source
