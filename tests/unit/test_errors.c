/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Unit tests: error messages, exit status, output
*/

#include <criterion/criterion.h>
#include <criterion/redirect.h>
#include <errno.h>
#include <stdint.h>
#include <stdlib.h>
#include <unistd.h>
#include "helpers.h"

Test(errors, keeps_the_most_serious_status)
{
    ls_t ls;

    ls.status = STATUS_OK;
    set_status(&ls, false);
    cr_assert_eq(ls.status, STATUS_MINOR);
    set_status(&ls, true);
    set_status(&ls, false);
    cr_assert_eq(ls.status, STATUS_SERIOUS);
}

Test(errors, reports_the_quoted_file_and_the_reason,
    .init = cr_redirect_stderr)
{
    ls_t ls;

    ls.status = STATUS_OK;
    errno = EACCES;
    report_failure(&ls, false, "cannot open directory", "./a b");
    cr_assert_stderr_eq_str(
        "my_ls: cannot open directory './a b': Permission denied\n");
    cr_assert_eq(ls.status, STATUS_MINOR);
}

Test(errors, refuses_arrays_too_large_to_count, .exit_code = 84,
    .init = cr_redirect_stderr)
{
    xmalloc_array(SIZE_MAX / 2, 4);
}

Test(output, keeps_the_first_write_error, .init = cr_redirect_stderr)
{
    int error = 0;

    close(STDOUT_FILENO);
    out_text("lost");
    cr_assert(!out_close(&error));
    cr_assert_eq(error, EBADF);
}

Test(usage, starts_like_the_usage_of_ls, .init = cr_redirect_stdout)
{
    char line[64] = {0};

    print_help();
    out_flush();
    fgets(line, sizeof(line), cr_get_redirected_stdout());
    cr_assert_str_eq(line, "Usage: my_ls [OPTION]... [FILE]...\n");
}
