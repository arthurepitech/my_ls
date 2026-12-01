import type { ExpectedOutput } from "./reference";
import type { RunResult } from "./runner";

/** The allowed differences in messages: the program name, my_ls instead of ls. */
export function normalizeMessages(text: string): string {
  return text.replace(/^my_ls: /gm, "ls: ").replace(/^Try 'my_ls --help'/gm, "Try 'ls --help'");
}

export interface Comparison {
  identical: boolean;
  stdout: boolean;
  stderr: boolean;
  /** Success on both sides, or failure on both (84 for my_ls, 1 or 2 for GNU ls). */
  status: boolean;
}

/** On a terminal both streams arrive merged in GNU's recorded stdout, messages included. */
export function compareRun(result: RunResult, expected: ExpectedOutput, tty: boolean): Comparison {
  const stdout = tty ? normalizeMessages(result.stdout) : result.stdout;
  const sameStdout = stdout === expected.stdout;
  const sameStderr = normalizeMessages(result.stderr) === expected.stderr;
  const status = expected.code === 0 ? result.exitCode === 0 : result.exitCode === 84;
  return { identical: sameStdout && sameStderr && status, stdout: sameStdout, stderr: sameStderr, status };
}

export interface DiffLine {
  kind: "same" | "expected" | "actual";
  text: string;
}

function lines(text: string): string[] {
  if (text === "") return [];
  return (text.endsWith("\n") ? text.slice(0, -1) : text).split("\n");
}

/** A line diff (longest common subsequence): lines only GNU printed, or only my_ls. */
export function diffLines(expected: string, actual: string): DiffLine[] {
  const a = lines(expected);
  const b = lines(actual);
  const table = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      (table[i] as Uint32Array)[j] =
        a[i] === b[j]
          ? ((table[i + 1] as Uint32Array)[j + 1] as number) + 1
          : Math.max((table[i + 1] as Uint32Array)[j] as number, (table[i] as Uint32Array)[j + 1] as number);
  const diff: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      diff.push({ kind: "same", text: a[i++] as string });
      j++;
    } else if (j < b.length && (i === a.length || ((table[i] as Uint32Array)[j + 1] as number) >= ((table[i + 1] as Uint32Array)[j] as number))) {
      diff.push({ kind: "actual", text: b[j++] as string });
    } else {
      diff.push({ kind: "expected", text: a[i++] as string });
    }
  }
  return diff;
}
