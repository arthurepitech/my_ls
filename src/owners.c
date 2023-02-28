/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** User and group names, looked up once per id
*/

#include <grp.h>
#include <pwd.h>
#include <stdlib.h>
#include "my_ls.h"

static const char *remember(id_name_t **names, unsigned long id,
    const char *name)
{
    id_name_t *entry = xmalloc(sizeof(id_name_t));

    entry->id = id;
    entry->name = name != NULL ? my_strdup(name) : NULL;
    entry->next = *names;
    *names = entry;
    return entry->name;
}

static const id_name_t *find(const id_name_t *names, unsigned long id)
{
    for (; names != NULL; names = names->next)
        if (names->id == id)
            return names;
    return NULL;
}

/* NULL when the id has no name: ls then prints the number. */
const char *user_name(ls_t *ls, unsigned long uid)
{
    const id_name_t *known = find(ls->users, uid);
    const struct passwd *user = NULL;

    if (known != NULL)
        return known->name;
    user = getpwuid((uid_t)uid);
    return remember(&ls->users, uid, user != NULL ? user->pw_name : NULL);
}

const char *group_name(ls_t *ls, unsigned long gid)
{
    const id_name_t *known = find(ls->groups, gid);
    const struct group *group = NULL;

    if (known != NULL)
        return known->name;
    group = getgrgid((gid_t)gid);
    return remember(&ls->groups, gid, group != NULL ? group->gr_name : NULL);
}

void free_names(id_name_t *names)
{
    id_name_t *next = NULL;

    for (; names != NULL; names = next) {
        next = names->next;
        free(names->name);
        free(names);
    }
}
