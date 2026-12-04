import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { Proxy } from '@domoinc/ryuu-proxy'
import manifest from './public/manifest.json'
import { resolveManifestForProxy } from './scripts/resolve-manifest.mjs'

/**
 * Domo data proxy for Vite.
 * proxyId must be a domoapps UUID (iframe subdomain), not the numeric card id.
 * See https://github.com/DomoApps/ryuu-proxy#getting-a-proxyid-advanced
 */
function domoRyuuProxy(localProxyId) {
  let proxyPromise

  return {
    name: 'domo-ryuu-proxy',
    async configureServer(server) {
      proxyPromise = resolveManifestForProxy({
        ...manifest,
        proxyId: localProxyId || manifest.proxyId,
      })
        .then((resolved) => new Proxy({ manifest: resolved }))
        .catch((err) => {
          console.error('[domo-ryuu-proxy] failed to start:', err.message)
          throw err
        })

      await proxyPromise

      server.middlewares.use((req, res, next) => {
        const url = req.url ?? ''
        const isDomoApi =
          /^\/(data|sql|dql|api)\//.test(url) || /^\/domo\//.test(url)

        if (!isDomoApi) {
          next()
          return
        }

        proxyPromise
          .then((proxy) => proxy.stream(req))
          .then((raw) => {
            if (!raw) {
              next()
              return
            }
            const body = raw.data ?? raw
            if (typeof body?.pipe === 'function') {
              body.pipe(res)
              return
            }
            res.statusCode = raw.status || 200
            res.setHeader('Content-Type', 'application/json')
            res.end(typeof body === 'string' ? body : JSON.stringify(body))
          })
          .catch((err) => {
            const status =
              err?.status || err?.statusCode || err?.response?.status || 500
            const body = {
              name: err?.name || 'ProxyError',
              message:
                err?.message ||
                err?.statusMessage ||
                err?.response?.data?.statusMessage ||
                String(err),
              status,
              hint:
                'proxyId must be the domoapps iframe UUID (not /kpis/details card id). Or omit it and let npm run dev create a temporary instance. Also run: domo login',
            }
            console.error('[domo-ryuu-proxy]', body)
            res.statusCode = status
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify(body))
          })
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // DOMO_PROXY_ID lives in the git-ignored .env.local so it stays out of the manifest.
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss(), domoRyuuProxy(env.DOMO_PROXY_ID)],
    // One React copy for the app and @wts/domo-ui, or hooks break.
    resolve: { dedupe: ['react', 'react-dom'] },
    base: './',
  }
})
