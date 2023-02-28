/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Sort orders: by name (bytes, as in the C locale) or by time, newest first,
** with a merge sort, which keeps equal entries in their order
*/

#include <stdlib.h>
#include "my_ls.h"

typedef int (*compare_t)(const entry_t *, const entry_t *);

static int compare_names(const entry_t *left, const entry_t *right)
{
    return my_strcmp(left->name, right->name);
}

static int compare_names_reversed(const entry_t *left, const entry_t *right)
{
    return compare_names(right, left);
}

/* Newest first, to the nanosecond; equal times fall back to the name. */
static int compare_times(const entry_t *left, const entry_t *right)
{
    if (left->mtime.tv_sec != right->mtime.tv_sec)
        return left->mtime.tv_sec < right->mtime.tv_sec ? 1 : -1;
    if (left->mtime.tv_nsec != right->mtime.tv_nsec)
        return left->mtime.tv_nsec < right->mtime.tv_nsec ? 1 : -1;
    return compare_names(left, right);
}

/* -r reverses the whole order, ties included, as GNU ls does. */
static int compare_times_reversed(const entry_t *left, const entry_t *right)
{
    return compare_times(right, left);
}

/* Sorts ITEMS[from, to) using SPARE, of the same size, as room to merge. */
static void merge_sort(entry_t **items, entry_t **spare, size_t from,
    size_t to, compare_t compare)
{
    size_t middle = from + (to - from) / 2;
    size_t left = from;
    size_t right = middle;

    if (to - from < 2)
        return;
    merge_sort(items, spare, from, middle, compare);
    merge_sort(items, spare, middle, to, compare);
    for (size_t i = from; i < to; i++) {
        if (right >= to || (left < middle
            && compare(items[left], items[right]) <= 0))
            spare[i] = items[left++];
        else
            spare[i] = items[right++];
    }
    for (size_t i = from; i < to; i++)
        items[i] = spare[i];
}

void entry_list_sort(entry_list_t *list, bool by_time, bool reverse)
{
    compare_t compare = by_time
        ? (reverse ? compare_times_reversed : compare_times)
        : (reverse ? compare_names_reversed : compare_names);
    entry_t **spare = NULL;

    if (list->count < 2)
        return;
    spare = xmalloc_array(list->count, sizeof(entry_t *));
    merge_sort(list->items, spare, 0, list->count, compare);
    free(spare);
}
