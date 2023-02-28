/*
** EPITECH PROJECT, 2023
** my_ls
** File description:
** getpwuid and getgrgid for the WebAssembly build of my_ls
*/

#include <grp.h>
#include <pwd.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/*
** The libc of Emscripten has no user database. Like glibc without NSS, these
** read /etc/passwd and /etc/group, which the page writes for each run.
*/
static char *find_name(const char *path, unsigned long id, char *name,
    size_t size)
{
    char line[512];
    FILE *file = fopen(path, "r");
    char *field = NULL;
    char *end = NULL;

    if (file == NULL)
        return NULL;
    while (fgets(line, sizeof(line), file) != NULL) {
        field = strchr(line, ':');
        field = field != NULL ? strchr(field + 1, ':') : NULL;
        if (field == NULL || strtoul(field + 1, &end, 10) != id || *end != ':'
            || (size_t)(strchr(line, ':') - line) >= size)
            continue;
        *strchr(line, ':') = '\0';
        strcpy(name, line);
        fclose(file);
        return name;
    }
    fclose(file);
    return NULL;
}

struct passwd *getpwuid(uid_t uid)
{
    static char name[256];
    static struct passwd user;

    if (find_name("/etc/passwd", uid, name, sizeof(name)) == NULL)
        return NULL;
    user = (struct passwd){.pw_name = name, .pw_uid = uid};
    return &user;
}

struct group *getgrgid(gid_t gid)
{
    static char name[256];
    static struct group group;

    if (find_name("/etc/group", gid, name, sizeof(name)) == NULL)
        return NULL;
    group = (struct group){.gr_name = name, .gr_gid = gid};
    return &group;
}
