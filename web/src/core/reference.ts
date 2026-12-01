import data from "../data/reference.json";
import { tokenize } from "./tokenize";
import type { RunRequest } from "./runner";
import { accountFiles, mountTree, type Account, type TreeFs, type TreeNode } from "./tree";

export interface ExpectedOutput {
  stdout: string;
  stderr: string;
  code: number;
}

/** One case of tests/cases.txt, with what GNU ls 9.1 printed for it. */
export interface LsCase {
  name: string;
  tree: string;
  /** Run by bonus/my_ls, for the options beyond the subject. */
  bonus: boolean;
  /** Run on a terminal, where my_ls still prints what GNU ls prints when piped. */
  tty: boolean;
  env: Record<string, string>;
  args: string;
  expected: ExpectedOutput;
}

interface Reference {
  frozenClock: number;
  runAs: Account & { user: string };
  nodes: TreeNode[];
  cases: LsCase[];
}

/** Built from tests/ by scripts/build-reference.mjs. */
export const REFERENCE = data as Reference;
export const SAMPLES_ROOT = "/samples";

/** The trees GNU ls ran on, rebuilt with the same metadata, and their owners' names. */
export function prepareSamples(fs: TreeFs): void {
  const accounts = accountFiles(REFERENCE.nodes);
  mountTree(fs, SAMPLES_ROOT, REFERENCE.nodes, REFERENCE.runAs);
  fs.mkdirTree("/etc");
  fs.writeFile("/etc/passwd", accounts.passwd);
  fs.writeFile("/etc/group", accounts.group);
}

/** The run of a case: same tree, arguments, environment and clock as for GNU ls. */
export function caseRequest(lsCase: LsCase): RunRequest {
  const parsed = tokenize(lsCase.args);
  if (!parsed.ok) throw new Error(`case ${lsCase.name}: ${parsed.error}`);
  return {
    program: lsCase.bonus ? "bonus" : "my_ls",
    args: parsed.args,
    cwd: `${SAMPLES_ROOT}/${lsCase.tree}`,
    env: { TZ: "UTC", ...lsCase.env },
    tty: lsCase.tty,
    frozenNow: REFERENCE.frozenClock,
    prepare: prepareSamples,
  };
}
