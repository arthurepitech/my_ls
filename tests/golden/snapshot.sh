#!/bin/sh
# Prints the metadata of every node under the directory given as argument, one line
# each, sorted: everything ls can see of the sample trees. The web demo rebuilds the trees
# from it, so that my_ls in the browser reads exactly what GNU ls read.
#
# Tab separated fields: path, raw mode (hex), links, uid, gid, user, group, size,
# 512-byte blocks, modification time (seconds, then nanoseconds), device major and minor
# (hex), symbolic link target. Paths and targets keep [A-Za-z0-9._/-] and %-encode the
# other bytes, so that any name fits on one line.
set -eu

encode() {
    printf '%s' "$1" | od -An -v -tu1 | awk '
        BEGIN { for (c = 32; c < 127; c++) chars[c] = sprintf("%c", c) }
        {
            for (i = 1; i <= NF; i++) {
                c = $i + 0
                if ((c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) \
                    || c == 45 || c == 46 || c == 47 || c == 95)
                    printf "%s", chars[c]
                else
                    printf "%%%02X", c
            }
        }'
}

describe() {
    for path in "$@"; do
        meta=$(stat -c '%f	%h	%u	%g	%U	%G	%s	%b	%Y	%y	%t	%T' -- "$path")
        nanoseconds=$(printf '%s' "$meta" | cut -f10 | sed 's/^[^.]*\.\([0-9]*\) .*/\1/')
        target=
        if [ -L "$path" ]; then target=$(encode "$(readlink -- "$path")"); fi
        printf '%s\t%s\t%s\t%s\t%s\n' "$(encode "$path")" \
            "$(printf '%s' "$meta" | cut -f1-9)" "$nanoseconds" \
            "$(printf '%s' "$meta" | cut -f11-12)" "$target"
    done
}

if [ "${1-}" = --describe ]; then
    shift
    describe "$@"
    exit 0
fi
script=$(cd "$(dirname "$0")" && pwd)/$(basename "$0")
cd "$1"
find . -exec sh "$script" --describe {} + | LC_ALL=C sort
