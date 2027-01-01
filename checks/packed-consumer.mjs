import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import { build, preview } from "vite";

const packageName = "@splitin/react-mobile-interactions";
const packageRoot = fileURLToPath(new URL("../", import.meta.url));
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const consumerVersions = {
  18: { react: "18.3.1", reactTypes: "18.3.32", domTypes: "18.3.7" },
  19: { react: "19.3.1", reactTypes: "19.3.3", domTypes: "19.3.0" },
};
const majors = process.argv.slice(2);
if (majors.length === 0) {
  majors.push("18", "19");
}
for (const major of majors) {
  assert(Object.hasOwn(consumerVersions, major), "Choose React 18 or 19.");
}

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, stdio: "inherit" });
}

async function runBrowserScenario(browser, server, reactVersion) {
  const context = await browser.newContext({
    viewport: { width: 420, height: 780 },
    isMobile: true,
    hasTouch: true,
  });
  context.setDefaultTimeout(10000);
  try {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") {
        errors.push(message.text());
      }
    });
    const session = await context.newCDPSession(page);
    const address = server.httpServer.address();
    const home = `http://127.0.0.1:${address.port}`;
    const transition = page.getByTestId("route-transition");
    const panel = page.getByRole("tabpanel");
    const filters = page.getByRole("dialog", { name: "Project filters" });
    const item = page.getByRole("dialog", { name: "Item detail" });
    const edge = page.getByTestId("edge");
    const count = page.getByLabel("Tab swipe count");
    const preventedMoves = page.getByLabel("Cancelled horizontal movement");
    const activeTab = (name) => page.getByRole("tab", { name, selected: true });

    async function swipe(locator, start, end, yOffset) {
      const { x, y } = await locator.boundingBox();
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: x + start, y: y + yOffset }],
      });
      for (const fraction of [0.35, 0.7, 1]) {
        await session.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: x + start + (end - start) * fraction, y: y + yOffset }],
        });
      }
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    }

    async function openNestedOverlays() {
      await page.getByRole("button", { name: "Open filters" }).click();
      await filters.getByRole("button", { name: "Open item" }).click();
      await expect(item).toBeVisible();
    }

    async function assertBackOrder(goBack) {
      await goBack();
      await expect(item).toHaveCount(0);
      await expect(filters).toBeVisible();
      await expect(page).toHaveURL(`${home}/project`);

      await goBack();
      await expect(filters).toHaveCount(0);
      await expect(page).toHaveURL(`${home}/project`);

      await goBack();
      await expect(page).toHaveURL(`${home}/`);
      await expect(transition.getByRole("heading", { name: "Projects" })).toBeVisible();
    }

    console.log(`Checking React ${reactVersion} at ${home}.`);
    await page.goto(home, { timeout: 15000 });
    await expect(page.getByLabel("React version")).toHaveText(reactVersion);
    await page.getByRole("button", { name: "Open project" }).click();
    await expect(page).toHaveURL(`${home}/project`);
    await expect(transition.getByRole("heading", { name: "Project detail" })).toBeVisible();
    await expect(transition).toHaveCSS("transform", "none");

    await expect(activeTab("Overview")).toBeVisible();
    await swipe(panel, 230, 70, 115);
    await expect(activeTab("Details")).toBeVisible();
    await expect(count).toHaveText("1");
    await expect(preventedMoves).toHaveText(/[1-9]/);
    await swipe(panel, 80, 240, 115);
    await expect(activeTab("Overview")).toBeVisible();
    await expect(count).toHaveText("2");
    await swipe(page.getByRole("textbox", { name: "Filter items" }), 125, 45, 8);
    await expect(activeTab("Overview")).toBeVisible();
    await expect(count).toHaveText("2");

    await activeTab("Overview").focus();
    await page.keyboard.press("ArrowRight");
    await expect(activeTab("Details")).toBeFocused();
    await expect(panel).toHaveText(/Details panel/);
    await page.keyboard.press("ArrowLeft");
    await expect(activeTab("Overview")).toBeFocused();
    await expect(count).toHaveText("2");

    console.log("Tab touch and keyboard checks passed.");
    await openNestedOverlays();
    await assertBackOrder(() => swipe(edge, 4, 144, 16));
    console.log("Nested touch back passed.");

    await page.getByRole("button", { name: "Open project" }).click();
    await openNestedOverlays();
    await assertBackOrder(async () => {
      // The test host supplies Escape handling, just as it owns its route history.
      await page.locator("main").evaluate((element) => {
        element.tabIndex = -1;
        element.focus();
      });
      await page.keyboard.press("Escape");
    });

    assert.deepEqual(errors, [], "Browser console and page errors");
  } finally {
    await context.close();
  }
}

