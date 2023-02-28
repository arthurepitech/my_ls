import { compareRun } from "../core/compare";
import type { LsCase } from "../core/reference";
import type { RunResult } from "../core/runner";
import { CASE_GROUPS, caseGroups } from "../samples";
import { badge, caseTitle, commandLine, renderComparison } from "./compare-view";
import { h } from "./dom";

export type CaseRunner = (lsCase: LsCase) => Promise<RunResult>;

function startFailure(error: unknown): string {
  return `my_ls could not start (${error instanceof Error ? error.message : String(error)}). Check your connection, then reload the page.`;
}

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

/** Every recorded case: a filterable list, the comparison of the selected one, and a run of all. */
export class CasesPanel {
  readonly element: HTMLElement;
  private readonly rows = new Map<string, { item: HTMLElement; button: HTMLButtonElement; badge: HTMLElement }>();
  private readonly results = new Map<string, RunResult>();
  private readonly detail: HTMLElement;
  private readonly summary: HTMLElement;
  private readonly progress: HTMLProgressElement;
  private readonly runAllButton: HTMLButtonElement;
  private selected: string | undefined;
  private running = false;

  constructor(
    private readonly cases: readonly LsCase[],
    private readonly run: CaseRunner,
  ) {
    this.runAllButton = h("button", { class: "button button--primary", type: "button" }, "Run every case");
    this.runAllButton.addEventListener("click", () => void this.runAll());
    this.summary = h("p", { class: "cases__summary", role: "status" }, `${cases.length} cases, not run yet.`);
    this.progress = h("progress", { class: "progress", max: String(cases.length), value: "0", "aria-label": "Cases run" });
    this.detail = h("div", { class: "cases__detail", "aria-live": "polite" }, h("p", { class: "cases__empty" }, "Choose a case to run it and see both outputs."));
    const list = h("ul", { class: "cases__list", "aria-label": "Cases" }, ...cases.map((lsCase) => this.row(lsCase)));
    this.element = h(
      "section",
      { class: "cases", id: "cases", "aria-labelledby": "cases-title" },
      h(
        "div",
        { class: "cases__head" },
        h(
          "div",
          { class: "cases__intro" },
          h("h3", { id: "cases-title" }, "Every case, next to GNU ls"),
          h("p", {}, `GNU ls 9.1 ran these ${cases.length} commands on the same folders, as the same user, with the clock stopped at 15 June 2023, 12:00 UTC. Each case runs my_ls here, in this tab, and compares the bytes.`),
        ),
        h("div", { class: "cases__run" }, this.runAllButton, this.summary, this.progress),
      ),
      this.filters(),
      h("div", { class: "cases__body" }, h("div", { class: "cases__scroll" }, list), this.detail),
    );
  }

  /** Shows the comparison of a case, running it first if needed. */
  async select(name: string, reveal = false): Promise<void> {
    const lsCase = this.cases.find((candidate) => candidate.name === name);
    if (lsCase === undefined) return;
    this.selected = name;
    for (const [rowName, row] of this.rows) row.button.setAttribute("aria-pressed", String(rowName === name));
    if (reveal) {
      this.showGroup("all");
      this.rows.get(name)?.button.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
    }
    try {
      const result = this.results.get(name) ?? (await this.runOne(lsCase));
      if (this.selected === name) this.detail.replaceChildren(renderComparison(lsCase, result));
    } catch (error) {
      this.detail.replaceChildren(h("p", { class: "cases__empty", role: "alert" }, startFailure(error)));
    }
    if (reveal) this.detail.scrollIntoView({ block: "start", behavior: scrollBehavior() });
  }

  async runAll(): Promise<void> {
    if (this.running) return;
    this.running = true;
    this.runAllButton.disabled = true;
    try {
      const identical = await this.runEach();
      const differing = this.cases.length - identical;
      this.summary.textContent =
        differing === 0
          ? `${identical} of ${this.cases.length} cases identical to GNU ls.`
          : `${identical} of ${this.cases.length} cases identical to GNU ls, ${differing} different.`;
      this.element.classList.toggle("is-all-identical", differing === 0);
    } catch (error) {
      this.summary.textContent = startFailure(error);
    } finally {
      this.runAllButton.disabled = false;
      this.running = false;
    }
    await this.select(this.selected ?? (this.cases[0] as LsCase).name);
  }

  /** Runs the cases one after the other; returns how many are identical. */
  private async runEach(): Promise<number> {
    let identical = 0;
    for (const [index, lsCase] of this.cases.entries()) {
      this.summary.textContent = `Running case ${index + 1} of ${this.cases.length}…`;
      const result = await this.runOne(lsCase);
      if (compareRun(result, lsCase.expected, lsCase.tty).identical) identical++;
      this.setProgress(index + 1);
      // Let the page paint between two cases.
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    return identical;
  }

  private async runOne(lsCase: LsCase): Promise<RunResult> {
    const result = await this.run(lsCase);
    this.results.set(lsCase.name, result);
    const row = this.rows.get(lsCase.name);
    if (row !== undefined) {
      const fresh = badge(compareRun(result, lsCase.expected, lsCase.tty).identical);
      row.badge.replaceWith(fresh);
      row.badge = fresh;
    }
    return result;
  }

  private setProgress(done: number): void {
    this.progress.value = done;
  }

  private row(lsCase: LsCase): HTMLElement {
    const rowBadge = badge(null);
    const button = h(
      "button",
      { class: "case", type: "button", "aria-pressed": "false" },
      h("span", { class: "case__title" }, caseTitle(lsCase)),
      h("span", { class: "case__command" }, h("code", {}, commandLine(lsCase)), h("span", { class: "case__where" }, ` in ${lsCase.tree}${lsCase.tty ? ", on a terminal" : ""}`)),
      rowBadge,
    );
    button.addEventListener("click", () => void this.select(lsCase.name));
    const item = h("li", { "data-groups": caseGroups(lsCase).join(" ") }, button);
    this.rows.set(lsCase.name, { item, button, badge: rowBadge });
    return item;
  }

  private filters(): HTMLElement {
    const options = [{ id: "all", title: "All" }, ...CASE_GROUPS].map((group) => {
      const count = group.id === "all" ? this.cases.length : this.cases.filter((lsCase) => caseGroups(lsCase).includes(group.id)).length;
      const radio = h("input", { type: "radio", name: "case-group", value: group.id, class: "option__input" });
      radio.checked = group.id === "all";
      radio.addEventListener("change", () => this.showGroup(group.id));
      return h("label", { class: "option" }, radio, h("span", { class: "option__body" }, group.title, h("small", {}, String(count))));
    });
    return h("fieldset", { class: "cases__filters" }, h("legend", {}, "Show"), h("div", { class: "files__options" }, ...options));
  }

  private showGroup(id: string): void {
    for (const row of this.rows.values()) row.item.hidden = id !== "all" && !(row.item.dataset.groups ?? "").split(" ").includes(id);
    const radio = this.element.querySelector<HTMLInputElement>(`input[name="case-group"][value="${id}"]`);
    if (radio !== null) radio.checked = true;
  }
}
