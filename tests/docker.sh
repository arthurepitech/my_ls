#!/bin/sh
# Runs a shell command in the test image (tests/env/Dockerfile): GNU ls 9.1, the owners of
# the sample trees, gcc, valgrind and Criterion. The trees are built in a tmpfs at
# /samples. The command runs in /work, a copy of the repository; with --write, /work is
# the repository itself (to record the golden outputs).
#
# Usage: tests/docker.sh [--write] COMMAND
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
# valgrind 3.19 aborts at start-up when the limit of open files is as large as some Docker
# hosts make it (about a billion, with containerd's LimitNOFILE=infinity).
open_files=nofile=1024:1024
docker build -q -t my-ls-tests "$root/tests/env" > /dev/null
if [ "${1-}" = --write ]; then
    shift
    exec docker run --rm --ulimit "$open_files" --tmpfs /samples:mode=0755 \
        -v "$root:/work" -w /work my-ls-tests sh -c "$1"
fi
exec docker run --rm --ulimit "$open_files" --tmpfs /samples:mode=0755 \
    -v "$root:/src:ro" my-ls-tests sh -c "
    mkdir /work && cd /src && tar --exclude=./web/node_modules --exclude=./web/dist \
        --exclude=./.git -cf - . | tar -C /work -xf - && cd /work && $1"
