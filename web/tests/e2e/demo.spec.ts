import { expect, test, type Locator, type Page } from "@playwright/test";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const terminal = (page: Page) => page.getByRole("log", { name: "Output" });
const comparison = (page: Page) => page.getByRole("region", { name: "Compared with GNU ls" });
const cases = (page: Page) => page.getByRole("region", { name: "Every case, next to GNU ls" });
const folders = (page: Page) => page.getByRole("region", { name: "Explore the folders" });
const subjectLink = (page: Page) => page.getByRole("list", { name: "Elsewhere" }).getByRole("link").first();
const SUBJECT_URL = "https://github.com/Studio-17/Epitech-Subjects/blob/main/Semester-1/B-PSU-100/My_ls/MyLs/my_ls.pdf";

async function run(page: Page, command: string): Promise<void> {
  await page.getByRole("textbox", { name: "Command" }).fill(command);
  await page.getByRole("button", { name: "Run", exact: true }).click();
}

async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

test.describe("once loaded", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(terminal(page)).toContainText("éclair.txt");
    // The first case is compared when the page opens: wait for it, so nothing moves later.
    await expect(cases(page).getByRole("article", { name: "Case basics_plain" })).toBeVisible();
  });

  test("runs ls when the page opens and shows it matches GNU ls", async ({ page }) => {
    await expect(comparison(page)).toContainText("Identical to GNU ls 9.1");
    await expect(page.locator(".t-status").first()).toContainText("exit 0");
    await expect(page.getByRole("button", { name: "List a folder ls" })).toHaveAttribute("aria-current", "step");
  });

  test("runs a guided step and explains the columns of -l", async ({ page }) => {
    const step = page.getByRole("button", { name: "See the details ls -l" });
    await step.click();
    await expect(terminal(page)).toContainText("-rw-r--r-- 1 bob ops  1200 Jun 13 12:00 README.md");
    await expect(comparison(page)).toContainText("Identical to GNU ls 9.1");
    await expect(comparison(page)).toContainText("Reading the first line");
    await expect(step).toHaveAttribute("aria-current", "step");
  });

  test("runs every case: all identical to GNU ls", async ({ page }) => {
    test.setTimeout(180_000);
    await cases(page).getByRole("button", { name: "Run every case" }).click();
    await expect(cases(page).getByRole("status")).toHaveText("160 of 160 cases identical to GNU ls.", { timeout: 170_000 });
    await expect(cases(page).locator(".badge--same")).toHaveCount(161);
    await expect(cases(page).locator(".badge--different")).toHaveCount(0);
  });

  test("shows one case side by side with GNU's output", async ({ page }) => {
    await cases(page).getByRole("radio", { name: /Dates/ }).check();
    await cases(page).getByRole("button", { name: /^Six months ?my_ls -l six_months .* in times/ }).click();
    const view = cases(page).getByRole("article", { name: "Case times_six_months" });
    await expect(view.getByRole("region", { name: "Output of my_ls for times_six_months" })).toContainText("Dec 14 21:05 six_months_minus_1s");
    await expect(view.getByRole("region", { name: "Output of GNU ls for times_six_months" })).toContainText("Dec 14  2022 six_months");
    await expect(view.locator(".compare__what .badge")).toHaveText("Identical");
  });

  test("opens the recorded case of a typed command", async ({ page }) => {
    await run(page, "ls -la");
    await comparison(page).getByRole("button", { name: /See both outputs/ }).click();
    await expect(cases(page).getByRole("button", { name: /^Long all ?my_ls -la ?in basics ?(Not run|Identical)$/ })).toHaveAttribute("aria-pressed", "true");
    await expect(cases(page).getByRole("article", { name: "Case basics_long_all" })).toBeVisible();
  });

  test("says when a command has no recorded reference", async ({ page }) => {
    await run(page, "ls -al");
    await expect(comparison(page)).toContainText("No recorded reference");
    await expect(comparison(page)).toContainText("-a");
  });

  test("applies the permissions of Linux", async ({ page }) => {
    await run(page, "cd ../perms");
    await run(page, "ls locked");
    await expect(terminal(page)).toContainText("my_ls: cannot open directory 'locked': Permission denied");
    await expect(page.locator(".t-status").last()).toContainText("exit 84 · ");
    await expect(page.locator(".t-status").last()).toContainText("the subject's error status, GNU returns 1 or 2");
    await expect(comparison(page)).toContainText("Identical to GNU ls 9.1");
    await expect(comparison(page)).toContainText("Permission denied");
    await run(page, "cd locked");
    await expect(terminal(page)).toContainText("cd: locked: Permission denied");
  });

  test("runs the bonus, with its own recorded cases", async ({ page }) => {
    await run(page, "bonus/my_ls -C");
    await expect(terminal(page)).toContainText(/-dash-file\s+Makefile/);
    await expect(comparison(page)).toContainText("Identical to GNU ls 9.1");
    await run(page, "ls -C");
    await expect(terminal(page)).toContainText("my_ls: unsupported option -- 'C'");
    await cases(page).getByRole("button", { name: /^Columns ?bonus\/my_ls -C ?in basics/ }).click();
    await expect(cases(page).getByRole("region", { name: "Output of bonus/my_ls for basics_columns" })).toContainText("Makefile");
  });

  test("filters the 43 cases bonus/my_ls runs", async ({ page }) => {
    // The count is part of the name of the filter.
    const filter = cases(page).getByRole("radio", { name: /^Bonus: bonus\/my_ls ?43$/ });
    await filter.check();
    const shown = cases(page).locator("li:not([hidden]) .case__command code");
    await expect(shown).toHaveCount(43);
    for (const command of await shown.allTextContents()) expect(command).toMatch(/(^| )bonus\/my_ls( |$)/);
  });

  test("states the 84 next to a comparison that ends in an error", async ({ page }) => {
    await cases(page).getByRole("radio", { name: /Everyday files/ }).check();
    await cases(page).getByRole("button", { name: /^Operand missing only ?my_ls missing/ }).click();
    const view = cases(page).getByRole("article", { name: "Case basics_operand_missing_only" });
    await expect(view).toContainText("exit 84: the subject's error status");
    await expect(view).toContainText("GNU ls exits with 2 here; the subject asks for 84 on any error");
    await expect(view.locator(".compare__what .badge")).toHaveText("Identical");
  });

  test("runs a sample folder action", async ({ page }) => {
    await folders(page).getByRole("radio", { name: "links" }).check();
    await folders(page).getByRole("button", { name: /^Details ?ls -l$/ }).click();
    await expect(terminal(page)).toContainText("broken -> missing.txt");
    await expect(comparison(page)).toContainText("Identical to GNU ls 9.1");
  });

  test("lists a folder opened by the visitor, without uploading it", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.method()));
    const root = mkdtempSync(join(tmpdir(), "my-ls-"));
    mkdirSync(join(root, "notes"));
    writeFileSync(join(root, "notes", "todo.txt"), "buy milk\n");
    writeFileSync(join(root, "notes", "ideas.md"), "# ideas\n");
    await page.locator('input[type="file"]').setInputFiles(join(root, "notes"));
    await expect(terminal(page)).toContainText("notes opened");
    await expect(terminal(page)).toContainText(/-rw-r--r-- 1 you you\s+9 .* todo\.txt/);
    await expect(comparison(page)).toContainText("Your folder: no reference");
    expect(requests.filter((method) => method !== "GET")).toEqual([]);
  });

  test("completes names with Tab", async ({ page }) => {
    const input = page.getByRole("textbox", { name: "Command" });
    await input.fill("ls -l REA");
    await input.press("Tab");
    await expect(input).toHaveValue("ls -l README.md ");
  });

  test("lets Tab leave the empty command field", async ({ page }) => {
    const input = page.getByRole("textbox", { name: "Command" });
    await input.focus();
    await input.press("Tab");
    await expect(page.getByRole("button", { name: "Run", exact: true })).toBeFocused();
  });

  test("fits the screen without horizontal scrolling", async ({ page }) => {
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  test("keeps working when the network drops after loading", async ({ page }) => {
    await page.route("**/*", (route) => route.abort());
    await run(page, "ls -R");
    await expect(terminal(page)).toContainText("./src/lib:");
    await expect(terminal(page)).not.toContainText("could not start");
  });
});

