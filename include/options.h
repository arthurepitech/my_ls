/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Command line options, read the way GNU getopt_long reads those of ls
*/

#ifndef OPTIONS_H_
    #define OPTIONS_H_

    #include <stdbool.h>
    #include <stddef.h>

    #define HELP_LETTER '?'

typedef enum ls_format_e {
    FORMAT_ONE_PER_LINE,
    FORMAT_COLUMNS,
    FORMAT_COMMAS,
    FORMAT_LONG
} ls_format_t;

/* Names starting with a dot: hidden, all but . and .. (-A), or all (-a). */
typedef enum ls_dot_files_e {
    DOT_FILES_HIDDEN,
    DOT_FILES_ALMOST_ALL,
    DOT_FILES_ALL
} ls_dot_files_t;

typedef struct ls_options_s {
    ls_format_t format;
    ls_dot_files_t dot_files;
    bool directory;
    bool recursive;
    bool reverse;
    bool sort_by_time;
    bool human_sizes;
    bool print_owner;
    size_t line_length;
    size_t tab_size;
} ls_options_t;

typedef enum parse_status_e {
    PARSE_OK,
    PARSE_HELP,
    PARSE_ERROR
} parse_status_t;

typedef struct ls_arguments_s {
    ls_options_t options;
    char **operands;
    size_t operand_count;
} ls_arguments_t;

/* A long option of GNU ls 9.1, with the short letter it stands for, if any. */
typedef struct long_option_s {
    const char *name;
    char letter;
    bool takes_argument;
} long_option_t;

typedef enum long_match_e {
    LONG_NONE,
    LONG_FOUND,
    LONG_AMBIGUOUS
} long_match_t;

parse_status_t parse_arguments(int argc, char **argv, ls_arguments_t *args);
bool apply_letter(ls_options_t *options, char letter, const char *argument);

long_match_t find_long_option(const char *name, size_t length,
    size_t *found);
const long_option_t *long_option_at(size_t index);
size_t long_option_count(void);

void print_help(void);
void print_try_help(void);

#endif /* !OPTIONS_H_ */
