/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Numbers given to -w and -T, read like gnulib's xstrtoumax: base 0 (0x28
** is 40, 010 is 8), no sign, nothing after the digits
*/

#include <stdint.h>
#include "bonus.h"

static int digit_value(char c, unsigned int base)
{
    int value = 99;

    if (c >= '0' && c <= '9')
        value = c - '0';
    else if (c >= 'a' && c <= 'f')
        value = c - 'a' + 10;
    else if (c >= 'A' && c <= 'F')
        value = c - 'A' + 10;
    return value < (int)base ? value : -1;
}

static unsigned int read_base(const char **text)
{
    if ((*text)[0] == '0' && ((*text)[1] == 'x' || (*text)[1] == 'X')
        && digit_value((*text)[2], 16) >= 0) {
        *text += 2;
        return 16;
    }
    return (*text)[0] == '0' ? 8 : 10;
}

/* False for anything but digits; OVERFLOW when they do not fit in a size_t. */
bool read_count(const char *text, size_t *value, bool *overflow)
{
    unsigned int base = 10;
    uintmax_t number = 0;
    int digit = 0;

    while (*text == ' ' || (*text >= '\t' && *text <= '\r'))
        text++;
    if (*text == '+')
        text++;
    base = read_base(&text);
    if (digit_value(*text, base) < 0)
        return false;
    for (; (digit = digit_value(*text, base)) >= 0; text++) {
        if (number > (SIZE_MAX - (size_t)digit) / base)
            *overflow = true;
        number = number * base + (uintmax_t)digit;
    }
    if (*text != '\0') {
        *overflow = false;
        return false;
    }
    *value = (size_t)number;
    return !*overflow;
}