test.describe("on a 360 px wide phone", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test("shows only the icon of the Subject button, with its full name kept", async ({ page }) => {
    await page.goto("/");
    const box = await subjectLink(page).boundingBox();
    expect(box?.width).toBe(44);
    expect(box?.height).toBe(44);
    await expect(subjectLink(page)).toHaveAccessibleName("The Epitech subject: PDF in Studio-17/Epitech-Subjects on GitHub");
  });

  test("never scrolls sideways: wide output scrolls inside its box", async ({ page }) => {
    await page.goto("/");
    await expect(terminal(page)).toContainText("éclair.txt");
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    await run(page, "cd ../perms");
    await run(page, "ls -l");
    await expect(terminal(page)).toContainText("maximilian_von_bergstrom");
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    const output = await terminal(page).evaluate((element) => ({ scroll: element.scrollWidth, visible: element.clientWidth }));
    expect(output.scroll).toBeGreaterThan(output.visible);
    await cases(page).getByRole("button", { name: /^Long ?my_ls -l ?in basics ?(Not run|Identical)$/ }).click();
    await expect(cases(page).getByRole("article", { name: "Case basics_long" })).toBeVisible();
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });
});

test.describe("while loading", () => {
  test("says what to do when my_ls cannot be downloaded", async ({ page }) => {
    await page.route("**/*.wasm", (route) => route.abort());
    await page.goto("/");
    await expect(terminal(page)).toContainText("my_ls could not start");
    await expect(terminal(page)).toContainText("Check your connection, then reload the page.");
    await expect(cases(page).getByRole("alert")).toContainText("my_ls could not start");
  });

  test("shows an actionable error when the demo cannot start", async ({ page }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(Intl, "DateTimeFormat");
    });
    await page.goto("/");
    await expect(page.getByRole("alert")).toContainText("The demo could not start in this browser.");
    await expect(page.getByRole("alert")).toContainText("Reload the page to try again.");
  });
});

