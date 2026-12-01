/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** strerror for the WebAssembly build of my_ls, in the words of glibc
*/

#include <errno.h>
#include <string.h>

/*
** GNU ls prints the messages of glibc; the musl of Emscripten words some of
** them differently (ELOOP is "Symbolic link loop" there). Only the browser
** build uses this table: the Linux binary calls the strerror of its libc.
*/
static const struct {
    int code;
    const char *text;
} MESSAGES[] = {
    {EPERM, "Operation not permitted"},
    {ENOENT, "No such file or directory"},
    {EIO, "Input/output error"},
    {EBADF, "Bad file descriptor"},
    {ENOMEM, "Cannot allocate memory"},
    {EACCES, "Permission denied"},
    {ENOTDIR, "Not a directory"},
    {EINVAL, "Invalid argument"},
    {ENFILE, "Too many open files in system"},
    {EMFILE, "Too many open files"},
    {ENOSPC, "No space left on device"},
    {EPIPE, "Broken pipe"},
    {ERANGE, "Numerical result out of range"},
    {ENAMETOOLONG, "File name too long"},
    {ELOOP, "Too many levels of symbolic links"},
    {EOVERFLOW, "Value too large for defined data type"},
};

char *strerror(int code)
{
    for (size_t i = 0; i < sizeof(MESSAGES) / sizeof(MESSAGES[0]); i++)
        if (MESSAGES[i].code == code)
            return (char *)MESSAGES[i].text;
    return (char *)"Unknown error";
}
