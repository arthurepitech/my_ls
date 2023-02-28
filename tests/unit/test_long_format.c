/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Unit tests: the columns of -l
*/

#include <criterion/criterion.h>
#include <criterion/redirect.h>
#include <stdlib.h>
#include "helpers.h"

static entry_t *make_entry(const char *name, mode_t mode, unsigned int uid,
    off_t size)
{
    entry_t *entry = new_entry(TYPE_NORMAL);

    entry->name = my_strdup(name);
    entry->stat_ok = true;
    entry->st.st_mode = mode;
    entry->st.st_nlink = 1;
    entry->st.st_uid = uid;
    entry->st.st_gid = uid + 101 * (uid != 0);
    entry->st.st_size = size;
    entry->st.st_rdev = 0;
    entry->st.st_mtim.tv_sec = 0;
    entry->st.st_mtim.tv_nsec = 0;
    return entry;
}

static void add(ls_t *ls, entry_t *entry)
{
    if (entry->stat_ok)
        update_long_widths(ls, entry);
    entry_list_append(&ls->files, entry);
}

static void setup(void)
{
    setenv("TZ", "UTC", 1);
    cr_redirect_stdout();
}

Test(long_format, aligns_every_column_of_the_listing, .init = setup)
{
    ls_options_t options = default_options();
    ls_t ls = listing(&options, NULL, 0);
    entry_t *device = make_entry("dev", S_IFCHR | 0600, 4242, 0);
    entry_t *link = make_entry("link", S_IFLNK | 0777, 0, 4);
    entry_t *locked = new_entry(TYPE_DIRECTORY);

    options.format = FORMAT_LONG;
    device->st.st_rdev = ((dev_t)511 << 8) | (70000 & 0xff)
        | ((dev_t)(70000 & 0xffffff00) << 12);
    link->st.st_nlink = 12;
    link->type = TYPE_SYMLINK;
    link->link_target = my_strdup("file");
    locked->name = my_strdup("locked");
    add(&ls, make_entry("file", S_IFREG | 0644, 0, 1234));
    add(&ls, device);
    add(&ls, link);
    add(&ls, locked);
    print_current_files(&ls);
    entry_list_free(&ls.files);
    free_names(ls.users);
    free_names(ls.groups);
    out_flush();
    cr_assert_stdout_eq_str(
        "-rw-r--r--  1 root root       1234 Jan  1  1970 file\n"
        "crw-------  1 4242 4343 511, 70000 Jan  1  1970 dev\n"
        "lrwxrwxrwx 12 root root          4 Jan  1  1970 link -> file\n"
        "d?????????  ? " "?    " "?    " "         ? " "           ? "
        "locked\n");
}

Test(long_format, hides_the_owner_when_asked, .init = setup)
{
    ls_options_t options = default_options();
    ls_t ls = listing(&options, NULL, 0);

    options.format = FORMAT_LONG;
    options.print_owner = false;
    add(&ls, make_entry("file", S_IFREG | 0644, 0, 5));
    print_current_files(&ls);
    entry_list_free(&ls.files);
    out_flush();
    cr_assert_stdout_eq_str("-rw-r--r-- 1 root 5 Jan  1  1970 file\n");
}

Test(long_format, prints_totals_in_kibibytes, .init = setup)
{
    ls_options_t options = default_options();
    ls_t ls = listing(&options, NULL, 0);

    print_total(&ls, 3);
    print_total(&ls, 0);
    out_flush();
    cr_assert_stdout_eq_str("total 2\ntotal 0\n");
}
