/** One line of ls -l, split into its columns. */
export interface LongLine {
  mode: string;
  links: string;
  owner: string;
  group: string;
  size: string;
  date: string;
  name: string;
  target: string | null;
  /** Where each column starts and ends in the line, for colouring. */
  spans: { field: LongField; start: number; end: number }[];
}

export type LongField = "mode" | "links" | "owner" | "group" | "size" | "date" | "name" | "arrow" | "target";

const LONG_LINE =
  /^([-bcdlps?][-rwxsStT?]{9}) +(\d+|\?) +(\S+) +(\S+) +(\d+, +\d+|\S+) +((?:[A-Z][a-z]{2} [ \d]\d (?:\d\d:\d\d| \d{4}))|\?) (.*)$/;

/** Splits a line of -l output, or returns null for anything else (total, headers, names). */
export function parseLongLine(line: string): LongLine | null {
  const match = LONG_LINE.exec(line);
  if (match === null) return null;
  const [, mode, links, owner, group, size, date, rest] = match as unknown as string[] as [
    string, string, string, string, string, string, string, string,
  ];
  const arrow = mode.startsWith("l") ? rest.indexOf(" -> ") : -1;
  const name = arrow < 0 ? rest : rest.slice(0, arrow);
  const target = arrow < 0 ? null : rest.slice(arrow + 4);
  const spans: LongLine["spans"] = [];
  let cursor = 0;
  for (const [field, text] of [["mode", mode], ["links", links], ["owner", owner], ["group", group], ["size", size], ["date", date]] as const) {
    const start = line.indexOf(text, cursor);
    spans.push({ field, start, end: start + text.length });
    cursor = start + text.length;
  }
  const nameStart = line.length - rest.length;
  spans.push({ field: "name", start: nameStart, end: nameStart + name.length });
  if (target !== null) {
    spans.push({ field: "arrow", start: nameStart + name.length, end: nameStart + name.length + 4 });
    spans.push({ field: "target", start: nameStart + name.length + 4, end: line.length });
  }
  return { mode, links, owner, group, size, date, name, target, spans };
}
