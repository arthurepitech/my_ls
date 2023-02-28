/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** String and number helpers: the C library's are not allowed by the subject
*/

#include "my_ls.h"

size_t my_strlen(const char *text)
{
    size_t length = 0;

    while (text[length] != '\0')
        length++;
    return length;
}

/* Byte by byte, as unsigned chars: the order of the C locale. */
int my_strcmp(const char *left, const char *right)
{
    const unsigned char *a = (const unsigned char *)left;
    const unsigned char *b = (const unsigned char *)right;

    while (*a != '\0' && *a == *b) {
        a++;
        b++;
    }
    return (*a > *b) - (*a < *b);
}

int my_strncmp(const char *left, const char *right, size_t length)
{
    for (size_t i = 0; i < length; i++) {
        if (left[i] != right[i])
            return (unsigned char)left[i] - (unsigned char)right[i];
        if (left[i] == '\0')
            return 0;
    }
    return 0;
}

bool my_contains(const char *text, char c)
{
    for (; *text != '\0'; text++)
        if (*text == c)
            return true;
    return false;
}

void my_memcopy(void *destination, const void *source, size_t size)
{
    unsigned char *to = destination;
    const unsigned char *from = source;

    for (size_t i = 0; i < size; i++)
        to[i] = from[i];
}

char *my_strdup(const char *text)
{
    size_t length = my_strlen(text) + 1;
    char *copy = xmalloc(length);

    my_memcopy(copy, text, length);
    return copy;
}
