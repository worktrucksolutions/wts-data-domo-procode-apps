import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const Domo = require('ryuu-client')
const { globSync } = require('glob')
const ConfigstoreModule = require('configstore')
const Configstore = ConfigstoreModule.default || ConfigstoreModule

const CLIENT_ID = 'domo:internal:devstudio'
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function getMostRecentLogin() {
  const home = Domo.getHomeDir()
  const logins = globSync(`${home}/ryuu/*.json`)
  if (!logins.length) {
    throw new Error('No Domo CLI login found. Run: domo login')
  }
  const recent = logins.reduce((prev, next) =>
    fs.statSync(prev).mtime > fs.statSync(next).mtime ? prev : next,
  )
  const loginData = JSON.parse(fs.readFileSync(recent, 'utf8'))
  const store = new Configstore(`/ryuu/${loginData.instance}`)
  loginData.refreshToken = store.get('refreshToken')
  loginData.devToken = store.get('devToken')
  if (!loginData.refreshToken) {
    throw new Error('Domo session expired. Run: domo login')
  }
  return loginData
}

/**
 * ryuu-proxy needs the domoapps iframe UUID as proxyId (subdomain),
 * NOT the numeric card id from /kpis/details/123.
 * If proxyId is missing or looks like a card id, create a temporary instance.
 */
export async function resolveManifestForProxy(manifest) {
  const proxyId = manifest.proxyId
  if (proxyId && UUID_RE.test(String(proxyId))) {
    return manifest
  }

  if (proxyId && /^\d+$/.test(String(proxyId))) {
    console.warn(
      `[domo] manifest.proxyId="${proxyId}" is a card id, not a domoapps UUID.`,
    )
    console.warn(
      '[domo] Creating a temporary app instance for local Vite data proxy…',
    )
  } else {
    console.warn('[domo] No UUID proxyId — creating a temporary app instance…')
  }

  if (!manifest.id) {
    throw new Error('manifest.id is required. Publish once with: npm run domo:publish')
  }

  const login = getMostRecentLogin()
  const client = new Domo(
    login.instance,
    login.refreshToken,
    CLIENT_ID,
    {},
    login.devToken,
  )

  const result = await client.createApp(manifest.id)
  const instanceId = result?.instance?.id
  if (!instanceId) {
    throw new Error(
      `createApp did not return an instance id. Response: ${JSON.stringify(result)}`,
    )
  }

  console.warn(`[domo] Using temporary proxyId: ${instanceId}`)

  const resolved = { ...manifest, proxyId: instanceId }

  const tmpDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.tmp')
  fs.mkdirSync(tmpDir, { recursive: true })
  fs.writeFileSync(
    path.join(tmpDir, 'manifest.json'),
    JSON.stringify(resolved, null, 2),
  )

  return resolved
}
