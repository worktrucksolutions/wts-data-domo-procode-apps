# Domo MCP for Cursor

Connect Cursor's AI agents to your Domo instance using the [Model Context Protocol (MCP)](https://cursor.com/docs/mcp). Agents can explore datasets, cards, pages, dataflows, and governance metadata **read-only**—ideal for designing Pro Code apps with real context.

## What you get

With Domo MCP enabled in Cursor, agents can help you:

- Discover datasets and column schemas for `manifest.json` field mappings
- Draft SQL/`domo.data.query()` logic against real dataset structure
- Inspect existing cards and pages for consistency with new apps
- Understand beast modes, dataflows, and semantic context
- Generate documentation for metrics mapped to app components

This workspace uses [**@tylershep/domo-mcp**](https://www.npmjs.com/package/@tylershep/domo-mcp)—a TypeScript MCP server runnable via `npx` with no local install.

> **Alternative:** Domo also documents enterprise MCP patterns and community Python servers. This repo standardizes on `@tylershep/domo-mcp` for zero-install Cursor setup. See [Domo MCP glossary](https://www.domo.com/glossary/model-context-protocol) for platform context.

## Prerequisites

1. **Domo developer access token** with permissions for the datasets and assets you want agents to read  
   - Domo → **Admin** → **Security** → **Access Tokens**  
   - [Access token guide](https://developer.domo.com/docs/authentication/access-token)

2. **Your Domo instance subdomain**  
   - If your URL is `https://acme.domo.com`, use `acme` for `DOMO_INSTANCE`

3. **Node.js 18+** (for `npx`)

## Setup (this repository)

### Step 1: Environment variables

```powershell
copy .env.example .env
```

Edit `.env`:

```env
DOMO_INSTANCE=yourcompany
DOMO_DEVELOPER_TOKEN=your-token-here
```

### Step 2: Project MCP config

This repo includes `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "domo": {
      "command": "npx",
      "args": ["-y", "@tylershep/domo-mcp"],
      "env": {
        "DOMO_INSTANCE": "${env:DOMO_INSTANCE}",
        "DOMO_DEVELOPER_TOKEN": "${env:DOMO_DEVELOPER_TOKEN}"
      }
    }
  }
}
```

Cursor resolves `${env:VAR}` from your environment. Ensure `.env` is loaded into your shell session, or set variables in **Windows System Environment Variables** / your shell profile.

### Step 3: Enable in Cursor

1. Open **Cursor Settings → MCP** (or **Features → MCP**)
2. Confirm the **domo** server appears (from project `.cursor/mcp.json`)
3. Status should show **connected** (green). If not, open **Output → MCP** for logs
4. Restart Cursor after changing `.env` or `mcp.json`

### Step 4: Verify

In Cursor chat (Agent mode), try:

- *"List Domo datasets I have access to"*
- *"Describe the schema for dataset alias X"*
- *"Help me map fields for manifest.json mapping for dataset ID …"*

## Global vs project MCP

| Location | Scope |
|----------|--------|
| `.cursor/mcp.json` (this repo) | Domo tools for this workspace only |
| `~/.cursor/mcp.json` | Domo tools in all Cursor projects |

Prefer **project-level** config when working on Domo apps so tokens and instance names stay scoped to this repo.

## Configuration reference

### Required (developer token mode)

| Variable | Description |
|----------|-------------|
| `DOMO_INSTANCE` | Subdomain only, e.g. `acme` |
| `DOMO_DEVELOPER_TOKEN` | Token from Domo admin |

### Optional (OAuth mode)

| Variable | Description |
|----------|-------------|
| `DOMO_CLIENT_ID` | OAuth client from Domo Developer Portal |
| `DOMO_CLIENT_SECRET` | OAuth client secret |

### Optional (AI semantic tools in domo-mcp)

| Variable | Description |
|----------|-------------|
| `AI_PROVIDER` | `openai`, `anthropic`, `gemini`, or `grok` |
| `OPENAI_API_KEY` | Provider API key (name varies by provider) |
| `AI_MODEL` | Override default model |

Full list: [@tylershep/domo-mcp `.env.example`](https://github.com/TylerShep/domo-mcp)

## Example: user-level mcp.json

If you prefer global config instead of project config:

```json
{
  "mcpServers": {
    "domo": {
      "command": "npx",
      "args": ["-y", "@tylershep/domo-mcp"],
      "env": {
        "DOMO_INSTANCE": "yourcompany",
        "DOMO_DEVELOPER_TOKEN": "your-token-here"
      }
    }
  }
}
```

**Security:** Do not commit tokens. Use environment variables or Cursor's secret handling.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| MCP server won't start | Ensure `npx` is on PATH; try absolute path to `npx` in `command` |
| Auth / 401 errors | Regenerate token; confirm `DOMO_INSTANCE` is subdomain only (no `https://`) |
| Empty dataset list | Token user lacks dataset permissions in Domo |
| Env vars not picked up | Restart Cursor; export vars in shell before launching Cursor |
| Windows path issues | Use forward slashes or escaped paths in `mcp.json` if using custom `command` |

View logs: **View → Output → MCP** (select the domo server).

## Security notes

- `@tylershep/domo-mcp` is **read-only by design**—agents cannot publish apps or mutate Domo assets through MCP
- Scope developer tokens to least privilege needed for development
- Never commit `.env` or tokens to git (`.gitignore` excludes `.env`)
- Pro Code app **publish** still uses Domo CLI (`domo publish`) or CI secrets—not MCP

## Using MCP while building apps

Typical flow:

1. **MCP** — Agent explores datasets and drafts manifest `mapping` + query code
2. **`domo dev`** — Run app locally with live reload
3. **`proxyId`** — After first publish + card creation, enable live data proxy
4. **`domo publish`** — Deploy to instance; bump `manifest.json` `version` to retain history

See [GETTING-STARTED.md](./GETTING-STARTED.md) for the full Pro Code workflow.

## Links

- [Cursor MCP documentation](https://cursor.com/docs/mcp)
- [@tylershep/domo-mcp on npm](https://www.npmjs.com/package/@tylershep/domo-mcp)
- [Domo MCP glossary (Domo)](https://www.domo.com/glossary/model-context-protocol)
- [Domo Developer Portal](https://developer.domo.com/)
