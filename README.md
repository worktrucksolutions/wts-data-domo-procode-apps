# DOMO Pro Code Apps

A Cursor-first workspace for designing, developing, and testing [Domo Pro Code Apps](https://www.domo.com/docs/portal/Apps/App-Framework/Guides/Local-Development-with-Domo-CLI) locally before deploying to your Domo instance.

Use this repo to:

- Scaffold and version multiple custom apps in one place
- Develop locally with the Domo CLI (`domo dev`, `domo publish`)
- Connect Cursor agents to your Domo instance via **Model Context Protocol (MCP)**
- Automate deploys with GitHub Actions (optional)

## Quick start

### 1. Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| [Node.js](https://nodejs.org/) | 18+ | Domo CLI, build tooling |
| [Domo CLI (`ryuu`)](https://www.domo.com/docs/portal/Apps/App-Framework/Quickstart/Setup-and-Installation) | latest | `domo init`, `domo dev`, `domo publish` |
| Domo instance access | — | Developer token or interactive login |

```powershell
# Install Domo CLI globally
npm install -g ryuu

# Verify
domo --version
```

### 2. Authenticate

```powershell
# Interactive login
domo login

# Or use a developer access token
domo token -i yourcompany.domo.com -t YOUR_DEVELOPER_TOKEN
domo login -i yourcompany.domo.com
```

Generate a token: **Admin → Security → Access Tokens** ([guide](https://developer.domo.com/docs/authentication/access-token)).

### 3. Configure Cursor MCP

MCP lets Cursor agents query datasets, inspect cards/pages, and suggest context-aware app code.

1. Copy `.env.example` → `.env` and set `DOMO_INSTANCE` and `DOMO_DEVELOPER_TOKEN`
2. Restart Cursor (or reload MCP servers in **Settings → MCP**)
3. See **[docs/DOMO-MCP.md](docs/DOMO-MCP.md)** for full setup, tools, and troubleshooting

### 4. Create an app

From the repo root:

```powershell
# Official hello-world scaffold (recommended)
domo init apps/my-new-app
cd apps/my-new-app
domo dev
```

Or copy the reference starter in `apps/_starter/` and customize `manifest.json`.

### 5. Publish

```powershell
cd apps/my-new-app
domo publish
```

After the first publish, copy the generated `id` from the published manifest back into your source `manifest.json`. Increment `version` in `manifest.json` before each publish when you want to preserve prior versions.

For live data during local dev, create a card from your app design, wire datasets, and add the card ID as `proxyId` in `manifest.json`. See [docs/GETTING-STARTED.md](docs/GETTING-STARTED.md).

## Repository layout

```
domo-procode-apps/
├── apps/                    # One folder per Pro Code app
│   ├── _starter/            # Minimal reference template (vanilla JS)
│   └── README.md
├── templates/               # Notes on domo init templates & React/Vite patterns
├── shared/                  # Reusable snippets, styles, or utilities across apps
├── docs/
│   ├── DOMO-MCP.md          # MCP setup for Cursor (start here for AI integration)
│   └── GETTING-STARTED.md   # End-to-end local dev workflow
├── scripts/
│   ├── setup.ps1            # Windows environment check
│   └── setup.sh             # macOS/Linux environment check
├── .cursor/
│   └── mcp.json             # Project-scoped Domo MCP server
├── .github/
│   └── workflows/
│       └── domo-publish.yml.example
├── .env.example
└── README.md
```

## Cursor workflows

| Mode | Use for |
|------|---------|
| **Plan** | Architecture, manifest/dataset mapping, multi-app structure |
| **Agent** | Implement components, wire `ryuu.js` data queries, refactor |
| **Debug** | Trace proxy/data issues between local dev and Domo card |

With MCP enabled, ask Cursor to:

- List or describe datasets and map fields to `manifest.json` `mapping`
- Draft `domo.data.query()` calls aligned with your beast modes
- Review manifest `ignore` patterns before publish

## Deployment automation

See `.github/workflows/domo-publish.yml.example` for a GitHub Actions template using [DomoApps/domoapps-publish-action](https://github.com/DomoApps/domoapps-publish-action).

Store secrets in GitHub:

- `DOMO_TOKEN` — developer access token
- `DOMO_INSTANCE` — e.g. `https://yourcompany.domo.com`

## Resources

- [Local Development with Domo CLI](https://www.domo.com/docs/portal/Apps/App-Framework/Guides/Local-Development-with-Domo-CLI)
- [Manifest file reference](https://developer.domo.com/docs/dev-studio-tools/manifest)
- [domo.js / ryuu.js SDK](https://www.domo.com/docs/portal/Apps/App-Framework/Tools/domo-js)
- [Domo Developer Portal](https://developer.domo.com/)
- [MCP in Cursor](https://cursor.com/docs/mcp)

## License

Private workspace — add your organization's license if open-sourcing.
