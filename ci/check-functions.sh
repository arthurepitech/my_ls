#!/bin/sh
# Checks the delivered binaries against the subject's rules and writes the record the site
# shows (same format as the other projects):
# - the Makefiles, rule by rule: all, clean, fclean and re of the root (my_ls), then those of
#   bonus/ (bonus/my_ls); each must leave exactly the binary it should;
# - nm -u on my_ls and bonus/my_ls: every imported function must be in
#   subject/allowed-functions.txt; the symbols of the compiler and of the C start-up code
#   are listed apart.
# `make functions` runs it in the pinned image of the tests, whose gcc adds no
# _FORTIFY_SOURCE checks, with IMAGE and COMMIT set. The exit status is 1 on any violation.
#
# Usage: ci/check-functions.sh OUTPUT.json
set -u
root=$(cd "$(dirname "$0")/.." && pwd)
output=$1
allowed=$(grep -v -e '^#' -e '^$' "$root/subject/allowed-functions.txt")
startup="__libc_start_main __stack_chk_fail __cxa_finalize __gmon_start__
_ITM_deregisterTMCloneTable _ITM_registerTMCloneTable"

json_string() {
    printf '"%s"' "$(printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g')"
}

# Splitting on blanks is the point: the lists are words.
is_in() {
    for word in $2; do
        if [ "$word" = "$1" ]; then return 0; fi
    done
    return 1
}

json_words() {
    list=
    for word in $1; do list="${list:+$list, }$(json_string "$word")"; done
    printf '[%s]' "$list"
}

# make_leaves DIRECTORY RULE PRESENT: runs the rule, then checks that the binary of the
# directory exists (PRESENT true) or not.
make_leaves() {
    make -s -C "$root/$1" "$2" > /dev/null 2>&1
    done=$?
    if [ -f "$root/$1/my_ls" ]; then exists=true; else exists=false; fi
    [ "$done" -eq 0 ] && [ "$exists" = "$3" ]
}

rule_result() {
    if make_leaves "$1" "$2" "$3"; then
        printf '%s' true
    else
        printf '%s' false
        echo "make $2 in $1 does not do what the subject asks" >&2
    fi
}

check_makefiles() {
    rules=
    for directory in . bonus; do
        prefix=
        if [ "$directory" = bonus ]; then prefix="bonus/ "; fi
        rules="$rules, \"${prefix}fclean\": $(rule_result "$directory" fclean false)"
        rules="$rules, \"${prefix}all\": $(rule_result "$directory" all true)"
        rules="$rules, \"${prefix}clean\": $(rule_result "$directory" clean true)"
        rules="$rules, \"${prefix}re\": $(rule_result "$directory" re true)"
    done
    printf '{%s}' "${rules#, }"
}

inspect() {
    functions=
    started=
    for symbol in $(nm -u "$root/$1" | awk '{ print $NF }' | sed 's/@.*//' | sort -u); do
        if is_in "$symbol" "$startup"; then
            started="$started $symbol"
            continue
        fi
        verdict=true
        if ! is_in "$symbol" "$allowed"; then
            verdict=false
            echo "$1 imports $symbol, which the subject does not allow" >&2
        fi
        entry=$(printf '{"name": %s, "library": "libc.so.6", "authorized": %s}' \
            "$(json_string "$symbol")" "$verdict")
        functions="${functions:+$functions, }$entry"
    done
    libraries=$(readelf -d "$root/$1" | sed -n 's/.*Shared library: \[\(.*\)\]/\1/p')
    printf '{"binary": %s, "libraries": %s, "functions": [%s], "startup": %s}' \
        "$(json_string "$1")" "$(json_words "$libraries")" "$functions" \
        "$(json_words "$started")"
}

makefile=$(check_makefiles)
binaries="$(inspect my_ls), $(inspect bonus/my_ls)"
# Every refused function and every failing rule is a "false" of the record.
violations=$(printf '%s %s' "$makefile" "$binaries" | grep -o ': false' | wc -l | tr -d ' ')
# shellcheck source=/dev/null
system=$(. /etc/os-release && echo "$PRETTY_NAME")
{
    printf '{\n  "commit": %s,\n' "$(json_string "${COMMIT:-unknown}")"
    printf '  "image": %s,\n' "$(json_string "${IMAGE:-none}")"
    printf '  "runner": %s,\n' "$(json_string "$(uname -s) $(uname -m), $system")"
    printf '  "compiler": %s,\n' "$(json_string "$(${CC:-cc} --version | head -n 1)")"
    printf '  "allowed": %s,\n' "$(json_words "$allowed")"
    printf '  "binaries": [%s],\n' "$binaries"
    printf '  "makefile": %s,\n' "$makefile"
    printf '  "passed": %s\n}\n' "$([ "$violations" -eq 0 ] && echo true || echo false)"
} > "$output"
echo "$(grep -o '"authorized": true' "$output" | wc -l | tr -d ' ') imports authorized," \
    "$violations violations"
[ "$violations" -eq 0 ]
