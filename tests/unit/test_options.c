/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Unit tests: the command line, read like getopt_long
*/

#include <criterion/criterion.h>
#include <criterion/redirect.h>
#include "my_ls.h"

static parse_status_t parse(char **argv, ls_arguments_t *args)
{
    int argc = 0;

    while (argv[argc] != NULL)
        argc++;
    return parse_arguments(argc, argv, args);
}

Test(options, combines_the_options_of_the_subject_in_any_order)
{
    char *argv[] = {"my_ls", "-lt", "-R", "-t", "-ad", "-r", NULL};
    ls_arguments_t args;

    cr_assert_eq(parse(argv, &args), PARSE_OK);
    cr_assert_eq(args.options.format, FORMAT_LONG);
    cr_assert(args.options.recursive && args.options.reverse);
    cr_assert(args.options.sort_by_time && args.options.directory);
    cr_assert_eq(args.options.dot_files, DOT_FILES_ALL);
    cr_assert(!args.options.human_sizes && args.options.print_owner);
    cr_assert_eq(args.operand_count, 0);
    free(args.operands);
}

Test(options, takes_operands_before_after_and_past_double_dash)
{
    char *argv[] = {"my_ls", "src", "-l", "-", "--", "-a", "--all", NULL};
    ls_arguments_t args;

    cr_assert_eq(parse(argv, &args), PARSE_OK);
    cr_assert_eq(args.operand_count, 4);
    cr_assert_str_eq(args.operands[0], "src");
    cr_assert_str_eq(args.operands[1], "-");
    cr_assert_str_eq(args.operands[2], "-a");
    cr_assert_str_eq(args.operands[3], "--all");
    cr_assert_eq(args.options.dot_files, DOT_FILES_HIDDEN);
    free(args.operands);
}

Test(options, accepts_unambiguous_abbreviations)
{
    char *argv[] = {"my_ls", "--recur", "--reve", "--direc", "--all", NULL};
    ls_arguments_t args;

    cr_assert_eq(parse(argv, &args), PARSE_OK);
    cr_assert(args.options.recursive && args.options.reverse);
    cr_assert(args.options.directory);
    cr_assert_eq(args.options.dot_files, DOT_FILES_ALL);
    free(args.operands);
}

Test(options, leaves_the_bonus_options_to_the_bonus, .init = cr_redirect_stderr)
{
    char *short_letter[] = {"my_ls", "-C", NULL};
    char *long_name[] = {"my_ls", "--width=40", NULL};
    ls_arguments_t args;

    cr_assert_eq(parse(short_letter, &args), PARSE_ERROR);
    free(args.operands);
    cr_assert_eq(parse(long_name, &args), PARSE_ERROR);
    free(args.operands);
    fflush(stderr);
    cr_assert_stderr_eq_str("my_ls: unsupported option -- 'C'\n"
        "Try 'my_ls --help' for more information.\n"
        "my_ls: unsupported option '--width'\n"
        "Try 'my_ls --help' for more information.\n");
}

Test(options, stops_at_help, .init = cr_redirect_stderr)
{
    char *argv[] = {"my_ls", "-l", "--help", "-z", NULL};
    ls_arguments_t args;

    cr_assert_eq(parse(argv, &args), PARSE_HELP);
    free(args.operands);
    fflush(stderr);
    cr_assert_stderr_eq_str("");
}

Test(options, rejects_an_invalid_letter_like_gnu, .init = cr_redirect_stderr)
{
    char *argv[] = {"my_ls", "-lz", NULL};
    ls_arguments_t args;

    cr_assert_eq(parse(argv, &args), PARSE_ERROR);
    free(args.operands);
    fflush(stderr);
    cr_assert_stderr_eq_str("my_ls: invalid option -- 'z'\n"
        "Try 'my_ls --help' for more information.\n");
}

Test(options, names_a_gnu_option_it_does_not_implement,
    .init = cr_redirect_stderr)
{
    char *argv[] = {"my_ls", "-S", NULL};
    ls_arguments_t args;

    cr_assert_eq(parse(argv, &args), PARSE_ERROR);
    free(args.operands);
    fflush(stderr);
    cr_assert_stderr_eq_str("my_ls: unsupported option -- 'S'\n"
        "Try 'my_ls --help' for more information.\n");
}

Test(options, lists_the_possibilities_of_an_ambiguous_option,
    .init = cr_redirect_stderr)
{
    char *argv[] = {"my_ls", "--re=x", NULL};
    ls_arguments_t args;

    cr_assert_eq(parse(argv, &args), PARSE_ERROR);
    free(args.operands);
    fflush(stderr);
    cr_assert_stderr_eq_str("my_ls: option '--re=x' is ambiguous; "
        "possibilities: '--reverse' '--recursive'\n"
        "Try 'my_ls --help' for more information.\n");
}

Test(options, refuses_a_value_and_unknown_names, .init = cr_redirect_stderr)
{
    char *valued[] = {"my_ls", "--rec=x", NULL};
    char *unknown[] = {"my_ls", "--colour=never", NULL};
    char *unsupported[] = {"my_ls", "--sort=time", NULL};
    ls_arguments_t args;

    cr_assert_eq(parse(valued, &args), PARSE_ERROR);
    free(args.operands);
    cr_assert_eq(parse(unknown, &args), PARSE_ERROR);
    free(args.operands);
    cr_assert_eq(parse(unsupported, &args), PARSE_ERROR);
    free(args.operands);
    fflush(stderr);
    cr_assert_stderr_eq_str(
        "my_ls: option '--recursive' doesn't allow an argument\n"
        "Try 'my_ls --help' for more information.\n"
        "my_ls: unrecognized option '--colour=never'\n"
        "Try 'my_ls --help' for more information.\n"
        "my_ls: unsupported option '--sort'\n"
        "Try 'my_ls --help' for more information.\n");
}

Test(long_options, resolves_exact_prefix_and_ambiguous_names)
{
    size_t found = 0;

    cr_assert_eq(long_option_count(), 44);
    cr_assert_eq(find_long_option("all", 3, &found), LONG_FOUND);
    cr_assert_str_eq(long_option_at(found)->name, "all");
    cr_assert_eq(find_long_option("dereference-command-line", 24, &found),
        LONG_FOUND);
    cr_assert_str_eq(long_option_at(found)->name, "dereference-command-line");
    cr_assert_eq(find_long_option("alm", 3, &found), LONG_FOUND);
    cr_assert_eq(long_option_at(found)->letter, 'A');
    cr_assert_eq(find_long_option("a", 1, &found), LONG_AMBIGUOUS);
    cr_assert_eq(find_long_option("", 0, &found), LONG_AMBIGUOUS);
    cr_assert_eq(find_long_option("zzz", 3, &found), LONG_NONE);
}
