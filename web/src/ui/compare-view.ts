import { compareRun, diffLines, normalizeMessages } from "../core/compare";
import type { LsCase } from "../core/reference";
import type { RunResult } from "../core/runner";
import { CASE_NOTES } from "../samples";
import { h } from "./dom";

interface PaneLine {
  text: string;
  error: boolean;
  differs: boolean;
}

function split(text: string): string[] {
  if (text === "") return [];
  return (text.endsWith("\n") ? text.slice(0, -1) : text).split("\n");
}

/** Standard output, then standard error. On a terminal both arrive merged in the first. */
function outputLines(stdout: string, stderr: string, merged: boolean): { text: string; error: boolean }[] {
  return [
    ...split(stdout).map((text) => ({ text, error: merged && /^(my_)?ls: /.test(text) })),
    ...split(stderr).map((text) => ({ text, error: true })),
  ];
}

/**
 * Lines of each side, marked when the other side lacks them. The diff runs on the
 * normalized text (my_ls: read as ls:), but each side shows what its program printed.
 */
export function paneLines(
  expected: { stdout: string; stderr: string },
  actual: { stdout: string; stderr: string },
  merged: boolean,
): { gnu: PaneLine[]; mine: PaneLine[] } {
  const gnuLines = outputLines(expected.stdout, expected.stderr, merged);
  const myLines = outputLines(actual.stdout, actual.stderr, merged);
  const diff = diffLines(
    gnuLines.map((line) => `${line.text}\n`).join(""),
    myLines.map((line) => `${normalizeMessages(line.text)}\n`).join(""),
  );
  const gnu: PaneLine[] = [];
  const mine: PaneLine[] = [];
  for (const entry of diff) {
    if (entry.kind !== "actual") {
      const line = gnuLines[gnu.length] as { text: string; error: boolean };
      gnu.push({ ...line, differs: entry.kind === "expected" });
    }
    if (entry.kind !== "expected") {
      const line = myLines[mine.length] as { text: string; error: boolean };
      mine.push({ ...line, differs: entry.kind === "actual" });
    }
  }
  return { gnu, mine };
}

/** The command as typed for my_ls (bonus/my_ls for the bonus); GNU ran ls with the same arguments. */
export function commandLine(lsCase: LsCase): string {
  const env = Object.entries(lsCase.env).map(([name, value]) => `${name}=${value} `);
  return `${env.join("")}${programOf(lsCase)}${lsCase.args === "" ? "" : ` ${lsCase.args}`}`;
}

function programOf(lsCase: LsCase): string {
  return lsCase.bonus ? "bonus/my_ls" : "my_ls";
}

export function caseTitle(lsCase: LsCase): string {
  const words = lsCase.name.split("_").slice(1).join(" ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function pane(title: string, label: string, lines: PaneLine[], status: string, statusError: boolean): HTMLElement {
  const output = h(
    "div",
    { class: "compare__output", tabindex: "0", role: "region", "aria-label": label },
    ...(lines.length === 0
      ? [h("div", { class: "t-line t-dim" }, "(nothing printed)")]
      : lines.map((line) =>
          h("div", { class: `t-line${line.error ? " t-error" : ""}${line.differs ? " is-different" : ""}` }, line.text),
        )),
  );
  return h(
    "section",
    { class: "compare__pane" },
    h("h5", { class: "compare__title" }, title),
    output,
    h("p", { class: `compare__status${statusError ? " compare__status--error" : ""}` }, status),
  );
}

/** "Identical" or "Different", as a badge that also reads well without colour. */
export function badge(identical: boolean | null): HTMLElement {
  if (identical === null) return h("span", { class: "badge badge--pending" }, "Not run");
  return identical ? h("span", { class: "badge badge--same" }, "Identical") : h("span", { class: "badge badge--different" }, "Different");
}

/** A case: what it checks, then my_ls (just run) next to GNU ls (recorded). */
export function renderComparison(lsCase: LsCase, result: RunResult): HTMLElement {
  const comparison = compareRun(result, lsCase.expected, lsCase.tty);
  const { gnu, mine } = paneLines(lsCase.expected, result, lsCase.tty);
  const where = `in samples/${lsCase.tree}${lsCase.tty ? ", on a terminal" : ""}`;
  const program = programOf(lsCase);
  const myStatus =
    result.exitCode === 84 ? "exit 84: the subject's error status" : `exit ${result.exitCode} · ${result.durationMs.toFixed(1)} ms`;
  const gnuStatus = lsCase.expected.code === 0 ? "exit 0" : `exit ${lsCase.expected.code}: ${lsCase.expected.code === 1 ? "a minor problem" : "serious trouble"}`;
  const notes = [
    lsCase.expected.code === 0
      ? null
      : `GNU ls exits with ${lsCase.expected.code} here; the subject asks for 84 on any error, and the comparison expects it.`,
    lsCase.tty
      ? "my_ls ran on a terminal. The subject gives it no way to tell one (columns are a bonus), so it prints one entry per line, which is what GNU ls prints when piped: the reference ran piped."
      : null,
  ].filter((note): note is string => note !== null);
  return h(
    "article",
    { class: "compare", "aria-label": `Case ${lsCase.name}` },
    h(
      "header",
      { class: "compare__head" },
      h("div", { class: "compare__what" }, h("h4", {}, caseTitle(lsCase)), badge(comparison.identical)),
      h("p", { class: "compare__command" }, h("code", {}, commandLine(lsCase)), h("span", {}, where)),
      CASE_NOTES[lsCase.name] === undefined ? null : h("p", { class: "compare__note" }, CASE_NOTES[lsCase.name] as string),
    ),
    h(
      "div",
      { class: "compare__panes" },
      pane(`${program}, run now`, `Output of ${program} for ${lsCase.name}`, mine, myStatus, result.exitCode !== 0),
      pane(lsCase.tty ? "GNU ls 9.1, piped, recorded" : "GNU ls 9.1, recorded", `Output of GNU ls for ${lsCase.name}`, gnu, gnuStatus, lsCase.expected.code !== 0),
    ),
    ...notes.map((note) => h("p", { class: "compare__note" }, note)),
    comparison.identical
      ? h("p", { class: "compare__verdict" }, "Same bytes on both sides. Only the program name in messages (my_ls: for ls:) and the error status (84) may differ, as the subject asks.")
      : h(
          "p",
          { class: "compare__verdict compare__verdict--different" },
          `Differs in ${[!comparison.stdout && "standard output", !comparison.stderr && "messages", !comparison.status && "exit status"].filter(Boolean).join(", ")}: the marked lines are on one side only.`,
        ),
  );
}
