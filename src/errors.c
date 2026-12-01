/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Error messages, exit status, and memory that is never left unchecked
*/

#include <errno.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include "my_ls.h"

void set_status(ls_t *ls, bool serious)
{
    if (serious)
        ls->status = STATUS_SERIOUS;
    else if (ls->status == STATUS_OK)
        ls->status = STATUS_MINOR;
}

/* "my_ls: WHAT 'FILE': REASON", the reason being strerror() of errno. */
void report_failure(ls_t *ls, bool serious, const char *what,
    const char *file)
{
    int code = errno;
    message_t message = {NULL, 0, 0};

    message_add(&message, PROGRAM_NAME ": ");
    message_add(&message, what);
    message_add_char(&message, ' ');
    message_add_quoted(&message, file);
    message_add(&message, ": ");
    message_add(&message, strerror(code));
    message_add_char(&message, '\n');
    message_send(&message);
    set_status(ls, serious);
}

/* "my_ls: FIRST" QUOTED "LAST", for the messages about options. */
void report_usage_error(const char *first, const char *quoted,
    const char *last)
{
    message_t message = {NULL, 0, 0};

    message_add(&message, PROGRAM_NAME ": ");
    message_add(&message, first);
    message_add(&message, quoted);
    message_add(&message, last);
    message_add_char(&message, '\n');
    message_send(&message);
}

/* COUNT items of SIZE bytes, refused rather than wrapped around. */
void *xmalloc_array(size_t count, size_t size)
{
    return xmalloc(size != 0 && count > SIZE_MAX / size ? SIZE_MAX
        : count * size);
}

/* Out of memory, nothing more can be allocated, not even for a message. */
void *xmalloc(size_t size)
{
    static const char NO_MEMORY[] = PROGRAM_NAME ": memory exhausted\n";
    void *pointer = malloc(size > 0 ? size : 1);
    int ignored = 0;

    if (pointer != NULL)
        return pointer;
    out_flush();
    write_fully(2, NO_MEMORY, sizeof(NO_MEMORY) - 1, &ignored);
    exit(EXIT_ERROR);
}
