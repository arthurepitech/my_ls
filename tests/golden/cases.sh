# Shared by generate.sh, run_golden.sh and fuzz_options.sh (sourced, POSIX sh): runs one
# case of tests/cases.txt the way the golden outputs were recorded. The script that sources
# it sets $tests, the tests folder.
# shellcheck shell=sh disable=SC2154

# 2026-06-15 12:00:00 UTC, as seconds: faketime reads a date in the local time zone.
frozen_clock=1781524800

# Each argument as a single quoted shell word.
shell_words() {
    for word in "$@"; do
        printf "'%s' " "$(printf '%s' "$word" | sed "s/'/'\\\\''/g")"
    done
}

# case_has ENVIRONMENT WORD: whether the environment of a case holds a word, such as
# "bonus" (run bonus/my_ls) or "tty" (run my_ls on a terminal).
case_has() {
    case " $1 " in *" $2 "*) return 0 ;; esac
    return 1
}

# The VAR=value words of an environment.
case_variables() {
    for word in $1; do
        case $word in *=*) printf '%s ' "$word" ;; esac
    done
}

# run_case TREE VARIABLES ARGUMENTS OUTPUT_PREFIX TTY COMMAND...
# Runs COMMAND with the case's arguments in /samples/TREE, as bob, in the C locale, with
# the clock frozen; writes OUTPUT_PREFIX.out, .err and .code. With TTY true, standard
# output is a pseudo-terminal (of 0 columns: ls would fall back to 80).
run_case() {
    tree=$1
    variables=$2
    arguments=$3
    prefix=$4
    tty=$5
    shift 5
    (
        set +e
        cd "/samples/$tree" || exit 1
        if $tty; then
            # bob writes the errors himself: a file left by root would be in the way.
            rm -f "$prefix.err"
            set -- script -qec "exec $(shell_words "$@") $arguments 2>$prefix.err" /dev/null
        else
            eval "set -- \"\$@\" $arguments"
        fi
        # shellcheck disable=SC2086
        env -i PATH=/usr/bin:/bin LC_ALL=C TZ=UTC NO_FAKE_STAT=1 FAKETIME_FMT=%s \
            ASAN_OPTIONS=verify_asan_link_order=0:detect_leaks=0 $variables \
            setpriv --reuid=bob --regid=ops --clear-groups \
            faketime -f "$frozen_clock" "$@" < /dev/null > "$prefix.out" 2> "$prefix.stderr"
        echo $? > "$prefix.code"
        if $tty; then
            tr -d '\r' < "$prefix.out" > "$prefix.tty" && mv "$prefix.tty" "$prefix.out"
        else
            mv "$prefix.stderr" "$prefix.err"
        fi
        rm -f "$prefix.stderr"
    )
}

# for_each_case FUNCTION: calls FUNCTION NAME TREE ENVIRONMENT ARGUMENTS per case.
for_each_case() {
    grep -v '^#' "$tests/cases.txt" | while IFS='|' read -r name tree environment arguments; do
        "$1" "$name" "$tree" "$environment" "$arguments"
    done
}
