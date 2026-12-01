#!/bin/sh
# Differential fuzzing of the command line, inside the test image: random (but seeded)
# mixes of options, wrong options, abbreviations, operands and widths, each run by GNU ls
# 9.1 and by my_ls (or bonus/my_ls) on the sample trees, which it builds if needed. The
# vocabulary leaves out what neither implements on purpose: other GNU options and --help.
#
# Usage: fuzz_options.sh MY_LS BONUS [RUNS] [SEED]
set -u
my_ls=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
bonus=$(cd "$(dirname "$2")" && pwd)/$(basename "$2")
runs=${3:-2000}
seed=${4:-2026}
tests=$(cd "$(dirname "$0")/.." && pwd)
# shellcheck source=SCRIPTDIR/../golden/cases.sh
. "$tests/golden/cases.sh"
work=$(mktemp -d)
chmod 1777 "$work"  # on a terminal, my_ls runs as bob and writes its errors here
trap 'rm -rf "$work"' EXIT

if [ ! -d /samples/basics ]; then
    sh "$tests/fixtures/build_trees.sh" /samples
fi

awk -v runs="$runs" -v seed="$seed" -f "$tests/fuzz/generate.awk" > "$work/cases"

normalize() {
    sed -e "s/^my_ls: /ls: /" -e "s/^Try 'my_ls --help'/Try 'ls --help'/" "$1"
}

passed=0
failed=0
while IFS='|' read -r name tree environment arguments; do
    program=$my_ls
    tty=false
    if case_has "$environment" bonus; then program=$bonus; fi
    if case_has "$environment" tty; then tty=true; fi
    variables=$(case_variables "$environment")
    run_case "$tree" "$variables" "$arguments" "$work/gnu" false ls
    run_case "$tree" "$variables" "$arguments" "$work/mine" "$tty" "$program"
    normalize "$work/mine.err" > "$work/mine.normalized"
    gnu_code=$(cat "$work/gnu.code")
    my_code=$(cat "$work/mine.code")
    if cmp -s "$work/gnu.out" "$work/mine.out" \
        && cmp -s "$work/gnu.err" "$work/mine.normalized" \
        && { [ "$gnu_code" -eq 0 ] && [ "$my_code" -eq 0 ] \
            || { [ "$gnu_code" -ne 0 ] && [ "$my_code" -eq 84 ]; }; }; then
        passed=$((passed + 1))
    else
        failed=$((failed + 1))
        echo "FAIL $name in $tree: $environment ls$arguments (exit $my_code, GNU $gnu_code)"
        diff "$work/gnu.out" "$work/mine.out" | head -10
        diff "$work/gnu.err" "$work/mine.normalized" | head -6
    fi
done < "$work/cases"
echo "fuzz: $passed passed, $failed failed (seed $seed)"
[ "$failed" -eq 0 ]
