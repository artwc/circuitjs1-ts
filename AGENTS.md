# AGENTS.md

Instructions for AI coding agents (and humans) working in this repository.

This file is deliberately tool-neutral: the same rules are also in
[CONTRIBUTING.md](CONTRIBUTING.md), and `NOTICE` is the authoritative statement of copyright and
licensing.

## Licence headers on new files

**Every new source file starts with a header.** Put it above imports and above any
`/// <reference>` lines, as one `/* */` block indented by four spaces — the same shape as the
upstream headers these files already carry:

```ts
/*
    SPDX-License-Identifier: GPL-2.0-or-later
    Copyright (C) 2026 章永峰 (artwc) <artwc@qq.com>
    Part of Circuit Simulator (a derivative work of CircuitJS1). See NOTICE for the
    copyright statement, the attribution and the third-party notices.
*/
```

Use the comment syntax of the language: `/* */` for TypeScript/JavaScript and CSS,
`<!-- -->` for HTML (after `<!DOCTYPE>`, before `<head>`).

Rules:

0. **Match the style already in the repository.** Every existing header here is a `/* */` block
   with a four-space indent; a new file that opens with `//` lines is the odd one out. Look at the
   neighbouring files first.
1. **Take the licence from the project, not from habit.** This repository is
   `GPL-2.0-or-later`; see [NOTICE](NOTICE). Do not use `GPL-2.0` (that means 2.0 only), and do not
   write "All rights reserved".
2. **Never remove, shorten or reword an existing copyright or licence header.** That includes the
   upstream `Copyright (C) Paul Falstad and Iain Sharp` blocks and the third-party headers in
   `src/matrix/` (EJML, Apache-2.0), `src/util/Polygon.ts` / `Rectangle.ts` (OpenJDK) and
   `src/util/StringTokenizer.ts` (GNU Classpath).
3. **Do not claim copyright over upstream code.** A file ported from CircuitJS1 keeps its original
   notice and gains only the SPDX and project lines — no personal copyright line.
4. **Do not contradict git history.** If `git log --follow` attributes a file to another author, do
   not add a personal copyright line to it; mention the discrepancy instead of papering over it.
5. **Generated files get their header from the generator**, not by hand-editing the output.
   `src/core/registerElements.ts` and `src/io/KicadSymbols.ts` are generated.
6. **Third-party code** keeps its own header and must be added to [NOTICE](NOTICE) section 7 with
   its licence, after checking compatibility with GPLv3 (which is what the combined work is
   distributed under).
7. Files that are one-line re-exports or shims, and files whose upstream original carried no notice,
   are legitimately header-less. Do not bulk-add headers to them.

### Which case are you in?

| File | Test | Header |
| --- | --- | --- |
| **New**, written here | untracked, or no earlier version in `git log --follow --diff-filter=A -- <path>` | the full block above, with the copyright line |
| **Ported** from upstream CircuitJS1 | the original had a notice | original notice kept verbatim + SPDX/project lines, **no** personal copyright line |
| **Generated** | head of the file says so, or a script writes it | emitted by the generator, not by hand |
| **Third-party** | came from another library | its own header untouched, plus an entry in NOTICE section 7 |

### Audit

```bash
git ls-files 'src/**/*.ts' | while read -r f; do
  head -n 10 "$f" | grep -q 'SPDX-License-Identifier' || echo "no header: $f"
done
```

Report the list before changing anything — `src/util/Polygon.ts` and
`src/util/Rectangle.ts` open with the upstream Sun header rather than SPDX, and that is correct.

## Before you finish

```bash
npm run build     # type-check + production build
npm test          # unit tests (vitest)
```

`npm run test:app` (headless Chrome regression tests) and `npm run test:ui` (Playwright) take longer;
run them when you touched the simulator or the interface. See [docs/TESTING.md](docs/TESTING.md).

## Other things to know

- The application lives at the repository root: `src/` (TypeScript), `public/` (static assets),
  `index.html`, `vite.config.ts`.
- `COPYING.txt` and `NOTICE` are injected into the build by the `legalFiles()` plugin in
  [vite.config.ts](vite.config.ts) — never copy them into `public/` by hand.
- Localisation strings live in `public/locale/`; see `public/locale/README.md`.
