import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function spaFallback404() {
  return {
    name: 'spa-fallback-404',
    apply: 'build',
    writeBundle(options) {
      const outDir = resolve(options.dir || 'dist')
      const indexFile = resolve(outDir, 'index.html')
      if (!existsSync(indexFile)) return

      copyFileSync(indexFile, resolve(outDir, '404.html'))

      // Also emit an entry document for every static route so deep links return
      // HTTP 200 even on static hosts whose rewrite rules are not configured.
      const routerSource = readFileSync(resolve('src/main.jsx'), 'utf8')
      const routePattern = /\bpath=["']([^"']+)["']/g
      for (const match of routerSource.matchAll(routePattern)) {
        const routePath = match[1].trim()
        if (!routePath || routePath.includes('*') || routePath.includes(':')) continue
        const cleanPath = routePath.replace(/^\/+|\/+$/g, '')
        if (!cleanPath) continue

        const routeIndex = resolve(outDir, cleanPath, 'index.html')
        mkdirSync(dirname(routeIndex), { recursive: true })
        copyFileSync(indexFile, routeIndex)
      }
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react(),
      tailwindcss(),
      spaFallback404(),
    ],
    server: {
      proxy: {
        '/api': {
          target: env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:4000',
          changeOrigin: true,
        },
      },
      host: '0.0.0.0',
      allowedHosts: [
        'kite-croon-garment.ngrok-free.dev'
      ]
    },
  }
})
