#!/bin/sh
# Builds the sample trees in the directory given as argument: an empty tmpfs, as root.
# Every name, size, mode, owner and date is fixed, so GNU ls prints the same thing on
# every run. tests/golden/snapshot.sh then records the result for the web demo.
set -eu

root=$1
now=1686830400         # 2023-06-15 12:00:00 UTC: the frozen clock of every case
six_months=15778476    # what GNU ls calls six months: half of 365.2425 days
dir_dates=$(mktemp)
trap 'rm -f "$dir_dates"' EXIT

ago() { echo "@$((now - $1))"; }
minutes() { ago $(($1 * 60)); }
hours() { ago $(($1 * 3600)); }
days() { ago $(($1 * 86400)); }

# Owner (which clears the setuid and setgid bits), then mode, then date.
finish() {
    chown -h "$2" "$1"
    if [ "$3" != - ]; then chmod "$3" "$1"; fi
    touch -h -d "$4" "$1"
}

# dir PATH OWNER MODE DATE: the date waits until the end, since adding an entry to a
# directory changes its date. Directory names never hold a newline or a '|'.
dir() {
    mkdir "$1"
    chown "$2" "$1"
    chmod "$3" "$1"
    printf '%s|%s\n' "$4" "$1" >> "$dir_dates"
}

# file PATH OWNER MODE DATE SIZE: SIZE bytes of text, sparse above 64 KiB
file() {
    if [ "$5" -le 65536 ]; then
        head -c "$5" /dev/zero | tr '\0' x > "$1"
    else
        truncate -s "$5" "$1"
    fi
    finish "$1" "$2" "$3" "$4"
}

# link PATH TARGET OWNER DATE
link() {
    ln -s "$2" "$1"
    finish "$1" "$3" - "$4"
}

# node PATH TYPE OWNER MODE DATE [MAJOR MINOR]: fifos and devices
node() {
    if [ "$2" = p ]; then mkfifo "$1"; else mknod "$1" "$2" "$6" "$7"; fi
    finish "$1" "$3" "$4" "$5"
}

tree_basics() {
    dir basics bob:ops 755 "$(days 3)"
    file basics/README.md bob:ops 644 "$(days 2)" 1200
    file basics/Makefile bob:ops 644 "$(hours 49)" 412
    file basics/main.c bob:ops 644 "$(hours 26)" 2048
    file basics/main.o bob:ops 644 "$(hours 25)" 3120
    file basics/a.out bob:ops 755 "$(hours 23)" 16384
    file basics/notes.txt bob:ops 600 "$(hours 10)" 0
    file basics/Zeta.txt bob:ops 644 "$(hours 9)" 90
    file basics/zeta.txt bob:ops 644 "$(hours 8)" 91
    file basics/10-ten.txt bob:ops 644 "$(hours 7)" 10
    file basics/9-nine.txt bob:ops 644 "$(hours 6)" 9
    file basics/_private bob:ops 600 "$(hours 5)" 77
    file basics/-dash-file bob:ops 644 "$(hours 4)" 5
    file "basics/file with spaces.txt" bob:ops 644 "$(hours 3)" 33
    file "basics/$(printf '\303\251clair.txt')" bob:ops 644 "$(hours 2)" 12
    file basics/.hidden bob:ops 644 "$(days 20)" 64
    file basics/.profile bob:ops 644 "$(days 21)" 220
    dir basics/.config bob:ops 700 "$(days 19)"
    file basics/.config/settings.json bob:ops 600 "$(days 19)" 48
    dir basics/src bob:ops 755 "$(hours 30)"
    file basics/src/app.c bob:ops 644 "$(hours 31)" 4321
    file basics/src/app.h bob:ops 644 "$(hours 32)" 256
    dir basics/src/lib bob:ops 755 "$(hours 33)"
    file basics/src/lib/list.c bob:ops 644 "$(hours 34)" 1500
    file basics/src/lib/list.h bob:ops 644 "$(hours 35)" 300
    dir basics/docs bob:ops 755 "$(hours 40)"
    file basics/docs/guide.txt bob:ops 644 "$(hours 41)" 7000
    file basics/docs/faq.txt bob:ops 644 "$(hours 42)" 900
    dir basics/empty bob:ops 755 "$(hours 50)"
}

