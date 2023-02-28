/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** The bonus formats and sizes, and their lines in --help
*/

#include "bonus.h"

bool feature_print_files(const ls_t *ls)
{
    if (ls->options->format == FORMAT_COMMAS)
        print_with_separator(ls, ',');
    else if (ls->options->format == FORMAT_COLUMNS
        && ls->options->line_length == 0)
        print_with_separator(ls, ' ');
    else if (ls->options->format == FORMAT_COLUMNS)
        print_columns(ls);
    else
        return false;
    return true;
}

char *feature_size(const ls_t *ls, uintmax_t amount, uintmax_t from_block,
    uintmax_t to_block, char *buffer)
{
    return human_readable(amount, buffer, ls->options->human_sizes,
        from_block, to_block);
}

void feature_help(void)
{
    out_text("Bonus options:\n"
        "  -A, --almost-all      do not list implied . and ..\n"
        "  -C                    list entries by columns\n"
        "  -g                    like -l, but do not list the owner\n"
        "  -h, --human-readable  with -l, print sizes like 1K 234M 2G\n"
        "  -m                    fill width with a comma separated list of "
        "entries\n"
        "  -T, --tabsize=COLS    assume tab stops at each COLS instead of 8\n"
        "  -w, --width=COLS      set output width to COLS; 0 means no limit\n"
        "  -1                    list one file per line\n");
}
