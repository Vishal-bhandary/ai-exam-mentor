// Bundles a TypeScript entry point with the esbuild already present via Vite
// and runs it. Avoids adding a test-runner dependency for one script.
import { build } from 'esbuild'
import { pathToFileURL } from 'node:url'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const entry = process.argv[2]
if (!entry) { console.error('usage: node scripts/run-ts.mjs <entry.ts>'); process.exit(2) }

const result = await build({
  entryPoints: [entry],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  write: false,
  logLevel: 'warning',
  // import.meta.env is a Vite construct; the scorer only reads VITE_AI_ENDPOINT.
  define: { 'import.meta.env': JSON.stringify({}) },
})

const dir = mkdtempSync(join(tmpdir(), 'runts-'))
const out = join(dir, 'bundle.mjs')
writeFileSync(out, result.outputFiles[0].text)
await import(pathToFileURL(out).href)