test("puts the subject's rules first, with the check of this commit", async ({ page }) => {
  await page.goto("/");
  const first = page.locator("main > section.section").first();
  await expect(first).toHaveAttribute("id", "rules");
  await expect(first.getByRole("list", { name: "Functions the subject allows" })).toContainText("readlink");
  const check = first.locator("#subject-check .check");
  // CI builds the site with its own commit and recording; anywhere else it must not claim a proof.
  if (process.env.EXPECT_VERIFIED === "true") {
    await expect(check).toHaveAttribute("data-state", "verified");
    await expect(check).toContainText("16 functions imported, all authorized by the subject");
  } else {
    await expect(check.locator(".check__badge")).not.toHaveText("Verified");
  }
  await expect(first.getByRole("link", { name: "Read the subject" })).toHaveAttribute("href", SUBJECT_URL);
});

test("the header links to the subject, the source code and LinkedIn, in a new tab", async ({ page }) => {
  await page.goto("/");
  await expect(subjectLink(page)).toHaveAttribute("href", SUBJECT_URL);
  await expect(subjectLink(page)).toHaveAttribute("target", "_blank");
  await expect(subjectLink(page)).toHaveAttribute("rel", "noopener noreferrer");
  const github = page.getByRole("link", { name: /Source code on GitHub/ });
  const linkedin = page.getByRole("link", { name: /on LinkedIn/ });
  await expect(github).toHaveAttribute("href", "https://github.com/arthurepitech/my_ls");
  await expect(linkedin).toHaveAttribute("href", "https://www.linkedin.com/in/arthur-dossantos-tech/");
  for (const link of [github, linkedin]) {
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await expect(link).toHaveAttribute("target", "_blank");
    const box = await link.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
});

// The policy of the production server: no inline script or style, nothing from elsewhere.
const CSP =
  "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data:; font-src 'self'; " +
  "connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

test("works under the Content Security Policy of the server", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy|Refused to/.test(message.text())) violations.push(message.text());
  });
  await page.route("**/*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), "content-security-policy": CSP } });
  });
  await page.goto("/");
  await expect(terminal(page)).toContainText("éclair.txt");
  await run(page, "ls -l");
  await expect(comparison(page)).toContainText("Identical to GNU ls 9.1");
  await page.goto("/third-party.html");
  await expect(page.getByRole("heading", { name: "Third-party software" })).toBeVisible();
  expect(violations).toEqual([]);
});

