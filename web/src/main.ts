import "./site-styles";
import allowedText from "../../subject/allowed-functions.txt?raw";
import { browserLoader, preloadPrograms } from "./core/browser-loader";
import { complete } from "./core/completion";
import { caseRequest, REFERENCE, SAMPLES_ROOT } from "./core/reference";
import { runMyLs } from "./core/runner";
import { COMMANDS, Shell } from "./core/shell";
import { nodesFromEntries } from "./core/uploads";
import { STEPS, STEPS_FOLDER } from "./samples";
import { parseNames, subjectCheck } from "./subject/recording";
import { CasesPanel } from "./ui/cases-panel";
import { h } from "./ui/dom";
import { FoldersPanel } from "./ui/folders-panel";
import { SidePanel } from "./ui/side-panel";
import { GuidedSteps } from "./ui/steps";
import { renderAllowed, renderSubjectCheck } from "./ui/subject-check";
import { TerminalView } from "./ui/terminal";

/** What CI recorded on the compiled programs, embedded by the build of the same run when there is one. */
const recordings = import.meta.glob<unknown>("./generated/functions.json", { eager: true, import: "default" });

function showSubjectRules(): void {
  document.querySelector("#subject-allowed")?.replaceChildren(renderAllowed(parseNames(allowedText)));
  const check = subjectCheck(recordings["./generated/functions.json"], import.meta.env.VITE_COMMIT);
  document.querySelector("#subject-check")?.replaceChildren(renderSubjectCheck(check));
}

function start(): void {
  const mount = document.querySelector<HTMLElement>("#app");
  if (mount === null) return;
  // Starts the downloads now: the first command waits for them, later ones reuse them.
  preloadPrograms().catch(() => undefined);
  const shell = new Shell(browserLoader, Intl.DateTimeFormat().resolvedOptions().timeZone);
  let terminal: TerminalView;

  /** Types COMMAND in FOLDER, typing the cd first when the terminal is elsewhere. */
  const runIn = async (folder: string, command: string): Promise<void> => {
    if (shell.cwd !== folder) await terminal.type(`cd ${folder}`);
    await terminal.type(command);
  };
  const cases = new CasesPanel(REFERENCE.cases, (lsCase) => runMyLs(browserLoader, caseRequest(lsCase)));
  const side = new SidePanel({
    showCase: (name) => void cases.select(name, true),
    run: (command) => void terminal.type(command),
  });
  const steps = new GuidedSteps(STEPS, (command) => void runIn(STEPS_FOLDER, command));
  terminal = new TerminalView({
    submit: (line) => {
      if (shell.cwd === STEPS_FOLDER) steps.mark(line);
      return shell.execute(line);
    },
    complete: (line) => complete(line, COMMANDS, shell.names()),
    outcome: (outcome) => {
      if (outcome.run !== undefined) side.show(outcome.run, outcome.lines);
      else if (outcome.clear) side.showIntro();
    },
    cwd: () => shell.cwd,
  });
  const folders = new FoldersPanel({
    open: (tree, command) => void runIn(`${SAMPLES_ROOT}/${tree}`, command),
    picked: (name, entries, truncated) => {
      shell.openFolder(name, nodesFromEntries(entries, Date.now()), Date.now());
      terminal.write([
        { text: `${name} opened: ${entries.length} entries${truncated ? " (the first ones only)" : ""}, read in this tab.`, className: "t-info" },
        { text: "No GNU ls reference for your folder. Type cd /samples to come back.", className: "t-dim" },
      ]);
      void terminal.type("ls -l");
    },
    rejected: (message) => terminal.write([{ text: message, className: "t-error" }]),
  });
  mount.replaceChildren(steps.element, terminal.element, side.element, cases.element, folders.element);
  mount.removeAttribute("aria-busy");
  terminal.write([
    { text: "my_ls, compiled from C to WebAssembly. Type help for the commands.", className: "t-info" },
    { text: "Sample folders are in /samples; folders you open are read in this tab only.", className: "t-dim" },
  ]);
  void terminal.type(STEPS[0]?.command ?? "ls");
  // The first case, side by side, shows what the panel is for before anything is clicked.
  const first = REFERENCE.cases[0];
  if (first !== undefined) void cases.select(first.name);
}

function showStartError(error: unknown): void {
  const mount = document.querySelector<HTMLElement>("#app");
  mount?.removeAttribute("aria-busy");
  mount?.replaceChildren(
    h(
      "div",
      { class: "loading loading--error", role: "alert" },
      h("p", {}, "The demo could not start in this browser."),
      h("p", { class: "loading__detail" }, `Reload the page to try again. Details: ${error instanceof Error ? error.message : String(error)}`),
    ),
  );
}

showSubjectRules();
try {
  start();
} catch (error) {
  showStartError(error);
}
