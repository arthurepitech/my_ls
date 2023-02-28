import { compareRun, type Comparison } from "./compare";
import { prepareSamples, REFERENCE, SAMPLES_ROOT, type LsCase } from "./reference";
import { runMyLs, type ProgramLoader, type ProgramName, type RunResult } from "./runner";
import { tokenize } from "./tokenize";
import { accountFiles, canSearch, isDirectory, mountTree, S_IFDIR, type TreeFs, type TreeNode } from "./tree";
import { VISITOR } from "./uploads";

type LineKind = "stdout" | "stderr" | "info" | "error" | "muted";

export interface OutputLine {
  kind: LineKind;
  text: string;
}

interface ReferenceMatch {
  lsCase: LsCase;
  comparison: Comparison;
}

/** A run of my_ls: on the samples (frozen clock, reference outputs) or on the visitor's folder. */
export interface LsRun {
  program: ProgramName;
  args: string[];
  result: RunResult;
  region: "samples" | "yours";
  reference: ReferenceMatch | null;
}

export interface CommandOutcome {
  lines: OutputLine[];
  clear?: boolean;
  exitCode?: number;
  durationMs?: number;
  run?: LsRun;
}

export const COMMANDS = ["ls", "my_ls", "bonus/my_ls", "cd", "pwd", "help", "clear", "about"];

/** The names that run each program: ls is my_ls, as on the Epitech machines. */
const PROGRAMS: Record<string, ProgramName> = {
  ls: "my_ls",
  my_ls: "my_ls",
  "./my_ls": "my_ls",
  "bonus/my_ls": "bonus",
  "./bonus/my_ls": "bonus",
};
const YOURS_ROOT = "/yours";

const HELP = [
  "ls [-alRdrt] [FILE]...      my_ls: the options of the subject (also my_ls, ./my_ls)",
  "bonus/my_ls [OPTION]...     the bonus: -A -C -m -h -g -1, -w COLS, -T COLS as well",
  "cd FOLDER                   go into a folder; cd .. goes back up",
  "pwd                         print the current folder",
  "TZ=Europe/Paris ls -l       set a variable for one run",
  "clear                       clear the screen (Ctrl+L)",
  "about                       about this project",
  "",
  "Long options: --all, --directory, --recursive, --reverse, --help.",
  "One entry per line, as GNU ls prints when piped: columns are a bonus.",
  "Tab completes names, Up and Down browse the history.",
];

const ABOUT = [
  "my_ls: Epitech project, first year (2023), written alone.",
  "It prints what GNU ls 9.1 prints, with only the functions the",
  "subject allows, checked on 160 recorded cases and 3,000 random command lines,",
  "under AddressSanitizer and valgrind. The C code runs here compiled to WebAssembly.",
];

function lines(kind: LineKind, text: string): OutputLine[] {
  if (text === "") return [];
  const parts = text.endsWith("\n") ? text.slice(0, -1).split("\n") : text.split("\n");
  return parts.map((part) => ({ kind, text: part }));
}

/** Leading NAME=value words, like a shell, then the command and its arguments. */
function splitEnvironment(words: string[]): { env: Record<string, string>; rest: string[] } {
  const env: Record<string, string> = {};
  let index = 0;
  for (; index < words.length; index++) {
    const match = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/s.exec(words[index] as string);
    if (match === null) break;
    env[match[1] as string] = match[2] as string;
  }
  return { env, rest: words.slice(index) };
}

function sameEnvironment(caseEnv: Record<string, string>, env: Record<string, string>): boolean {
  const wanted = Object.entries({ TZ: "UTC", ...caseEnv }).sort();
  const given = Object.entries({ TZ: "UTC", ...env }).sort();
  return JSON.stringify(wanted) === JSON.stringify(given);
}

/** The recorded case this command reproduces, if any: same program, folder, arguments and variables. */
export function findCase(program: ProgramName, cwd: string, args: readonly string[], env: Record<string, string>): LsCase | null {
  if (!cwd.startsWith(`${SAMPLES_ROOT}/`)) return null;
  const tree = cwd.slice(SAMPLES_ROOT.length + 1);
  for (const lsCase of REFERENCE.cases) {
    if (lsCase.tty || lsCase.bonus !== (program === "bonus") || lsCase.tree !== tree || !sameEnvironment(lsCase.env, env)) continue;
    const parsed = tokenize(lsCase.args);
    if (parsed.ok && parsed.args.length === args.length && parsed.args.every((arg, i) => arg === args[i])) return lsCase;
  }
  return null;
}

function normalize(path: string): string {
  const parts: string[] = [];
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return `/${parts.join("/")}`;
}

export class Shell {
  private cwdPath = `${SAMPLES_ROOT}/basics`;
  private yours: TreeNode[] = [];

  constructor(
    private readonly load: ProgramLoader,
    private readonly timeZone: string,
  ) {}

  get cwd(): string {
    return this.cwdPath;
  }

