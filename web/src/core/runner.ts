import { isDirectory, type TreeFs } from "./tree";

/** A piece of output, in the order the program wrote it: 1 is stdout, 2 stderr. */
interface Chunk {
  stream: 1 | 2;
  text: string;
}

export interface RunResult {
  stdout: string;
  stderr: string;
  /** Both streams interleaved, as a terminal shows them. */
  chunks: Chunk[];
  exitCode: number;
  durationMs: number;
}

/** my_ls, built from the subject's options only, or bonus/my_ls, with the bonus ones. */
export type ProgramName = "my_ls" | "bonus";

export interface RunRequest {
  program: ProgramName;
  args: readonly string[];
  /** The working directory, already created by prepare. */
  cwd: string;
  env: Readonly<Record<string, string>>;
  /** Standard output and error on a terminal, as for a person typing. */
  tty: boolean;
  /** The clock of the run, in ms; the real one when absent. */
  frozenNow?: number;
  /** Creates the files of the run in the fresh file system. */
  prepare: (fs: TreeFs) => void;
}

interface TtyOps {
  put_char(tty: unknown, byte: number | null): void;
  fsync(tty: unknown): void;
  ioctl_tiocgwinsz?(tty: unknown): number[];
}

interface ModuleFs extends TreeFs {
  chdir(path: string): void;
  stat(path: string, dontFollow?: boolean): { mode: number };
}

/** Emscripten numbers errors like WASI: ENOTDIR is 54. */
const ENOTDIR = 54;

interface EmscriptenModule {
  FS: ModuleFs;
  ENV: Record<string, string>;
  TTY: { default_tty_ops: TtyOps; default_tty1_ops: TtyOps };
  callMain(args: string[]): number;
}

interface ModuleOptions {
  wasmBinary: ArrayBuffer | Uint8Array;
  frozenNow?: number;
  preRun: ((module: EmscriptenModule) => void)[];
  stdout?: (byte: number | null) => void;
  stderr?: (byte: number | null) => void;
  onExit: (code: number) => void;
}

export type ModuleFactory = (options: ModuleOptions) => Promise<EmscriptenModule>;

export interface LoadedProgram {
  factory: ModuleFactory;
  wasmBinary: ArrayBuffer | Uint8Array;
}

export type ProgramLoader = (program: ProgramName) => Promise<LoadedProgram>;

function exitStatus(error: unknown): number | null {
  if (typeof error === "object" && error !== null && "status" in error) {
    const status = (error as { status: unknown }).status;
    if (typeof status === "number") return status;
  }
  return null;
}

/** Collects bytes per stream and in arrival order, decoded once at the end. */
class Capture {
  private readonly bytes: { stream: 1 | 2; data: number[] }[] = [];

  writer(stream: 1 | 2): (byte: number | null) => void {
    return (byte) => {
      if (byte === null) return;
      const last = this.bytes.at(-1);
      if (last?.stream === stream) last.data.push(byte);
      else this.bytes.push({ stream, data: [byte] });
    };
  }

  chunks(): Chunk[] {
    const decoder = new TextDecoder();
    return this.bytes.map(({ stream, data }) => ({ stream, text: decoder.decode(new Uint8Array(data)) }));
  }

  text(stream: 1 | 2): string {
    const data = this.bytes.filter((chunk) => chunk.stream === stream).flatMap((chunk) => chunk.data);
    return new TextDecoder().decode(new Uint8Array(data));
  }
}

/** A terminal for both streams: raw bytes, merged, and a window of 0 columns like script(1). */
function captureTerminal(tty: EmscriptenModule["TTY"], write: (byte: number | null) => void): void {
  for (const ops of [tty.default_tty_ops, tty.default_tty1_ops]) {
    ops.put_char = (_tty, byte) => write(byte);
    ops.fsync = () => undefined;
    ops.ioctl_tiocgwinsz = () => [0, 0];
  }
}

/**
 * POSIX resolves "name/" as a directory: lstat("link/") follows the link, and "file/" is
 * not a directory (ENOTDIR). Emscripten drops the slash; this puts the rule back.
 */
function resolveTrailingSlashes(fs: ModuleFs): void {
  const stat = fs.stat.bind(fs);
  fs.stat = (path, dontFollow) => {
    if (path.length < 2 || !path.endsWith("/")) return stat(path, dontFollow);
    const target = stat(path, false);
    if (!isDirectory(target.mode)) throw new fs.ErrnoError(ENOTDIR);
    return target;
  };
}

/**
 * Runs my_ls in a fresh WebAssembly instance, so that no state survives between two
 * commands, exactly like two runs of a real binary.
 */
export async function runMyLs(load: ProgramLoader, request: RunRequest): Promise<RunResult> {
  const { factory, wasmBinary } = await load(request.program);
  const capture = new Capture();
  let exitCode: number | null = null;
  const started = performance.now();
  const options: ModuleOptions = {
    wasmBinary,
    preRun: [
      (module) => {
        Object.assign(module.ENV, request.env);
        if (request.tty) captureTerminal(module.TTY, capture.writer(1));
      },
    ],
    onExit: (code) => {
      exitCode = code;
    },
  };
  if (request.frozenNow !== undefined) options.frozenNow = request.frozenNow;
  if (!request.tty) {
    options.stdout = capture.writer(1);
    options.stderr = capture.writer(2);
  }
  const module = await factory(options);
  request.prepare(module.FS);
  resolveTrailingSlashes(module.FS);
  module.FS.chdir(request.cwd);
  try {
    // callMain prepends the program name to the array it receives: give it a copy.
    const returned = module.callMain([...request.args]);
    exitCode ??= returned;
  } catch (error) {
    const status = exitStatus(error);
    if (status === null) throw error;
    exitCode ??= status;
  }
  return {
    stdout: capture.text(1),
    stderr: capture.text(2),
    chunks: capture.chunks(),
    exitCode: exitCode ?? 0,
    durationMs: performance.now() - started,
  };
}
