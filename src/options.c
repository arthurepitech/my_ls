/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Reads the command line like getopt_long: options may follow operands,
** short options combine (-lRa), "--" ends the options, "-" is a file
*/

#include "variant.h"
#include "my_ls.h"

/* Every short option of GNU ls 9.1: the others are invalid, not unsupported. */
static const char GNU_LETTERS[] = "abcdfghiklmnopqrstuvwxABCDFGHILNQRSTUXZ1";

/* The options of the subject: -a -l -R -d -r -t. */
static bool apply_subject_letter(ls_options_t *options, char letter)
{
    if (letter == 'a')
        options->dot_files = DOT_FILES_ALL;
    else if (letter == 'l')
        options->format = FORMAT_LONG;
    else if (letter == 'R')
        options->recursive = true;
    else if (letter == 'd')
        options->directory = true;
    else if (letter == 'r')
        options->reverse = true;
    else if (letter == 't')
        options->sort_by_time = true;
    else
        return false;
    return true;
}

/* False for a letter this build does not know; FAILED for a wrong value. */
bool apply_letter(ls_options_t *options, char letter, const char *argument)
{
    bool failed = false;

    if (apply_subject_letter(options, letter))
        return true;
    return feature_letter(options, letter, argument, &failed) && !failed;
}

static parse_status_t refuse_letter(char letter)
{
    char text[2] = {letter, '\0'};

    report_usage_error(my_contains(GNU_LETTERS, letter)
        ? "unsupported option -- '" : "invalid option -- '", text, "'");
    print_try_help();
    return PARSE_ERROR;
}

/* -w40 or -w 40: the rest of the argument, or the next one. */
static parse_status_t parse_short(int argc, char **argv, int *index,
    ls_options_t *options)
{
    const char *argument = argv[*index];
    char letter[2] = {0, '\0'};

    for (size_t i = 1; argument[i] != '\0'; i++) {
        letter[0] = argument[i];
        if (!feature_takes_argument(letter[0])) {
            if (!apply_letter(options, letter[0], NULL))
                return refuse_letter(letter[0]);
            continue;
        }
        if (argument[i + 1] == '\0' && *index + 1 >= argc) {
            report_usage_error("option requires an argument -- '", letter, "'");
            print_try_help();
            return PARSE_ERROR;
        }
        return apply_letter(options, letter[0], argument[i + 1] != '\0'
            ? argument + i + 1 : argv[++*index]) ? PARSE_OK : PARSE_ERROR;
    }
    return PARSE_OK;
}

static void report_ambiguous(const char *argument, size_t length)
{
    message_t message = {NULL, 0, 0};

    message_add(&message, PROGRAM_NAME ": option '");
    message_add(&message, argument);
    message_add(&message, "' is ambiguous; possibilities:");
    for (size_t i = 0; i < long_option_count(); i++) {
        if (my_strncmp(long_option_at(i)->name, argument + 2, length) != 0)
            continue;
        message_add(&message, " '--");
        message_add(&message, long_option_at(i)->name);
        message_add_char(&message, '\'');
    }
    message_add_char(&message, '\n');
    message_send(&message);
}

static parse_status_t refuse(const char *first, const char *quoted,
    const char *last)
{
    report_usage_error(first, quoted, last);
    print_try_help();
    return PARSE_ERROR;
}

/* The value of an option that needs one: after '=', or the next argument. */
static const char *long_value(int argc, char **argv, int *index,
    const char *equals)
{
    if (*equals == '=')
        return equals + 1;
    if (*index + 1 < argc)
        return argv[++*index];
    return NULL;
}

static parse_status_t apply_valued(int argc, char **argv, int *index,
    const long_option_t *option, ls_options_t *options)
{
    const char *equals = argv[*index];
    const char *value = NULL;

    while (*equals != '\0' && *equals != '=')
        equals++;
    value = long_value(argc, argv, index, equals);
    if (value == NULL)
        return refuse("option '--", option->name, "' requires an argument");
    return apply_letter(options, option->letter, value) ? PARSE_OK
        : PARSE_ERROR;
}

static parse_status_t apply_long(int argc, char **argv, int *index,
    const long_option_t *option, ls_options_t *options)
{
    if (my_contains(argv[*index], '=') && !option->takes_argument)
        return refuse("option '--", option->name,
            "' doesn't allow an argument");
    if (option->letter == HELP_LETTER)
        return PARSE_HELP;
    if (option->letter != 0 && feature_takes_argument(option->letter))
        return apply_valued(argc, argv, index, option, options);
    if (option->letter != 0 && apply_letter(options, option->letter, NULL))
        return PARSE_OK;
    return refuse("unsupported option '--", option->name, "'");
}

static parse_status_t parse_long(int argc, char **argv, int *index,
    ls_options_t *options)
{
    const char *name = argv[*index] + 2;
    const char *equals = name;
    size_t found = 0;
    long_match_t match = LONG_NONE;

    while (*equals != '\0' && *equals != '=')
        equals++;
    match = find_long_option(name, (size_t)(equals - name), &found);
    if (match == LONG_FOUND)
        return apply_long(argc, argv, index, long_option_at(found), options);
    if (match == LONG_AMBIGUOUS) {
        report_ambiguous(argv[*index], (size_t)(equals - name));
        print_try_help();
        return PARSE_ERROR;
    }
    return refuse("unrecognized option '", argv[*index], "'");
}

static void set_defaults(ls_options_t *options)
{
    options->format = FORMAT_ONE_PER_LINE;
    options->dot_files = DOT_FILES_HIDDEN;
    options->directory = false;
    options->recursive = false;
    options->reverse = false;
    options->sort_by_time = false;
    options->human_sizes = false;
    options->print_owner = true;
    options->line_length = 80;
    options->tab_size = 8;
}

parse_status_t parse_arguments(int argc, char **argv, ls_arguments_t *args)
{
    bool options_ended = false;
    parse_status_t status = PARSE_OK;

    set_defaults(&args->options);
    args->operand_count = 0;
    args->operands = xmalloc_array(argc > 0 ? (size_t)argc : 1,
        sizeof(char *));
    for (int i = 1; i < argc && status == PARSE_OK; i++) {
        if (options_ended || argv[i][0] != '-' || argv[i][1] == '\0')
            args->operands[args->operand_count++] = argv[i];
        else if (my_strcmp(argv[i], "--") == 0)
            options_ended = true;
        else if (argv[i][1] == '-')
            status = parse_long(argc, argv, &i, &args->options);
        else
            status = parse_short(argc, argv, &i, &args->options);
    }
    return status;
}
