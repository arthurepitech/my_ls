/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** The subject build: the options -alRdrt and nothing more; the files of
** bonus/ replace this one in bonus/my_ls
*/

#include "variant.h"

bool feature_letter(ls_options_t *options, char letter, const char *argument,
    bool *failed)
{
    (void)options;
    (void)letter;
    (void)argument;
    (void)failed;
    return false;
}

bool feature_takes_argument(char letter)
{
    (void)letter;
    return false;
}

bool feature_print_files(const ls_t *ls)
{
    (void)ls;
    return false;
}

/* Exact bytes for a size; blocks of 512 bytes rounded up to KiB for a total. */
char *feature_size(const ls_t *ls, uintmax_t amount, uintmax_t from_block,
    uintmax_t to_block, char *buffer)
{
    uintmax_t value = to_block <= from_block ? amount * (from_block / to_block)
        : amount / (to_block / from_block)
        + (amount % (to_block / from_block) != 0);

    (void)ls;
    buffer[SIZE_BUFFER_SIZE - 1] = '\0';
    return uint_to_text(value, buffer + SIZE_BUFFER_SIZE - 1);
}

void feature_help(void)
{
}
