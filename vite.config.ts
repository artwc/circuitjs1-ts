import { configDefaults, defineConfig, type Plugin } from 'vitest/config'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { CodeSplittingNameFunction } from 'rolldown'

// Serves the regression test circuits (auto-tests, and tests that they're made
// from) at /auto-tests/ and /tests/, in the dev server and `vite preview`, for TestManager
function serveTestDirs(): Plugin {
  const tsRoot = path.dirname(fileURLToPath(import.meta.url))
  const dirs: Record<string, string> = {
    '/auto-tests/': path.resolve(tsRoot, 'auto-tests'),
    '/tests/': path.resolve(tsRoot, 'tests'),
  }
  const middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (!req.url || req.method !== 'GET') return next()
    const urlPath = decodeURIComponent(req.url.split('?')[0]!)
    const prefix = Object.keys(dirs).find(p => urlPath.startsWith(p))
    if (!prefix) return next()
    const dir = dirs[prefix]!
    const filePath = path.join(dir, urlPath.slice(prefix.length))
    if (!filePath.startsWith(dir + path.sep)) return next()
    fs.stat(filePath, (err: NodeJS.ErrnoException | null, stat: fs.Stats) => {
      if (err || !stat.isFile()) return next()
      res.setHeader('Content-Type', 'text/plain')
      res.setHeader('Cache-Control', 'no-store')
      fs.createReadStream(filePath).pipe(res)
    })
  }
  return {
    name: 'serve-test-dirs',
    configureServer(server) { server.middlewares.use(middleware) },
    configurePreviewServer(server) { server.middlewares.use(middleware) },
  }
}

// Ships the licence and attribution files with the build, and serves them in the dev
// server and `vite preview`, so about.html can link to them: GPLv2 requires the licence
// and notices to travel with copies of the program. The files stay at the repository
// root; nothing is copied by hand. NOTICE is emitted as NOTICE.txt so that static hosts
// serve it as text/plain and the browser renders it rather than downloading it.
const LEGAL_FILES: [file: string, source: string][] = [
  ['COPYING.txt', 'COPYING.txt'],
  ['NOTICE.txt', 'NOTICE'],
]

function legalFiles(): Plugin {
  const rootDir = path.dirname(fileURLToPath(import.meta.url))
  const read = (source: string) => fs.readFileSync(path.join(rootDir, source))
  const middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (!req.url || req.method !== 'GET') return next()
    const urlPath = decodeURIComponent(req.url.split('?')[0]!)
    const found = LEGAL_FILES.find(([file, source]) => urlPath === '/' + file || urlPath === '/' + source)
    if (!found) return next()
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    res.end(read(found[1]))
  }
  return {
    name: 'legal-files',
    generateBundle() {
      for (const [file, source] of LEGAL_FILES)
        this.emitFile({ type: 'asset', fileName: file, source: read(source) })
    },
    configureServer(server) { server.middlewares.use(middleware) },
    configurePreviewServer(server) { server.middlewares.use(middleware) },
  }
}

// Assets directory name, relative to build.outDir. The compiled JS/CSS bundle
// lands here (mirroring GWT's per-module output directory, e.g. war/circuitjs1/).
// ModuleBase.ts's runtime lookup of its own script URL finds them as siblings.
// This directory can be freely renamed at deploy time (e.g. to a per-version
// name like circuitjs81/) without touching any code, since nothing in the app
// hardcodes this name.
const assetsDir = 'circuitjs'

// Puts everything the startup code imports statically (following imports
// from src/main.ts) into one chunk. Otherwise rolldown gives each startup module
// that a lazy chunk also imports its own chunk, so startup loads dozens of
// files. src/main.ts itself stays in the entry chunk: it awaits CirSim.init() at
// top level, which loads element chunks that import from the startup chunk,
// and they'd wait forever for a chunk still waiting on them.
function startupChunk(): CodeSplittingNameFunction {
  const tsRoot = path.dirname(fileURLToPath(import.meta.url))
  let startup: Set<string> | null = null
  return (id, ctx) => {
    if (startup == null) {
      const found = new Set<string>()
      const visit = (m: string) => {
        if (found.has(m))
          return
        found.add(m)
        ctx.getModuleInfo(m)?.importedIds.forEach(visit)
      }
      const main = path.join(tsRoot, 'src', 'main.ts')
      visit(main)
      found.delete(main)
      startup = found
    }
    return startup.has(id) ? 'circuitjs' : null
  }
}

export default defineConfig({
  base: './',
  plugins: [serveTestDirs(), legalFiles()],
  server: {
    port: 8206,
    host: true,
    open: true
  },
  build: {
    assetsDir,
    copyPublicDir: true,
    rolldownOptions: {
      // index.html is the only page with app code. The other static
      // pages live in public/ and are copied to dist/ as-is.
      input: {
        index: 'index.html',
      },
      output: {
        // Startup code is all imported statically, so it lands in the main
        // chunk. Only what's loaded on demand with import() is split off:
        // the KiCad and SPICE exporters, ZipWriter, and the element classes
        // registerElements.ts loads lazily.
        codeSplitting: {
          groups: [{ name: startupChunk() }],
        },
        // Several element classes look up their own class name at runtime
        // (CircuitElm.getClassName() uses this.constructor.name) to resolve
        // types via ElementFactory. Minifying away class names breaks that.
        minify: {
          mangle: {
            keepNames: { class: true, function: true }
          }
        }
      }
    }
  },
  test: {
    // Several digital-optimization regression tests run real circuits out
    // to millions of ticks (comparing against an always-correct baseline)
    // and legitimately take longer than vitest's 5000ms default.
    testTimeout: 60000,
    // the UI tests are run by Playwright (npm run test:ui), not vitest
    exclude: [...configDefaults.exclude, 'ui-tests/**'],
  }
})
