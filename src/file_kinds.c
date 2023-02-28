/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Directories, dot entries and device numbers
*/

#include "my_ls.h"

bool is_directory(const entry_t *entry)
{
    return entry->type == TYPE_DIRECTORY
        || entry->type == TYPE_ARG_DIRECTORY;
}

bool is_dot_or_dotdot(const char *name)
{
    return name[0] == '.'
        && (name[1] == '\0' || (name[1] == '.' && name[2] == '\0'));
}

/*
** The encoding of glibc and musl, decoded here: their major() and minor()
** may compile to calls of functions the subject does not allow.
*/
unsigned int device_major(dev_t device)
{
    unsigned long long value = device;

    return (unsigned int)(((value >> 8) & 0xfff)
        | ((value >> 32) & 0xfffff000));
}

unsigned int device_minor(dev_t device)
{
    unsigned long long value = device;

    return (unsigned int)((value & 0xff) | ((value >> 12) & 0xffffff00));
}
