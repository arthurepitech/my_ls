import { describe, expect, it } from "vitest";
import { compareRun, diffLines, normalizeMessages } from "../../src/core/compare";
import { caseRequest, REFERENCE } from "../../src/core/reference";
import type { RunResult } from "../../src/core/runner";
import { tokenize } from "../../src/core/tokenize";
import { accountFiles, canSearch, makedev, S_IFDIR, S_IFREG, type TreeNode } from "../../src/core/tree";
import { cleanPath, nodesFromEntries } from "../../src/core/uploads";
import { paneLines } from "../../src/ui/compare-view";
import { caseGroups } from "../../src/samples";

const result = (stdout: string, stderr: string, exitCode: number): RunResult => ({
  stdout,
  stderr,
  chunks: [],
  exitCode,
  durationMs: 1,
});

describe("compareRun", () => {
  it("allows only the program name and the error status to differ", () => {
    const expected = { stdout: "a\n", stderr: "ls: cannot access 'x': No such file or directory\n", code: 2 };
    const same = compareRun(result("a\n", "my_ls: cannot access 'x': No such file or directory\n", 84), expected, false);
    expect(same).toEqual({ identical: true, stdout: true, stderr: true, status: true });
    expect(compareRun(result("a\n", expected.stderr, 1), expected, false).status).toBe(false);
    expect(compareRun(result("b\n", expected.stderr, 84), expected, false).stdout).toBe(false);
  });

  it("reads messages inside the output on a terminal", () => {
    const expected = { stdout: "ls: cannot access 'x': No such file or directory\nsrc\n", stderr: "", code: 2 };
    expect(compareRun(result("my_ls: cannot access 'x': No such file or directory\nsrc\n", "", 84), expected, true).identical).toBe(true);
  });

  it("renames only a program name at the start of a line", () => {
    expect(normalizeMessages("my_ls: a\nTry 'my_ls --help' for more information.\nfile my_ls: b\n")).toBe(
      "ls: a\nTry 'ls --help' for more information.\nfile my_ls: b\n",
    );
  });
});

describe("diffLines", () => {
  it("keeps common lines and marks the others", () => {
    expect(diffLines("a\nb\nc\n", "a\nx\nc\n")).toEqual([
      { kind: "same", text: "a" },
      { kind: "actual", text: "x" },
      { kind: "expected", text: "b" },
      { kind: "same", text: "c" },
    ]);
    expect(diffLines("", "")).toEqual([]);
    expect(diffLines("a\n", "")).toEqual([{ kind: "expected", text: "a" }]);
  });

  it("lines up both panes of a comparison", () => {
    const { gnu, mine } = paneLines(
      { stdout: "a\nb\n", stderr: "ls: x\n" },
      { stdout: "a\nc\n", stderr: "my_ls: x\n" },
      false,
    );
    expect(gnu.map((line) => [line.text, line.differs, line.error])).toEqual([
      ["a", false, false],
      ["b", true, false],
      ["ls: x", false, true],
    ]);
    expect(mine.map((line) => [line.text, line.differs])).toEqual([
      ["a", false],
      ["c", true],
      ["my_ls: x", false],
    ]);
  });
});

describe("trees", () => {
  const node = (path: string, mode: number, uid: number, gid: number, user = "u", group = "g"): TreeNode => ({
    path, mode, nlink: 1, uid, gid, user, group, size: 0, blocks: 0, mtimeMs: 0, major: 0, minor: 0,
  });

  it("encodes device numbers like musl", () => {
    const rdev = makedev(511, 70000);
    expect(((rdev >>> 8) & 0xfff) | 0).toBe(511);
    expect(((rdev >>> 12) & 0xffffff00) | (rdev & 0xff)).toBe(70000);
    expect(makedev(1, 3)).toBe(259);
  });

  it("checks the bits of the owner, then of the group, then of the others", () => {
    const account = { uid: 1002, gid: 1002 };
    expect(canSearch(node("d", S_IFDIR | 0o700, 1002, 1), account)).toBe(true);
    expect(canSearch(node("d", S_IFDIR | 0o077, 1002, 1002), account)).toBe(false);
    expect(canSearch(node("d", S_IFDIR | 0o710, 1, 1002), account)).toBe(true);
    expect(canSearch(node("d", S_IFDIR | 0o776, 1, 1), account)).toBe(false);
  });

  it("writes /etc/passwd and /etc/group for the ids that have a name", () => {
    const files = accountFiles([node("a", S_IFREG, 1002, 1002, "bob", "ops"), node("b", S_IFREG, 4242, 4343, "", "")]);
    expect(files.passwd).toBe("bob:x:1002:1002::/:/bin/sh\n");
    expect(files.group).toBe("ops:x:1002:\n");
  });

  it("keeps the trees and owners GNU ls saw", () => {
    expect(REFERENCE.cases).toHaveLength(160);
    const unknown = REFERENCE.nodes.find((entry) => entry.path === "perms/unknown_owner");
    expect(unknown).toMatchObject({ uid: 4242, user: "", group: "" });
    expect(REFERENCE.nodes.find((entry) => entry.path === "names/new\nline")).toBeDefined();
  });
});

