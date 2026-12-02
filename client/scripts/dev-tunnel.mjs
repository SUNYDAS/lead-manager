// Starts the dev server in tunnel mode: same as `npm run dev`, but sets
// VITE_TUNNEL so vite.config.js points the HMR websocket at port 443 instead of
// the page's (empty) port. Needed only when reaching the app through an HTTPS
// tunnel; plain localhost should use `npm run dev`.
import { spawn } from 'node:child_process'

const vite = spawn('npx', ['vite'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, VITE_TUNNEL: '1' },
})

vite.on('exit', (code) => process.exit(code ?? 0))
