/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Helpers shared by the unit tests
*/

#ifndef HELPERS_H_
    #define HELPERS_H_

    #include <stdlib.h>
    #include "my_ls.h"

/* The options of a plain run of my_ls, before any letter. */
static inline ls_options_t default_options(void)
{
    ls_options_t options;

    options.format = FORMAT_ONE_PER_LINE;
    options.dot_files = DOT_FILES_HIDDEN;
    options.directory = false;
    options.recursive = false;
    options.reverse = false;
    options.sort_by_time = false;
    options.human_sizes = false;
    options.print_owner = true;
    options.line_length = 80;
    options.tab_size = 8;
    return options;
}

/* A listing of OPTIONS with entries named NAMES (regular files). */
static inline ls_t listing(const ls_options_t *options,
    const char *const *names, size_t count)
{
    ls_t ls;

    ls.options = options;
    ls.files.items = NULL;
    ls.files.count = 0;
    ls.files.capacity = 0;
    entry_list_clear(&ls.files);
    ls.pending = NULL;
    ls.users = NULL;
    ls.groups = NULL;
    ls.now = 0;
    ls.now_known = false;
    ls.print_dir_name = true;
    ls.header_printed = false;
    ls.status = STATUS_OK;
    for (size_t i = 0; i < count; i++) {
        entry_t *entry = new_entry(TYPE_NORMAL);

        entry->name = my_strdup(names[i]);
        entry_list_append(&ls.files, entry);
    }
    return ls;
}

#endif /* !HELPERS_H_ */
