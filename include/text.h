/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** Strings, numbers and output, with the functions the subject allows
*/

#ifndef TEXT_H_
    #define TEXT_H_

    #include <stdbool.h>
    #include <stddef.h>
    #include <stdint.h>

    /* Room for the digits of any 64-bit number. */
    #define NUMBER_BUFFER_SIZE 24

size_t my_strlen(const char *text);
int my_strcmp(const char *left, const char *right);
int my_strncmp(const char *left, const char *right, size_t length);
bool my_contains(const char *text, char c);
void my_memcopy(void *destination, const void *source, size_t size);
char *my_strdup(const char *text);

int count_digits(uintmax_t value);
char *uint_to_text(uintmax_t value, char *end);

void write_fully(int fd, const char *data, size_t length, int *error);

/* Standard output, gathered in a buffer and written with write(). */
void out_char(char c);
void out_bytes(const char *text, size_t length);
void out_text(const char *text);
void out_uint(uintmax_t value);
void out_spaces(int count);
void out_right(const char *text, int width);
void out_flush(void);
bool out_close(int *error);

/* A message for the error output, written with a single write(). */
typedef struct message_s {
    char *data;
    size_t length;
    size_t capacity;
} message_t;

void message_add(message_t *message, const char *text);
void message_add_char(message_t *message, char c);
void message_send(message_t *message);

#endif /* !TEXT_H_ */
