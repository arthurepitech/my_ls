// Gathers what the page needs to check my_ls against GNU ls: the metadata of the sample
// trees (tests/golden/trees.tsv), the cases (tests/cases.txt) and what GNU ls 9.1 printed
// for each (tests/golden). Writes src/data/reference.json.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const tests = new URL("../../tests/", import.meta.url);
const read = (path) => readFileSync(new URL(path, tests));
const utf8 = new TextDecoder("utf-8", { fatal: true });

// Each case runs as this user in tests/golden/cases.sh; permissions depend on it.
const RUN_AS = { user: "bob", uid: 1002, gid: 1002 };

function decodePath(encoded) {
  const bytes = [];
  for (let i = 0; i < encoded.length; i++) {
    if (encoded[i] === "%") {
      bytes.push(Number.parseInt(encoded.slice(i + 1, i + 3), 16));
      i += 2;
    } else bytes.push(encoded.charCodeAt(i));
  }
  return utf8.decode(new Uint8Array(bytes));
}

// stat -c %U and %G print UNKNOWN for an id without a name: ls prints the number.
const nameOrEmpty = (name) => (name === "UNKNOWN" ? "" : name);

function parseNode(line) {
  const [path, mode, nlink, uid, gid, user, group, size, blocks, seconds, nanoseconds, major, minor, target] =
    line.split("\t");
  return {
    path: decodePath(path).replace(/^\.\/?/, ""),
    mode: Number.parseInt(mode, 16),
    nlink: Number(nlink),
    uid: Number(uid),
    gid: Number(gid),
    user: nameOrEmpty(user),
    group: nameOrEmpty(group),
    size: Number(size),
    blocks: Number(blocks),
    mtimeMs: Number(seconds) * 1000 + Number(nanoseconds) / 1e6,
    major: Number.parseInt(major, 16),
    minor: Number.parseInt(minor, 16),
    ...(target === "" ? {} : { target: decodePath(target) }),
  };
}

function parseCase(line) {
  const [name, tree, environment, ...rest] = line.split("|");
  const words = environment.split(" ").filter(Boolean);
  return {
    name,
    tree,
    bonus: words.includes("bonus"),
    tty: words.includes("tty"),
    env: Object.fromEntries(words.filter((word) => word.includes("=")).map((word) => word.split("=", 2))),
    args: rest.join("|").trim(),
    expected: {
      stdout: utf8.decode(read(`golden/${name}.out`)),
      stderr: utf8.decode(read(`golden/${name}.err`)),
      code: Number(read(`golden/${name}.code`).toString().trim()),
    },
  };
}

const clock = /^frozen_clock=(\d+)$/m.exec(read("golden/cases.sh").toString());
if (clock === null) throw new Error("frozen_clock not found in tests/golden/cases.sh");
const nodes = read("golden/trees.tsv").toString().split("\n").filter(Boolean).map(parseNode);
const runner = nodes.find((node) => node.user === RUN_AS.user);
if (runner === undefined || runner.uid !== RUN_AS.uid) throw new Error("the runner bob is not in trees.tsv");
const cases = read("cases.txt")
  .toString()
  .split("\n")
  .filter((line) => line !== "" && !line.startsWith("#"))
  .map(parseCase);

mkdirSync(new URL("../src/data/", import.meta.url), { recursive: true });
writeFileSync(
  new URL("../src/data/reference.json", import.meta.url),
  JSON.stringify({ frozenClock: Number(clock[1]) * 1000, runAs: RUN_AS, nodes, cases }),
);
console.log(`reference.json: ${nodes.length} nodes, ${cases.length} cases`);
