# my_ls

A reimplementation of the GNU `ls` command in C11, with only the functions the Epitech
subject allows. For every option it implements, it prints what GNU ls (coreutils 9.1) prints,
byte for byte, in the C locale. The same code also runs in the browser, compiled to
WebAssembly, next to the recorded output of GNU ls for each test case:
**[ls.adsdevelopment.site](https://ls.adsdevelopment.site)**.

## What it does

- `my_ls [-alRdrt] [FILE]...`: the options of the subject, combined and placed anywhere like
  GNU getopt_long allows (`-lRt`, `-lt -R -t`, `src -l`, `--`), with their long names
  (`--all`, `--directory`, `--recursive`, `--reverse`) and `--help`.
- The details of GNU ls: file operands before folders, headers, `-R` order, symbolic links
  given as operands, column widths shared by a listing, devices, setuid, setgid and sticky
  letters, owners without a name, dates (the year after six months or in the future).
- Errors: GNU's messages and quoting, every operand still listed after a missing one, write
  errors (a full disk) reported, exit status 84.
- `bonus/my_ls`: the same program with `-A`, `-C`, `-m` (with `-w` and `-T` for the width and
  the tab stops), `-h`, `-g` and `-1`.

## The subject's rules

The Epitech subject (B-PSU-100, edition 2.4,
[public copy](https://github.com/Studio-17/Epitech-Subjects/blob/main/Semester-1/B-PSU-100/My_ls/MyLs/my_ls.pdf))
asks for:

- a binary `my_ls`, in C, built by a Makefile with the rules `re`, `clean` and `fclean`;
- `ls [-alRdrt] [FILE]`, options in any order, several files and folders;
- error messages on the error output, then exit status 84 (0 otherwise), where GNU returns 1
  or 2;
- bonuses (columns without `-l`, sorting, colours, other options such as `-uFgf`) in a
  `bonus/` directory;
- no function but opendir, readdir, closedir, stat, lstat, write, getpwuid, getgrgid, time,
  ctime, readlink, va_start, va_arg, va_end, malloc, free, perror, strerror and exit.

So the project writes what the C library would give: an output buffer flushed with `write`,
the string and number helpers, a stable merge sort, dates cut out of `ctime`. Entries are
allocated one by one and only pointers move, and `-fno-tree-loop-distribute-patterns` keeps
gcc from turning copy loops back into `memcpy`. No authorized function can tell a terminal,
so my_ls prints one entry per line, as GNU ls does when piped; columns are in the bonus.

`make functions` proves it, in the pinned Debian image of the tests (whose gcc adds no
`_FORTIFY_SOURCE` checks): `ci/check-functions.sh` runs each rule of both Makefiles, lists the
functions `my_ls` and `bonus/my_ls` import (`nm -u`), fails on anything outside
`subject/allowed-functions.txt`, and writes `functions.json` (commit, image, compiler, each
function with its verdict). CI runs it on every push, and the web demo built in the same run
shows it. Both binaries import 16 functions, all of them authorized, plus the start-up symbols
of the C runtime.

## Build and run

Requirements: a C11 compiler and `make` (Linux).

```bash
make            # my_ls; make bonus builds bonus/my_ls
./my_ls -la
./my_ls -lR --reverse src
./bonus/my_ls -C
```

## Architecture

```
src/      options       the command line, read like getopt_long, with GNU's messages
          listing       operands, directories and recursion, in the order of GNU ls
          add_entry     when to call lstat or stat, link targets, column widths
          long_format   one line of -l: mode, links, owner, group, size, date, name
          time_format   the date of -l, cut out of ctime()
          output, message, text, numbers, sort   what the C library would give, rewritten
          quote, mode, owners, paths, entries, file_kinds, errors, usage
          variant       what bonus/ replaces: nothing beyond the subject in my_ls
bonus/    features, output_formats, columns, human, read_count   -A -C -m -h -g -1 -w -T
tests/    reference environment, sample trees, golden outputs, fuzzing (see tests/README.md)
web/      the WebAssembly builds and the comparison page (see web/README.md)
```

my_ls never calls `setlocale`: names sort byte by byte and dates read like in the C locale,
on any Linux.

## Tests

```bash
make unit       # 54 Criterion unit tests
make functions  # the subject's rules, on the binaries the Makefiles build
make golden     # 160 cases compared with GNU ls 9.1, and a write error
make sanitize   # the same cases and 3,000 fuzzed command lines, under AddressSanitizer and UBSan
make memcheck   # every case under valgrind, any leak counted as a failure
```

- **Golden cases** (`tests/cases.txt`): nine sample trees built in a tmpfs with fixed names,
  sizes, modes, owners and dates, run as an unprivileged user with the clock frozen at
  2023-06-15 12:00 UTC. Sorting, hidden files, `-t` ties to the nanosecond, the six month
  boundary to the second, permissions, devices, links (broken, looping, to folders), names
  with spaces, quotes or a newline, 255 character names, sizes up to 8 PiB, missing and
  unreadable operands, wrong options, the examples of the subject, and the bonus (43 cases
  run `bonus/my_ls`). Errors are expected to exit with 84 wherever GNU fails.
- **Fuzzing**: random mixes of options, mistakes, operands and widths, each run by GNU ls
  and my_ls (or `bonus/my_ls`) on the same trees.
- **Web**: the WebAssembly builds pass the same 160 cases in Vitest; Playwright drives the
  page on desktop and mobile, runs every case, and checks it under the production CSP.

How the trees and the references are produced: [tests/README.md](tests/README.md).

## Third-party software

The native programs are built from these sources and call the C library of the system. The
web demo ships Emscripten's runtime and libc, two fonts and a few bundler helpers: they are
listed with their licences in [THIRD-PARTY.md](THIRD-PARTY.md), and with the licence texts on
the demo's [Third-party software](https://ls.adsdevelopment.site/third-party.html) page. The
build writes the page from what it bundles, and fails when THIRD-PARTY.md no longer lists the
same components and licences; the versions of npm packages stay in the lockfile, so a
Dependabot update passes.

## Deployment

Each push to `main` that passes every check publishes the web demo as a signed image holding
only its files (`web/site.Dockerfile`), with a build provenance attestation. The server
installs it after checking that the signature comes from this repository's workflow on
`main`.

## About

Epitech project (first year, 2023), written alone.
