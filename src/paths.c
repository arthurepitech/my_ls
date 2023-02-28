/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Joins directory and file names the two ways GNU ls does
*/

#include "my_ls.h"

static char *join(const char *dirname, size_t length, bool slash,
    const char *name)
{
    size_t name_length = my_strlen(name);
    char *path = xmalloc(length + slash + name_length + 1);

    my_memcopy(path, dirname, length);
    if (slash)
        path[length] = '/';
    my_memcopy(path + length + slash, name, name_length + 1);
    return path;
}

/*
** The path given to lstat, like attach() in GNU ls: no prefix for ".", so
** that an error in the current directory names 'file', not './file'.
*/
char *entry_path(const char *dirname, const char *name)
{
    size_t length = my_strlen(dirname);

    if (length == 0 || name[0] == '/' || my_strcmp(dirname, ".") == 0)
        return my_strdup(name);
    return join(dirname, length, dirname[length - 1] != '/', name);
}

/* The last component of a path, ignoring trailing slashes: gnulib's. */
static const char *last_component(const char *path)
{
    const char *base = path;
    bool after_slash = false;

    while (*base == '/')
        base++;
    for (const char *c = base; *c; c++) {
        if (*c == '/')
            after_slash = true;
        else if (after_slash) {
            base = c;
            after_slash = false;
        }
    }
    return base;
}

/*
** The name of a subdirectory for -R, like gnulib's file_name_concat: "./sub"
** under ".", "dir/sub" under "dir/" or "dir//".
*/
char *subdirectory_path(const char *dirname, const char *name)
{
    const char *base = last_component(dirname);
    size_t base_length = my_strlen(base);
    size_t length = 0;

    while (base_length > 1 && base[base_length - 1] == '/')
        base_length--;
    length = (size_t)(base - dirname) + base_length;
    return join(dirname, length, base_length > 0
        && dirname[length - 1] != '/', name);
}
