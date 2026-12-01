/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** -h: sizes and block counts, rounded up like human_readable() of gnulib
*/

#include <stdint.h>
#include "bonus.h"

/* Units of -h: powers of 1024. */
static const char UNITS[] = "KMGTPEZY";

typedef struct scaled_s {
    uintmax_t amount;
    int tenths;
    int rounding;
    int exponent;
} scaled_t;

/*
** AMOUNT in FROM_BLOCK units converted to TO_BLOCK units. TENTHS and ROUNDING
** keep what the division dropped: 0 nothing, 1 less than half a tenth, 2 half,
** 3 more than half.
*/
static scaled_t convert(uintmax_t amount, uintmax_t from, uintmax_t to)
{
    uintmax_t divisor = 0;
    uintmax_t r10 = 0;
    uintmax_t r2 = 0;

    if (to <= from)
        return (scaled_t){amount * (from / to), 0, 0, 0};
    divisor = to / from;
    r10 = (amount % divisor) * 10;
    r2 = (r10 % divisor) * 2;
    return (scaled_t){amount / divisor, (int)(r10 / divisor),
        r2 < divisor ? 0 < r2 : 2 + (divisor < r2), 0};
}

/* Divides by 1024 while it can; below 10, one decimal is kept (1.5K). */
static bool autoscale(scaled_t *value)
{
    unsigned int r10 = 0;
    unsigned int r2 = 0;

    if (value->amount < 1024)
        return false;
    do {
        r10 = (unsigned int)(value->amount % 1024) * 10 + value->tenths;
        r2 = (r10 % 1024) * 2 + (value->rounding >> 1);
        value->amount /= 1024;
        value->tenths = (int)(r10 / 1024);
        value->rounding = r2 < 1024 ? (r2 + value->rounding) != 0
            : 2 + (1024 < r2 + value->rounding);
        value->exponent++;
    } while (value->amount >= 1024 && value->exponent < 8);
    if (value->amount >= 10)
        return false;
    if (value->rounding > 0 && ++value->tenths == 10) {
        value->amount++;
        value->tenths = 0;
    }
    value->rounding = 0;
    return value->amount < 10;
}

static char *put_digits(char *end, uintmax_t amount)
{
    do {
        *--end = (char)('0' + amount % 10);
        amount /= 10;
    } while (amount != 0);
    return end;
}

/*
** Writes AMOUNT (counted in FROM_BLOCK bytes) in TO_BLOCK units, always
** rounded up, with a unit letter if AUTOSCALE. Returns the start of the text.
*/
char *human_readable(uintmax_t amount, char *buffer, bool scale,
    uintmax_t from_block, uintmax_t to_block)
{
    scaled_t value = convert(amount, from_block, to_block);
    char *end = buffer + SIZE_BUFFER_SIZE - 2;
    char *start = end;
    bool decimal = scale && autoscale(&value);

    if (decimal) {
        *--start = (char)('0' + value.tenths);
        *--start = '.';
        value.tenths = 0;
    }
    if (value.tenths + value.rounding > 0 && ++value.amount == 1024
        && scale && value.exponent < 8) {
        value.exponent++;
        value.amount = 1;
        *--start = '0';
        *--start = '.';
    }
    start = put_digits(start, value.amount);
    end[0] = value.exponent > 0 ? UNITS[value.exponent - 1] : '\0';
    end[1] = '\0';
    return start;
}
