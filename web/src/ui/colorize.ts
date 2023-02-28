import type { OutputLine } from "../core/shell";
import { parseLongLine, type LongField } from "../explain/long-line";

export interface Segment {
  text: string;
  className?: string;
}

const FIELD_CLASS: Record<LongField, string> = {
  mode: "t-mode",
  links: "t-dim",
  owner: "t-owner",
  group: "t-owner",
  size: "t-size",
  date: "t-dim",
  name: "t-name",
  arrow: "t-dim",
  target: "t-target",
};

/** Names coloured by type, as ls --color does: folders, links, devices, programs. */
function nameClass(mode: string): string {
  if (mode.startsWith("d")) return "t-name t-name--dir";
  if (mode.startsWith("l")) return "t-name t-name--link";
  if (/^[cbps]/.test(mode)) return "t-name t-name--special";
  if (/^-.{2}[xs]/.test(mode)) return "t-name t-name--exec";
  return "t-name";
}

function longSegments(text: string): Segment[] | null {
  const line = parseLongLine(text);
  if (line === null) return null;
  const segments: Segment[] = [];
  let cursor = 0;
  for (const span of line.spans) {
    if (span.start > cursor) segments.push({ text: text.slice(cursor, span.start) });
    const className = span.field === "name" ? nameClass(line.mode) : FIELD_CLASS[span.field];
    segments.push({ text: text.slice(span.start, span.end), className });
    cursor = span.end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor) });
  return segments;
}

/** Splits one output line into styled pieces. Pure: unit tested. */
export function colorize(line: OutputLine): Segment[] {
  if (line.kind === "stderr" || line.kind === "error") return [{ text: line.text, className: "t-error" }];
  if (line.kind === "info") return [{ text: line.text, className: "t-info" }];
  if (line.kind === "muted") return [{ text: line.text, className: "t-dim" }];
  if (/^total \S+$/.test(line.text)) return [{ text: line.text, className: "t-dim" }];
  if (/^.+:$/.test(line.text) && !line.text.includes(" ")) return [{ text: line.text, className: "t-heading" }];
  return longSegments(line.text) ?? [{ text: line.text }];
}
