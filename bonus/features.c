/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** The bonus options: -A -h -1 -C -m -g, and -w and -T for -C and -m
*/

#include <errno.h>
#include <stdint.h>
#include <string.h>
#include "bonus.h"

/* -1 has no effect after -l, as in GNU ls; -g is -l without the owner. */
static bool apply_format(ls_options_t *options, char letter)
{
    if (letter == '1' && options->format != FORMAT_LONG)
        options->format = FORMAT_ONE_PER_LINE;
    else if (letter == 'C')
        options->format = FORMAT_COLUMNS;
    else if (letter == 'm')
        options->format = FORMAT_COMMAS;
    else if (letter == 'g') {
        options->format = FORMAT_LONG;
        options->print_owner = false;
    } else
        return letter == '1';
    return true;
}

/* "my_ls: invalid line width: 'abc'", without the hint about --help. */
static void refuse_value(const char *what, const char *value,
    bool overflow)
{
    message_t message = {NULL, 0, 0};

    message_add(&message, PROGRAM_NAME ": invalid ");
    message_add(&message, what);
    message_add(&message, ": ");
    message_add_locale_quoted(&message, value);
    if (overflow) {
        message_add(&message, ": ");
        message_add(&message, strerror(ERANGE));
    }
    message_add_char(&message, '\n');
    message_send(&message);
}

/* -w: 0, or a value too large, means no limit; GNU's decode_line_length. */
static bool apply_width(ls_options_t *options, const char *argument)
{
    size_t value = 0;
    bool overflow = false;
    bool valid = read_count(argument, &value, &overflow);

    if (!valid && !overflow) {
        refuse_value("line width", argument, false);
        return false;
    }
    options->line_length = valid && value <= PTRDIFF_MAX ? value : 0;
    return true;
}

/* -T: a value too large is an error, with the reason, as in xnumtoumax. */
static bool apply_tab_size(ls_options_t *options, const char *argument)
{
    size_t value = 0;
    bool overflow = false;
    bool valid = read_count(argument, &value, &overflow);

    if (!valid || value > PTRDIFF_MAX) {
        refuse_value("tab size", argument, overflow || valid);
        return false;
    }
    options->tab_size = value;
    return true;
}

bool feature_letter(ls_options_t *options, char letter, const char *argument,
    bool *failed)
{
    if (letter == 'w' || letter == 'T') {
        *failed = letter == 'w' ? !apply_width(options, argument)
            : !apply_tab_size(options, argument);
        return true;
    }
    if (letter == 'A')
        options->dot_files = DOT_FILES_ALMOST_ALL;
    else if (letter == 'h')
        options->human_sizes = true;
    else
        return apply_format(options, letter);
    return true;
}

bool feature_takes_argument(char letter)
{
    return letter == 'w' || letter == 'T';
}
