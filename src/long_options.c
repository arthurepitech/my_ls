/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** The long options of GNU ls, to resolve abbreviations exactly like it
*/

#include "my_ls.h"

/*
** The whole table of GNU ls 9.1, in its order: an abbreviation is ambiguous
** or not depending on every option, and the error lists them in this order.
** Each one stands for its short letter, when it has one.
*/
static const long_option_t OPTIONS[] = {
    {"all", 'a', false}, {"escape", 'b', false}, {"directory", 'd', false},
    {"dired", 'D', false}, {"full-time", 0, false},
    {"group-directories-first", 0, false}, {"human-readable", 'h', false},
    {"inode", 'i', false}, {"kibibytes", 'k', false},
    {"numeric-uid-gid", 'n', false}, {"no-group", 'G', false},
    {"hide-control-chars", 'q', false}, {"reverse", 'r', false},
    {"size", 's', false}, {"width", 'w', true}, {"almost-all", 'A', false},
    {"ignore-backups", 'B', false}, {"classify", 'F', true},
    {"file-type", 0, false}, {"si", 0, false},
    {"dereference-command-line", 'H', false},
    {"dereference-command-line-symlink-to-dir", 0, false},
    {"hide", 0, true}, {"ignore", 'I', true}, {"indicator-style", 0, true},
    {"dereference", 'L', false}, {"literal", 'N', false},
    {"quote-name", 'Q', false}, {"quoting-style", 0, true},
    {"recursive", 'R', false}, {"format", 0, true},
    {"show-control-chars", 0, false}, {"sort", 0, true},
    {"tabsize", 'T', true}, {"time", 0, true}, {"time-style", 0, true},
    {"zero", 0, false}, {"color", 0, true}, {"hyperlink", 0, true},
    {"block-size", 0, true}, {"context", 'Z', false}, {"author", 0, false},
    {"help", HELP_LETTER, false}, {"version", 0, false},
};

size_t long_option_count(void)
{
    return sizeof(OPTIONS) / sizeof(OPTIONS[0]);
}

const long_option_t *long_option_at(size_t index)
{
    return &OPTIONS[index];
}

/* An exact name wins; otherwise one prefix match is enough, two are ambiguous. */
long_match_t find_long_option(const char *name, size_t length, size_t *found)
{
    size_t matches = 0;

    for (size_t i = 0; i < long_option_count(); i++) {
        if (my_strncmp(OPTIONS[i].name, name, length) != 0)
            continue;
        if (my_strlen(OPTIONS[i].name) == length) {
            *found = i;
            return LONG_FOUND;
        }
        if (matches == 0)
            *found = i;
        matches++;
    }
    if (matches == 0)
        return LONG_NONE;
    return matches == 1 ? LONG_FOUND : LONG_AMBIGUOUS;
}
