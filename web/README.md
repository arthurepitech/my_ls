# Web demo

my_ls and bonus/my_ls compiled to WebAssembly, running on in memory copies of the sample
folders, next to what GNU ls printed for each recorded case, after the subject's rules and
the check CI recorded on the compiled programs. Live at
[ls.adsdevelopment.site](https://ls.adsdevelopment.site).

```bash
make build   # Emscripten (in Docker), reference data, npm install, then vite build into dist/
             # (npm run third-party rewrites ../THIRD-PARTY.md when what it ships changed)
             # (cp ../functions.json src/generated/ first to show a recording of make functions)
make test    # typecheck, Vitest (unit + WebAssembly against the 160 cases), Playwright
npm run dev  # local server with hot reload
```

| Folder | Content |
|---|---|
| `platform/` | What the browser lacks for my_ls: user names from `/etc/passwd`, `strerror` in the words of glibc (musl words some errors differently), `localtime` in the zone of `TZ`, a settable clock |
| `emsdk/` | The Emscripten image `make wasm` compiles in, pinned by digest in a one line Dockerfile that Dependabot watches |
| `scripts/` | `build-reference.mjs`: the trees, cases and GNU outputs of `tests/`, as `src/data/reference.json`; `third-party.ts`: the Vite plugin that writes `third-party.html` from what the bundle holds, and checks `THIRD-PARTY.md` |
| `third-party/` | What the WebAssembly holds that npm does not know about (`components.json`: Emscripten, musl, compiler-rt, dlmalloc, with their versions), and the licence texts they require |
| `src/core/` | The in memory trees, the WebAssembly runner, the comparison with GNU ls, the shell of the terminal |
| `src/subject/` | Reads `functions.json` and decides what the page may claim: only a passing recording of the commit the site is built from (`VITE_COMMIT`) counts as verified |
| `src/explain/` | Reads `-l` lines back and explains modes, dates, options and messages |
| `src/ui/` | Guided steps, terminal, comparison panel, list of cases, folders; DOM built with `textContent` only |
| `src/styles/` | One mobile first stylesheet, shared by both pages: tokens (colours, type scale, spacing), breakpoints from 480 to 1100 px |
| `tests/` | `unit/`, `integration/` (every case on the WebAssembly build), `e2e/` (Playwright, desktop and mobile, under the production CSP) |

How the folders are rebuilt: each node of `tests/golden/trees.tsv` becomes a node of
Emscripten's file system whose `getattr` returns the recorded size, owner, mode, link count,
blocks and date. Permissions are those of the user GNU ls ran as (Emscripten only checks
that some bit is set), and a trailing slash is resolved the POSIX way. Each command runs in
a fresh instance, built from bytes downloaded once.

A folder opened by the visitor is read through the File API: names, sizes and dates only,
no content, nothing sent anywhere. Browsers give no owners or permissions, so its files
belong to "you", with `rw-r--r--`, and its dates use the visitor's clock and time zone.

When Dependabot proposes a new Emscripten in `emsdk/Dockerfile`, the build stops until
`third-party/components.json` gives the versions that image ships. They can be read in it:

```bash
docker run --rm IMAGE sh -c 'E=/emsdk/upstream/emscripten; cat $E/emscripten-version.txt \
    $E/system/lib/libc/musl/VERSION; /emsdk/upstream/bin/clang --version | head -1; \
    grep -m1 "Version 2" $E/system/lib/dlmalloc.c'
```

A changed `LICENSE` or musl `COPYRIGHT` there goes to `third-party/`.
