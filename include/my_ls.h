/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** my_ls: lists directory contents like GNU ls, with the functions the
** subject allows (see subject/allowed-functions.txt)
*/

#ifndef MY_LS_H_
    #define MY_LS_H_

    #include <stdbool.h>
    #include <stdint.h>
    #include <time.h>
    #include "entries.h"
    #include "options.h"
    #include "text.h"

    #define EXIT_ERROR 84
    #define PROGRAM_NAME "my_ls"

/* GNU ls exits with 1 for minor problems and 2 for serious ones. */
typedef enum ls_status_e {
    STATUS_OK,
    STATUS_MINOR,
    STATUS_SERIOUS
} ls_status_t;

/* A directory waiting to be listed: directory operands and -R. */
typedef struct pending_s {
    char *name;
    bool command_line;
    struct pending_s *next;
} pending_t;

/* A uid or gid and its name, NULL when the system has none. */
typedef struct id_name_s {
    unsigned long id;
    char *name;
    struct id_name_s *next;
} id_name_t;

typedef struct ls_s {
    const ls_options_t *options;
    entry_list_t files;
    pending_t *pending;
    id_name_t *users;
    id_name_t *groups;
    time_t now;
    bool now_known;
    bool print_dir_name;
    bool header_printed;
    ls_status_t status;
} ls_t;

ls_status_t list_operands(const ls_options_t *options, char **operands,
    size_t count);
uintmax_t add_entry(ls_t *ls, const char *name, file_type_t type,
    const char *dirname, bool command_line);
void print_current_files(ls_t *ls);
void print_total(const ls_t *ls, uintmax_t blocks);

void update_long_widths(ls_t *ls, const entry_t *entry);
void print_long_entry(ls_t *ls, const entry_t *entry);
void print_modification_time(ls_t *ls, const entry_t *entry);
bool is_recent(ls_t *ls, const struct timespec *when);
void mode_string(const entry_t *entry, char out[11]);

size_t text_width(const char *text);

const char *user_name(ls_t *ls, unsigned long uid);
const char *group_name(ls_t *ls, unsigned long gid);
void free_names(id_name_t *names);

char *entry_path(const char *dirname, const char *name);
char *subdirectory_path(const char *dirname, const char *name);

char *shell_quoted(const char *name);
void message_add_quoted(message_t *message, const char *name);
void message_add_locale_quoted(message_t *message, const char *text);

void report_failure(ls_t *ls, bool serious, const char *what,
    const char *file);
void report_usage_error(const char *first, const char *quoted,
    const char *last);
void set_status(ls_t *ls, bool serious);
void *xmalloc(size_t size);
void *xmalloc_array(size_t count, size_t size);

#endif /* !MY_LS_H_ */
