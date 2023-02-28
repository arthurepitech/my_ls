/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Messages for the error output, sent whole with one write()
*/

#include <stdlib.h>
#include <unistd.h>
#include "my_ls.h"

static void reserve(message_t *message, size_t more)
{
    char *grown = NULL;

    if (message->length + more <= message->capacity)
        return;
    message->capacity = (message->length + more) * 2;
    grown = xmalloc(message->capacity);
    my_memcopy(grown, message->data, message->length);
    free(message->data);
    message->data = grown;
}

void message_add(message_t *message, const char *text)
{
    size_t length = my_strlen(text);

    reserve(message, length);
    my_memcopy(message->data + message->length, text, length);
    message->length += length;
}

void message_add_char(message_t *message, char c)
{
    reserve(message, 1);
    message->data[message->length++] = c;
}

/*
** Standard output goes first, so that both streams keep their order on a
** terminal; a failure to write a message has nowhere to be reported.
*/
void message_send(message_t *message)
{
    int ignored = 0;

    out_flush();
    write_fully(STDERR_FILENO, message->data, message->length, &ignored);
    free(message->data);
    message->data = NULL;
    message->length = 0;
    message->capacity = 0;
}
