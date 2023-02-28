/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** --help, and the hint printed after a wrong option
*/

#include <unistd.h>
#include "variant.h"
#include "my_ls.h"

void print_try_help(void)
{
    message_t message = {NULL, 0, 0};

    message_add(&message, "Try '" PROGRAM_NAME " --help' for more "
        "information.\n");
    message_send(&message);
}

void print_help(void)
{
    out_text("Usage: " PROGRAM_NAME " [OPTION]... [FILE]...\n"
        "List information about the FILEs (the current directory by "
        "default).\n"
        "Entries are sorted by name, byte by byte, unless -t is given.\n\n"
        "  -a, --all             do not ignore entries starting with .\n"
        "  -d, --directory       list directories themselves, not their "
        "contents\n"
        "  -l                    use a long listing format\n"
        "  -r, --reverse         reverse order while sorting\n"
        "  -R, --recursive       list subdirectories recursively\n"
        "  -t                    sort by modification time, newest first\n");
    feature_help();
    out_text("      --help            display this help and exit\n\n"
        "The output is the one of GNU ls (coreutils 9.1) in the C locale,\n"
        "one entry per line as when it is piped.\n"
        "Exit status: 0 if OK, 84 on any problem.\n");
}
