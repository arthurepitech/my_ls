/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Names in error messages, quoted like gnulib quotearg in the C locale
*/

#include <stdlib.h>
#include "my_ls.h"

static bool is_printable(unsigned char c)
{
    return c >= 0x20 && c < 0x7f;
}

static bool is_alphanumeric(unsigned char c)
{
    return (c >= '0' && c <= '9') || (c >= 'A' && c <= 'Z')
        || (c >= 'a' && c <= 'z');
}

/* The letter of a C escape, or 0: \a \b \t \n \v \f \r. */
static char escape_letter(unsigned char c)
{
    static const char LETTERS[] = "abtnvfr";

    return c >= '\a' && c <= '\r' ? LETTERS[c - '\a'] : 0;
}

/* \n for a control character that has a letter, \ooo for any other byte. */
static void add_escape(message_t *text, unsigned char c)
{
    message_add_char(text, '\\');
    if (escape_letter(c) != 0) {
        message_add_char(text, escape_letter(c));
        return;
    }
    message_add_char(text, (char)('0' + (c >> 6)));
    message_add_char(text, (char)('0' + ((c >> 3) & 7)));
    message_add_char(text, (char)('0' + (c & 7)));
}

/*
** Whether a character reads the same in "double" and 'single' quotes: the
** names made only of these and holding a ' are printed as "it's".
*/
static bool fits_double_quotes(const char *name, size_t i)
{
    unsigned char c = (unsigned char)name[i];

    if (c == '#' || c == '~')
        return i == 0;
    if (c == '{' || c == '}')
        return name[1] == '\0';
    return is_alphanumeric(c) || my_contains(" '%+,-./:]_@", (char)c);
}

static bool prefers_double_quotes(const char *name)
{
    if (!my_contains(name, '\''))
        return false;
    for (size_t i = 0; name[i] != '\0'; i++)
        if (!fits_double_quotes(name, i))
            return false;
    return true;
}

/*
** 'name', with each ' written '\'' and each unprintable byte inside $'...'
** as \n or \ooo: the shell-escape-always style that GNU ls uses for errors.
*/
void message_add_quoted(message_t *message, const char *name)
{
    bool escaping = false;

    if (prefers_double_quotes(name)) {
        message_add_char(message, '"');
        message_add(message, name);
        message_add_char(message, '"');
        return;
    }
    message_add_char(message, '\'');
    for (const unsigned char *c = (const unsigned char *)name; *c; c++) {
        if (*c == '\'' || !is_printable(*c)) {
            if (*c == '\'')
                message_add(message, "'\\''");
            else if (!escaping)
                message_add(message, "'$'");
            if (*c != '\'')
                add_escape(message, *c);
            escaping = *c != '\'';
            continue;
        }
        if (escaping)
            message_add(message, "''");
        escaping = false;
        message_add_char(message, (char)*c);
    }
    message_add_char(message, '\'');
}

/* Freed by the caller. */
char *shell_quoted(const char *name)
{
    message_t text = {NULL, 0, 0};

    message_add_quoted(&text, name);
    message_add_char(&text, '\0');
    return text.data;
}

/* 'text' with C escapes: the quote() of gnulib, for option values. */
void message_add_locale_quoted(message_t *message, const char *text)
{
    message_add_char(message, '\'');
    for (const unsigned char *c = (const unsigned char *)text; *c; c++) {
        if (*c == '\'' || *c == '\\') {
            message_add_char(message, '\\');
            message_add_char(message, (char)*c);
        } else if (is_printable(*c))
            message_add_char(message, (char)*c);
        else
            add_escape(message, *c);
    }
    message_add_char(message, '\'');
}
