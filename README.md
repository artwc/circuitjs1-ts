# Circuit Simulator

<p align="center">
  <img src="docs/brand/png/icon-128.png" alt="Circuit Simulator logo" width="128" height="128">
  <br>
  <a href="https://eda.artwc.com">Circuit Simulator for AI</a>
</p>

Circuit Simulator is an AI plugin that runs inside an AI agent. It builds on CircuitJS1, the
interactive electronic circuit simulator, and is a derivative work of it.

## Built on CircuitJS1

CircuitJS1 was originally written by Paul Falstad as a Java Applet, and adapted by Iain
Sharp to run in the browser using GWT. The upstream project set out to build a polished
desktop-grade tool; Circuit Simulator keeps the simulator and re-hosts it inside an AI
agent.

* Upstream: [github.com/pfalstad/circuitjs1](https://github.com/pfalstad/circuitjs1)
* Paul's page: [falstad.com/circuit](http://www.falstad.com/circuit/)
* Iain's page: [lushprojects.com/circuitjs](http://lushprojects.com/circuitjs/)

The upstream copyright notices are kept in every source file that carried them. See
[NOTICE](NOTICE) for the full attribution statement and the list of upstream contributors.

## Requirements

[Node.js](https://nodejs.org/) (which includes npm) — no Java, GWT, or Eclipse required.
The web application is written in TypeScript and built with [Vite](https://vitejs.dev/).

## Quick start

```bash
npm install
npm run dev
```

This starts a local dev server with live reload at <http://localhost:8206/> — edit any
`.ts` file and your browser updates automatically.

## Building for production

```bash
npm run build
```

This type-checks the project and produces a production build in `dist/`. To preview the
built output locally:

```bash
npm run preview
```

## Embedding

Link to the full page directly, or embed it in another page with an iframe whose `src` is
the full-page URL. [`public/iframe.html`](public/iframe.html) is the iframe example.

Query parameters change the startup behaviour. Append them to the page URL:

```
?cct=<string>                     // load the circuit from the URL (like the # in the Java version)
?ctz=<string>                     // load the circuit from compressed data in the URL
?startCircuit=<filename>          // load the circuit named <filename> from the "Circuits" directory
?startCircuitLink=<URL>           // load the circuit from <URL>; it must support CORS access from the client
?euroResistors=true               // force "Euro" style resistors (default: from browser language)
?IECGates=true                    // force IEC logic gates (default: from browser language)
?usResistors=true                 // force "US" style resistors (default: from browser language)
?whiteBackground=<true|false>
?conventionalCurrent=<true|false>
?running=<true|false>             // start without the simulation running, default true
?hideSidebar=<true|false>         // hide the sidebar, default false
?hideMenu=<true|false>            // hide the menu, default false
?editable=<true|false>            // allow circuit editing, default true
?positiveColor=%2300ff00          // positive voltage colour (rrggbb)
?negativeColor=%23ff0000          // negative voltage colour
?selectColor=%2300ffff            // selection colour
?currentColor=%23ffff00           // current colour
?mouseWheelEdit=<true|false>      // allow changing values with the mouse wheel
?mouseMode=<item>                 // initial mouse mode; can also perform UI actions such as
                                  // opening the 'about' menu or 'importfromlocalfile'
?hideInfoBox=<true|false>
```

The simulator can also interface with your own JavaScript — see
[`public/helper/jsinterface.html`](public/helper/jsinterface.html) (served at `/helper/jsinterface.html`).

See [docs/INTERNALS.md](docs/INTERNALS.md) for how the simulator works internally, and
[docs/FORMAT.md](docs/FORMAT.md) for the circuit-file format it reads.

## Testing

Three suites, all run from the repository root:

| Command | What it runs |
| --- | --- |
| `npm test` | unit tests (vitest) |
| `npm run test:app` | simulator regression tests, in headless Chrome |
| `npm run test:ui` | UI tests, driving the app with the mouse and keyboard (Playwright) |

See [docs/TESTING.md](docs/TESTING.md) for what each suite covers and how to add a
regression test.

## Project layout

The web application lives at the repository root:

| Path | What |
| --- | --- |
| `index.html` | the page Vite builds; loads `src/main.ts` |
| `src/` | the TypeScript sources: `core/` (simulator, circuit, undo), `elements/`, `io/` (circuit loaders and exporters), `models/`, `scope/`, `matrix/`, `ui/`, `util/` |
| `public/` | static assets served as-is: circuits, locale, icon font, standalone pages |
| `scripts/` | headless runners and generators for the regression tests (`run-tests.ts`, `create-tests.ts`, `make-test-sources.ts`, `roundtrip.ts`), plus the KiCad/SPICE comparison tests |
| `ui-tests/` | Playwright UI tests that drive the real app |
| `auto-tests/` | regression tests — circuits plus the scope data they must reproduce |
| `tests/` | source circuits the regression tests are generated from |
| `docs/` | internals ([INTERNALS.md](docs/INTERNALS.md)), circuit format ([FORMAT.md](docs/FORMAT.md)) and [testing](docs/TESTING.md) notes, plus brand assets |
| `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`, `playwright.config.ts`, `package.json` | build, type-check and test configuration |
| `dist/` | build output of `npm run build` (generated, not in git) |

## License

See [NOTICE](NOTICE) for origin and attribution.

This program is free software; you can redistribute it and/or
modify it under the terms of the GNU General Public License
as published by the Free Software Foundation; either version 2
of the License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program; if not, write to the Free Software
Foundation, Inc., 51 Franklin Street, Fifth Floor, Boston, MA  02110-1301, USA.

Full text: [COPYING.txt](COPYING.txt). Third-party components (lz-string under MIT, the
Font Awesome / Entypo icon font under SIL OFL) and their notices are listed in
[NOTICE](NOTICE).
