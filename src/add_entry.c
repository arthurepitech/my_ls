/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Adds one file to the listing, reading its metadata only when needed
*/

#include <errno.h>
#include <stdint.h>
#include <stdlib.h>
#include <unistd.h>
#include "my_ls.h"

/*
** Without -l or -t, ls only needs names: it reads the metadata of the
** operands, and with -R of the entries whose type readdir did not give.
*/
static bool needs_metadata(const ls_t *ls, file_type_t type,
    bool command_line)
{
    return command_line || ls->options->format == FORMAT_LONG
        || ls->options->sort_by_time
        || (ls->options->recursive && type == TYPE_UNKNOWN);
}

/*
** An operand that is a symbolic link to a directory lists the directory,
** unless -l or -d asks about the link itself. A dangling link is still shown.
*/
static int read_metadata(const ls_t *ls, const char *path, bool command_line,
    struct stat *st)
{
    if (command_line && !ls->options->directory
        && ls->options->format != FORMAT_LONG) {
        if (stat(path, st) == 0) {
            if (S_ISDIR(st->st_mode))
                return 0;
        } else if (errno != ENOENT)
            return -1;
    }
    return lstat(path, st);
}

/* readlink, with a buffer that grows until the whole target fits. */
static char *read_link_target(const char *path, off_t size_hint)
{
    size_t size = size_hint > 0 && size_hint < 4096
        ? (size_t)size_hint + 1 : 128;
    char *target = NULL;
    ssize_t length = 0;

    while (true) {
        target = xmalloc(size);
        length = readlink(path, target, size);
        if (length >= 0 && (size_t)length < size) {
            target[length] = '\0';
            return target;
        }
        free(target);
        if (length < 0 || size > SIZE_MAX / 2)
            return NULL;
        size *= 2;
    }
}

static file_type_t type_from_mode(const ls_t *ls, mode_t mode,
    bool command_line)
{
    if (S_ISLNK(mode))
        return TYPE_SYMLINK;
    if (!S_ISDIR(mode))
        return TYPE_NORMAL;
    return command_line && !ls->options->directory ? TYPE_ARG_DIRECTORY
        : TYPE_DIRECTORY;
}

/* Fills what -l shows of a file whose metadata was read; returns its blocks. */
static uintmax_t describe(ls_t *ls, entry_t *entry, const char *path,
    bool command_line)
{
    bool is_long = ls->options->format == FORMAT_LONG;

    if (is_long && S_ISLNK(entry->st.st_mode)) {
        entry->link_target = read_link_target(path, entry->st.st_size);
        if (entry->link_target == NULL)
            report_failure(ls, command_line, "cannot read symbolic link",
                path);
    }
    entry->type = type_from_mode(ls, entry->st.st_mode, command_line);
    if (is_long)
        update_long_widths(ls, entry);
    return (uintmax_t)entry->st.st_blocks;
}

/* Reads the metadata into ENTRY; false (reported) when it cannot be read. */
static bool read_entry(ls_t *ls, entry_t *entry, const char *path,
    bool command_line)
{
    if (read_metadata(ls, path, command_line, &entry->st) != 0) {
        report_failure(ls, command_line, "cannot access", path);
        return false;
    }
    entry->stat_ok = true;
    entry->mtime.tv_sec = entry->st.st_mtim.tv_sec;
    entry->mtime.tv_nsec = entry->st.st_mtim.tv_nsec;
    return true;
}

/*
** Returns the 512-byte blocks of the file, for the total of -l. An operand
** that cannot be read is left out; an entry of a directory is still listed,
** dated 1970 for -t, as GNU ls does.
*/
uintmax_t add_entry(ls_t *ls, const char *name, file_type_t type,
    const char *dirname, bool command_line)
{
    entry_t *entry = new_entry(type);
    uintmax_t blocks = 0;
    char *path = NULL;

    if (needs_metadata(ls, type, command_line)) {
        path = entry_path(dirname, name);
        if (read_entry(ls, entry, path, command_line))
            blocks = describe(ls, entry, path, command_line);
        free(path);
        if (!entry->stat_ok && command_line) {
            free_entry(entry);
            return 0;
        }
    }
    entry->name = my_strdup(name);
    entry_list_append(&ls->files, entry);
    return blocks;
}
