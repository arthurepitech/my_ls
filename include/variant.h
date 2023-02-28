/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** What differs between the two builds: src/variant.c for my_ls (the subject
** alone), the files of bonus/ for bonus/my_ls (-A -h -1 -C -m -g -w -T)
*/

#ifndef VARIANT_H_
    #define VARIANT_H_

    #include <stdbool.h>
    #include <stdint.h>
    #include "my_ls.h"

    /* Room for a size: every digit of a 64-bit number, or 1.5K and the like. */
    #define SIZE_BUFFER_SIZE 32

/* An option beyond -alRdrt; false when this build has none by that letter. */
bool feature_letter(ls_options_t *options, char letter, const char *argument,
    bool *failed);
bool feature_takes_argument(char letter);

/* Lists the files in a format other than one per line and -l. */
bool feature_print_files(const ls_t *ls);

/* AMOUNT (in FROM_BLOCK bytes) in TO_BLOCK units, rounded up, as -l shows it. */
char *feature_size(const ls_t *ls, uintmax_t amount, uintmax_t from_block,
    uintmax_t to_block, char *buffer);

void feature_help(void);

#endif /* !VARIANT_H_ */
