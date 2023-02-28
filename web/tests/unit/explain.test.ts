import { describe, expect, it } from "vitest";
import { describeDate, describePermissions, describeType, explainError, optionsIn } from "../../src/explain/knowledge";
import { parseLongLine } from "../../src/explain/long-line";
import { colorize } from "../../src/ui/colorize";

describe("parseLongLine", () => {
  it("splits files, devices, links and unreadable entries", () => {
    expect(parseLongLine("-rw-r--r-- 1 bob ops  1200 Jun 13 12:00 README.md")).toMatchObject({
      mode: "-rw-r--r--", links: "1", owner: "bob", group: "ops", size: "1200", date: "Jun 13 12:00", name: "README.md", target: null,
    });
    expect(parseLongLine("crw------- 1 root root 511, 70000 Jun 15 05:00 wide_device")).toMatchObject({ size: "511, 70000" });
    expect(parseLongLine("lrwxrwxrwx 1 bob ops 11 Jun 15 05:00 broken -> missing.txt")).toMatchObject({ name: "broken", target: "missing.txt" });
    expect(parseLongLine("-rw-r--r-- 1 bob ops 8 Jul 20  1969 two words -> not a link")).toMatchObject({ name: "two words -> not a link" });
    expect(parseLongLine("-????????? ? ?   ?               ?            ? inside.txt")).toMatchObject({ date: "?", name: "inside.txt" });
    expect(parseLongLine("total 64")).toBeNull();
  });
});

describe("knowledge", () => {
  it("explains modes in plain words", () => {
    expect(describeType("drwxr-xr-x")).toContain("folder");
    expect(describePermissions("-rwsr-xr--")).toEqual([
      "the owner: read, write, run it",
      "the group: read, run it",
      "everyone else: read",
      "setuid (s): the program runs with the rights of its owner",
    ]);
    expect(describePermissions("d-wx------")[0]).toBe("the owner: add and remove names, go through it");
    expect(describeDate("Dec 14  2022")).toContain("year");
    expect(describeDate("Jun 15 11:00")).toContain("time");
  });

  it("lists the options of a command line once each", () => {
    expect(optionsIn(["-lR", "--all", "src", "-l", "--rev", "--", "-a"])).toEqual(["l", "R", "a", "r"]);
    expect(optionsIn(["-z", "--colour"])).toEqual([]);
  });

  it("explains the messages of ls", () => {
    expect(explainError("my_ls: cannot open directory 'locked': Permission denied")?.title).toBe("Permission denied");
    expect(explainError("ls: invalid option -- 'z'")?.title).toBe("A wrong option");
    expect(explainError("Try 'ls --help' for more information.")).toBeNull();
  });
});

describe("colorize", () => {
  it("colours the columns of -l and the kinds of names", () => {
    const segments = colorize({ kind: "stdout", text: "drwxr-xr-x 3 bob ops 100 Jun 14 06:00 src" });
    expect(segments.map((segment) => segment.text).join("")).toBe("drwxr-xr-x 3 bob ops 100 Jun 14 06:00 src");
    expect(segments.find((segment) => segment.text === "src")?.className).toBe("t-name t-name--dir");
    expect(segments.find((segment) => segment.text === "drwxr-xr-x")?.className).toBe("t-mode");
  });

  it("marks headers, totals and errors", () => {
    expect(colorize({ kind: "stdout", text: "./src:" })[0]?.className).toBe("t-heading");
    expect(colorize({ kind: "stdout", text: "total 64" })[0]?.className).toBe("t-dim");
    expect(colorize({ kind: "stderr", text: "my_ls: x" })[0]?.className).toBe("t-error");
    expect(colorize({ kind: "stdout", text: "file with spaces.txt" })).toEqual([{ text: "file with spaces.txt" }]);
  });
});
