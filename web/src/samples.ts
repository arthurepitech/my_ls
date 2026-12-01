import type { LsCase } from "./core/reference";

/** The sample folders, built by tests/fixtures/build_trees.sh. */
export const TREES: { name: string; title: string; detail: string }[] = [
  { name: "basics", title: "Everyday files", detail: "Source files, hidden files, subfolders and an empty folder." },
  { name: "times", title: "Dates", detail: "An hour ago, six months ago to the second, 1969, 2030, and equal times." },
  { name: "perms", title: "Permissions", detail: "Special bits, other owners, devices, and folders you cannot open." },
  { name: "links", title: "Symbolic links", detail: "Links to files, to folders, to nowhere, and to themselves." },
  { name: "sizes", title: "Sizes", detail: "From 0 bytes to 8 PiB, for -h." },
  { name: "names", title: "Odd names", detail: "Spaces, quotes, a newline, accents, and 255 characters." },
  { name: "deep", title: "Nested folders", detail: "Five levels and a hidden .git, for -R." },
  { name: "many", title: "150 files", detail: "Enough names to fill columns with -C and -m." },
  { name: "empty", title: "Empty", detail: "A folder with nothing in it." },
];

/** The guided first steps, in the everyday files: each one is also a recorded case. */
export const STEPS: { title: string; detail: string; command: string }[] = [
  { title: "List a folder", detail: "The names in it, sorted byte by byte as GNU ls does in the C locale.", command: "ls" },
  { title: "See the details", detail: "Type, permissions, owner, size and date of each file.", command: "ls -l" },
  { title: "Show hidden files", detail: "Names starting with a dot, and the folder itself (.) and its parent (..).", command: "ls -la" },
  { title: "Go through subfolders", detail: "-R lists each folder below, one after the other.", command: "ls -R" },
];
export const STEPS_FOLDER = "/samples/basics";

/** The groups of a case: its topic, from its name, and Bonus for every case bonus/my_ls runs. */
export function caseGroups(lsCase: Pick<LsCase, "name" | "bonus">): string[] {
  const topic = lsCase.name.split("_")[0] ?? "";
  return lsCase.bonus && topic !== "bonus" ? [topic, "bonus"] : [topic];
}

/** The filters of the cases: topics by the prefix of the names, and the program that runs them. */
export const CASE_GROUPS: { id: string; title: string }[] = [
  { id: "basics", title: "Everyday files" },
  { id: "times", title: "Dates" },
  { id: "perms", title: "Permissions" },
  { id: "links", title: "Links" },
  { id: "sizes", title: "Sizes" },
  { id: "names", title: "Odd names" },
  { id: "deep", title: "Nested" },
  { id: "many", title: "150 files" },
  { id: "empty", title: "Empty" },
  { id: "option", title: "Options" },
  { id: "subject", title: "Subject examples" },
  { id: "bonus", title: "Bonus: bonus/my_ls" },
  { id: "tty", title: "Terminal" },
];

/** What a few cases check, in plain words. The others speak through their command. */
export const CASE_NOTES: Record<string, string> = {
  basics_plain: "Sorting in the C locale: uppercase before lowercase, accents last.",
  basics_long_all: "Hidden files, with . and .. and their own sizes and dates.",
  basics_lRart: "Five options at once: long, recursive, all, reverse, by time.",
  basics_operands_mixed: "Files are listed first, then each folder under its name.",
  basics_operands_missing: "Missing names are reported, the others still listed, and the exit status is an error.",
  basics_missing_and_one_dir: "A single folder gets a header when another operand was given, even a missing one.",
  basics_columns: "Bonus: columns fill a width of 80, with tabs, like GNU ls.",
  subject_lt_R_t: "An example of the subject: options repeated and split, in any order.",
  subject_long_reverse_files: "An example of the subject: several files, reversed.",
  bonus_no_owner: "Bonus -g: the long format without the owner.",
  bonus_width_missing: "-w needs a value: GNU getopt's message.",
  basics_not_a_directory: "A slash after a file name: Not a directory.",
  times_long: "Recent dates show the time; older than six months, or in the future, the year.",
  times_six_months: "Six months ago to the second is no longer recent; one second later still is.",
  times_ties_operands: "Equal times: the name decides.",
  times_nanoseconds: "Same second, different nanoseconds: the newest first.",
  times_paris: "The same files in another time zone.",
  perms_long: "Special bits (s, S, t, T), devices, a fifo, owners without a name, a 24 letter owner.",
  perms_locked: "A folder without read permission cannot be listed.",
  perms_long_no_search: "A folder without search permission: names, but no details.",
  perms_recursive: "-R goes on after a folder it cannot open, and reports it.",
  links_long: "Each link shows its target, even a broken one or a loop.",
  links_to_dir: "A link to a folder, given by name, lists the folder.",
  links_long_to_dir: "With -l, the link itself is shown.",
  links_loop: "A link to itself cannot be followed.",
  sizes_human: "-h rounds up: 1025 bytes is 1.1K.",
  names_long: "Names are printed as they are when the output is not a terminal.",
  names_quoted_errors: "Error messages quote names like a shell would.",
  many_columns: "150 names in as many columns as 80 characters allow.",
  option_ambiguous: "--re could be --reverse or --recursive: GNU getopt lists both.",
  option_long_abbreviations: "Long options can be shortened while they stay unambiguous.",
  tty_plain: "On a terminal, my_ls still prints one entry per line, like GNU ls when piped.",
};
