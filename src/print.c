/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Prints a listing: one name per line, or -l
*/

#include "variant.h"
#include "my_ls.h"

/* Blocks are counted in 512 bytes and shown in KiB, rounded up. */
void print_total(const ls_t *ls, uintmax_t blocks)
{
    char text[SIZE_BUFFER_SIZE];

    out_text("total ");
    out_text(feature_size(ls, blocks, 512, ls->options->human_sizes ? 1
        : 1024, text));
    out_char('\n');
}

void print_current_files(ls_t *ls)
{
    const entry_list_t *files = &ls->files;

    if (files->count == 0 || feature_print_files(ls))
        return;
    for (size_t i = 0; i < files->count; i++) {
        if (ls->options->format == FORMAT_LONG)
            print_long_entry(ls, files->items[i]);
        else {
            out_text(files->items[i]->name);
            out_char('\n');
        }
    }
}
