/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Unit tests: the list of entries and its sort orders
*/

#include <criterion/criterion.h>
#include "helpers.h"

static void add(ls_t *ls, const char *name, time_t seconds, long nanoseconds)
{
    entry_t *entry = new_entry(TYPE_NORMAL);

    entry->name = my_strdup(name);
    entry->stat_ok = true;
    entry->mtime.tv_sec = seconds;
    entry->mtime.tv_nsec = nanoseconds;
    entry_list_append(&ls->files, entry);
}

static void check_order(const ls_t *ls, const char *const *expected)
{
    for (size_t i = 0; i < ls->files.count; i++)
        cr_assert_str_eq(ls->files.items[i]->name, expected[i], "index %zu",
            i);
}

Test(sort, orders_names_byte_by_byte_like_the_c_locale)
{
    static const char *const names[] = {"zeta", "Zeta", "_x", "10", "9",
        "-dash", "\303\251clair", "a"};
    static const char *const expected[] = {"-dash", "10", "9", "Zeta", "_x",
        "a", "zeta", "\303\251clair"};
    ls_options_t options = default_options();
    ls_t ls = listing(&options, names, 8);

    entry_list_sort(&ls.files, false, false);
    check_order(&ls, expected);
    entry_list_free(&ls.files);
}

Test(sort, puts_the_newest_first_to_the_nanosecond_then_by_name)
{
    static const char *const by_time[] = {"late", "early", "tie_a", "tie_b",
        "old"};
    static const char *const reversed[] = {"old", "tie_b", "tie_a", "early",
        "late"};
    ls_options_t options = default_options();
    ls_t ls = listing(&options, NULL, 0);

    add(&ls, "tie_b", 100, 0);
    add(&ls, "old", 50, 999999999);
    add(&ls, "early", 200, 250000000);
    add(&ls, "tie_a", 100, 0);
    add(&ls, "late", 200, 750000000);
    entry_list_sort(&ls.files, true, false);
    check_order(&ls, by_time);
    entry_list_sort(&ls.files, true, true);
    check_order(&ls, reversed);
    entry_list_free(&ls.files);
}

Test(sort, keeps_equal_entries_in_their_order)
{
    ls_options_t options = default_options();
    ls_t ls = listing(&options, NULL, 0);
    entry_t *first = NULL;

    for (int i = 0; i < 300; i++)
        add(&ls, i % 3 == 0 ? "same" : "other", 7, 0);
    first = ls.files.items[0];
    entry_list_sort(&ls.files, false, false);
    cr_assert_eq(ls.files.items[200], first);
    for (size_t i = 1; i < 200; i++)
        cr_assert_str_eq(ls.files.items[i]->name, "other");
    entry_list_free(&ls.files);
}

Test(entries, grows_past_its_first_capacity_and_drops_operand_directories)
{
    ls_options_t options = default_options();
    ls_t ls = listing(&options, NULL, 0);
    entry_t *entry = NULL;

    for (int i = 0; i < 500; i++) {
        entry = new_entry(i % 2 ? TYPE_NORMAL : TYPE_ARG_DIRECTORY);
        entry->name = my_strdup(i % 2 ? "file" : "dir");
        entry_list_append(&ls.files, entry);
    }
    cr_assert_eq(ls.files.count, 500);
    entry_list_drop_arg_directories(&ls.files);
    cr_assert_eq(ls.files.count, 250);
    for (size_t i = 0; i < ls.files.count; i++)
        cr_assert_str_eq(ls.files.items[i]->name, "file");
    entry_list_free(&ls.files);
    cr_assert_null(ls.files.items);
}

Test(entries, recognizes_dot_and_dotdot_only)
{
    cr_assert(is_dot_or_dotdot("."));
    cr_assert(is_dot_or_dotdot(".."));
    cr_assert(!is_dot_or_dotdot("..."));
    cr_assert(!is_dot_or_dotdot(".hidden"));
    cr_assert(!is_dot_or_dotdot(""));
}

Test(entries, decodes_device_numbers_like_glibc)
{
    dev_t device = ((dev_t)(4095 & 0xfff) << 8) | ((dev_t)70000 & 0xff)
        | (((dev_t)70000 & 0xffffff00) << 12);

    cr_assert_eq(device_major(device), 4095);
    cr_assert_eq(device_minor(device), 70000);
    cr_assert_eq(device_major(259), 1);
    cr_assert_eq(device_minor(259), 3);
}
