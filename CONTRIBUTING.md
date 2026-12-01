# Contributing

Thanks for wanting to help. This project is a derivative work of
[CircuitJS1](https://github.com/pfalstad/circuitjs1), so contributions have to keep two sets of
obligations intact: the upstream authors' notices, and the licence everyone receives the code under.

See [NOTICE](NOTICE) for the full attribution and licensing statement.

## Licence of contributions (inbound = outbound)

By submitting a contribution (patch, pull request, or anything else) you agree that it is licensed
under the **GNU General Public License, version 2, or (at your option) any later version**
(`GPL-2.0-or-later`) — the same terms this repository is distributed under. You keep the copyright
in your contribution; you are not assigning it.

Please only submit work you have the right to license this way. If your employer holds the rights
to your work, get their permission first.

## Sign your commits (DCO)

Every commit must carry a `Signed-off-by` line certifying the
[Developer Certificate of Origin 1.1](https://developercertificate.org/). Add it automatically with:

```bash
git commit -s
```

which appends:

```
Signed-off-by: Your Name <your@email>
```

Use your real name and a reachable address; the trailer must match the commit's author.

## Keeping the notices

- **Never remove or alter an existing copyright or licence header**, including the upstream
  `Copyright (C) Paul Falstad and Iain Sharp` notices and the third-party headers in
  `src/matrix/` (EJML, Apache-2.0), `src/util/Polygon.ts` / `Rectangle.ts` (OpenJDK) and
  `src/util/StringTokenizer.ts` (GNU Classpath).
- New files should start with an `SPDX-License-Identifier: GPL-2.0-or-later` line and the project
  copyright line — see [AGENTS.md](AGENTS.md) for the exact header and the rules about files ported
  from upstream.
- If you add a third-party component, add it to [NOTICE](NOTICE) section 7 with its licence, and
  check that the licence is compatible with GPLv3 (which is what the combined work is distributed
  under — see the EJML note in NOTICE).
- Localised strings live in `public/locale/`; see `public/locale/README.md`.

## Before you send a change

Run the checks the repository uses:

```bash
npm test          # unit tests (vitest)
npm run build     # type-check + production build
npm run test:app  # simulator regression tests, in headless Chrome (about 2 minutes)
npm run test:ui   # Playwright UI tests, if you touched the interface
```

See [docs/TESTING.md](docs/TESTING.md) for what each suite covers and how to add a regression test,
and [docs/INTERNALS.md](docs/INTERNALS.md) for how the simulator works internally.

## Reporting problems

Open an issue at <https://github.com/artwc/circuitjs1-ts/issues>. If you are an upstream author or
rights holder and think something here is misattributed or otherwise wrong, say so there or write to
the address in NOTICE — it will be corrected promptly.
