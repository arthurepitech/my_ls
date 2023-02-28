import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { IndexHtmlTransformContext } from "vite";
import { afterEach, describe, expect, it, vi } from "vitest";
import { bundledIds, escapeHtml, licenceText, packageOf, renderHtml, renderMarkdown, staleEntries, thirdParty, type Component } from "../../scripts/third-party";

const modules = fileURLToPath(new URL("../../node_modules/", import.meta.url));

const component = (changes: Partial<Component> = {}): Component => ({
  source: "declared",
  name: "musl libc",
  part: "The C library",
  version: "1.2.6",
  licence: "MIT",
  url: "https://musl.libc.org",
  text: "Copyright © 2005-2020 Rich Felker, et al.",
  ...changes,
});

describe("packageOf", () => {
  it("names the npm package of a module or an asset", () => {
    expect(packageOf("/repo/web/node_modules/@fontsource/jetbrains-mono/latin-400.css")).toBe("@fontsource/jetbrains-mono");
    expect(packageOf("node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2")).toBe("@fontsource-variable/inter");
    expect(packageOf("/repo/node_modules/a/node_modules/b/index.js")).toBe("b");
  });

  it("knows the helpers the bundler writes into the page", () => {
    expect(packageOf("\0vite/preload-helper.js")).toBe("vite");
    expect(packageOf("__vite-browser-external")).toBe("vite");
    expect(packageOf("\0rolldown/runtime.js")).toBe("rolldown");
  });

  it("leaves the project's own files out", () => {
    expect(packageOf("/repo/web/src/main.ts")).toBeNull();
    expect(packageOf("/repo/subject/allowed-functions.txt?raw")).toBeNull();
    expect(packageOf("src/wasm/my_ls.wasm")).toBeNull();
  });
});

describe("licenceText", () => {
  it("reads the licence of a package", () => {
    expect(licenceText(`${modules}@fontsource/jetbrains-mono`)).toContain("SIL OPEN FONT LICENSE");
  });

  it("keeps only the package's own licence when it appends those it bundles for itself", () => {
    const vite = licenceText(`${modules}vite`);
    expect(vite).toContain("Permission is hereby granted");
    expect(vite).not.toContain("Licenses of bundled dependencies");
  });

  it("says which package has no licence file", () => {
    expect(() => licenceText(fileURLToPath(new URL(".", import.meta.url)))).toThrow(/no licence file/);
  });
});

