/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** The order of GNU ls: file operands first, then each directory, depth first
*/

#include <dirent.h>
#include <errno.h>
#include <stdlib.h>
#include "my_ls.h"

static void queue_directory(ls_t *ls, char *name, bool command_line)
{
    pending_t *pending = xmalloc(sizeof(pending_t));

    pending->name = name;
    pending->command_line = command_line;
    pending->next = ls->pending;
    ls->pending = pending;
}

/*
** Moves the directories of the listing to the queue, last first so that they
** come out in order. Under -R, subdirectories stay listed and . and .. are
** never entered; directory operands leave the list of files.
*/
static void queue_directories(ls_t *ls, const char *dirname,
    bool command_line)
{
    const entry_t *entry = NULL;

    for (size_t i = ls->files.count; i-- > 0;) {
        entry = ls->files.items[i];
        if (!is_directory(entry)
            || (dirname != NULL && is_dot_or_dotdot(entry->name)))
            continue;
        if (dirname == NULL || entry->name[0] == '/')
            queue_directory(ls, my_strdup(entry->name), command_line);
        else
            queue_directory(ls, subdirectory_path(dirname, entry->name),
                command_line);
    }
    entry_list_drop_arg_directories(&ls->files);
}

static bool is_hidden(const ls_t *ls, const char *name)
{
    if (name[0] != '.' || ls->options->dot_files == DOT_FILES_ALL)
        return false;
    return ls->options->dot_files == DOT_FILES_HIDDEN || is_dot_or_dotdot(name);
}

static file_type_t type_from_dirent(const struct dirent *entry)
{
    switch (entry->d_type) {
    case DT_BLK: return TYPE_BLOCKDEV;
    case DT_CHR: return TYPE_CHARDEV;
    case DT_DIR: return TYPE_DIRECTORY;
    case DT_FIFO: return TYPE_FIFO;
    case DT_LNK: return TYPE_SYMLINK;
    case DT_REG: return TYPE_NORMAL;
    case DT_SOCK: return TYPE_SOCKET;
    default: return TYPE_UNKNOWN;
    }
}

/* Adds every entry of DIR; returns their 512-byte blocks for the total. */
static uintmax_t read_entries(ls_t *ls, DIR *dir, const char *name,
    bool command_line)
{
    uintmax_t blocks = 0;
    const struct dirent *entry = NULL;
    int code = 0;

    while (true) {
        errno = 0;
        entry = readdir(dir);
        if (entry != NULL) {
            if (!is_hidden(ls, entry->d_name))
                blocks += add_entry(ls, entry->d_name,
                    type_from_dirent(entry), name, false);
            continue;
        }
        code = errno;
        if (code == 0)
            return blocks;
        report_failure(ls, command_line, "reading directory", name);
        if (code != EOVERFLOW)
            return blocks;
    }
}

static void list_directory(ls_t *ls, const char *name, bool command_line)
{
    DIR *dir = opendir(name);
    uintmax_t blocks = 0;

    if (dir == NULL) {
        report_failure(ls, command_line, "cannot open directory", name);
        return;
    }
    entry_list_clear(&ls->files);
    if (ls->options->recursive || ls->print_dir_name) {
        if (ls->header_printed)
            out_char('\n');
        ls->header_printed = true;
        out_text(name);
        out_text(":\n");
    }
    blocks = read_entries(ls, dir, name, command_line);
    if (closedir(dir) != 0)
        report_failure(ls, command_line, "closing directory", name);
    entry_list_sort(&ls->files, ls->options->sort_by_time, ls->options->reverse);
    if (ls->options->recursive)
        queue_directories(ls, name, false);
    if (ls->options->format == FORMAT_LONG)
        print_total(ls, blocks);
    print_current_files(ls);
}

static void list_pending(ls_t *ls)
{
    pending_t *pending = NULL;

    while (ls->pending != NULL) {
        pending = ls->pending;
        ls->pending = pending->next;
        list_directory(ls, pending->name, pending->command_line);
        free(pending->name);
        free(pending);
        ls->print_dir_name = true;
    }
}

/* Without operands, ls lists "." (or shows it, with -d). */
static void add_operands(ls_t *ls, char **operands, size_t count)
{
    if (count == 0 && ls->options->directory)
        add_entry(ls, ".", TYPE_DIRECTORY, "", true);
    else if (count == 0)
        queue_directory(ls, my_strdup("."), true);
    for (size_t i = 0; i < count; i++)
        add_entry(ls, operands[i], TYPE_UNKNOWN, "", true);
    entry_list_sort(&ls->files, ls->options->sort_by_time, ls->options->reverse);
    if (!ls->options->directory)
        queue_directories(ls, NULL, true);
}

/*
** Operands that are not directories are listed together first. A directory
** gets a "name:" header unless it is the only operand.
*/
static void print_operand_files(ls_t *ls, size_t count)
{
    if (ls->files.count > 0) {
        print_current_files(ls);
        if (ls->pending != NULL)
            out_char('\n');
    } else if (count <= 1 && ls->pending != NULL && ls->pending->next == NULL)
        ls->print_dir_name = false;
}

static void start_listing(ls_t *ls, const ls_options_t *options)
{
    ls->options = options;
    ls->files.items = NULL;
    ls->files.count = 0;
    ls->files.capacity = 0;
    entry_list_clear(&ls->files);
    ls->pending = NULL;
    ls->users = NULL;
    ls->groups = NULL;
    ls->now = 0;
    ls->now_known = false;
    ls->print_dir_name = true;
    ls->header_printed = false;
    ls->status = STATUS_OK;
}

ls_status_t list_operands(const ls_options_t *options, char **operands,
    size_t count)
{
    ls_t ls;

    start_listing(&ls, options);
    add_operands(&ls, operands, count);
    print_operand_files(&ls, count);
    list_pending(&ls);
    entry_list_free(&ls.files);
    free_names(ls.users);
    free_names(ls.groups);
    return ls.status;
}
