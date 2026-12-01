/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Unit tests: the two ways GNU ls joins directory and file names
*/

#include <criterion/criterion.h>
#include <stdlib.h>
#include "my_ls.h"

static void check(char *(*join)(const char *, const char *), const char *dir,
    const char *name, const char *expected)
{
    char *path = join(dir, name);

    cr_assert_str_eq(path, expected, "[%s] + [%s]", dir, name);
    free(path);
}

Test(paths, entry_paths_drop_the_dot_and_never_double_a_slash)
{
    check(entry_path, "", "file", "file");
    check(entry_path, ".", "file", "file");
    check(entry_path, "./", "file", "./file");
    check(entry_path, "src", "file", "src/file");
    check(entry_path, "src/", "file", "src/file");
    check(entry_path, "src", "/abs", "/abs");
}

Test(paths, subdirectories_keep_the_dot_and_drop_trailing_slashes)
{
    check(subdirectory_path, ".", "sub", "./sub");
    check(subdirectory_path, "dir", "sub", "dir/sub");
    check(subdirectory_path, "dir/", "sub", "dir/sub");
    check(subdirectory_path, "dir//", "sub", "dir/sub");
    check(subdirectory_path, "a//b/", "sub", "a//b/sub");
    check(subdirectory_path, "/", "sub", "/sub");
    check(subdirectory_path, "//", "sub", "//sub");
}
