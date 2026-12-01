export interface Completion {
  line: string;
  candidates: string[];
}

function commonPrefix(words: string[]): string {
  if (words.length === 0) return "";
  let prefix = words[0] as string;
  for (const word of words) while (!word.startsWith(prefix)) prefix = prefix.slice(0, -1);
  return prefix;
}

/** Completes the last word: a command first, then file names. */
export function complete(line: string, commands: readonly string[], files: readonly string[]): Completion {
  const start = line.lastIndexOf(" ") + 1;
  const word = line.slice(start);
  const pool = start === 0 ? commands : files;
  const candidates = pool.filter((entry) => entry.startsWith(word)).sort();
  if (candidates.length === 0) return { line, candidates };
  if (candidates.length === 1) return { line: `${line.slice(0, start)}${candidates[0]} `, candidates };
  return { line: `${line.slice(0, start)}${commonPrefix(candidates)}`, candidates };
}
