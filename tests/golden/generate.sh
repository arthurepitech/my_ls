#!/bin/sh
# Records what GNU ls (coreutils 9.1) prints for every case of tests/cases.txt, and the
# metadata of the trees it ran on. Run inside the test image: see tests/README.md.
set -eu
tests=$(cd "$(dirname "$0")/.." && pwd)
# shellcheck source=SCRIPTDIR/cases.sh
. "$tests/golden/cases.sh"

# GNU ls always runs piped: on a terminal it lists in columns, which the subject leaves
# to the bonus (it has no way to detect a terminal), so a tty case expects this output.
record() {
    run_case "$2" "$(case_variables "$3")" "$4" "$tests/golden/$1" false ls
}

sh "$tests/fixtures/build_trees.sh" /samples
sh "$tests/golden/snapshot.sh" /samples > "$tests/golden/trees.tsv"
rm -f "$tests"/golden/*.out "$tests"/golden/*.err "$tests"/golden/*.code
for_each_case record
echo "recorded $(grep -vc '^#' "$tests/cases.txt") cases"