tree_times() {
    dir times bob:ops 755 "$(minutes 30)"
    file times/hour_ago bob:ops 644 "$(hours 1)" 1
    file times/yesterday bob:ops 644 "$(days 1)" 2
    file times/last_month bob:ops 644 "$(days 30)" 3
    file times/six_months_minus_1s bob:ops 644 "$(ago $((six_months - 1)))" 4
    file times/six_months bob:ops 644 "$(ago $six_months)" 5
    file times/old_2019 bob:ops 644 '2019-03-14 15:09:26' 6
    file times/epoch bob:ops 644 @0 7
    file times/before_1970 bob:ops 644 @-14182940 8
    file times/now_exactly bob:ops 644 "@$now" 9
    file times/future_1s bob:ops 644 "@$((now + 1))" 10
    file times/future_2030 bob:ops 644 '2030-01-01 00:00:00' 11
    file times/tie_b bob:ops 644 "$(hours 2)" 12
    file times/tie_a bob:ops 644 "$(hours 2)" 13
    file times/tie_c bob:ops 644 "$(hours 2)" 14
    file times/ns_a_early bob:ops 644 "@$((now - 5400)).250" 15
    file times/ns_b_late bob:ops 644 "@$((now - 5400)).750" 16
}

tree_perms() {
    dir perms bob:ops 755 "$(hours 3)"
    file perms/plain bob:ops 644 "$(hours 4)" 100
    file perms/script.sh bob:ops 755 "$(hours 4)" 200
    file perms/private bob:ops 600 "$(hours 4)" 300
    file perms/readonly bob:ops 444 "$(hours 4)" 400
    file perms/none bob:ops 000 "$(hours 4)" 500
    file perms/exec_only bob:ops 111 "$(hours 4)" 600
    file perms/all_bits bob:ops 7777 "$(hours 4)" 700
    file perms/setuid bob:ops 4755 "$(hours 4)" 800
    file perms/setuid_noexec bob:ops 4644 "$(hours 4)" 900
    file perms/setgid bob:ops 2755 "$(hours 4)" 1000
    file perms/setgid_noexec bob:ops 2644 "$(hours 4)" 1100
    dir perms/sticky_dir bob:ops 1777 "$(hours 5)"
    dir perms/sticky_noexec_dir bob:ops 1754 "$(hours 5)"
    file perms/owned_by_alice alice:devs 644 "$(hours 6)" 10
    file perms/owned_by_root root:root 644 "$(hours 6)" 20
    file perms/long_owner maximilian_von_bergstrom:quality_assurance_team 644 "$(hours 6)" 30
    file perms/unknown_owner 4242:4343 644 "$(hours 6)" 40
    node perms/fifo p bob:ops 644 "$(hours 7)"
    node perms/null_device c root:root 666 "$(hours 7)" 1 3
    node perms/disk_device b root:root 660 "$(hours 7)" 8 0
    node perms/wide_device c root:root 600 "$(hours 7)" 511 70000
    file perms/hardlink_a bob:ops 644 "$(hours 8)" 50
    ln perms/hardlink_a perms/hardlink_b
    dir perms/locked bob:ops 000 "$(hours 9)"
    file perms/locked/secret.txt bob:ops 644 "$(hours 9)" 60
    dir perms/no_search bob:ops 444 "$(hours 10)"
    file perms/no_search/inside.txt bob:ops 644 "$(hours 10)" 70
}

tree_links() {
    dir links bob:ops 755 "$(hours 1)"
    file links/target.txt bob:ops 644 "$(hours 2)" 13
    dir links/subdir bob:ops 755 "$(hours 3)"
    file links/subdir/inner.txt bob:ops 644 "$(hours 3)" 21
    link links/to_target target.txt bob:ops "$(hours 4)"
    link links/to_subdir subdir bob:ops "$(hours 5)"
    link links/to_subdir_slash subdir/ bob:ops "$(hours 6)"
    link links/broken missing.txt bob:ops "$(hours 7)"
    link links/loop loop bob:ops "$(hours 8)"
    link links/chain to_target bob:ops "$(hours 9)"
    link links/absolute /samples/links/target.txt bob:ops "$(hours 10)"
    link links/to_parent .. bob:ops "$(hours 11)"
    link links/long_target "$(printf 'deeply/nested/%.0s' 1 2 3 4 5 6 7 8 9 10)missing" bob:ops "$(hours 12)"
    link links/owned_link target.txt alice:devs "$(days 400)"
}

