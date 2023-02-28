import type { LongLine } from "./long-line";

const TYPES: Record<string, string> = {
  "-": "a regular file",
  d: "a folder (directory)",
  l: "a symbolic link: a name that points to another path",
  c: "a character device: a door to hardware or to the kernel",
  b: "a block device, such as a disk",
  p: "a named pipe (fifo): one program writes, another reads",
  s: "a socket, for programs to talk to each other",
  "?": "unknown: ls could not read it",
};

const CLASSES = ["the owner", "the group", "everyone else"];

/** "can read and write", from three letters such as rw-, r-x, rwS. */
function rights(letters: string, isFolder: boolean): string {
  if (letters.includes("?")) return "unknown";
  const parts: string[] = [];
  if (letters[0] === "r") parts.push(isFolder ? "list it" : "read");
  if (letters[1] === "w") parts.push(isFolder ? "add and remove names" : "write");
  if ("xst".includes(letters[2] ?? "-")) parts.push(isFolder ? "go through it" : "run it");
  return parts.length === 0 ? "nothing" : parts.join(", ");
}

function specialBits(mode: string): string[] {
  const notes: string[] = [];
  if ("sS".includes(mode[3] ?? "")) notes.push("setuid (s): the program runs with the rights of its owner");
  if ("sS".includes(mode[6] ?? "")) notes.push("setgid (s): it runs with the rights of its group");
  if ("tT".includes(mode[9] ?? "")) notes.push("sticky (t): in this folder, only the owner of a file may delete it");
  if (/[ST]/.test(mode)) notes.push("a capital S or T means the bit is set without the x underneath");
  return notes;
}

export function describeType(mode: string): string {
  return TYPES[mode[0] ?? "?"] ?? TYPES["?"] ?? "";
}

/** One sentence per class: "the owner: read, write". */
export function describePermissions(mode: string): string[] {
  const isFolder = mode.startsWith("d");
  const classes = [mode.slice(1, 4), mode.slice(4, 7), mode.slice(7, 10)];
  return [...classes.map((letters, i) => `${CLASSES[i]}: ${rights(letters, isFolder)}`), ...specialBits(mode)];
}

export function describeSize(line: LongLine): string {
  if (line.size.includes(",")) return "for a device, two numbers instead: the driver (major) and the device (minor)";
  if (line.size === "?") return "unknown";
  if (/[KMGTPE]$/.test(line.size)) return "rounded up with -h: K, M, G mean 1024, 1024², 1024³ bytes";
  if (line.mode.startsWith("d")) return `${line.size} bytes: the size of the folder's list of names, not of its content`;
  if (line.mode.startsWith("l")) return `${line.size} bytes: the length of the target path`;
  return `${line.size} bytes`;
}

export function describeDate(date: string): string {
  if (date === "?") return "unknown";
  return /\d\d:\d\d$/.test(date)
    ? "the last change, within the last six months: the time is shown"
    : "the last change, more than six months ago or in the future: the year is shown";
}

/** What each option of the command line asks for. */
export const OPTION_MEANINGS: Record<string, string> = {
  a: "show hidden names (starting with a dot), . and .. included",
  A: "bonus: show hidden names, but not . and ..",
  C: "bonus: list in columns, 80 characters wide unless -w says otherwise",
  d: "show folders themselves, not what they contain",
  g: "bonus: like -l, without the owner",
  h: "bonus: with -l, sizes like 1.5K or 5.0G",
  l: "one line of details per file",
  m: "bonus: names separated by commas, wrapped at the width",
  r: "reverse the order",
  R: "list every folder below, one after the other",
  t: "newest first, by modification time",
  "1": "bonus: one name per line",
};

const LONG_TO_SHORT: Record<string, string> = {
  all: "a",
  "almost-all": "A",
  directory: "d",
  "human-readable": "h",
  recursive: "R",
  reverse: "r",
};

/** The options of a command line that my_ls knows, in order, as short letters. */
export function optionsIn(args: readonly string[]): string[] {
  const letters: string[] = [];
  for (const arg of args) {
    if (arg === "--") break;
    if (arg.startsWith("--")) {
      const name = Object.keys(LONG_TO_SHORT).find((long) => long.startsWith(arg.slice(2)) && arg.length > 2);
      if (name !== undefined) letters.push(LONG_TO_SHORT[name] as string);
    } else if (arg.startsWith("-") && arg.length > 1) letters.push(...[...arg.slice(1)].filter((c) => c in OPTION_MEANINGS));
  }
  return [...new Set(letters)];
}

export interface ErrorHint {
  title: string;
  detail: string;
}

/** What an error message of ls means, in plain words. */
export function explainError(message: string): ErrorHint | null {
  if (/invalid option|unrecognized option|is ambiguous|doesn't allow|unsupported option/.test(message))
    return { title: "A wrong option", detail: "ls stops before listing anything. Type help for the options my_ls knows." };
  if (message.includes("Permission denied"))
    return { title: "Permission denied", detail: "The rights of a folder on the way do not let this user read it, or go through it." };
  if (message.includes("Too many levels of symbolic links"))
    return { title: "A link loop", detail: "Following this link leads back to it: ls gives up after 40 links." };
  if (message.includes("Not a directory"))
    return { title: "Not a folder", detail: "A slash after a name asks for a folder, and this is a file." };
  if (message.includes("No such file or directory"))
    return { title: "Nothing by that name", detail: "ls reports it and goes on with the other names, but ends with an error status." };
  if (message.startsWith("ls: ") || message.startsWith("my_ls: "))
    return { title: "A message from ls", detail: message };
  return null;
}

/** The exit status the subject requires on any error, where GNU ls returns 1 or 2. */
const SUBJECT_ERROR_STATUS = 84;

/** Why an exit status differs from GNU, when it does. */
export function exitNote(code: number): string | null {
  return code === SUBJECT_ERROR_STATUS ? "the subject's error status, GNU returns 1 or 2" : null;
}
