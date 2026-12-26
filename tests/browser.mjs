import assert from "node:assert/strict";
import { chromium, devices } from "playwright";

const baseURL = process.env.THRONGLETS_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ headless: true });
const failures = [];

async function exercise(name, contextOptions) {
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  page.on("pageerror", error => failures.push(`${name}: page error: ${error.message}`));
  page.on("console", message => {
    if (message.type() === "error") failures.push(`${name}: console error: ${message.text()}`);
  });

  try {
    await page.goto(baseURL, { waitUntil: "networkidle" });
    await page.locator("#game").waitFor({ state: "visible" });
    await page.waitForFunction(() => {
      const canvas = document.querySelector("#game");
      return canvas && canvas.width > 0 && canvas.height > 0;
    });

    assert.equal(await page.title(), "Thronglets");
    assert.equal(await page.locator("#tools .tool").count(), 6);
    assert.equal(await page.locator("#pop-num").innerText(), "38");
    assert.equal(await page.locator("#panel").isVisible(), false);

    // Toolbar controls must select the requested tool and expose their state accessibly.
    for (const tool of ["feed", "tree", "rock", "remove", "egg", "inspect"]) {
      const button = page.locator(`[data-tool="${tool}"]`);
      await button.click();
      assert.equal(await button.getAttribute("aria-pressed"), "true", `${tool} tool should become active`);
      assert.equal(await page.locator("#hint").innerText(), {
        inspect: "Tap a Thronglet to meet it",
        feed: "Tap the grass to drop berries",
        tree: "Tap the grass to plant a tree",
        rock: "Tap the grass to place a rock",
        remove: "Tap a tree or rock to remove it",
        egg: "Tap the grass to nestle an egg"
      }[tool]);
    }

    // Pause/resume must toggle both the accessible label and pressed state.
    await page.locator("#pause").click();
    assert.equal(await page.locator("#pause").getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator("#pause").getAttribute("aria-label"), "Resume the world");
    await page.locator("#pause").click();
    assert.equal(await page.locator("#pause").getAttribute("aria-pressed"), "false");

    // Colony log opens and closes without obscuring the rest of the app state.
    await page.locator("#log-btn").click();
    assert.equal(await page.locator("#log-panel").isVisible(), true);
    await page.locator("#log-close").click();
    assert.equal(await page.locator("#log-panel").isVisible(), false);

    // Find a creature by tapping a coarse canvas grid, rather than assuming a fixed spawn coordinate.
    const canvas = page.locator("#game");
    const bounds = await canvas.boundingBox();
    let selected = false;
    for (let row = 1; row <= 7 && !selected; row++) {
      for (let col = 1; col <= 7 && !selected; col++) {
        const point = {
          x: bounds.width * col / 8,
          y: bounds.height * row / 8
        };
        // On small screens the toolbar and bottom bar overlay the canvas.
        // Only tap points that are actually exposed to pointer events.
        const exposed = await canvas.evaluate((element, p) => {
          const rect = element.getBoundingClientRect();
          return document.elementFromPoint(rect.left + p.x, rect.top + p.y) === element;
        }, point);
        if (!exposed) continue;
        await canvas.click({ position: point });
        selected = await page.locator("#panel").isVisible();
      }
    }
    assert.equal(selected, true, "tapping a creature should open its details panel");
    assert.ok((await page.locator("#panel-name").innerText()).trim().length > 0);
    await page.locator("#pet").click();
    await page.locator("#feed-one").click();
    await page.locator("#talk").click();

    // Teaching a word should accept input and persist the changed colony.
    await page.locator("#teach-word").fill("hello");
    await page.locator("#teach").locator('button[type="submit"]').click();
    await page.waitForFunction(() => {
      const saved = localStorage.getItem("thronglets-3-world-v1");
      return saved && JSON.parse(saved).world;
    });

    // Close/reload checks save recovery and keeps the colony usable.
    await page.locator("#panel-close").click();
    assert.equal(await page.locator("#panel").isVisible(), false);
    await page.reload({ waitUntil: "networkidle" });
    assert.equal(await page.locator("#pop-num").innerText(), "38");
    assert.equal(await page.locator("#log-btn").isVisible(), true);
    assert.equal(await page.locator("#game").isVisible(), true);

    // Placement tools should write to the saved world, not just change their icon.
    await page.locator('[data-tool="tree"]').click();
    const before = await page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem("thronglets-3-world-v1"));
      return data.world.placed.length;
    });
    const afterBounds = await canvas.boundingBox();
    await canvas.click({ position: { x: afterBounds.width * 0.52, y: afterBounds.height * 0.55 } });
    await page.waitForFunction(previous => {
      const data = JSON.parse(localStorage.getItem("thronglets-3-world-v1"));
      return data && data.world.placed.length > previous;
    }, before);
  } catch (error) {
    failures.push(`${name}: ${error.stack || error.message}`);
    await page.screenshot({ path: `/tmp/thronglets-${name.replace(/[^a-z0-9]+/gi, "-")}.png`, fullPage: true }).catch(() => {});
  } finally {
    await context.close();
  }
}

try {
  await exercise("desktop", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await exercise("iphone-sized", {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true
  });
} finally {
  await browser.close();
}

if (failures.length) {
  console.error(failures.join("\n\n"));
  process.exitCode = 1;
} else {
  console.log("Browser regression checks passed on desktop and iPhone-sized touch viewports.");
}