describe("rendering", () => {
  it("escapes every text that reaches the page", () => {
    expect(escapeHtml(`<a href="x">&</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;");
    const html = renderHtml([component({ text: "<script>alert(1)</script>" })]);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("links an https upstream only, and explains a missing text", () => {
    const html = renderHtml([component(), component({ name: "dlmalloc", url: "javascript:alert(1)", text: null, note: "Public domain." })]);
    expect(html).toContain('<a href="https://musl.libc.org">');
    expect(html).not.toContain('href="javascript:');
    expect(html).toContain("<p>Public domain.</p>");
    expect(html).toContain('id="musl-libc"');
  });

  it("writes one row of THIRD-PARTY.md per component, without the npm versions", () => {
    const markdown = renderMarkdown([component(), npm()]);
    expect(markdown).toContain("| musl libc | 1.2.6 | MIT | https://musl.libc.org | The C library |");
    expect(markdown).toContain("| vite | MIT | https://github.com/vitejs/vite | Code bundled into the page's JavaScript |");
    expect(markdown).not.toContain("8.4.0");
  });
});

const npm = (changes: Partial<Component> = {}): Component =>
  component({ source: "npm", name: "vite", version: "8.4.0", url: "https://github.com/vitejs/vite", part: "Code bundled into the page's JavaScript", ...changes });

describe("staleEntries", () => {
  const committed = renderMarkdown([component(), npm()]);

  it("lets an npm version bump through", () => {
    expect(staleEntries(committed, [component(), npm({ version: "8.5.0" })])).toEqual([]);
  });

  it("stops a new package, a licence change and a package no longer shipped", () => {
    expect(staleEntries(committed, [component(), npm(), npm({ name: "left-pad", url: "https://github.com/left-pad/left-pad" })])).toEqual([
      "missing | left-pad | MIT | https://github.com/left-pad/left-pad | Code bundled into the page's JavaScript |",
    ]);
    expect(staleEntries(committed, [component(), npm({ licence: "ISC" })])).toEqual([
      "missing | vite | ISC | https://github.com/vitejs/vite | Code bundled into the page's JavaScript |",
      "no longer shipped | vite | MIT | https://github.com/vitejs/vite | Code bundled into the page's JavaScript |",
    ]);
    expect(staleEntries(committed, [component()])).toHaveLength(1);
  });

  it("keeps checking the versions kept by hand", () => {
    expect(staleEntries(committed, [component({ version: "1.2.7" }), npm()])).toHaveLength(2);
  });

  it("stops a file whose table is right but whose text changed", () => {
    expect(staleEntries(committed.replace("Third-party software", "Software"), [component(), npm()])).toEqual(["the text around the tables"]);
  });
});

// The plugin, on a small project: one npm package, one component kept by hand, its pinned image.
type Bundle = NonNullable<IndexHtmlTransformContext["bundle"]>;

const projects: string[] = [];
afterEach(() => {
  vi.unstubAllEnvs();
  for (const directory of projects.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function project(viteVersion = "8.4.0", emscripten = "7.0.1"): { root: string; markdown: string } {
  const top = mkdtempSync(join(tmpdir(), "third-party-"));
  projects.push(top);
  const files: Record<string, string> = {
    "web/package-lock.json": JSON.stringify({ packages: { "node_modules/vite": { version: viteVersion, license: "MIT" } } }),
    "web/node_modules/vite/package.json": JSON.stringify({ repository: { url: "git+https://github.com/vitejs/vite.git" } }),
    "web/node_modules/vite/LICENSE.md": "# Vite core license\nPermission is hereby granted\n\n# Licenses of bundled dependencies\nesbuild",
    "web/third-party/components.json": JSON.stringify([
      {
        name: "Emscripten runtime",
        part: "The JavaScript glue",
        version: "7.0.1",
        licence: "MIT",
        url: "https://github.com/emscripten-core/emscripten",
        text: "emscripten.txt",
        shippedWith: "src/wasm/",
        pinnedIn: { file: "emsdk/Dockerfile", pattern: "emscripten/emsdk:([0-9.]+)@" },
      },
    ]),
    "web/third-party/emscripten.txt": "Emscripten is available under 2 licenses",
    "web/emsdk/Dockerfile": `FROM emscripten/emsdk:${emscripten}@sha256:0123\n`,
  };
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(top, path)), { recursive: true });
    writeFileSync(join(top, path), content);
  }
  return { root: join(top, "web"), markdown: join(top, "THIRD-PARTY.md") };
}

function bundle(root: string): Bundle {
  return {
    "assets/index.js": { type: "chunk", moduleIds: [`${root}/src/main.ts`, "\0vite/preload-helper.js"] },
    "assets/my_ls.js": { type: "chunk", moduleIds: [`${root}/src/wasm/my_ls.mjs`] },
    "assets/index.css": { type: "asset", originalFileNames: ["index.html"] },
  } as unknown as Bundle;
}

const PAGE = "<main><!-- third-party --></main>";

function transform(root: string, markdown: string, html: string, context: Partial<IndexHtmlTransformContext>): string {
  const hook = thirdParty(root, markdown).transformIndexHtml;
  if (typeof hook !== "object" || hook === null || !("handler" in hook)) throw new Error("expected an ordered hook");
  return (hook.handler as (html: string, context: Partial<IndexHtmlTransformContext>) => string)(html, context);
}

/** Writes THIRD-PARTY.md the way npm run third-party does. */
function record(root: string, markdown: string): void {
  vi.stubEnv("THIRD_PARTY_WRITE", "1");
  transform(root, markdown, PAGE, { bundle: bundle(root) });
  vi.unstubAllEnvs();
}

describe("bundledIds", () => {
  it("reads the modules of the chunks and the source files of the assets", () => {
    expect(bundledIds(bundle("/web"))).toEqual(["/web/src/main.ts", "\0vite/preload-helper.js", "/web/src/wasm/my_ls.mjs", "index.html"]);
  });
});

describe("the build", () => {
  it("leaves other pages alone, and says the list comes from the build in development", () => {
    const { root, markdown } = project();
    expect(transform(root, markdown, "<main></main>", { bundle: bundle(root) })).toBe("<main></main>");
    expect(transform(root, markdown, PAGE, {})).toContain("generated by the production build");
  });

  it("writes THIRD-PARTY.md, then fills the page with the versions and the texts", () => {
    const { root, markdown } = project();
    record(root, markdown);
    expect(readFileSync(markdown, "utf8")).toContain("| Emscripten runtime | 7.0.1 | MIT | https://github.com/emscripten-core/emscripten | The JavaScript glue |");
    const html = transform(root, markdown, PAGE, { bundle: bundle(root) });
    expect(html).toContain("vite 8.4.0");
    expect(html).toContain("Emscripten is available under 2 licenses");
    expect(html).not.toContain("Licenses of bundled dependencies");
  });

  it("keeps passing when Dependabot bumps an npm package", () => {
    const { root, markdown } = project();
    record(root, markdown);
    const bumped = project("8.5.0");
    writeFileSync(bumped.markdown, readFileSync(markdown, "utf8"));
    expect(transform(bumped.root, bumped.markdown, PAGE, { bundle: bundle(bumped.root) })).toContain("vite 8.5.0");
  });

  it("stops a new shipped package until THIRD-PARTY.md lists it", () => {
    const { root, markdown } = project();
    record(root, markdown);
    const more = bundle(root);
    (more["assets/index.js"] as unknown as { moduleIds: string[] }).moduleIds.push(`${root}/node_modules/left-pad/index.js`);
    expect(() => transform(root, markdown, PAGE, { bundle: more })).toThrow(/left-pad is not in package-lock\.json/);
  });

  it("stops a new Emscripten until components.json gives its versions", () => {
    const { root, markdown } = project("8.4.0", "7.1.0");
    expect(() => transform(root, markdown, PAGE, { bundle: bundle(root) })).toThrow("Emscripten runtime is 7.0.1 in components.json but 7.1.0 in emsdk/Dockerfile");
  });
});