tree_sizes() {
    dir sizes bob:ops 755 "$(hours 1)"
    for size in 0 1 999 1000 1023 1024 1025 10239 10240 65536 1048576 1048577 \
        1047527424 5368709120 1099511627776 1688849860263936 9007199254740991; do
        file "sizes/size_$size" bob:ops 644 "$(minutes "$((size % 997 + 1))")" "$size"
    done
}

tree_names() {
    dir names bob:ops 755 "$(hours 1)"
    long=$(printf 'x%.0s' $(seq 1 250))
    # shellcheck disable=SC2016 # the $ belongs to the name
    for name in "long_$long" 'two  spaces' "it's" 'semi;colon' 'star*' 'question?' \
        'dollar$sign' 'back\slash' "$(printf 'new\nline')" "$(printf 'tab\tname')" \
        UPPER lower _under -dash '~tilde' '#hash' '@at' 'quote"double' \
        "$(printf '\303\274n\303\257c\303\266d\303\251')" \
        "$(printf '\346\227\245\346\234\254\350\252\236.txt')"; do
        file "names/$name" bob:ops 644 "$(hours 2)" 3
    done
    dir names/colon:dir bob:ops 755 "$(hours 3)"
    file names/colon:dir/inside bob:ops 644 "$(hours 3)" 4
    file "names/.hidden name" bob:ops 644 "$(hours 4)" 5
}

tree_deep() {
    dir deep bob:ops 755 "$(hours 1)"
    file deep/top.txt bob:ops 644 "$(hours 2)" 10
    dir deep/a bob:ops 755 "$(hours 3)"
    file deep/a/z.txt bob:ops 644 "$(hours 4)" 11
    dir deep/a/b bob:ops 755 "$(hours 5)"
    file deep/a/b/sibling.txt bob:ops 644 "$(hours 6)" 12
    dir deep/a/b/c bob:ops 755 "$(hours 7)"
    dir deep/a/b/c/empty bob:ops 755 "$(hours 8)"
    dir deep/a/b/c/d bob:ops 755 "$(hours 9)"
    dir deep/a/b/c/d/e bob:ops 755 "$(hours 10)"
    file deep/a/b/c/d/e/leaf.txt bob:ops 644 "$(hours 11)" 13
    dir deep/m bob:ops 755 "$(minutes 30)"
    dir deep/m/n bob:ops 755 "$(minutes 40)"
    file deep/m/n/o.txt bob:ops 644 "$(minutes 50)" 14
    dir deep/z bob:ops 755 "$(minutes 10)"
    dir deep/.git bob:ops 755 "$(days 2)"
    file deep/.git/HEAD bob:ops 644 "$(days 2)" 23
    dir deep/.git/objects bob:ops 755 "$(days 2)"
}

tree_many() {
    dir many bob:ops 755 "$(hours 1)"
    i=1
    while [ "$i" -le 150 ]; do
        case $((i % 5)) in
            0) word=x ;;
            1) word=log ;;
            2) word=photo ;;
            3) word=quarterly_report ;;
            *) word=data ;;
        esac
        file "many/${word}_$(printf '%03d' "$i")" bob:ops 644 "$(minutes "$i")" "$i"
        i=$((i + 1))
    done
}

cd "$root"
tree_basics
tree_times
tree_perms
tree_links
tree_sizes
tree_names
tree_deep
tree_many
dir empty bob:ops 755 "$(days 5)"
chown root:root .
chmod 755 .
echo "$(days 7)|." >> "$dir_dates"
tac "$dir_dates" | while IFS='|' read -r date path; do
    touch -d "$date" "$path"
done
