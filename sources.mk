##
## EPITECH PROJECT, 2023
## my_ls
## File description:
## The sources shared by my_ls and bonus/my_ls, from the repository root
##

CORE_SRC	=	src/add_entry.c			\
				src/entries.c			\
				src/errors.c			\
				src/file_kinds.c		\
				src/listing.c			\
				src/long_format.c		\
				src/long_options.c		\
				src/message.c			\
				src/mode.c				\
				src/numbers.c			\
				src/options.c			\
				src/output.c			\
				src/owners.c			\
				src/paths.c				\
				src/print.c				\
				src/quote.c				\
				src/sort.c				\
				src/text.c				\
				src/time_format.c		\
				src/usage.c

# gcc turns copy loops back into calls to memcpy and memset, which the
# subject does not allow: this keeps them as loops.
NO_LIBC_CALLS	=	-fno-tree-loop-distribute-patterns
