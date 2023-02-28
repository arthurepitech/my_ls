/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** A growable list of entries
*/

#include <stdlib.h>
#include "my_ls.h"

entry_t *new_entry(file_type_t type)
{
    entry_t *entry = xmalloc(sizeof(entry_t));

    entry->name = NULL;
    entry->link_target = NULL;
    entry->mtime.tv_sec = 0;
    entry->mtime.tv_nsec = 0;
    entry->type = type;
    entry->stat_ok = false;
    return entry;
}

void free_entry(entry_t *entry)
{
    free(entry->name);
    free(entry->link_target);
    free(entry);
}

void entry_list_append(entry_list_t *list, entry_t *entry)
{
    entry_t **grown = NULL;

    if (list->count == list->capacity) {
        list->capacity = list->capacity > 0 ? list->capacity * 2 : 64;
        grown = xmalloc_array(list->capacity, sizeof(entry_t *));
        for (size_t i = 0; i < list->count; i++)
            grown[i] = list->items[i];
        free(list->items);
        list->items = grown;
    }
    list->items[list->count++] = entry;
}

/* Empties the list and resets the column widths, keeping the memory. */
void entry_list_clear(entry_list_t *list)
{
    for (size_t i = 0; i < list->count; i++)
        free_entry(list->items[i]);
    list->count = 0;
    list->widths.links = 0;
    list->widths.owner = 0;
    list->widths.group = 0;
    list->widths.size = 0;
    list->widths.major = 0;
    list->widths.minor = 0;
}

void entry_list_free(entry_list_t *list)
{
    entry_list_clear(list);
    free(list->items);
    list->items = NULL;
    list->capacity = 0;
}

/* Directory operands are listed under their own header, not as files. */
void entry_list_drop_arg_directories(entry_list_t *list)
{
    size_t kept = 0;

    for (size_t i = 0; i < list->count; i++) {
        if (list->items[i]->type == TYPE_ARG_DIRECTORY)
            free_entry(list->items[i]);
        else
            list->items[kept++] = list->items[i];
    }
    list->count = kept;
}
