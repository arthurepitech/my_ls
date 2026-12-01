/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** my_ls entry point
*/

#include <stdlib.h>
#include <string.h>
#include "my_ls.h"

/* Like close_stdout of gnulib: a full disk must not go unnoticed. */
static bool output_failed(void)
{
    int error = 0;
    message_t message = {NULL, 0, 0};

    if (out_close(&error))
        return false;
    message_add(&message, PROGRAM_NAME ": write error: ");
    message_add(&message, strerror(error));
    message_add_char(&message, '\n');
    message_send(&message);
    return true;
}

int main(int argc, char **argv)
{
    ls_arguments_t args;
    ls_status_t status = STATUS_OK;

    switch (parse_arguments(argc, argv, &args)) {
    case PARSE_ERROR:
        status = STATUS_SERIOUS;
        break;
    case PARSE_HELP:
        print_help();
        break;
    default:
        status = list_operands(&args.options, args.operands,
            args.operand_count);
    }
    free(args.operands);
    if (output_failed())
        status = STATUS_SERIOUS;
    return status == STATUS_OK ? 0 : EXIT_ERROR;
}
