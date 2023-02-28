/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Unit tests: the mode string of -l
*/

#include <criterion/criterion.h>
#include "my_ls.h"

static void check(mode_t mode, const char *expected)
{
    entry_t entry = {.stat_ok = true};
    char text[11];

    entry.st.st_mode = mode;
    mode_string(&entry, text);
    cr_assert_str_eq(text, expected, "mode %o", (unsigned int)mode);
}

Test(mode_string, shows_every_file_type)
{
    check(S_IFREG | 0644, "-rw-r--r--");
    check(S_IFDIR | 0755, "drwxr-xr-x");
    check(S_IFLNK | 0777, "lrwxrwxrwx");
    check(S_IFCHR | 0666, "crw-rw-rw-");
    check(S_IFBLK | 0660, "brw-rw----");
    check(S_IFIFO | 0644, "prw-r--r--");
    check(S_IFSOCK | 0755, "srwxr-xr-x");
}

Test(mode_string, shows_special_bits_with_and_without_execute)
{
    check(S_IFREG | 04755, "-rwsr-xr-x");
    check(S_IFREG | 04644, "-rwSr--r--");
    check(S_IFREG | 02755, "-rwxr-sr-x");
    check(S_IFREG | 02644, "-rw-r-Sr--");
    check(S_IFDIR | 01777, "drwxrwxrwt");
    check(S_IFDIR | 01754, "drwxr-xr-T");
    check(S_IFREG | 07777, "-rwsrwsrwt");
    check(S_IFREG | 0, "----------");
}

Test(mode_string, keeps_the_type_of_an_unreadable_entry)
{
    entry_t entry = {.type = TYPE_DIRECTORY};
    char text[11];

    mode_string(&entry, text);
    cr_assert_str_eq(text, "d?????????");
    entry.type = TYPE_UNKNOWN;
    mode_string(&entry, text);
    cr_assert_str_eq(text, "??????????");
}
