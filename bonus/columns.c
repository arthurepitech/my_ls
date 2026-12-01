/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** -C and -m: as many names per line as the width allows, like GNU ls
*/

#include <stdint.h>
#include <stdlib.h>
#include "bonus.h"

/* The narrowest column: a one letter name and its two spaces. */
static const size_t MIN_COLUMN_WIDTH = 3;

/* Columns a name takes in the C locale: only printable ASCII counts. */
size_t name_width(const char *name)
{
    size_t width = 0;

    for (; *name != '\0'; name++)
        width += (unsigned char)*name >= 0x20 && (unsigned char)*name < 0x7f;
    return width;
}

/*
** Lays the names out in COLUMNS columns, filled top to bottom, and returns
** whether the line fits. As in GNU ls, every column but the last keeps two
** spaces after its widest name, and a layout no name widened always fits.
*/
static bool layout_fits(const size_t *lengths, size_t count, size_t columns,
    size_t line_length, size_t *widths)
{
    size_t rows = (count + columns - 1) / columns;
    size_t line = columns * MIN_COLUMN_WIDTH;
    size_t column = 0;
    size_t length = 0;

    for (size_t i = 0; i < columns; i++)
        widths[i] = MIN_COLUMN_WIDTH;
    for (size_t i = 0; i < count; i++) {
        column = i / rows;
        length = lengths[i] + (column == columns - 1 ? 0 : 2);
        if (widths[column] < length) {
            line += length - widths[column];
            widths[column] = length;
        }
    }
    return line < line_length || line == columns * MIN_COLUMN_WIDTH;
}

static size_t choose_columns(const size_t *lengths, size_t count,
    size_t line_length, size_t *widths)
{
    size_t most = line_length / MIN_COLUMN_WIDTH
        + (line_length % MIN_COLUMN_WIDTH != 0);
    size_t columns = most < count ? most : count;

    for (; columns > 1; columns--)
        if (layout_fits(lengths, count, columns, line_length, widths))
            return columns;
    layout_fits(lengths, count, 1, line_length, widths);
    return 1;
}

/* Pads from FROM to TO, with tabs where a tab stop allows, as GNU ls does. */
static void indent(size_t from, size_t to, size_t tab_size)
{
    while (from < to) {
        if (tab_size != 0 && to / tab_size > (from + 1) / tab_size) {
            out_char('\t');
            from += tab_size - from % tab_size;
        } else {
            out_char(' ');
            from++;
        }
    }
}

static void print_rows(const ls_t *ls, const size_t *lengths,
    const size_t *widths, size_t columns)
{
    const entry_list_t *list = &ls->files;
    size_t rows = (list->count + columns - 1) / columns;
    size_t position = 0;

    for (size_t row = 0; row < rows; row++) {
        position = 0;
        for (size_t i = row, column = 0; i < list->count;
            i += rows, column++) {
            out_text(list->items[i]->name);
            if (i + rows >= list->count)
                break;
            indent(position + lengths[i], position + widths[column],
                ls->options->tab_size);
            position += widths[column];
        }
        out_char('\n');
    }
}

void print_columns(const ls_t *ls)
{
    const entry_list_t *list = &ls->files;
    size_t *lengths = xmalloc_array(list->count, sizeof(size_t));
    size_t *widths = xmalloc_array(list->count, sizeof(size_t));
    size_t columns = 0;

    for (size_t i = 0; i < list->count; i++)
        lengths[i] = name_width(list->items[i]->name);
    columns = choose_columns(lengths, list->count, ls->options->line_length,
        widths);
    print_rows(ls, lengths, widths, columns);
    free(lengths);
    free(widths);
}

/* -m (and -C without a width limit): "a, b, c", wrapped before the limit. */
void print_with_separator(const ls_t *ls, char separator)
{
    const entry_list_t *list = &ls->files;
    size_t limit = ls->options->line_length;
    size_t position = 0;
    size_t length = 0;

    for (size_t i = 0; i < list->count; i++) {
        length = limit != 0 ? name_width(list->items[i]->name) : 0;
        if (i != 0 && (limit == 0 || (position + length + 2 < limit
            && position <= SIZE_MAX - length - 2))) {
            position += 2;
            out_char(separator);
            out_char(' ');
        } else if (i != 0) {
            position = 0;
            out_char(separator);
            out_char('\n');
        }
        out_text(list->items[i]->name);
        position += length;
    }
    out_char('\n');
}