describe("caseRequest", () => {
  it("runs a case in its folder, with its variables, the frozen clock and UTC by default", () => {
    const lsCase = REFERENCE.cases.find((candidate) => candidate.name === "times_paris");
    const tty = REFERENCE.cases.find((candidate) => candidate.name === "tty_long");
    const bonus = REFERENCE.cases.find((candidate) => candidate.name === "basics_columns_tab_4");
    expect(lsCase && caseRequest(lsCase)).toMatchObject({ program: "my_ls", args: ["-l"], cwd: "/samples/times", env: { TZ: "Europe/Paris" }, tty: false });
    expect(tty && caseRequest(tty)).toMatchObject({ args: ["-l"], env: { TZ: "UTC" }, tty: true, frozenNow: 1781524800000 });
    expect(bonus && caseRequest(bonus)).toMatchObject({ program: "bonus", args: ["-C", "-T", "4", "-w", "60"], env: { TZ: "UTC" } });
  });

  it("parses every case like a shell would", () => {
    for (const lsCase of REFERENCE.cases) expect(tokenize(lsCase.args).ok).toBe(true);
  });
});

describe("uploads", () => {
  it("refuses paths that would leave the folder", () => {
    expect(cleanPath("folder/../../etc")).toBeNull();
    expect(cleanPath("//folder/./a")).toBe("folder/a");
    expect(cleanPath("")).toBeNull();
  });

  it("builds folders with Linux link counts and dates", () => {
    const nodes = nodesFromEntries(
      [
        { path: "top/a.txt", kind: "file", size: 5000, lastModified: 2000 },
        { path: "top/sub/b.txt", kind: "file", size: 1, lastModified: 3000 },
        { path: "top/empty", kind: "directory", size: 0, lastModified: 0 },
      ],
      9000,
    );
    const byPath = new Map(nodes.map((entry) => [entry.path, entry]));
    expect(byPath.get("top")).toMatchObject({ nlink: 4, mtimeMs: 9000, size: 4096 });
    expect(byPath.get("top/sub")).toMatchObject({ nlink: 2, mtimeMs: 3000 });
    expect(byPath.get("top/empty")).toMatchObject({ nlink: 2, mtimeMs: 9000 });
    expect(byPath.get("top/a.txt")).toMatchObject({ mode: S_IFREG | 0o644, blocks: 16, user: "you" });
  });
});

describe("caseGroups", () => {
  it("puts every case bonus/my_ls runs under Bonus, and keeps its topic", () => {
    const bonus = REFERENCE.cases.filter((lsCase) => caseGroups(lsCase).includes("bonus"));
    expect(bonus).toHaveLength(43);
    expect(bonus.every((lsCase) => lsCase.bonus)).toBe(true);
    expect(REFERENCE.cases.filter((lsCase) => lsCase.bonus)).toHaveLength(43);
    expect(caseGroups({ name: "basics_columns", bonus: true })).toEqual(["basics", "bonus"]);
    expect(caseGroups({ name: "bonus_no_owner", bonus: true })).toEqual(["bonus"]);
    expect(caseGroups({ name: "basics_plain", bonus: false })).toEqual(["basics"]);
  });
});
