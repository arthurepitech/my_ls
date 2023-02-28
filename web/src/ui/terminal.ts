import type { Completion } from "../core/completion";
import type { CommandOutcome } from "../core/shell";
import { exitNote } from "../explain/knowledge";
import { colorize } from "./colorize";
import { h } from "./dom";

export interface TerminalHandlers {
  submit: (line: string) => Promise<CommandOutcome>;
  complete: (line: string) => Completion;
  outcome: (outcome: CommandOutcome) => void;
  /** The folder shown in the prompt. */
  cwd: () => string;
}

function keyHint(keys: string[], action: string): HTMLElement {
  return h("li", {}, ...keys.map((key) => h("kbd", {}, key)), ` ${action}`);
}

/**
 * A small terminal: output log, prompt, history, completion. The prompt sits under the log
 * rather than inside it, so it stays in view while wide output scrolls sideways.
 */
export class TerminalView {
  readonly element: HTMLElement;
  private readonly screen: HTMLElement;
  private readonly input: HTMLInputElement;
  private readonly status: HTMLElement;
  private readonly promptCwd: HTMLElement;
  private readonly history: string[] = [];
  private historyIndex = 0;
  private busy = false;

  constructor(private readonly handlers: TerminalHandlers) {
    this.input = h("input", {
      class: "terminal__input",
      type: "text",
      autocomplete: "off",
      autocapitalize: "off",
      spellcheck: "false",
      "aria-label": "Command",
      placeholder: "Type a command, such as ls -l",
      enterkeyhint: "go",
    });
    this.screen = h("div", { class: "terminal__screen", role: "log", "aria-live": "polite", "aria-label": "Output", tabindex: "0" });
    this.status = h("span", { class: "terminal__status" }, "ready");
    this.promptCwd = h("span", { class: "terminal__cwd" });
    const prompt = h(
      "form",
      { class: "terminal__prompt" },
      h("span", { class: "terminal__ps1", "aria-hidden": "true" }, this.promptCwd, "$"),
      this.input,
      h("button", { class: "terminal__run", type: "submit" }, "Run"),
    );
    this.element = h(
      "section",
      { class: "terminal", "aria-label": "Terminal" },
      h(
        "header",
        { class: "terminal__bar" },
        h("span", { class: "terminal__dots", "aria-hidden": "true" }, h("i"), h("i"), h("i")),
        h("span", { class: "terminal__title" }, "my_ls · WebAssembly"),
        this.status,
        h("span", { class: "terminal__tools" }, this.toolButton("Help", "help"), this.toolButton("Clear", "clear")),
      ),
      this.screen,
      prompt,
      h(
        "ul",
        { class: "terminal__hints", "aria-label": "Keyboard shortcuts" },
        keyHint(["Tab"], "completes"),
        keyHint(["↑", "↓"], "history"),
        keyHint(["Ctrl", "L"], "clears"),
      ),
    );
    this.updatePrompt();
    prompt.addEventListener("submit", (event) => {
      event.preventDefault();
      void this.run(this.input.value);
    });
    this.input.addEventListener("keydown", (event) => this.onKey(event));
    // On touch screens a tap on the output is for scrolling: opening the keyboard would hide it.
    this.screen.addEventListener("click", () => {
      if (window.matchMedia("(pointer: fine)").matches && window.getSelection()?.toString() === "") this.focus();
    });
  }

  focus(): void {
    this.input.focus({ preventScroll: true });
  }

  /** Types a command for the user, then runs it (used by the steps and the folder actions). */
  async type(line: string): Promise<void> {
    this.input.value = line;
    await this.run(line);
  }

  write(lines: { text: string; className?: string }[]): void {
    for (const line of lines) this.screen.append(h("div", { class: `t-line ${line.className ?? ""}`.trim() }, line.text));
    this.scrollToEnd();
  }

  private toolButton(label: string, command: string): HTMLElement {
    const button = h("button", { class: "terminal__tool", type: "button", title: `Run ${command}` }, label);
    button.addEventListener("click", () => void this.type(command));
    return button;
  }

  private updatePrompt(): void {
    this.promptCwd.textContent = `${this.handlers.cwd()} `;
  }

  private async run(raw: string): Promise<void> {
    const line = raw.trim();
    if (this.busy) return;
    this.input.value = "";
    this.echo(line);
    if (line === "") return;
    if (this.history.at(-1) !== line) this.history.push(line);
    this.historyIndex = this.history.length;
    this.setBusy(true);
    try {
      const outcome = await this.handlers.submit(line);
      if (outcome.clear) this.screen.replaceChildren();
      this.print(outcome);
      this.handlers.outcome(outcome);
    } catch (error) {
      this.write([{ text: `internal error: ${String(error)}`, className: "t-error" }]);
    } finally {
      this.updatePrompt();
      this.setBusy(false);
    }
  }

  private echo(line: string): void {
    this.screen.append(
      h("div", { class: "t-line t-command" }, h("span", { class: "t-prompt" }, `${this.handlers.cwd()} $`), ` ${line}`),
    );
  }

  private print(outcome: CommandOutcome): void {
    const block = h("div", { class: "t-block" });
    for (const line of outcome.lines) {
      const row = h("div", { class: "t-line" });
      for (const segment of colorize(line))
        row.append(segment.className === undefined ? segment.text : h("span", { class: segment.className }, segment.text));
      block.append(row);
    }
    if (outcome.exitCode !== undefined && outcome.durationMs !== undefined) {
      const status = outcome.exitCode === 0 ? "t-status" : "t-status t-status--error";
      const note = exitNote(outcome.exitCode);
      block.append(h("div", { class: status }, `exit ${outcome.exitCode} · ${outcome.durationMs.toFixed(1)} ms${note === null ? "" : ` · ${note}`}`));
    }
    this.screen.append(block);
    this.scrollToEnd();
  }

  private onKey(event: KeyboardEvent): void {
    if (event.key === "Tab") {
      // Only take Tab over while there is a word to complete, so keyboard users can always leave the field.
      if (event.shiftKey || this.input.value.trim() === "") return;
      event.preventDefault();
      const completion = this.handlers.complete(this.input.value);
      this.input.value = completion.line;
      if (completion.candidates.length > 1) this.write([{ text: completion.candidates.join("  "), className: "t-dim" }]);
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const step = event.key === "ArrowUp" ? -1 : 1;
      this.historyIndex = Math.min(Math.max(this.historyIndex + step, 0), this.history.length);
      this.input.value = this.history[this.historyIndex] ?? "";
    } else if (event.key === "l" && event.ctrlKey) {
      event.preventDefault();
      this.screen.replaceChildren();
    }
  }

  private setBusy(busy: boolean): void {
    this.busy = busy;
    this.element.classList.toggle("is-busy", busy);
    this.status.textContent = busy ? "running" : "ready";
  }

  private scrollToEnd(): void {
    this.screen.scrollTop = this.screen.scrollHeight;
  }
}
