/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Unit tests: the string and number helpers that replace the C library's
*/

#include <criterion/criterion.h>
#include <criterion/redirect.h>
#include <stdint.h>
#include <stdlib.h>
#include "my_ls.h"

Test(text, measures_and_compares_like_the_c_library)
{
    cr_assert_eq(my_strlen(""), 0);
    cr_assert_eq(my_strlen("README.md"), 9);
    cr_assert_lt(my_strcmp("Zeta", "zeta"), 0);
    cr_assert_lt(my_strcmp("zeta", "\303\251clair"), 0);
    cr_assert_lt(my_strcmp("ab", "abc"), 0);
    cr_assert_eq(my_strcmp("same", "same"), 0);
    cr_assert_eq(my_strncmp("recursive", "rec", 3), 0);
    cr_assert_neq(my_strncmp("reverse", "rec", 3), 0);
    cr_assert(my_contains("a:b", ':'));
    cr_assert(!my_contains("ab", ':'));
}

Test(text, copies_strings_and_bytes)
{
    char *copy = my_strdup("two  spaces");
    char bytes[4] = {0};

    cr_assert_str_eq(copy, "two  spaces");
    my_memcopy(bytes, "abc", 3);
    cr_assert_str_eq(bytes, "abc");
    free(copy);
}

Test(numbers, writes_digits_and_pads, .init = cr_redirect_stdout)
{
    char digits[NUMBER_BUFFER_SIZE + 1] = {0};

    cr_assert_eq(count_digits(0), 1);
    cr_assert_eq(count_digits(UINTMAX_MAX), 20);
    cr_assert_str_eq(uint_to_text(UINTMAX_MAX, digits + NUMBER_BUFFER_SIZE),
        "18446744073709551615");
    out_uint(0);
    out_char('|');
    out_right("42", 5);
    out_spaces(2);
    out_char('|');
    out_flush();
    cr_assert_stdout_eq_str("0|   42  |");
}

Test(output, keeps_more_than_its_buffer, .init = cr_redirect_stdout)
{
    for (int i = 0; i < 100000; i++)
        out_char('x');
    out_flush();
    cr_assert_stdout_neq_str("");
}
