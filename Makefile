##
## EPITECH PROJECT, 2023
## my_ls
## File description:
## Builds my_ls (and bonus/my_ls), runs the tests, builds the web demo
##

CC			?=	cc
CFLAGS		+=	-std=c11 -Wall -Wextra -Wpedantic -Wshadow -Wformat=2 -O2
CPPFLAGS	+=	-D_DEFAULT_SOURCE -Iinclude

include sources.mk

SRC			=	$(CORE_SRC) src/variant.c

NAME		=	my_ls
UNIT_TESTS	=	unit_tests
SANITIZE	=	-fsanitize=address,undefined -fno-sanitize-recover=all \
				-fno-omit-frame-pointer -g
STRICT		=	-std=c11 -Wall -Wextra -Wpedantic -Wshadow -Wformat=2 -Werror

all: $(NAME)

$(NAME): $(SRC) src/main.c
	$(CC) $(CFLAGS) $(NO_LIBC_CALLS) $(CPPFLAGS) -o $@ $^

bonus:
	$(MAKE) -C bonus

$(UNIT_TESTS): $(SRC) bonus/human.c bonus/columns.c bonus/read_count.c \
	$(wildcard tests/unit/*.c)
	$(CC) $(CFLAGS) $(CPPFLAGS) -Ibonus --coverage -o $@ $^ -lcriterion

unit: $(UNIT_TESTS)
	./$(UNIT_TESTS)

# The next three need GNU ls 9.1, root (to set owners) and a tmpfs: they run
# in the test image, through tests/docker.sh.
golden:
	sh tests/docker.sh 'make -s re bonus_re CFLAGS="$(STRICT) -O2" \
		&& sh tests/run_golden.sh ./$(NAME) bonus/$(NAME)'

sanitize:
	sh tests/docker.sh 'make -s re bonus_re CFLAGS="$(STRICT) -O1 $(SANITIZE)" \
		&& sh tests/run_golden.sh ./$(NAME) bonus/$(NAME) \
		&& sh tests/fuzz/fuzz_options.sh ./$(NAME) bonus/$(NAME) 3000'

memcheck:
	sh tests/docker.sh 'make -s re bonus_re CFLAGS="$(STRICT) -O0 -g" \
		&& sh tests/run_golden.sh --valgrind ./$(NAME) bonus/$(NAME)'

# The functions the binaries import, against subject/allowed-functions.txt:
# built in the pinned image of the tests, with these Makefiles and flags.
IMAGE		=	$(shell sed -n 's/^FROM //p' tests/env/Dockerfile)
COMMIT		?=	$(shell git rev-parse HEAD 2>/dev/null)

functions:
	sh tests/docker.sh --write 'IMAGE="$(IMAGE)" COMMIT="$(COMMIT)" \
		sh ci/check-functions.sh functions.json'

bonus_re:
	$(MAKE) -C bonus re

tests_run: unit functions golden sanitize memcheck

web:
	$(MAKE) -C web

clean:
	rm -f *.gcda *.gcno
	$(MAKE) -C bonus clean

fclean: clean
	rm -f $(NAME) $(UNIT_TESTS) functions.json
	$(MAKE) -C bonus fclean

re: fclean all

.PHONY: all bonus bonus_re unit golden sanitize memcheck functions tests_run \
	web clean fclean re
