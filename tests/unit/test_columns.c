/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Unit tests: the -C and -m layouts of the bonus, computed like GNU ls
*/

#include <criterion/criterion.h>
#include <criterion/redirect.h>
#include "bonus.h"
#include "helpers.h"

static void print_layout(const char *const *names, size_t count, bool commas,
    size_t line_length, size_t tab_size)
{
    ls_options_t options = default_options();
    ls_t ls;

    options.line_length = line_length;
    options.tab_size = tab_size;
    ls = listing(&options, names, count);
    if (commas)
        print_with_separator(&ls, ',');
    else if (line_length == 0)
        print_with_separator(&ls, ' ');
    else
        print_columns(&ls);
    entry_list_free(&ls.files);
    out_flush();
}

Test(columns, counts_only_what_a_terminal_shows)
{
    cr_assert_eq(name_width("plain"), 5);
    cr_assert_eq(name_width("caf\303\251"), 3);
    cr_assert_eq(name_width("a\nb\tc"), 3);
    cr_assert_eq(text_width("caf\303\251"), 5);
    cr_assert_eq(text_width("a\001b"), 2);
}

Test(columns, picks_the_most_columns_that_fit, .init = cr_redirect_stdout)
{
    static const char *const names[] = {"a", "bb", "ccc", "dddd", "eeeee"};

    print_layout(names, 5, false, 20, 8);
    cr_assert_stdout_eq_str("a   ccc   eeeee\nbb  dddd\n");
}

Test(columns, pads_with_tabs_across_tab_stops, .init = cr_redirect_stdout)
{
    static const char *const names[] = {"a", "bbbbbbbbbb", "c", "d"};

    print_layout(names, 4, false, 20, 8);
    cr_assert_stdout_eq_str("a\t    c\nbbbbbbbbbb  d\n");
}

Test(columns, pads_with_spaces_when_tabs_are_off, .init = cr_redirect_stdout)
{
    static const char *const names[] = {"a", "bbbbbbbbbb", "c", "d"};

    print_layout(names, 4, false, 20, 0);
    cr_assert_stdout_eq_str("a           c\nbbbbbbbbbb  d\n");
}

Test(columns, falls_back_to_one_column, .init = cr_redirect_stdout)
{
    static const char *const names[] = {"long_name", "another_long_name"};

    print_layout(names, 2, false, 10, 8);
    cr_assert_stdout_eq_str("long_name\nanother_long_name\n");
}

Test(columns, puts_everything_on_one_line_without_a_limit,
    .init = cr_redirect_stdout)
{
    static const char *const names[] = {"a", "bb", "ccc"};

    print_layout(names, 3, false, 0, 8);
    cr_assert_stdout_eq_str("a  bb  ccc\n");
}

Test(commas, wraps_before_the_limit, .init = cr_redirect_stdout)
{
    static const char *const names[] = {"a", "bb", "ccc", "dddd", "eeeee"};

    print_layout(names, 5, true, 10, 8);
    cr_assert_stdout_eq_str("a, bb,\nccc, dddd,\neeeee\n");
}

Test(read_count, reads_numbers_like_xstrtoumax)
{
    size_t value = 0;
    bool overflow = false;

    cr_assert(read_count("40", &value, &overflow) && value == 40);
    cr_assert(read_count("0x28", &value, &overflow) && value == 40);
    cr_assert(read_count("010", &value, &overflow) && value == 8);
    cr_assert(read_count(" +7", &value, &overflow) && value == 7);
    cr_assert(!read_count("-1", &value, &overflow) && !overflow);
    cr_assert(!read_count("", &value, &overflow) && !overflow);
    cr_assert(!read_count("12px", &value, &overflow) && !overflow);
    cr_assert(!read_count("08", &value, &overflow) && !overflow);
    cr_assert(!read_count("99999999999999999999999", &value, &overflow));
    cr_assert(overflow);
}
