import { readFileSync } from "node:fs";
import type { ModuleFactory, ProgramLoader } from "../../src/core/runner";

/** The WebAssembly builds, loaded from disk in Node. */
export const nodeLoader: ProgramLoader = async (program) => ({
  factory: (await import(`../../src/wasm/${program}.mjs`)).default as ModuleFactory,
  wasmBinary: readFileSync(new URL(`../../src/wasm/${program}.wasm`, import.meta.url)),
});
