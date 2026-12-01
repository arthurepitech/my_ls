/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** The date of -l, cut out of ctime(): the time for recent files, the year
** for the others
*/

#include <time.h>
#include "my_ls.h"

/* What GNU ls calls six months: half of an average Gregorian year. */
static const time_t SIX_MONTHS = 31556952 / 2;

/* The year of a ctime() text ("Thu Jun 15 12:00:00 2026\n"), up to its end. */
static size_t year_length(const char *text)
{
    size_t length = 0;

    while (text[20 + length] != '\0' && text[20 + length] != '\n')
        length++;
    return length;
}

static bool before(time_t a_seconds, long a_nanoseconds,
    const struct timespec *b)
{
    return a_seconds < b->tv_sec
        || (a_seconds == b->tv_sec && a_nanoseconds < b->tv_nsec);
}

/*
** Recent means within the last six months and not in the future. Like GNU
** ls, the clock is read when first needed and read again for a future file.
*/
bool is_recent(ls_t *ls, const struct timespec *when)
{
    if (!ls->now_known || before(ls->now, 0, when)) {
        ls->now = time(NULL);
        ls->now_known = true;
    }
    return before(ls->now - SIX_MONTHS, 0, when)
        && (when->tv_sec < ls->now);
}

/* "Jun 15 12:00" when recent, "Jun 15  2026" otherwise, as GNU ls prints. */
static void print_ctime(const char *text, bool recent)
{
    if (recent) {
        out_bytes(text + 4, 12);
        return;
    }
    out_bytes(text + 4, 6);
    out_spaces(2);
    out_bytes(text + 20, year_length(text));
}

/* The width of a date here, for the "?" of an unreadable file: 12, mostly. */
static int date_width(void)
{
    time_t epoch = 0;
    const char *text = ctime(&epoch);

    return text == NULL ? 0 : 8 + (int)year_length(text);
}

void print_modification_time(ls_t *ls, const entry_t *entry)
{
    const char *text = NULL;
    char digits[NUMBER_BUFFER_SIZE + 1];
    char *start = NULL;

    digits[NUMBER_BUFFER_SIZE] = '\0';
    if (!entry->stat_ok) {
        out_right("?", date_width());
        out_char(' ');
        return;
    }
    text = ctime(&entry->st.st_mtim.tv_sec);
    if (text != NULL && my_strlen(text) > 20) {
        print_ctime(text, is_recent(ls, &entry->mtime));
        out_char(' ');
        return;
    }
    start = uint_to_text(entry->st.st_mtim.tv_sec < 0
        ? (uintmax_t)-entry->st.st_mtim.tv_sec
        : (uintmax_t)entry->st.st_mtim.tv_sec, digits + NUMBER_BUFFER_SIZE);
    if (entry->st.st_mtim.tv_sec < 0)
        *--start = '-';
    out_right(start, date_width());
    out_char(' ');
}
