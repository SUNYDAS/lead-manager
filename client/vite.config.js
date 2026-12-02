import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Bind IPv4 loopback explicitly. Vite otherwise listens on [::1] only on
    // Windows, and a tunnel client (localtunnel, cloudflared) dials 127.0.0.1 —
    // finding nothing there, the tunnel service answers "503 Tunnel
    // Unavailable". 127.0.0.1 rather than 0.0.0.0 keeps this loopback-only, so
    // nothing is newly reachable from the network; the tunnel runs locally and
    // connects over loopback like any other local client.
    host: '127.0.0.1',
    // Served through an HTTPS tunnel, the page has no explicit port, so Vite
    // builds its HMR socket URL with an empty one and the websocket never
    // connects — which can take the whole client module down with it and leave
    // a blank page. Pointing the client at 443 fixes it, but would break HMR on
    // plain localhost, so it is opt-in: npm run dev:tunnel.
    hmr: process.env.VITE_TUNNEL
      ? { clientPort: 443, protocol: 'wss' }
      : undefined,
    // Lets tunnel-exposed dev URLs through Vite's host-header check
    // (any subdomain, since each tunnel session gets a fresh one).
    allowedHosts: ['.loca.lt', '.trycloudflare.com'],
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
