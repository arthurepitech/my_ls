import { describe, expect, it } from "vitest";
import { compareRun, normalizeMessages } from "../../src/core/compare";
import { caseRequest, REFERENCE } from "../../src/core/reference";
import { runMyLs } from "../../src/core/runner";
import { nodeLoader as loader } from "./loader";

/**
 * The WebAssembly build, on the trees rebuilt from their recorded metadata, must print
 * what GNU ls printed: every case of tests/cases.txt runs here.
 */
describe("WebAssembly build against GNU ls 9.1", () => {
  it.each(REFERENCE.cases.map((lsCase) => [lsCase.name, lsCase] as const))("%s", async (_name, lsCase) => {
    const result = await runMyLs(loader, caseRequest(lsCase));
    const stdout = lsCase.tty ? normalizeMessages(result.stdout) : result.stdout;
    expect(stdout).toBe(lsCase.expected.stdout);
    expect(normalizeMessages(result.stderr)).toBe(lsCase.expected.stderr);
    expect(compareRun(result, lsCase.expected, lsCase.tty).identical).toBe(true);
  });
});
