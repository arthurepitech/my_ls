# Writes RUNS random cases (seeded by SEED) in the format of tests/cases.txt: a tree, an
# environment, then options and operands from the lists. Six cases in ten use the options
# of the subject (my_ls), the others those of the bonus as well (bonus/my_ls).
function pick(list,    parts, count) {
    count = split(list, parts, "|")
    return parts[int(rand() * count) + 1]
}
BEGIN {
    srand(seed)
    trees = "basics|times|perms|links|sizes|names|deep|many|empty"
    subject = "-a|-l|-R|-d|-r|-t|-la|-lR|-Rr|-lt|-ltr|-dl|-ld|-rt|-lRart|-z|-y|-j|-E" \
        "|-lz|--all|--directory|--recursive|--reverse|--rev|--recu|--dire|--a|--h|--re" \
        "|--dir|--foo|--all=1|--rec=x|--|-"
    extra = "|-A|-C|-m|-h|-1|-g|-Ca|-lh|-lAr|-ma|-1l|-l1|-aA|-Aa|-RA|-gl|-w 40|-w 0|-w20" \
        "|-T 0|-T 3|--width=60|--tabsize=4|-w abc|--almost-all|--human-readable"
    operands["basics"] = "src|docs|empty|README.md|main.c|.hidden|.config|missing|src/|.|..|''"
    operands["times"] = "tie_a|tie_b|ns_a_early|ns_b_late|six_months|future_2030|epoch|nope|."
    operands["perms"] = "locked|no_search|sticky_dir|fifo|null_device|setuid|unknown_owner|missing|."
    operands["links"] = "to_subdir|to_subdir/|broken|loop|chain|subdir|target.txt|to_parent|absolute|nope"
    operands["sizes"] = "size_0|size_1024|size_5368709120|size_9007199254740991|missing|."
    operands["names"] = "\"it's\"|'two  spaces'|'star*'|colon:dir|UPPER|lower|missing|."
    operands["deep"] = "a|a/b|z|m|.git|a/b/c/d|nope|.|.."
    operands["many"] = "log_001|x_005|data_004|photo_002|missing|."
    operands["empty"] = ".|..|missing"
    for (i = 1; i <= runs; i++) {
        bonus = rand() < 0.4
        options = bonus ? subject extra : subject
        tree = pick(trees)
        line = ""
        n = int(rand() * 4)
        for (j = 0; j < n; j++)
            line = line " " pick(options)
        n = int(rand() * 4)
        for (j = 0; j < n; j++)
            line = line " " pick(operands[tree])
        environment = bonus ? pick("bonus|bonus|bonus TZ=America/New_York") \
            : pick("||TZ=Europe/Paris|tty")
        printf "fuzz_%d|%s|%s|%s\n", i, tree, environment, line
    }
}
