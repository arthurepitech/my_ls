import { MAX_PICKED_ENTRIES, type PickedEntry } from "../core/uploads";
import { TREES } from "../samples";
import { h } from "./dom";

export interface FoldersHandlers {
  /** Goes into a sample folder, then runs COMMAND there. */
  open: (tree: string, command: string) => void;
  /** A folder of the visitor's, read from the browser: names, sizes and dates only. */
  picked: (name: string, entries: PickedEntry[], truncated: boolean) => void;
  rejected: (message: string) => void;
}

const ACTIONS: [string, string][] = [
  ["Names", "ls"],
  ["Details", "ls -l"],
  ["Everything", "ls -la"],
  ["Subfolders", "ls -R"],
];

/** Reads a dropped folder through the entries API, which also sees empty folders. */
async function readEntry(entry: FileSystemEntry, into: PickedEntry[]): Promise<void> {
  if (into.length >= MAX_PICKED_ENTRIES) return;
  const path = entry.fullPath.replace(/^\/+/, "");
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject));
    into.push({ path, kind: "file", size: file.size, lastModified: file.lastModified });
    return;
  }
  into.push({ path, kind: "directory", size: 0, lastModified: 0 });
  const reader = (entry as FileSystemDirectoryEntry).createReader();
  for (;;) {
    const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
    if (batch.length === 0) return;
    for (const child of batch) await readEntry(child, into);
  }
}

/** The sample folders, and a way to open one of the visitor's. */
export class FoldersPanel {
  readonly element: HTMLElement;
  private readonly detail: HTMLElement;
  private selected = "basics";

  constructor(private readonly handlers: FoldersHandlers) {
    const input = h("input", { type: "file", webkitdirectory: "", multiple: "", hidden: "" });
    const open = h("button", { class: "button", type: "button" }, "Open a folder of yours");
    open.addEventListener("click", () => input.click());
    input.addEventListener("change", () => {
      this.fromFileList(input.files);
      input.value = "";
    });
    this.detail = h("div", { class: "files__detail" });
    const options = TREES.map((tree) => {
      const radio = h("input", { type: "radio", name: "sample-tree", value: tree.name, class: "option__input" });
      radio.checked = tree.name === this.selected;
      radio.addEventListener("change", () => {
        this.selected = tree.name;
        this.renderDetail();
      });
      return h("label", { class: "option" }, radio, h("span", { class: "option__body" }, h("span", { class: "option__dot", "aria-hidden": "true" }), tree.name));
    });
    this.element = h(
      "section",
      { class: "files", "aria-labelledby": "folders-title" },
      h(
        "div",
        { class: "files__head" },
        h(
          "div",
          { class: "files__intro" },
          h("h3", { id: "folders-title" }, "Explore the folders"),
          h("p", {}, "Choose a sample folder and what to list, or open a folder of yours. A page only sees names, sizes and dates: nothing is uploaded, and no file is read."),
        ),
        h("div", { class: "files__open" }, open, h("p", { class: "files__drop" }, "or drop a folder anywhere on the page"), input),
      ),
      h(
        "div",
        { class: "files__body" },
        h("fieldset", { class: "files__group" }, h("legend", {}, "Sample folders"), h("div", { class: "files__options" }, ...options)),
        this.detail,
      ),
    );
    this.renderDetail();
    this.listenForDrops();
  }

  private renderDetail(): void {
    const tree = TREES.find((candidate) => candidate.name === this.selected) ?? (TREES[0] as (typeof TREES)[number]);
    this.detail.replaceChildren(
      h("p", { class: "files__label" }, "Sample folder"),
      h("p", { class: "files__name" }, `samples/${tree.name}`),
      h("p", { class: "files__description" }, tree.title),
      h("p", { class: "files__kind" }, tree.detail),
      h(
        "div",
        { class: "files__actions", role: "group", "aria-label": `Commands for samples/${tree.name}` },
        ...ACTIONS.map(([label, command]) => {
          const button = h("button", { class: "action", type: "button" }, h("span", { class: "action__label" }, label), h("code", { class: "action__command" }, command));
          button.addEventListener("click", () => this.handlers.open(tree.name, command));
          return button;
        }),
      ),
    );
  }

  private fromFileList(files: FileList | null): void {
    const list = [...(files ?? [])];
    if (list.length === 0) return;
    const entries = list.slice(0, MAX_PICKED_ENTRIES).map((file) => ({
      path: file.webkitRelativePath || file.name,
      kind: "file" as const,
      size: file.size,
      lastModified: file.lastModified,
    }));
    this.handlers.picked(entries[0]?.path.split("/")[0] ?? "folder", entries, list.length > MAX_PICKED_ENTRIES);
  }

  private listenForDrops(): void {
    document.addEventListener("dragover", (event) => {
      event.preventDefault();
      document.body.classList.add("is-dragging");
    });
    document.addEventListener("dragleave", (event) => {
      if (event.relatedTarget === null) document.body.classList.remove("is-dragging");
    });
    document.addEventListener("drop", (event) => {
      event.preventDefault();
      document.body.classList.remove("is-dragging");
      const entry = [...(event.dataTransfer?.items ?? [])].map((item) => item.webkitGetAsEntry()).find((found) => found !== null);
      if (entry === undefined || entry === null || !entry.isDirectory) {
        this.handlers.rejected("Drop a folder, not a file: ls lists folders.");
        return;
      }
      const entries: PickedEntry[] = [];
      readEntry(entry, entries)
        .then(() => this.handlers.picked(entry.name, entries, entries.length >= MAX_PICKED_ENTRIES))
        .catch((error: unknown) => this.handlers.rejected(`The folder could not be read: ${error instanceof Error ? error.message : String(error)}`));
    });
  }
}
