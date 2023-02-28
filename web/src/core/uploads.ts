import { isDirectory, S_IFDIR, S_IFREG, type TreeNode } from "./tree";

/** What the browser tells about an entry of a folder the visitor opens: no content is read. */
export interface PickedEntry {
  /** Relative to the folder's parent: "folder/sub/name". */
  readonly path: string;
  readonly kind: "file" | "directory";
  readonly size: number;
  readonly lastModified: number;
}

/** The visitor runs my_ls as this user, owner of every file of the folder. */
export const VISITOR = { user: "you", uid: 1000, gid: 1000 } as const;
export const MAX_PICKED_ENTRIES = 20_000;

/** Names come from the visitor's disk: no empty, "." or ".." components. */
export function cleanPath(path: string): string | null {
  const parts = path.split(/[\\/]+/).filter((part) => part !== "" && part !== ".");
  if (parts.length === 0 || parts.includes("..")) return null;
  return parts.join("/");
}

function parentOf(path: string): string | null {
  const slash = path.lastIndexOf("/");
  return slash < 0 ? null : path.slice(0, slash);
}

function makeNode(path: string, mode: number, size: number, mtimeMs: number): TreeNode {
  return {
    path,
    mode,
    nlink: 1,
    uid: VISITOR.uid,
    gid: VISITOR.gid,
    user: VISITOR.user,
    group: VISITOR.user,
    size,
    blocks: Math.ceil(size / 4096) * 8,
    mtimeMs,
    major: 0,
    minor: 0,
  };
}

/** Adds PATH and every folder above it that is not known yet. */
function addWithParents(nodes: Map<string, TreeNode>, path: string, entry: TreeNode): void {
  nodes.set(path, entry);
  for (let parent = parentOf(path); parent !== null && !nodes.has(parent); parent = parentOf(parent))
    nodes.set(parent, makeNode(parent, S_IFDIR | 0o755, 4096, 0));
}

/**
 * The tree of a folder, from what the browser gives: no permissions, owners or links. Files
 * get rw-r--r--, folders rwxr-xr-x, the owner "you", and the sizes and block counts of an
 * ext4 disk. A folder is dated like its newest entry, or OPENED_AT when it is empty.
 */
export function nodesFromEntries(entries: readonly PickedEntry[], openedAt: number): TreeNode[] {
  const nodes = new Map<string, TreeNode>();
  for (const entry of entries.slice(0, MAX_PICKED_ENTRIES)) {
    const path = cleanPath(entry.path);
    if (path === null || nodes.has(path)) continue;
    addWithParents(
      nodes,
      path,
      entry.kind === "directory"
        ? makeNode(path, S_IFDIR | 0o755, 4096, 0)
        : makeNode(path, S_IFREG | 0o644, entry.size, entry.lastModified),
    );
  }
  const deepestFirst = [...nodes.keys()].sort((a, b) => b.split("/").length - a.split("/").length);
  const subdirectories = new Map<string, number>();
  const newest = new Map<string, number>();
  for (const path of deepestFirst) {
    const entry = nodes.get(path) as TreeNode;
    const mtimeMs = isDirectory(entry.mode) ? (newest.get(path) ?? openedAt) : entry.mtimeMs;
    if (isDirectory(entry.mode))
      nodes.set(path, { ...entry, nlink: 2 + (subdirectories.get(path) ?? 0), mtimeMs });
    const parent = parentOf(path);
    if (parent === null) continue;
    newest.set(parent, Math.max(newest.get(parent) ?? 0, mtimeMs));
    if (isDirectory(entry.mode)) subdirectories.set(parent, (subdirectories.get(parent) ?? 0) + 1);
  }
  return [...nodes.values()];
}
