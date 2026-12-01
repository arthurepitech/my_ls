/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Standard output in a buffer, written with write() when it is full, before
** an error message (so that both streams keep their order) and at the end
*/

#include <errno.h>
#include <unistd.h>
#include "my_ls.h"

static char buffer[65536];
static size_t used = 0;
static int write_error = 0;

/* write() may take only part of the bytes: keep going until all are out. */
void write_fully(int fd, const char *data, size_t length, int *error)
{
    ssize_t written = 0;

    while (length > 0 && *error == 0) {
        written = write(fd, data, length);
        if (written < 0 && errno == EINTR)
            continue;
        if (written < 0) {
            *error = errno;
            return;
        }
        data += written;
        length -= (size_t)written;
    }
}

void out_flush(void)
{
    write_fully(STDOUT_FILENO, buffer, used, &write_error);
    used = 0;
}

void out_bytes(const char *text, size_t length)
{
    for (size_t i = 0; i < length; i++) {
        if (used == sizeof(buffer))
            out_flush();
        buffer[used++] = text[i];
    }
}

void out_char(char c)
{
    out_bytes(&c, 1);
}

void out_text(const char *text)
{
    out_bytes(text, my_strlen(text));
}

/* Flushes what is left; false, with the reason, if any write failed. */
bool out_close(int *error)
{
    out_flush();
    *error = write_error;
    return write_error == 0;
}
