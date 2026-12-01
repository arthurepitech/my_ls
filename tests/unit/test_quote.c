/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Unit tests: names quoted like gnulib quotearg in the C locale
*/

#include <criterion/criterion.h>
#include <stdlib.h>
#include "my_ls.h"

static void check(const char *name, const char *expected)
{
    char *quoted = shell_quoted(name);

    cr_assert_str_eq(quoted, expected, "name [%s]", name);
    free(quoted);
}

Test(quote, wraps_names_in_single_quotes)
{
    check("plain", "'plain'");
    check("a b", "'a b'");
    check("", "''");
    check("back\\slash", "'back\\slash'");
    check("q?", "'q?'");
}

Test(quote, prefers_double_quotes_for_a_plain_apostrophe)
{
    check("it's", "\"it's\"");
    check("#it's", "\"#it's\"");
    check("it's$", "'it'\\''s$'");
    check("a#it's", "'a#it'\\''s'");
}

Test(quote, escapes_unprintable_bytes_like_a_shell)
{
    check("a\nb", "'a'$'\\n''b'");
    check("\tx", "''$'\\t''x'");
    check("caf\303\251", "'caf'$'\\303\\251'");
    check("x\001\177", "'x'$'\\001\\177'");
    check("\n'", "''$'\\n'\\'''");
}

Test(quote, quotes_option_values_with_c_escapes)
{
    message_t message = {NULL, 0, 0};

    message_add_locale_quoted(&message, "it's\\\n\033");
    message_add_char(&message, '\0');
    cr_assert_str_eq(message.data, "'it\\'s\\\\\\n\\033'");
    free(message.data);
}
