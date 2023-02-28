import { describe, expect, it } from "vitest";
import { Shell } from "../../src/core/shell";
import { nodesFromEntries } from "../../src/core/uploads";
import { nodeLoader } from "./loader";

/** Commands typed in the terminal, on the real WebAssembly build. */
describe("free mode", () => {
  it("checks a typed command against its recorded case", async () => {
    const shell = new Shell(nodeLoader, "UTC");
    const outcome = await shell.execute("cd ../times");
    expect(outcome.lines).toEqual([]);
    const listed = await shell.execute("ls -lt tie_c tie_a tie_b");
    expect(listed.run?.reference?.lsCase.name).toBe("times_ties_operands");
    expect(listed.run?.reference?.comparison.identical).toBe(true);
    expect(listed.lines.map((line) => line.text.slice(-5))).toEqual(["tie_a", "tie_b", "tie_c"]);
  });

  it("refuses details in a folder the user cannot search, like Linux", async () => {
    const shell = new Shell(nodeLoader, "UTC");
    await shell.execute("cd /samples/perms");
    const outcome = await shell.execute("ls -l no_search locked");
    expect(outcome.lines).toContainEqual({ kind: "stderr", text: "my_ls: cannot access 'no_search/inside.txt': Permission denied" });
    expect(outcome.lines).toContainEqual({ kind: "stderr", text: "my_ls: cannot open directory 'locked': Permission denied" });
    expect(outcome.lines).toContainEqual({ kind: "stdout", text: "-????????? ? ? ? ?            ? inside.txt" });
    expect(outcome.exitCode).toBe(84);
  });

  it("lists a folder of the visitor's with their clock and time zone", async () => {
    const shell = new Shell(nodeLoader, "America/New_York");
    const day = Date.UTC(2020, 0, 2, 3, 4, 5);
    const nodes = nodesFromEntries(
      [
        { path: "photos/b.jpg", kind: "file", size: 2048, lastModified: day },
        { path: "photos/a b.png", kind: "file", size: 1, lastModified: day },
        { path: "photos/albums", kind: "directory", size: 0, lastModified: 0 },
      ],
      day,
    );
    shell.openFolder("photos", nodes, day);
    const outcome = await shell.execute("ls -la");
    expect(outcome.lines.map((line) => line.text)).toEqual([
      "total 20",
      "drwxr-xr-x 3 you you 4096 Jan  1  2020 .",
      "drwxr-xr-x 3 you you 4096 Jan  1  2020 ..",
      "-rw-r--r-- 1 you you    1 Jan  1  2020 a b.png",
      "drwxr-xr-x 2 you you 4096 Jan  1  2020 albums",
      "-rw-r--r-- 1 you you 2048 Jan  1  2020 b.jpg",
    ]);
    expect(outcome.run?.region).toBe("yours");
  });
});