const scratch = await mkdtemp(join(await realpath(tmpdir()), "mobile-interactions-consumer-"));
const manifest = JSON.parse(await readFile(join(packageRoot, "package.json"), "utf8"));
let browser;
try {
  const [packed] = JSON.parse(execFileSync(
    npm,
    ["pack", "--json", "--pack-destination", scratch],
    { cwd: packageRoot, encoding: "utf8" },
  ));
  assert.equal(packed.name, packageName);
  assert.equal(packed.version, manifest.version);
  const packedPaths = packed.files.map(({ path }) => path);
  for (const path of [
    "dist/index.js", "dist/index.cjs", "dist/index.node.js", "dist/index.d.ts", "dist/index.d.cts",
  ]) {
    assert(packedPaths.includes(path), `Missing package entry ${path}`);
  }
  assert(packedPaths.every((path) =>
    path.startsWith("dist/") || ["LICENSE", "README.md", "package.json"].includes(path)));
  const artifact = join(scratch, packed.filename);

  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL });
  for (const major of majors) {
    const consumer = join(scratch, `react-${major}`);
    await cp(new URL("./consumer", import.meta.url), consumer, { recursive: true });
    const versions = consumerVersions[major];
    await writeFile(join(consumer, "package.json"), JSON.stringify({
      name: `packed-react-${major}-consumer`,
      private: true,
      type: "module",
      dependencies: {
        [packageName]: `file:${artifact}`,
        "framer-motion": "12.43.0",
        react: versions.react,
        "react-dom": versions.react,
      },
      devDependencies: {
        "@types/react": versions.reactTypes,
        "@types/react-dom": versions.domTypes,
      },
    }, null, 2));
    run(npm, ["install", "--include=dev", "--no-audit", "--no-fund"], consumer);
    run(process.execPath, [join(packageRoot, "node_modules/typescript/bin/tsc")], consumer);
    run(process.execPath, ["-e", `
      const assert = require("node:assert/strict");
      const api = require("${packageName}");
      assert.equal(typeof api.useSwipeableTabs, "function");
      assert.equal(api.createMobileBackController().triggerBack(), false);
    `], consumer);
    run(process.execPath, ["mixed-entry.mjs"], consumer);
    await build({
      root: consumer,
      configFile: false,
      build: {
        rollupOptions: {
          onwarn(warning, warn) {
            // Framer Motion's client directives need no special handling in a browser-only app.
            if (warning.code !== "MODULE_LEVEL_DIRECTIVE" || !warning.id?.includes("/framer-motion/")) {
              warn(warning);
            }
          },
        },
      },
    });
    const server = await preview({
      root: consumer,
      configFile: false,
      preview: { host: "127.0.0.1", port: 0 },
    });
    try {
      await runBrowserScenario(browser, server, versions.react);
    } finally {
      await server.close();
    }
    console.log(`Packed ${packed.version} passed with React ${versions.react} in Chromium ${browser.version()}.`);
  }
} finally {
  await browser?.close();
  await rm(scratch, { recursive: true, force: true });
}
