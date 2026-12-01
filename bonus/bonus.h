/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** The bonus of my_ls: -A -h -1 -C -m -g -w -T
*/

#ifndef BONUS_H_
    #define BONUS_H_

    #include "variant.h"

char *human_readable(uintmax_t amount, char *buffer, bool autoscale,
    uintmax_t from_block, uintmax_t to_block);

void print_columns(const ls_t *ls);
void print_with_separator(const ls_t *ls, char separator);
size_t name_width(const char *name);

bool read_count(const char *text, size_t *value, bool *overflow);

#endif /* !BONUS_H_ */
