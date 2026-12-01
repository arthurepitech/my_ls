import type { LoadedProgram, ModuleFactory, ProgramLoader, ProgramName } from "./runner";

const SOURCES: Record<ProgramName, { module: () => Promise<{ default: unknown }>; wasm: URL }> = {
  my_ls: { module: () => import("../wasm/my_ls.mjs"), wasm: new URL("../wasm/my_ls.wasm", import.meta.url) },
  bonus: { module: () => import("../wasm/bonus.mjs"), wasm: new URL("../wasm/bonus.wasm", import.meta.url) },
};

const cache = new Map<ProgramName, Promise<LoadedProgram>>();

async function fetchProgram(program: ProgramName): Promise<LoadedProgram> {
  const source = SOURCES[program];
  const [module, response] = await Promise.all([source.module(), fetch(source.wasm)]);
  if (!response.ok) throw new Error(`cannot load ${program === "my_ls" ? "my_ls" : "bonus/my_ls"}: HTTP ${response.status}`);
  return { factory: module.default as ModuleFactory, wasmBinary: await response.arrayBuffer() };
}

/**
 * Downloads each program once; every command then gets a fresh instance built from these
 * bytes, so the page keeps working even if the network drops after loading.
 */
export const browserLoader: ProgramLoader = (program) => {
  let loaded = cache.get(program);
  if (loaded === undefined) {
    loaded = fetchProgram(program);
    cache.set(program, loaded);
    loaded.catch(() => cache.delete(program));
  }
  return loaded;
};

/** Starts both downloads at once, when the page opens. */
export function preloadPrograms(): Promise<unknown> {
  return Promise.all((Object.keys(SOURCES) as ProgramName[]).map((program) => browserLoader(program)));
}