/** The alpha of an element's computed background colour: 1 when nothing shows through it. */
async function backgroundAlpha(locator: Locator): Promise<number> {
  const colour = await locator.evaluate((element) => getComputedStyle(element).backgroundColor);
  const channels = /rgba?\(([^)]*)\)/.exec(colour)?.[1]?.split(/[\s,/]+/).filter((part) => part !== "") ?? [];
  return channels.length === 4 ? Number(channels[3]) : channels.length === 3 ? 1 : Number.NaN;
}

for (const path of ["/", "/third-party.html"]) {
  test(`keeps the header opaque over the content that scrolls under it (${path})`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => window.scrollTo(0, 900));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    const header = page.locator(".topbar");
    expect((await header.boundingBox())?.y).toBe(0);
    expect(await backgroundAlpha(header)).toBe(1);
    if (path === "/") expect(await backgroundAlpha(page.locator(".drop-overlay"))).toBe(1);
  });
}

test.describe("third-party software", () => {
  const headerLinks = (page: Page) =>
    page.getByRole("list", { name: "Elsewhere" }).getByRole("link").evaluateAll((links) => links.map((link) => [link.getAttribute("href"), link.getAttribute("aria-label")]));

  test("the footer links to what the page ships, with the licence texts", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("contentinfo").getByRole("link", { name: "Third-party software" }).click();
    await expect(page).toHaveURL(/third-party\.html$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Third-party software");
    for (const name of ["Emscripten runtime", "musl libc", "compiler-rt builtins", "dlmalloc", "@fontsource/jetbrains-mono", "vite"])
      await expect(page.getByRole("main").getByRole("link", { name, exact: true })).toBeVisible();
    await expect(page.locator("#emscripten-runtime pre")).toContainText("Permission is hereby granted");
    await expect(page.locator("#fontsource-jetbrains-mono pre")).toContainText("SIL OPEN FONT LICENSE");
  });

  test("keeps the full header, and the back row under it at the left of the content", async ({ page }) => {
    await page.goto("/");
    const home = await headerLinks(page);
    await page.goto("/third-party.html");
    expect(await headerLinks(page)).toEqual(home);
    const back = page.getByRole("link", { name: "Back to the demo" });
    await expect(page.locator(".page > *").first()).toHaveClass("back-row");
    const [header, button, content] = await Promise.all([page.locator(".topbar").boundingBox(), back.boundingBox(), page.getByRole("main").boundingBox()]);
    expect(button?.x).toBe(content?.x);
    expect(button?.y).toBeGreaterThan((header?.y ?? 0) + (header?.height ?? 0));
    expect(button?.y).toBeLessThan(content?.y ?? 0);
    expect(button?.height).toBe(44);
    await back.click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("my_ls");
  });
});

test.describe("third-party software on small screens", () => {
  for (const width of [360, 320]) {
    test.describe(`${width} px wide`, () => {
      test.use({ viewport: { width, height: 740 } });

      test("shows the header, the back row, and no sideways scrolling", async ({ page }) => {
        await page.goto("/third-party.html");
        for (const name of [/The Epitech subject/, /Source code on GitHub/, /on LinkedIn/]) await expect(page.getByRole("link", { name })).toBeVisible();
        const back = page.getByRole("link", { name: "Back to the demo" });
        await expect(back).toBeVisible();
        const box = await back.boundingBox();
        expect(box?.height).toBe(44);
        // Under 360 px only the icon shows, in a 44 px square; the name stays.
        if (width < 360) expect(box?.width).toBe(44);
        else await expect(back.getByText("Back", { exact: true })).toBeVisible();
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      });
    });
  }
});
