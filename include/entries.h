/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** The files of one listing: names, metadata, column widths
*/

#ifndef ENTRIES_H_
    #define ENTRIES_H_

    #include <stdbool.h>
    #include <stddef.h>
    #include <sys/stat.h>
    #include <time.h>

/* The order of GNU ls: the letter of each type is "?pcdb-lswd"[type]. */
typedef enum file_type_e {
    TYPE_UNKNOWN,
    TYPE_FIFO,
    TYPE_CHARDEV,
    TYPE_DIRECTORY,
    TYPE_BLOCKDEV,
    TYPE_NORMAL,
    TYPE_SYMLINK,
    TYPE_SOCKET,
    TYPE_WHITEOUT,
    TYPE_ARG_DIRECTORY
} file_type_t;

/*
** Each entry is allocated on its own and only pointers move: no structure is
** ever copied, so the compiler has no reason to call memcpy.
*/
typedef struct entry_s {
    char *name;
    char *link_target;
    struct stat st;
    struct timespec mtime;
    file_type_t type;
    bool stat_ok;
} entry_t;

/* Widths of the -l columns, the largest value of the listing. */
typedef struct long_widths_s {
    int links;
    int owner;
    int group;
    int size;
    int major;
    int minor;
} long_widths_t;

typedef struct entry_list_s {
    entry_t **items;
    size_t count;
    size_t capacity;
    long_widths_t widths;
} entry_list_t;

entry_t *new_entry(file_type_t type);
void free_entry(entry_t *entry);
void entry_list_append(entry_list_t *list, entry_t *entry);
void entry_list_clear(entry_list_t *list);
void entry_list_free(entry_list_t *list);
void entry_list_drop_arg_directories(entry_list_t *list);
void entry_list_sort(entry_list_t *list, bool by_time, bool reverse);

bool is_directory(const entry_t *entry);
bool is_dot_or_dotdot(const char *name);
unsigned int device_major(dev_t device);
unsigned int device_minor(dev_t device);

#endif /* !ENTRIES_H_ */
