export type TokenizeResult =
  | { ok: true; args: string[] }
  | { ok: false; error: string };

/** Splits a command line like a shell: spaces, quotes and backslashes. */
export function tokenize(line: string): TokenizeResult {
  const args: string[] = [];
  let current = "";
  let quote: '"' | "'" | null = null;
  let inToken = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i] as string;
    if (quote !== null) {
      if (char === quote) quote = null;
      else if (char === "\\" && quote === '"' && i + 1 < line.length) current += line[++i];
      else current += char;
    } else if (char === '"' || char === "'") {
      quote = char;
      inToken = true;
    } else if (char === "\\" && i + 1 < line.length) {
      current += line[++i];
      inToken = true;
    } else if (/\s/.test(char)) {
      if (inToken) args.push(current);
      current = "";
      inToken = false;
    } else {
      current += char;
      inToken = true;
    }
  }
  if (quote !== null) return { ok: false, error: `missing closing ${quote}` };
  if (inToken) args.push(current);
  return { ok: true, args };
}
