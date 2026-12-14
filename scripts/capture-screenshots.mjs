// Regenerates gameplay WebPs for every live game in games.json.
//
//   npm install playwright-core
//   CHROME_PATH=/usr/bin/google-chrome node scripts/capture-screenshots.mjs
//
// Needs a local Chromium and Python with Pillow. Each WebP stays under about 150 KB.

import { createRequire } from "node:module";
import { execFile } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { promisify } from "node:util";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const execFileAsync = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "screenshots");
const chrome = process.env.CHROME_PATH || "/usr/bin/google-chrome";

async function openGame(browser, slug) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto(`https://impulsebsd.github.io/${slug}/`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(1400);
  return page;
}

async function button(page, name) {
  await page.getByRole("button", { name }).first().click({ timeout: 8000 });
}

async function hideAim(page) {
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("div, span, p, button")) {
      const text = (el.innerText || "").trim();
      if (text.length < 40 && /click to aim|tap to aim|touch to aim/i.test(text)) {
        el.style.display = "none";
      }
    }
  });
}

const drivers = {
  async "impulse-ftl"(page) {
    await page.keyboard.press("Enter");
    await page.waitForTimeout(700);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1300);
    await page.keyboard.press("j");
    await page.waitForTimeout(400);
    await page.mouse.click(418, 372);
    await page.waitForTimeout(2400);
    await page.keyboard.press("2");
    await page.waitForTimeout(700);
    await page.keyboard.press("1");
    await page.mouse.click(1040, 360);
    await page.waitForTimeout(700);
  },
  async "impulse-cards"(page) {
    await button(page, "Let's Play");
    await page.waitForTimeout(300);
    await button(page, "PLAY");
    await page.waitForTimeout(400);
    await button(page, "START RUN");
    await page.waitForTimeout(1000);
    await button(page, "Select");
    await page.waitForTimeout(1500);
    for (const x of [420, 530, 640, 750, 860]) await page.mouse.click(x, 580);
    await page.keyboard.press("Space");
    await page.waitForTimeout(900);
  },
  async "impulse-circuit"(page) {
    await button(page, "PLAY CAMPAIGN");
    await page.waitForTimeout(700);
    await button(page, "LAUNCH CAMPAIGN");
    await page.waitForTimeout(2800);
    await page.keyboard.down("ArrowRight");
    await page.keyboard.press("Space");
    await page.waitForTimeout(300);
    await page.keyboard.press("z");
    await page.waitForTimeout(900);
    await page.keyboard.up("ArrowRight");
  },
  async "impulse-n-fred"(page) {
    await button(page, /PLAY EXPEDITION/);
    await page.waitForTimeout(500);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1000);
    await page.getByRole("button", { name: /Got it/i }).click().catch(() => {});
    await page.waitForTimeout(400);
    await page.keyboard.down("d");
    await page.keyboard.press("Space");
    await page.waitForTimeout(180);
    await page.keyboard.up("d");
  },
  async "impulse-skybreaker"(page) {
    await button(page, "FIRST FLIGHT");
    await page.waitForTimeout(1200);
    await page.getByText("LAUNCH").first().click().catch(async () => {
      await page.keyboard.press("Enter");
    });
    await page.waitForTimeout(1600);
    await page.keyboard.down("ArrowUp");
    await page.keyboard.down("Space");
    await page.waitForTimeout(1400);
    await page.keyboard.up("Space");
    await page.keyboard.up("ArrowUp");
  },
  async "impulse-tato"(page) {
    await button(page, /NEW RUN/);
    await page.waitForTimeout(700);
    for (let i = 0; i < 4; i += 1) {
      await page.keyboard.press("Enter");
      await page.waitForTimeout(700);
    }
    await page.getByRole("button", { name: /GOT IT/i }).click().catch(() => {});
    await page.waitForTimeout(300);
    await page.keyboard.down("d");
    await page.mouse.move(760, 280);
    await page.mouse.down();
    await page.waitForTimeout(700);
    await page.keyboard.press("f");
    await page.mouse.up();
    await page.keyboard.up("d");
  },
  async "impulse-bonk"(page) {
    await page.getByRole("button", { name: /GOT IT/i }).click().catch(() => {});
    await page.waitForTimeout(300);
    await button(page, "PLAY");
    await page.waitForTimeout(2200);
    await page.keyboard.down("d");
    await page.keyboard.press("Space");
    await page.waitForTimeout(900);
    await page.keyboard.up("d");
  },
  async "impulse-arena"(page) {
    await button(page, "DROP IN");
    await page.waitForTimeout(1500);
    const skip = page.getByText(/SKIP DRILL/i).first();
    if (await skip.count()) {
      const box = await skip.boundingBox();
      if (box) await page.mouse.click(box.x + box.width / 2, box.y + 8);
    }
    await page.waitForTimeout(600);
    await page.mouse.click(640, 400);
    await hideAim(page);
    await page.mouse.move(1100, 480);
    await page.mouse.down();
    await page.waitForTimeout(700);
    await page.mouse.up();
    await hideAim(page);
  },
};

async function writeWebp(pngPath, dest, width) {
  const script = `
from PIL import Image
import os, sys
im = Image.open(sys.argv[1]).convert("RGB")
width = int(sys.argv[3])
im = im.resize((width, round(width * 9 / 16)), Image.Resampling.LANCZOS)
dest = sys.argv[2]
for quality in range(80, 28, -4):
    im.save(dest, "WEBP", quality=quality, method=6)
    if os.path.getsize(dest) <= 150_000:
        break
print(os.path.getsize(dest))
`;
  const { stdout } = await execFileAsync("python3", ["-c", script, pngPath, dest, String(width)]);
  return Number(stdout.trim());
}

const catalog = JSON.parse(await readFile(path.join(root, "games.json"), "utf8"));
const live = catalog.games.filter((game) => game.status === "live" && drivers[game.slug]);
const browser = await chromium.launch({
  executablePath: chrome,
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"],
});
await mkdir(outDir, { recursive: true });

for (const game of live) {
  const page = await openGame(browser, game.slug);
  try {
    await drivers[game.slug](page);
    const png = path.join(os.tmpdir(), `impulse-${game.slug}.png`);
    await page.screenshot({ path: png });
    const wide = await writeWebp(png, path.join(outDir, `${game.slug}-1280.webp`), 1280);
    const narrow = await writeWebp(png, path.join(outDir, `${game.slug}-640.webp`), 640);
    console.log(`${game.slug} ${Math.round(wide / 1024)}KB ${Math.round(narrow / 1024)}KB`);
  } catch (error) {
    console.error(`${game.slug} failed: ${error.message}`);
    process.exitCode = 1;
  }
  await page.close();
}
await browser.close();
