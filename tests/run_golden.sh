#!/bin/sh
# Compares my_ls with GNU ls 9.1 on every case of tests/cases.txt, inside the test image
# (see tests/README.md). It rebuilds the trees, checks that they match the recorded
# snapshot and that GNU ls still prints the recorded outputs, then runs my_ls and compares.
# Allowed differences: the program name in messages (my_ls instead of ls) and the error
# exit status (84, as the subject asks, instead of 1 or 2).
#
# Cases marked "bonus" run BONUS (bonus/my_ls), the others MY_LS.
#
# Usage: run_golden.sh [--valgrind] MY_LS BONUS
set -u
memcheck=false
if [ "${1-}" = --valgrind ]; then
    memcheck=true
    shift
fi
my_ls=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
bonus=$(cd "$(dirname "$2")" && pwd)/$(basename "$2")
tests=$(cd "$(dirname "$0")" && pwd)
# shellcheck source=SCRIPTDIR/golden/cases.sh
. "$tests/golden/cases.sh"
work=$(mktemp -d)
chmod 1777 "$work"  # valgrind runs as bob and writes its log here
trap 'rm -rf "$work"' EXIT
results=$work/results
: > "$results"

check_reference() {
    run_case "$2" "$(case_variables "$3")" "$4" "$work/gnu" false ls
    for part in out err code; do
        if ! cmp -s "$work/gnu.$part" "$tests/golden/$1.$part"; then
            echo "REFERENCE $1: GNU ls no longer prints golden/$1.$part"
            echo fail >> "$results"
            return
        fi
    done
}

normalize_errors() {
    sed -e "s/^my_ls: /ls: /" -e "s/^Try 'my_ls --help'/Try 'ls --help'/" "$1"
}

same_status() {
    expected=$(cat "$tests/golden/$1.code")
    got=$(cat "$work/mine.code")
    [ "$expected" -eq 0 ] && [ "$got" -eq 0 ] && return 0
    [ "$expected" -ne 0 ] && [ "$got" -eq 84 ]
}

check_mine() {
    program=$my_ls
    tty=false
    if case_has "$3" bonus; then program=$bonus; fi
    if case_has "$3" tty; then tty=true; fi
    if $memcheck; then
        run_case "$2" "$(case_variables "$3")" "$4" "$work/mine" "$tty" valgrind --quiet \
            --log-file="$work/valgrind" --leak-check=full --show-leak-kinds=all \
            --errors-for-leak-kinds=all --error-exitcode=99 "$program"
    else
        run_case "$2" "$(case_variables "$3")" "$4" "$work/mine" "$tty" "$program"
    fi
    normalize_errors "$work/mine.err" > "$work/mine.normalized"
    if cmp -s "$work/mine.out" "$tests/golden/$1.out" \
        && cmp -s "$work/mine.normalized" "$tests/golden/$1.err" \
        && same_status "$1" \
        && ! { $memcheck && [ -s "$work/valgrind" ]; }; then
        echo pass >> "$results"
        return
    fi
    echo fail >> "$results"
    echo "FAIL $1 ($4), exit $(cat "$work/mine.code"), GNU $(cat "$tests/golden/$1.code")"
    diff "$tests/golden/$1.out" "$work/mine.out" | head -20
    diff "$tests/golden/$1.err" "$work/mine.normalized" | head -6
    if $memcheck; then head -30 "$work/valgrind"; fi
}

# The only case a file cannot hold: stdout that cannot be written.
check_write_error() {
    env -i PATH=/usr/bin:/bin LC_ALL=C "$my_ls" /samples > /dev/full 2> "$work/full.err"
    code=$?
    if [ "$code" -eq 84 ] \
        && [ "$(cat "$work/full.err")" = "my_ls: write error: No space left on device" ]; then
        echo pass >> "$results"
    else
        echo fail >> "$results"
        echo "FAIL write error: exit $code, $(cat "$work/full.err")"
    fi
}

sh "$tests/fixtures/build_trees.sh" /samples
sh "$tests/golden/snapshot.sh" /samples > "$work/trees.tsv"
if ! cmp -s "$work/trees.tsv" "$tests/golden/trees.tsv"; then
    echo "The sample trees differ from tests/golden/trees.tsv:"
    diff "$tests/golden/trees.tsv" "$work/trees.tsv" | head -20
    exit 1
fi
for_each_case check_reference
references_failed=$(grep -c fail "$results")
: > "$results"
for_each_case check_mine
check_write_error
passed=$(grep -c pass "$results")
failed=$(grep -c fail "$results")
echo "golden: $passed passed, $failed failed (references checked against GNU ls:" \
    "$references_failed stale)"
[ "$failed" -eq 0 ] && [ "$references_failed" -eq 0 ]
