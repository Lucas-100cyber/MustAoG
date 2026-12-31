import { copyFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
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
      if (existsSync(indexFile)) {
        copyFileSync(indexFile, resolve(outDir, '404.html'))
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
