# Tests

| Folder or file | Content |
|---|---|
| `env/Dockerfile` | The reference environment: Debian bookworm pinned by digest, so GNU ls from coreutils 9.1, plus the owners of the trees, gcc, valgrind, faketime and Criterion |
| `fixtures/build_trees.sh` | Builds the nine sample trees: every name, size, mode, owner and date is fixed |
| `cases.txt` | The golden cases: a tree, an environment, the arguments |
| `golden/` | What GNU ls 9.1 printed for each case (`.out`, `.err`, `.code`), and `trees.tsv`, the metadata of the trees it ran on |
| `run_golden.sh` | Rebuilds the trees, checks them and the references against GNU ls, then compares my_ls and bonus/my_ls |
| `fuzz/` | Differential fuzzing of the command line against GNU ls |
| `unit/` | Criterion unit tests |
| `docker.sh` | Runs a command in the reference environment |

## Running them

```bash
make unit       # Criterion, needs libcriterion-dev (or: sh tests/docker.sh 'make unit')
make functions  # the functions both binaries import, against the subject's list
make golden     # every case against GNU ls 9.1
make sanitize   # the same cases and 3,000 fuzzed command lines, under AddressSanitizer and UBSan
make memcheck   # every case under valgrind: no error, no leak of any kind
```

`functions`, `golden`, `sanitize` and `memcheck` run in Docker: the trees need root (to give files to
other owners and to create device files), a tmpfs (so that directory sizes and block counts
are the same everywhere), and an unprivileged user to run the cases (so that permissions
apply).

## How a case runs

In `/samples/<tree>`, as user `bob`, with `LC_ALL=C`, `TZ=UTC` (unless the case sets it)
and the clock frozen by libfaketime at 2023-06-15 12:00:00 UTC: dates such as "six months
ago" or "one second in the future" then mean the same thing on every run. Output goes to a
file, so ls prints one name per line unless an option says otherwise. Two words of the
environment change how a case runs:

- `bonus` runs `bonus/my_ls` instead of `my_ls`: the options beyond `-alRdrt` live there;
- `tty` runs my_ls with its standard output on a pseudo-terminal (`script`). GNU ls would
  list in columns there, but no function the subject allows can tell a terminal, and columns
  are a bonus: my_ls prints one entry per line, so the reference is GNU ls piped.

The only differences allowed with GNU ls are the program name in messages (`my_ls:` for
`ls:`) and the exit status of a failure: 84, as the subject asks, where GNU ls exits with 1
(minor problem) or 2 (serious trouble). `--help` prints its own text.

## Recording the references again

```bash
sh tests/docker.sh --write 'sh tests/golden/generate.sh'
```

This rebuilds the trees, writes `golden/trees.tsv` and runs GNU ls on every case.
`run_golden.sh` refuses to compare anything if the trees it builds differ from
`trees.tsv`, and reports any reference that GNU ls no longer reproduces.
