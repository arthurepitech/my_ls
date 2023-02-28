import type { LsRun, OutputLine } from "../core/shell";
import { describeDate, describePermissions, describeSize, describeType, explainError, OPTION_MEANINGS, optionsIn } from "../explain/knowledge";
import { parseLongLine, type LongLine } from "../explain/long-line";
import { badge, caseTitle } from "./compare-view";
import { h } from "./dom";

export interface SideHandlers {
  showCase: (name: string) => void;
  run: (command: string) => void;
}

function card(title: string, ...children: (Node | string | null)[]): HTMLElement {
  return h("section", { class: "explain__card" }, h("h4", {}, title), ...children);
}

/** Next to the terminal: how the last output compares with GNU ls, and what it says. */
export class SidePanel {
  readonly element: HTMLElement;
  private readonly body: HTMLElement;

  constructor(private readonly handlers: SideHandlers) {
    this.body = h("div", { class: "explain__body", "aria-live": "polite" });
    this.element = h(
      "section",
      { class: "explain", "aria-labelledby": "explain-title" },
      h("header", { class: "explain__head" }, h("h3", { id: "explain-title" }, "Compared with GNU ls")),
      this.body,
    );
    this.showIntro();
  }

  showIntro(): void {
    this.render(
      card(
        "Nothing run yet",
        h("p", {}, "Each command that GNU ls also ran on these folders is checked here against its recorded output. A good first one:"),
        this.nextButton("ls -l"),
      ),
    );
  }

  show(run: LsRun, lines: readonly OutputLine[]): void {
    const cards = [this.referenceCard(run)];
    const options = optionsIn(run.args);
    if (options.length > 0)
      cards.push(card("Options", h("dl", { class: "facts-list" }, ...options.flatMap((letter) => [h("dt", {}, h("code", {}, `-${letter}`)), h("dd", {}, OPTION_MEANINGS[letter] ?? "")]))));
    const long = lines.map((line) => (line.kind === "stdout" ? parseLongLine(line.text) : null)).find((line) => line !== null);
    if (long !== undefined && long !== null) cards.push(this.longCard(long));
    const hints = new Map(lines.filter((line) => line.kind === "stderr").flatMap((line) => {
      const hint = explainError(line.text);
      return hint === null ? [] : [[hint.title, hint] as const];
    }));
    for (const hint of hints.values()) cards.push(card(hint.title, h("p", {}, hint.detail)));
    this.render(...cards);
  }

  private referenceCard(run: LsRun): HTMLElement {
    if (run.region === "yours")
      return card(
        "Your folder: no reference",
        h("p", {}, "GNU ls does not run in a browser, so there is nothing to compare with here. Run it on your own Linux machine on the same folder to check."),
        h("p", { class: "explain__note" }, "A web page cannot read owners, permissions or links: every file here belongs to “you”, with rw-r--r--. Dates are in your time zone."),
      );
    if (run.reference === null)
      return card(
        "No recorded reference",
        h("p", {}, "GNU ls did not run this exact command (same folder, arguments and variables). The recorded ones are listed below, under Every case."),
        this.nextButton("ls -la"),
      );
    const { lsCase, comparison } = run.reference;
    const open = h("button", { class: "explain__next", type: "button" }, h("span", {}, "See both outputs"), h("code", {}, lsCase.name));
    open.addEventListener("click", () => this.handlers.showCase(lsCase.name));
    return card(
      comparison.identical ? "Identical to GNU ls 9.1" : "Different from GNU ls 9.1",
      h("p", { class: "explain__verdict" }, badge(comparison.identical), h("span", {}, `Case “${caseTitle(lsCase)}”, recorded on this folder with the same clock.`)),
      open,
    );
  }

  private longCard(line: LongLine): HTMLElement {
    const facts: [string, string, string][] = [
      ["Type", line.mode.charAt(0), describeType(line.mode)],
      ["Permissions", line.mode.slice(1), describePermissions(line.mode).join("; ")],
      ["Links", line.links, "names pointing to this file; for a folder, 2 plus its subfolders"],
      ["Owner", line.owner, /^\d+$/.test(line.owner) ? "a user id with no name on this system" : "the user it belongs to"],
      ["Group", line.group, "the group it belongs to"],
      ["Size", line.size, describeSize(line)],
      ["Date", line.date.trim(), describeDate(line.date.trim())],
      ["Name", line.target === null ? line.name : `${line.name} -> ${line.target}`, line.target === null ? "" : "a link, and where it points"],
    ];
    return card(
      `Reading the first line`,
      h("p", { class: "explain__note" }, "Each line of -l has the same columns:"),
      h("dl", { class: "anatomy-list" }, ...facts.flatMap(([name, value, detail]) => [
        h("dt", {}, name),
        h("dd", {}, h("code", {}, value), detail === "" ? null : h("span", {}, detail)),
      ])),
    );
  }

  private nextButton(command: string): HTMLElement {
    const button = h("button", { class: "explain__next", type: "button" }, h("span", {}, "Run"), h("code", {}, command));
    button.addEventListener("click", () => this.handlers.run(command));
    return button;
  }

  private render(...cards: HTMLElement[]): void {
    this.body.replaceChildren(...cards);
    this.body.scrollTop = 0;
  }
}
