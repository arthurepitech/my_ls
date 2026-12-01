import { describe, expect, it } from "vitest";
import { REFERENCE } from "../../src/core/reference";
import type { ProgramLoader } from "../../src/core/runner";
import { findCase, Shell } from "../../src/core/shell";

interface Call {
  program: string;
  args: string[];
  env: Record<string, string>;
  frozenNow: unknown;
}

/** A fake program that records how it was called and prints one line. */
function fakeLoader(calls: Call[]): ProgramLoader {
  return async (program) => ({
    wasmBinary: new Uint8Array(),
    factory: async (options) => {
      const env: Record<string, string> = {};
      const module = {
        ENV: env,
        TTY: { default_tty_ops: {} as never, default_tty1_ops: {} as never },
        FS: {
          ignorePermissions: false,
          mkdirTree: () => undefined,
          mkdir: () => undefined,
          symlink: () => undefined,
          writeFile: () => undefined,
          lookupPath: () => ({ node: { id: 1, mode: 0, node_ops: {} } }),
          ErrnoError: Error,
          chdir: () => undefined,
          stat: () => ({ mode: 0 }),
        },
        callMain: (args: string[]) => {
          calls.push({ program, args, env: { ...env }, frozenNow: options.frozenNow });
          for (const byte of new TextEncoder().encode("README.md\n")) options.stdout?.(byte);
          return 0;
        },
      };
      for (const hook of options.preRun) hook(module as never);
      return module as never;
    },
  });
}

describe("Shell", () => {
  it("runs my_ls in the samples with UTC, the frozen clock and the variables given", async () => {
    const calls: Call[] = [];
    const shell = new Shell(fakeLoader(calls), "Europe/Paris");
    const outcome = await shell.execute("TZ=Asia/Tokyo ls -l");
    await shell.execute("./bonus/my_ls -C");
    expect(calls).toEqual([
      { program: "my_ls", args: ["-l"], env: { TZ: "Asia/Tokyo" }, frozenNow: REFERENCE.frozenClock },
      { program: "bonus", args: ["-C"], env: { TZ: "UTC" }, frozenNow: REFERENCE.frozenClock },
    ]);
    expect(outcome.lines).toEqual([{ kind: "stdout", text: "README.md" }]);
    expect(outcome.run?.region).toBe("samples");
  });

  it("finds the recorded case of a command, and only for its program", () => {
    expect(findCase("my_ls", "/samples/basics", ["-la"], {})?.name).toBe("basics_long_all");
    expect(findCase("bonus", "/samples/basics", ["-C", "-w", "40"], {})?.name).toBe("basics_columns_width_40");
    expect(findCase("bonus", "/samples/basics", ["-C"], {})?.name).toBe("basics_columns");
    expect(findCase("my_ls", "/samples/basics", ["-C"], {})).toBeNull();
    expect(findCase("bonus", "/samples/basics", ["-la"], {})).toBeNull();
    expect(findCase("my_ls", "/samples/basics", ["-al"], {})).toBeNull();
    expect(findCase("my_ls", "/samples/times", ["-l"], { TZ: "Europe/Paris" })?.name).toBe("times_paris");
    expect(findCase("my_ls", "/yours/x", [], {})).toBeNull();
  });

  it("moves between folders like cd, with Linux permissions", async () => {
    const shell = new Shell(fakeLoader([]), "UTC");
    expect((await shell.execute("cd ../perms")).lines).toEqual([]);
    expect((await shell.execute("pwd")).lines[0]?.text).toBe("/samples/perms");
    expect((await shell.execute("cd locked")).lines[0]?.text).toBe("cd: locked: Permission denied");
    expect((await shell.execute("cd no_search")).lines[0]?.text).toBe("cd: no_search: Permission denied");
    expect((await shell.execute("cd plain")).lines[0]?.text).toBe("cd: plain: Not a directory");
    expect((await shell.execute("cd nowhere")).lines[0]?.text).toBe("cd: nowhere: No such file or directory");
    await shell.execute("cd");
    expect(shell.cwd).toBe("/samples");
    expect(shell.names()).toContain("basics");
  });

  it("uses the real clock and the visitor's zone in their folder", async () => {
    const calls: Call[] = [];
    const shell = new Shell(fakeLoader(calls), "Europe/Paris");
    shell.openFolder("photos", [{ path: "photos", mode: 0o40755, nlink: 2, uid: 1000, gid: 1000, user: "you", group: "you", size: 4096, blocks: 8, mtimeMs: 0, major: 0, minor: 0 }], 0);
    const outcome = await shell.execute("ls -l");
    expect(shell.cwd).toBe("/yours/photos");
    expect(calls[0]).toEqual({ program: "my_ls", args: ["-l"], env: { TZ: "Europe/Paris" }, frozenNow: undefined });
    expect(outcome.run?.reference).toBeNull();
  });

  it("answers the other commands and reports unknown ones", async () => {
    const shell = new Shell(fakeLoader([]), "UTC");
    expect((await shell.execute("help")).lines.length).toBeGreaterThan(5);
    expect((await shell.execute("clear")).clear).toBe(true);
    expect((await shell.execute("rm -rf /")).lines[0]?.text).toBe("rm: command not found (type help)");
    expect((await shell.execute("ls 'open")).lines[0]?.text).toBe("syntax error: missing closing '");
  });
});