  /** Opens the visitor's folder (already rebuilt as nodes, under NAME) and goes into it. */
  openFolder(name: string, nodes: TreeNode[], openedAt: number): void {
    const root: TreeNode = {
      path: "",
      mode: S_IFDIR | 0o755,
      nlink: 2 + nodes.filter((node) => !node.path.includes("/") && isDirectory(node.mode)).length,
      uid: VISITOR.uid,
      gid: VISITOR.gid,
      user: VISITOR.user,
      group: VISITOR.user,
      size: 4096,
      blocks: 8,
      mtimeMs: openedAt,
      major: 0,
      minor: 0,
    };
    this.yours = [root, ...nodes];
    this.cwdPath = `${YOURS_ROOT}/${name}`;
  }

  /** Goes into PATH without a command (the guided steps start from a known folder). */
  goTo(path: string): void {
    this.cwdPath = path;
  }

  /** Names in the current folder, for completion. */
  names(): string[] {
    return this.nodesIn(this.cwdPath).map((node) => node.path.slice(node.path.lastIndexOf("/") + 1));
  }

  async execute(line: string): Promise<CommandOutcome> {
    const parsed = tokenize(line);
    if (!parsed.ok) return { lines: [{ kind: "error", text: `syntax error: ${parsed.error}` }], exitCode: 2 };
    const { env, rest } = splitEnvironment(parsed.args);
    const [command, ...args] = rest;
    if (command === undefined) return { lines: [] };
    const program = PROGRAMS[command];
    if (program !== undefined) return this.list(program, args, env);
    switch (command) {
      case "cd":
        return this.changeDirectory(args[0] ?? SAMPLES_ROOT);
      case "pwd":
        return { lines: [{ kind: "stdout", text: this.cwdPath }] };
      case "help":
        return { lines: HELP.map((text) => ({ kind: "info", text })) };
      case "about":
        return { lines: ABOUT.map((text) => ({ kind: "info", text })) };
      case "clear":
        return { lines: [], clear: true };
      default:
        return { lines: [{ kind: "error", text: `${command}: command not found (type help)` }], exitCode: 127 };
    }
  }

  private region(path: string): { root: string; nodes: readonly TreeNode[]; account: { uid: number; gid: number } } {
    if (path === YOURS_ROOT || path.startsWith(`${YOURS_ROOT}/`)) return { root: YOURS_ROOT, nodes: this.yours, account: VISITOR };
    return { root: SAMPLES_ROOT, nodes: REFERENCE.nodes, account: REFERENCE.runAs };
  }

  private find(path: string): TreeNode | undefined {
    const region = this.region(path);
    if (path !== region.root && !path.startsWith(`${region.root}/`)) return undefined;
    const relative = path === region.root ? "" : path.slice(region.root.length + 1);
    return region.nodes.find((node) => node.path === relative);
  }

  private nodesIn(directory: string): TreeNode[] {
    const region = this.region(directory);
    const relative = directory === region.root ? "" : directory.slice(region.root.length + 1);
    const prefix = relative === "" ? "" : `${relative}/`;
    return region.nodes.filter(
      (node) => node.path !== relative && node.path.startsWith(prefix) && !node.path.slice(prefix.length).includes("/"),
    );
  }

  private changeDirectory(target: string): CommandOutcome {
    const path = normalize(target.startsWith("/") ? target : `${this.cwdPath}/${target}`);
    const node = this.find(path);
    const error = (reason: string): CommandOutcome => ({ lines: [{ kind: "error", text: `cd: ${target}: ${reason}` }], exitCode: 1 });
    if (node === undefined) return error("No such file or directory");
    if (!isDirectory(node.mode)) return error("Not a directory");
    if (!canSearch(node, this.region(path).account)) return error("Permission denied");
    this.cwdPath = path;
    return { lines: [] };
  }

  private prepare(fs: TreeFs): void {
    prepareSamples(fs);
    if (this.yours.length === 0) return;
    mountTree(fs, YOURS_ROOT, this.yours, VISITOR);
    const accounts = accountFiles([...REFERENCE.nodes, ...this.yours]);
    fs.writeFile("/etc/passwd", accounts.passwd);
    fs.writeFile("/etc/group", accounts.group);
  }

  private async list(program: ProgramName, args: string[], env: Record<string, string>): Promise<CommandOutcome> {
    const onSamples = this.region(this.cwdPath).root === SAMPLES_ROOT;
    const name = program === "my_ls" ? "my_ls" : "bonus/my_ls";
    let result: RunResult;
    try {
      result = await runMyLs(this.load, {
        program,
        args,
        cwd: this.cwdPath,
        env: { TZ: onSamples ? "UTC" : this.timeZone, ...env },
        tty: false,
        ...(onSamples ? { frozenNow: REFERENCE.frozenClock } : {}),
        prepare: (fs) => this.prepare(fs),
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return { lines: [{ kind: "error", text: `${name} could not start (${reason}). Check your connection, then reload the page.` }], exitCode: 1 };
    }
    const lsCase = onSamples ? findCase(program, this.cwdPath, args, env) : null;
    const reference = lsCase === null ? null : { lsCase, comparison: compareRun(result, lsCase.expected, false) };
    return {
      lines: result.chunks.flatMap((chunk) => lines(chunk.stream === 1 ? "stdout" : "stderr", chunk.text)),
      exitCode: result.exitCode,
      durationMs: result.durationMs,
      run: { program, args, result, region: onSamples ? "samples" : "yours", reference },
    };
  }
}
