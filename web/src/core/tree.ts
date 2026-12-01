/** One file of a tree, with everything ls can read of it (see tests/golden/snapshot.sh). */
export interface TreeNode {
  /** Relative to the root of the trees; "" is the root itself. */
  readonly path: string;
  /** st_mode, file type included. */
  readonly mode: number;
  readonly nlink: number;
  readonly uid: number;
  readonly gid: number;
  /** "" when the id has no name. */
  readonly user: string;
  readonly group: string;
  readonly size: number;
  /** In 512-byte units, as st_blocks. */
  readonly blocks: number;
  readonly mtimeMs: number;
  readonly major: number;
  readonly minor: number;
  readonly target?: string;
}

/** Who runs my_ls: permissions are checked for this user, as on Linux. */
export interface Account {
  readonly uid: number;
  readonly gid: number;
}

/** The part of an Emscripten file system node this module touches. */
interface FsNode {
  id: number;
  mode: number;
  node_ops: Record<string, unknown>;
}

interface Attributes {
  dev: number;
  ino: number;
  mode: number;
  nlink: number;
  uid: number;
  gid: number;
  rdev: number;
  size: number;
  blksize: number;
  blocks: number;
  atime: Date;
  mtime: Date;
  ctime: Date;
}

/** The calls of Emscripten's FS used to build a tree. */
export interface TreeFs {
  ignorePermissions: boolean;
  mkdirTree(path: string): void;
  mkdir(path: string): void;
  symlink(target: string, path: string): void;
  writeFile(path: string, data: Uint8Array | string): void;
  lookupPath(path: string, options: { follow: boolean }): { node: FsNode };
  ErrnoError: new (errno: number) => Error;
}

const S_IFMT = 0o170000;
export const S_IFDIR = 0o040000;
export const S_IFREG = 0o100000;
const S_IFLNK = 0o120000;

/** Emscripten numbers errors like WASI: EACCES is 2. */
const EACCES = 2;

export const isDirectory = (mode: number): boolean => (mode & S_IFMT) === S_IFDIR;
const isLink = (mode: number): boolean => (mode & S_IFMT) === S_IFLNK;

/** dev_t as musl encodes it, so that major() and minor() give the numbers back. */
export function makedev(major: number, minor: number): number {
  return ((major & 0xfff) << 8) + (minor & 0xff) + (minor & 0xfff00) * 4096;
}

/** The rwx bits that apply to ACCOUNT: owner, else group, else others (no root bypass). */
function accessBits(node: TreeNode, account: Account): number {
  if (node.uid === account.uid) return (node.mode >> 6) & 7;
  if (node.gid === account.gid) return (node.mode >> 3) & 7;
  return node.mode & 7;
}

/** Whether ACCOUNT may go through the folder NODE (the x bit that applies to it). */
export function canSearch(node: TreeNode, account: Account): boolean {
  return (accessBits(node, account) & 1) !== 0;
}

function attributesOf(node: TreeNode, inode: number): Attributes {
  const time = new Date(node.mtimeMs);
  return {
    dev: 1,
    ino: inode,
    mode: node.mode,
    nlink: node.nlink,
    uid: node.uid,
    gid: node.gid,
    rdev: makedev(node.major, node.minor),
    size: node.size,
    blksize: 4096,
    blocks: node.blocks,
    atime: time,
    mtime: time,
    ctime: time,
  };
}

function parentOf(path: string): string {
  const slash = path.lastIndexOf("/");
  return slash < 0 ? "" : path.slice(0, slash);
}

function create(fs: TreeFs, node: TreeNode, full: string): void {
  if (node.path === "") fs.mkdirTree(full);
  else if (isDirectory(node.mode)) fs.mkdir(full);
  else if (isLink(node.mode)) fs.symlink(node.target ?? "", full);
  else fs.writeFile(full, new Uint8Array(0));
}

/**
 * Emscripten only checks that a mode has some r or x bit, for anyone. The nodes get the
 * bits that apply to the account instead; a directory it cannot search keeps its x bit
 * (Emscripten needs it to read the names), and its entries refuse stat with EACCES, as
 * Linux does.
 */
function protect(fs: TreeFs, fsNode: FsNode, node: TreeNode, searchable: boolean, account: Account): void {
  const bits = accessBits(node, account);
  const type = node.mode & S_IFMT;
  if (!searchable) {
    fsNode.mode = type;
    fsNode.node_ops = {
      ...fsNode.node_ops,
      getattr: () => {
        throw new fs.ErrnoError(EACCES);
      },
    };
    return;
  }
  if (isDirectory(node.mode)) fsNode.mode = type | (bits & 4 ? 0o444 : 0) | 0o111;
  fsNode.node_ops = { ...fsNode.node_ops, getattr: () => attributesOf(node, fsNode.id) };
}

/** Builds NODES under ROOT, each reporting the metadata recorded for it. */
export function mountTree(fs: TreeFs, root: string, nodes: readonly TreeNode[], account: Account): void {
  const searchable = new Map<string, boolean>();
  const ordered = [...nodes].sort((a, b) => a.path.split("/").length - b.path.split("/").length || (a.path < b.path ? -1 : 1));
  fs.ignorePermissions = true;
  try {
    for (const node of ordered) {
      const full = node.path === "" ? root : `${root}/${node.path}`;
      create(fs, node, full);
      if (isDirectory(node.mode)) searchable.set(node.path, canSearch(node, account));
    }
    for (const node of ordered) {
      const full = node.path === "" ? root : `${root}/${node.path}`;
      const parentSearchable = node.path === "" || (searchable.get(parentOf(node.path)) ?? true);
      protect(fs, fs.lookupPath(full, { follow: false }).node, node, parentSearchable, account);
    }
  } finally {
    fs.ignorePermissions = false;
  }
}

/** /etc/passwd and /etc/group for the owners of NODES, read by the WebAssembly build. */
export function accountFiles(nodes: readonly TreeNode[]): { passwd: string; group: string } {
  const users = new Map<number, string>();
  const groups = new Map<number, string>();
  for (const node of nodes) {
    if (node.user !== "") users.set(node.uid, node.user);
    if (node.group !== "") groups.set(node.gid, node.group);
  }
  return {
    passwd: [...users].map(([uid, name]) => `${name}:x:${uid}:${uid}::/:/bin/sh\n`).join(""),
    group: [...groups].map(([gid, name]) => `${name}:x:${gid}:\n`).join(""),
  };
}
