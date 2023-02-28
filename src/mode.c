/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** The ten character mode of -l: type, then rwx for owner, group, others
*/

#include "my_ls.h"

static char type_letter(mode_t mode)
{
    if (S_ISREG(mode))
        return '-';
    if (S_ISDIR(mode))
        return 'd';
    if (S_ISBLK(mode))
        return 'b';
    if (S_ISCHR(mode))
        return 'c';
    if (S_ISLNK(mode))
        return 'l';
    if (S_ISFIFO(mode))
        return 'p';
    if (S_ISSOCK(mode))
        return 's';
    return '?';
}

/* x, or s / t when the special bit is also set, S / T when it is alone. */
static char execute_letter(mode_t mode, mode_t execute, mode_t special,
    char letter)
{
    if (mode & special)
        return (mode & execute) ? letter : (char)(letter - 'a' + 'A');
    return (mode & execute) ? 'x' : '-';
}

/* A file that could not be read shows its type, if known, then ?????????. */
void mode_string(const entry_t *entry, char out[11])
{
    mode_t mode = entry->st.st_mode;

    if (!entry->stat_ok) {
        out[0] = "?pcdb-lswd"[entry->type];
        for (int i = 1; i < 10; i++)
            out[i] = '?';
        out[10] = '\0';
        return;
    }
    out[0] = type_letter(mode);
    out[1] = (mode & S_IRUSR) ? 'r' : '-';
    out[2] = (mode & S_IWUSR) ? 'w' : '-';
    out[3] = execute_letter(mode, S_IXUSR, S_ISUID, 's');
    out[4] = (mode & S_IRGRP) ? 'r' : '-';
    out[5] = (mode & S_IWGRP) ? 'w' : '-';
    out[6] = execute_letter(mode, S_IXGRP, S_ISGID, 's');
    out[7] = (mode & S_IROTH) ? 'r' : '-';
    out[8] = (mode & S_IWOTH) ? 'w' : '-';
    out[9] = execute_letter(mode, S_IXOTH, S_ISVTX, 't');
    out[10] = '\0';
}
