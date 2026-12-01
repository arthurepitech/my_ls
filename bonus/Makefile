##
## EPITECH PROJECT, 2023
## my_ls
## File description:
## Builds bonus/my_ls: my_ls with -A -h -1 -C -m -g -w -T
##

include ../sources.mk

CC			?=	cc
CFLAGS		+=	-std=c11 -Wall -Wextra -Wpedantic -Wshadow -Wformat=2 -O2
CPPFLAGS	+=	-D_DEFAULT_SOURCE -I../include -I.

SRC			=	$(addprefix ../,$(CORE_SRC))	\
				columns.c						\
				features.c						\
				human.c							\
				output_formats.c				\
				read_count.c

NAME		=	my_ls

all: $(NAME)

$(NAME): $(SRC) ../src/main.c
	$(CC) $(CFLAGS) $(NO_LIBC_CALLS) $(CPPFLAGS) -o $@ $^

clean:
	rm -f *.gcda *.gcno

fclean: clean
	rm -f $(NAME)

re: fclean all

.PHONY: all clean fclean re
