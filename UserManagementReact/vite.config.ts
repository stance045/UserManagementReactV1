import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// The .NET API sits behind a dev proxy so the browser only ever talks to the Vite
// origin. That keeps us off the API's CORS allow-list during development.
//
// Target the HTTPS port, not http://localhost:5080: the API calls
// `app.UseHttpsRedirection()`, so the plain-HTTP port answers 307 -> https://localhost:7080.
// The browser would then follow that redirect cross-origin and fail on both CORS and the
// untrusted dev certificate, surfacing as a bare network error.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.VITE_DEV_PROXY_TARGET ?? 'https://localhost:7080'

  return {
    plugins: [react()],
    resolve: {
      alias: { '@': path.resolve(__dirname, './src') },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          secure: false,
        },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: mode !== 'production',
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            query: ['@tanstack/react-query'],
            forms: ['react-hook-form', 'zod', '@hookform/resolvers'],
          },
        },
      },
    },
  }
})
