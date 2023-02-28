/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Unit tests: which dates show the time and which show the year
*/

#include <criterion/criterion.h>
#include <criterion/redirect.h>
#include <stdlib.h>
#include "helpers.h"

static const time_t NOW = 1686830400;
static const time_t SIX_MONTHS = 15778476;

static bool recent(time_t seconds, long nanoseconds)
{
    ls_options_t options = default_options();
    ls_t ls = listing(&options, NULL, 0);
    struct timespec when = {seconds, nanoseconds};

    ls.now = NOW;
    ls.now_known = true;
    return is_recent(&ls, &when);
}

Test(is_recent, covers_the_six_months_before_now_exactly)
{
    cr_assert(recent(NOW - 1, 0));
    cr_assert(recent(NOW - SIX_MONTHS + 1, 0));
    cr_assert(recent(NOW - SIX_MONTHS, 1));
    cr_assert(!recent(NOW - SIX_MONTHS, 0));
    cr_assert(!recent(NOW - SIX_MONTHS - 1, 0));
    cr_assert(!recent(0, 0));
}

Test(is_recent, treats_now_itself_as_not_recent)
{
    cr_assert(!recent(NOW, 0));
}

Test(is_recent, reads_the_clock_again_for_a_future_file)
{
    ls_options_t options = default_options();
    ls_t ls = listing(&options, NULL, 0);
    struct timespec far_future = {INT32_MAX, 0};

    ls.now = 0;
    ls.now_known = true;
    cr_assert(!is_recent(&ls, &far_future));
    cr_assert_gt(ls.now, NOW);
}

static void print_date(time_t seconds, bool stat_ok)
{
    ls_options_t options = default_options();
    ls_t ls = listing(&options, NULL, 0);
    entry_t *entry = new_entry(TYPE_NORMAL);

    setenv("TZ", "UTC", 1);
    ls.now = NOW;
    ls.now_known = true;
    entry->stat_ok = stat_ok;
    entry->st.st_mtim.tv_sec = seconds;
    entry->st.st_mtim.tv_nsec = 0;
    entry->mtime.tv_sec = seconds;
    print_modification_time(&ls, entry);
    free_entry(entry);
}

Test(dates, cuts_ctime_into_the_two_formats_of_ls, .init = cr_redirect_stdout)
{
    print_date(NOW - 3600, true);
    print_date(NOW - SIX_MONTHS, true);
    print_date(-14182940, true);
    print_date(0, false);
    out_flush();
    cr_assert_stdout_eq_str("Jun 15 11:00 Dec 14  2022 Jul 20  1969 "
        "           ? ");
}
