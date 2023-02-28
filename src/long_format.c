/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** One line of -l: mode, links, owner, group, size, date, name, link target
*/

#include "variant.h"
#include "my_ls.h"

static int max_int(int a, int b)
{
    return a > b ? a : b;
}

static bool is_device(const entry_t *entry)
{
    return entry->stat_ok
        && (S_ISCHR(entry->st.st_mode) || S_ISBLK(entry->st.st_mode));
}

/* Columns of a user or group name: every byte but control characters. */
size_t text_width(const char *text)
{
    size_t width = 0;

    for (; *text != '\0'; text++)
        width += (unsigned char)*text >= 0x20 && (unsigned char)*text != 0x7f;
    return width;
}

/* Widths grow with every file of the listing, even with directory operands. */
void update_long_widths(ls_t *ls, const entry_t *entry)
{
    long_widths_t *w = &ls->files.widths;
    const char *user = user_name(ls, entry->st.st_uid);
    const char *group = group_name(ls, entry->st.st_gid);
    char size[SIZE_BUFFER_SIZE];

    w->owner = max_int(w->owner, user != NULL ? (int)text_width(user)
        : count_digits(entry->st.st_uid));
    w->group = max_int(w->group, group != NULL ? (int)text_width(group)
        : count_digits(entry->st.st_gid));
    w->links = max_int(w->links, count_digits(entry->st.st_nlink));
    if (is_device(entry)) {
        w->major = max_int(w->major,
            count_digits(device_major(entry->st.st_rdev)));
        w->minor = max_int(w->minor,
            count_digits(device_minor(entry->st.st_rdev)));
        w->size = max_int(w->size, w->major + 2 + w->minor);
        return;
    }
    w->size = max_int(w->size, (int)my_strlen(feature_size(ls,
        (uintmax_t)entry->st.st_size, 1, 1, size)));
}

/* Names are left aligned, numbers (an id with no name) right aligned. */
static void print_owner(const char *name, uintmax_t id, int width)
{
    char digits[NUMBER_BUFFER_SIZE + 1];

    digits[NUMBER_BUFFER_SIZE] = '\0';
    if (name == NULL) {
        out_right(uint_to_text(id, digits + NUMBER_BUFFER_SIZE), width);
        out_char(' ');
        return;
    }
    out_text(name);
    out_spaces(max_int(0, width - (int)text_width(name)) + 1);
}

static void print_number(uintmax_t value, int width)
{
    char digits[NUMBER_BUFFER_SIZE + 1];

    digits[NUMBER_BUFFER_SIZE] = '\0';
    out_right(uint_to_text(value, digits + NUMBER_BUFFER_SIZE), width);
}

static void print_size(const ls_t *ls, const entry_t *entry)
{
    const long_widths_t *w = &ls->files.widths;
    char size[SIZE_BUFFER_SIZE];

    if (is_device(entry)) {
        print_number(device_major(entry->st.st_rdev), w->major
            + max_int(0, w->size - (w->major + 2 + w->minor)));
        out_text(", ");
        print_number(device_minor(entry->st.st_rdev), w->minor);
        out_char(' ');
        return;
    }
    out_right(entry->stat_ok ? feature_size(ls, (uintmax_t)entry->st.st_size,
        1, 1, size) : "?", w->size);
    out_char(' ');
}

void print_long_entry(ls_t *ls, const entry_t *entry)
{
    char mode[11];

    mode_string(entry, mode);
    out_text(mode);
    out_char(' ');
    if (entry->stat_ok)
        print_number(entry->st.st_nlink, ls->files.widths.links);
    else
        out_right("?", ls->files.widths.links);
    out_char(' ');
    if (ls->options->print_owner)
        print_owner(entry->stat_ok ? user_name(ls, entry->st.st_uid) : "?",
            entry->st.st_uid, ls->files.widths.owner);
    print_owner(entry->stat_ok ? group_name(ls, entry->st.st_gid) : "?",
        entry->st.st_gid, ls->files.widths.group);
    print_size(ls, entry);
    print_modification_time(ls, entry);
    out_text(entry->name);
    if (entry->type == TYPE_SYMLINK && entry->link_target != NULL) {
        out_text(" -> ");
        out_text(entry->link_target);
    }
    out_char('\n');
}
