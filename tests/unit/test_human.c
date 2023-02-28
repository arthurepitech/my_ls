/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Unit tests: -h sizes and totals, rounded up like gnulib human_readable
*/

#include <criterion/criterion.h>
#include "bonus.h"

static void check(uintmax_t amount, bool scale, uintmax_t from, uintmax_t to,
    const char *expected)
{
    char buffer[SIZE_BUFFER_SIZE];

    cr_assert_str_eq(human_readable(amount, buffer, scale, from, to),
        expected, "%ju (%ju -> %ju): expected %s", amount, from, to, expected);
}

Test(human_readable, prints_exact_bytes_without_scaling)
{
    check(0, false, 1, 1, "0");
    check(1023, false, 1, 1, "1023");
    check(UINTMAX_MAX, false, 1, 1, "18446744073709551615");
}

Test(human_readable, rounds_block_totals_up_to_kibibytes)
{
    check(0, false, 512, 1024, "0");
    check(1, false, 512, 1024, "1");
    check(2, false, 512, 1024, "1");
    check(3, false, 512, 1024, "2");
    check(224, false, 512, 1024, "112");
}

Test(human_readable, keeps_a_decimal_below_ten_and_rounds_up)
{
    check(1023, true, 1, 1, "1023");
    check(1024, true, 1, 1, "1.0K");
    check(1025, true, 1, 1, "1.1K");
    check(10239, true, 1, 1, "10K");
    check(10240, true, 1, 1, "10K");
    check(10241, true, 1, 1, "11K");
    check(1048575, true, 1, 1, "1.0M");
    check(1048577, true, 1, 1, "1.1M");
    check(1047527424, true, 1, 1, "999M");
    check(5368709120, true, 1, 1, "5.0G");
    check(1688849860263936, true, 1, 1, "1.5P");
    check(9007199254740991, true, 1, 1, "8.0P");
}

Test(human_readable, carries_to_the_next_unit)
{
    check(1048064, true, 1, 1, "1.0M");
    check(1073741823, true, 1, 1, "1.0G");
    check(UINTMAX_MAX, true, 1, 1, "16E");
}

Test(human_readable, scales_block_totals)
{
    check(8, true, 512, 1, "4.0K");
    check(224, true, 512, 1, "112K");
}
