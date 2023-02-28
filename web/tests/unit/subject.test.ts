import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseNames, parseRecording, shortSha, subjectCheck, summary } from "../../src/subject/recording";

const COMMIT = "0123456789abcdef0123456789abcdef01234567";

/** A recording as ci/check-functions.sh writes it, with optional changes. */
function recording(changes: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    commit: COMMIT,
    image: "debian:bookworm@sha256:1d04200c2ece1d4d75a2a6f8e11ebce7d86a2ae28b34bb2c9cbb3ee9f4953e75",
    runner: "Linux x86_64, Debian GNU/Linux 12 (bookworm)",
    compiler: "cc (Debian 12.2.0-14+deb12u1) 12.2.0",
    allowed: ["opendir", "write"],
    makefile: { fclean: true, all: true, clean: true, re: true, "bonus/ re": true },
    binaries: [
      {
        binary: "my_ls",
        libraries: ["libc.so.6"],
        functions: [
          { name: "write", library: "libc.so.6", authorized: true },
          { name: "opendir", library: "libc.so.6", authorized: true },
        ],
        startup: ["__libc_start_main", "__gmon_start__"],
      },
      {
        binary: "bonus/my_ls",
        libraries: ["libc.so.6"],
        functions: [{ name: "opendir", library: "libc.so.6", authorized: true }],
        startup: ["__libc_start_main", "__cxa_finalize"],
      },
    ],
    passed: true,
    ...changes,
  };
}

describe("subjectCheck", () => {
  it("verifies only a passing recording of the commit the site is built from", () => {
    expect(subjectCheck(recording(), COMMIT).state).toBe("verified");
  });

  it("says so when the recording comes from another commit", () => {
    const check = subjectCheck(recording(), "fedcba9876543210fedcba9876543210fedcba98");
    expect(check).toMatchObject({ state: "other-commit", buildCommit: "fedcba9876543210fedcba9876543210fedcba98" });
  });

  it("cannot verify a site built outside CI, which does not know its commit", () => {
    expect(subjectCheck(recording(), undefined).state).toBe("unknown-build");
    expect(subjectCheck(recording(), "").state).toBe("unknown-build");
  });

  it("reports a failure the passed flag would hide", () => {
    const refused = recording({
      binaries: [{ binary: "my_ls", libraries: [], functions: [{ name: "printf", library: "libc.so.6", authorized: false }], startup: [] }],
    });
    expect(subjectCheck(refused, COMMIT).state).toBe("failed");
    expect(subjectCheck(recording({ passed: false }), COMMIT).state).toBe("failed");
    expect(subjectCheck(recording({ makefile: { re: false, all: true } }), COMMIT).state).toBe("failed");
  });

  it("treats a missing or malformed recording as no recording", () => {
    for (const raw of [undefined, null, "{}", [], {}, recording({ commit: 42 }), recording({ image: undefined }), recording({ binaries: [] }), recording({ passed: "yes" })])
      expect(subjectCheck(raw, COMMIT).state).toBe("missing");
    const noVerdict = recording({ binaries: [{ binary: "my_ls", libraries: [], functions: [{ name: "write" }], startup: [] }] });
    expect(subjectCheck(noVerdict, COMMIT).state).toBe("missing");
  });
});

describe("parseRecording", () => {
  it("merges the two binaries: each function once, with the binaries that import it", () => {
    const parsed = parseRecording(recording());
    expect(parsed?.functions).toEqual([
      { name: "opendir", authorized: true, binaries: ["my_ls", "bonus/my_ls"] },
      { name: "write", authorized: true, binaries: ["my_ls"] },
    ]);
    expect(parsed?.startup).toEqual(["__cxa_finalize", "__gmon_start__", "__libc_start_main"]);
    expect(parsed?.binaries).toEqual(["my_ls", "bonus/my_ls"]);
    expect(parsed?.image).toContain("debian:bookworm@sha256:");
    expect(parsed?.makefile).toContainEqual({ rule: "bonus/ re", works: true });
  });

  it("marks a function refused when one binary is refused it", () => {
    const parsed = parseRecording(
      recording({
        binaries: [
          { binary: "my_ls", libraries: [], functions: [{ name: "qsort", library: "", authorized: true }], startup: [] },
          { binary: "bonus/my_ls", libraries: [], functions: [{ name: "qsort", library: "", authorized: false }], startup: [] },
        ],
      }),
    );
    expect(parsed?.functions).toEqual([{ name: "qsort", authorized: false, binaries: ["my_ls", "bonus/my_ls"] }]);
  });
});

describe("summary", () => {
  it("counts the imported functions and says whether all are authorized", () => {
    const parsed = parseRecording(recording());
    expect(parsed && summary(parsed)).toBe("2 functions imported, all authorized by the subject");
    const one = parseRecording(recording({ binaries: [{ binary: "my_ls", libraries: [], functions: [{ name: "exit", library: "", authorized: true }], startup: [] }] }));
    expect(one && summary(one)).toBe("1 function imported, all authorized by the subject");
    const refused = parseRecording(recording({ binaries: [{ binary: "my_ls", libraries: [], functions: [{ name: "memcpy", library: "", authorized: false }], startup: [] }] }));
    expect(refused && summary(refused)).toBe("1 function imported, 1 not authorized by the subject");
  });

  it("shortens a commit like git does", () => {
    expect(shortSha(COMMIT)).toBe("0123456");
  });
});

describe("parseNames", () => {
  it("skips comments and blank lines", () => {
    expect(parseNames("# rule\nopendir\n\n  write  \n# end\n")).toEqual(["opendir", "write"]);
  });

  it("reads the list the CI check uses: the subject's, and errno", () => {
    const text = readFileSync(new URL("../../../subject/allowed-functions.txt", import.meta.url), "utf8");
    expect(parseNames(text)).toEqual([
      "opendir", "readdir", "closedir", "stat", "lstat", "write", "getpwuid", "getgrgid", "time", "ctime", "readlink",
      "va_start", "va_arg", "va_end", "malloc", "free", "perror", "strerror", "exit", "__errno_location",
    ]);
  });
});
