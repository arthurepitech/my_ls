/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Numbers and padding on the standard output
*/

#include "my_ls.h"

int count_digits(uintmax_t value)
{
    int count = 1;

    while (value >= 10) {
        value /= 10;
        count++;
    }
    return count;
}

/* Writes the digits of VALUE backwards, ending just before END. */
char *uint_to_text(uintmax_t value, char *end)
{
    do {
        *--end = (char)('0' + value % 10);
        value /= 10;
    } while (value != 0);
    return end;
}

void out_uint(uintmax_t value)
{
    char digits[NUMBER_BUFFER_SIZE];
    char *start = uint_to_text(value, digits + sizeof(digits));

    out_bytes(start, (size_t)(digits + sizeof(digits) - start));
}

void out_spaces(int count)
{
    for (int i = 0; i < count; i++)
        out_char(' ');
}

/* TEXT aligned to the right of WIDTH columns. */
void out_right(const char *text, int width)
{
    out_spaces(width - (int)my_strlen(text));
    out_text(text);
}
