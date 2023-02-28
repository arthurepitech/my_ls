# The reference environment of the tests: GNU ls from coreutils 9.1 (Debian bookworm,
# pinned by digest), the users and groups that own the sample trees, and the tools that
# build and check my_ls. See tests/README.md.
FROM debian:bookworm@sha256:1d04200c2ece1d4d75a2a6f8e11ebce7d86a2ae28b34bb2c9cbb3ee9f4953e75

RUN apt-get update -qq \
    && apt-get install -y -qq --no-install-recommends \
        gcc libc6-dev make faketime valgrind libcriterion-dev \
    && rm -rf /var/lib/apt/lists/*

# The cases run as bob: an unprivileged user, so that permissions apply.
RUN groupadd -g 1001 devs \
    && groupadd -g 1002 ops \
    && groupadd -g 1003 quality_assurance_team \
    && useradd -M -N -u 1001 -g devs alice \
    && useradd -M -N -u 1002 -g ops bob \
    && useradd -M -N -u 1003 -g quality_assurance_team maximilian_von_bergstrom

ENV LC_ALL=C TZ=UTC
