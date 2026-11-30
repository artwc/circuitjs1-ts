# CircuitJS1

<p align="center">
  <img src="war/icon128.png" alt="CircuitJS1 logo" width="128" height="128">
  <br>
  <em>Electronic Circuit Simulator in the Browser</em>
</p>

## Introduction

CircuitJS1 is an electronic circuit simulator that runs in the browser. It was originally written by Paul Falstad as a Java Applet. It was adapted by Iain Sharp to run in the browser using GWT.

For a hosted version of the application see:

* Paul's Page: [http://www.falstad.com/circuit/](http://www.falstad.com/circuit/)
* Iain's Page: [http://lushprojects.com/circuitjs/](http://lushprojects.com/circuitjs/)
* Development Branch Version: [https://pfalstad.github.io/circuitjs1/circuitjs.html](https://pfalstad.github.io/circuitjs1/circuitjs.html)

Thanks to: Edward Calver for 15 new components and other improvements; Rodrigo Hausen for file import/export and many other UI improvements; J. Mike Rollins for the Zener diode code; Julius Schmidt for the spark gap code and some examples; Dustin Soodak for help with the user interface improvements; Jacob Calvert for the T Flip Flop; Ben Hayden for scope spectrum; Thomas Reitinger, Krystian Sławiński, Usevalad Khatkevich, Lucio Sciamanna, Mauro Hemerly Gazzani, J. Miguel Silva, and Franck Viard for translations; Andre Adrian for improved emitter coupled oscillator; Felthry for many examples; Colin Howell for code improvements. LZString (c) 2013 pieroxy.

## Building the web application

The web application is written in TypeScript and built with [Vite](https://vitejs.dev/). You'll need [Node.js](https://nodejs.org/) (which includes npm) — no Java, GWT, or Eclipse required.

### Quick start

```bash
cd ts
npm install
npm run dev
```

This starts a local dev server with live reload at `http://localhost:5173/circuitjs.html` — edit any `.ts` file and your browser updates automatically.

### Building for production

```bash
cd ts
npm run build
```

This type-checks the project and produces a production build in `ts/dist/`. To preview the built output locally:

```bash
npm run preview
```

## Embedding

You can link to the full page version of the application using the link shown above.

If you want to embed the application in another page then use an iframe with the src being the full-page version.

You can add query parameters to link to change the applications startup behaviour. The following are supported:
```
.../circuitjs.html?cct=<string> // Load the circuit from the URL (like the # in the Java version)
.../circuitjs.html?ctz=<string> // Load the circuit from compressed data in the URL
.../circuitjs.html?startCircuit=<filename> // Loads the circuit named "filename" from the "Circuits" directory
.../circuitjs.html?startCircuitLink=<URL> // Loads the circuit from the specified URL. CURRENTLY THE URL MUST BE A DROPBOX SHARED FILE OR ANOTHER URL THAT SUPPORTS CORS ACCESS FROM THE CLIENT
.../circuitjs.html?euroResistors=true // Set to true to force "Euro" style resistors. If not specified the resistor style will be based on the user's browser's language preferences
.../circuitjs.html?IECGates=true // Set to true to force IEC logic gates. If not specified the gate style will be based on the user's browser's language preferences
.../circuitjs.html?usResistors=true // Set to true to force "US" style resistors. If not specified the resistor style will be based on the user's browser's language preferences
.../circuitjs.html?whiteBackground=<true|false>
.../circuitjs.html?conventionalCurrent=<true|false>
.../circuitjs.html?running=<true|false> // Start the app without the simulation running, default true
.../circuitjs.html?hideSidebar=<true|false> // Hide the sidebar, default false
.../circuitjs.html?hideMenu=<true|false> // Hide the menu, default false
.../circuitjs.html?editable=<true|false> // Allow circuit editing, default true
.../circuitjs.html?positiveColor=%2300ff00 // change positive voltage color (rrggbb)
.../circuitjs.html?negativeColor=%23ff0000 // change negative voltage color
.../circuitjs.html?selectColor=%2300ffff // change selection color
.../circuitjs.html?currentColor=%23ffff00 // change current color
.../circuitjs.html?mouseWheelEdit=<true|false> // allow changing of values by mouse wheel
.../circuitjs.html?mouseMode=<item> // set the initial mouse mode.  can also initially perform other UI actions, such as opening the 'about' menu, running 'importfromlocalfile', etc.
.../circuitjs.html?hideInfoBox=<true|false>
```
The simulator can also interface with your javascript code.  See [ts/jsinterface.html](http://www.falstad.com/circuit/jsinterface.html) for an example.

## Running the tests

There are three kinds of tests, all run from `ts/`:

```bash
cd ts
npm test              # unit tests (vitest)
npm run test:app      # regression tests of the simulator, in headless Chrome
npm run test:ui       # UI tests: drive the app with the mouse and keyboard (Playwright)
```

The browser tests use your installed Chrome if there is one, otherwise Playwright's
Chromium (`npx playwright install chromium` to get it).

### Unit tests

`npm test` runs the `*.test.ts` files with [vitest](https://vitest.dev/). Pass a file name
or part of one to run just those: `npm test -- Expr`.

### Regression tests

A regression test is a circuit file with the scope data it should produce saved in it.
Each test runs from reset (with any switch clicks replayed at the times they were
recorded) and passes if its scopes show the same thing again. The tests are in
[`auto-tests/`](auto-tests):

- `auto-tests/gen/tests.txt` lists the generated ones (several hundred, made from the
  example circuits in `ts/public/circuits/` and the test circuits in `tests/`); it's
  rewritten whenever tests are made
- `auto-tests/tests.txt` lists hand-made tests, and takes in all of `gen/tests.txt` with
  an `include gen/tests.txt` line, so it's every test

```bash
npm run test:app                                      # run all the tests (about 2 minutes)
npx tsx scripts/run-tests.ts --list=gen/tests.txt     # just the generated ones
npx tsx scripts/run-tests.ts gen/tests/fuse.txt       # run particular tests
npx tsx scripts/run-tests.ts --headed gen/tests/fuse.txt   # watch it run
```

Test file names are relative to `auto-tests/`. `--dist` tests the production build instead
of the dev server. Failed tests get a screenshot (the path is printed). The script exits
with status 1 if any test fails.

You can also run a test in the app itself: open
`http://localhost:5173/circuitjs.html?test=gen/tests/fuse.txt` (or
`?testlist=tests.txt` for all of them) with the dev server running.

### Making regression tests

Tests are made by recording what a circuit does now, so check that it's right first.
`scripts/create-tests.ts` runs each circuit from reset until its scopes are full, saves the
result in `auto-tests/gen/`, then runs the new test to make sure it passes:

```bash
npx tsx scripts/create-tests.ts ../tests/mycircuit.txt
```

A circuit needs scopes to get a test. Rather than adding them to the circuit itself, you
can describe them in `auto-tests/src/specs.txt`, one line per circuit: the scopes to add
(by element number), switches to click and when, and `probes=` to watch chip pins. The
comment at the top of `scripts/make-test-sources.ts` gives the format. Then make the copy
with the scopes added, and record its test:

```bash
npx tsx scripts/make-test-sources.ts --list ../tests/mycircuit.txt   # element numbers
npx tsx scripts/make-test-sources.ts tests/mycircuit.txt             # writes auto-tests/src/tests/mycircuit.txt
npx tsx scripts/create-tests.ts ../auto-tests/src/tests/mycircuit.txt
```

An existing test is never overwritten unless you pass `--force`, because it's what later
versions are compared against. Re-record a test only when you've checked that the new
behavior is correct. Circuits that can't be tested are listed in `auto-tests/gen/exclude.txt`
with the reason, and `auto-tests/gen/report.txt` says why any circuit got no test.

### UI tests

The UI tests (`ts/ui-tests/`) use [Playwright](https://playwright.dev/) to click through
the real app: building circuits from the toolbar, editing, menus, and drawing (compared
against screenshots).

```bash
npm run test:ui                         # all of them, headless
npm run test:ui -- --headed             # watch them run
npm run test:ui -- -g "undo"            # just the tests whose names match
npm run test:ui -- --update-snapshots   # accept new screenshots
```


## License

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
