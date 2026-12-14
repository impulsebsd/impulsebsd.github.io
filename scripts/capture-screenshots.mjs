// Regenerates gameplay WebPs for every live game in games.json.
//
//   npm install playwright-core
//   CHROME_PATH=/usr/bin/google-chrome node scripts/capture-screenshots.mjs
//   node scripts/capture-screenshots.mjs impulse-arena impulse-tato
//
// Needs a local Chromium and Python with Pillow. Each WebP stays under about 150 KB.
// Optional slug arguments recapture only those games. Loads bypass the HTTP cache.

import { createRequire } from "node:module";
import { execFile } from "node:child_process";
import { copyFile, mkdir, readFile } from "node:fs/promises";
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
const only = new Set(process.argv.slice(2));

async function openGame(browser, slug) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  const client = await context.newCDPSession(page);
  await client.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (slug === "impulse-arena") {
    await page.route("**/impulse-arena/assets/*.js", async (route) => {
      const response = await route.fetch();
      let body = await response.text();
      const needle = "window.__ARENA__={snapshot:()=>this.snapshot(),command:n=>this.command(n),pose:n=>this.pose(n),lookAtNearest:()=>this.lookAtNearest()}";
      if (!body.includes(needle)) throw new Error("Arena capture hook was not in the live build");
      body = body.replace(needle, `${needle.slice(0, -1)},player:this.player,horde:this.horde}`);
      await route.fulfill({ response, body });
    });
    await page.addInitScript(() => {
      localStorage.setItem("impulse-arena-settings-v1", JSON.stringify({
        tutorialDone: true,
        map: "crucible",
        quality: "high",
        autoFireTouched: true,
      }));
    });
  }
  const stamp = Date.now();
  const url = `https://impulsebsd.github.io/${slug}/?nocache=${stamp}`;
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.evaluate(async () => {
    const regs = await navigator.serviceWorker?.getRegistrations?.() ?? [];
    await Promise.all(regs.map((reg) => reg.unregister()));
    if (typeof caches !== "undefined") {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
  });
  await page.goto(`${url}&fresh=1`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(900);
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

async function clickNamed(page, pattern) {
  const target = page.getByRole("button", { name: pattern }).first();
  if (await target.count()) {
    await target.click({ timeout: 1500 }).catch(() => {});
    return true;
  }
  return false;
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
    await page.waitForFunction(() => window.__IMPULSE_DEBUG__, null, { timeout: 20000 });
    await button(page, "Let's Play");
    await page.waitForTimeout(250);
    await page.getByRole("button", { name: "PLAY", exact: true }).click();
    await page.waitForTimeout(350);
    await button(page, "START RUN");
    await page.waitForTimeout(800);
    await button(page, "Select");
    await page.waitForTimeout(900);
    await page.waitForFunction(() => window.__IMPULSE_DEBUG__.getState().phase === "PLAYING", null, { timeout: 15000 });
    const dealt = await page.evaluate(() => {
      const debug = window.__IMPULSE_DEBUG__;
      const state = debug.getState();
      const byId = new Map((state.fullDeck || []).map((card) => [card.id, card]));
      const groups = new Map();
      for (const id of state.hand || []) {
        const card = byId.get(id);
        if (!card) continue;
        const list = groups.get(card.rank) || [];
        list.push(id);
        groups.set(card.rank, list);
      }
      const picked = [...groups.values()].sort((a, b) => b.length - a.length).flat().slice(0, 5);
      for (const cardId of picked) debug.dispatch({ type: "TOGGLE_SELECT_CARD", cardId });
      debug.dispatch({ type: "PLAY_HAND" });
      const after = debug.getState();
      return { picked: picked.length, phase: after.phase, error: after.lastError };
    });
    if (!dealt.picked || dealt.error) throw new Error(`cards play failed: ${dealt.error || "empty hand"}`);
    await page.waitForFunction(() => window.__IMPULSE_DEBUG__.getState().phase === "SCORING", null, { timeout: 12000 });
    let best = { score: -1, file: "" };
    for (let frame = 0; frame < 7; frame += 1) {
      await page.waitForTimeout(180);
      const file = path.join(os.tmpdir(), `cards-frame-${frame}.png`);
      await page.screenshot({ path: file });
      const score = await scoreCardFrame(file);
      if (score > best.score) best = { score, file };
    }
    page._shot = best.file;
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
    await page.waitForFunction(() => window.__KRUNKED_DEBUG__, null, { timeout: 20000 });
    await button(page, /PLAY EXPEDITION/);
    await page.waitForTimeout(500);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(700);
    await page.getByRole("button", { name: /Got it/i }).click().catch(() => {});
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      window.__KRUNKED_DEBUG__.setInputOverride(
        { moveX: 1, jump: false, grab: true },
        { moveX: -1, jump: false, grab: true },
      );
    });
    await page.waitForTimeout(1600);
    await page.evaluate(() => {
      window.__KRUNKED_DEBUG__.setInputOverride(
        { moveX: 0.3, jump: true, grab: true },
        { moveX: -0.3, jump: true, grab: true },
      );
    });
    await page.waitForTimeout(700);
    await page.evaluate(() => window.__KRUNKED_DEBUG__.clearInputOverride());
    await page.waitForFunction(() => document.querySelectorAll(".kf-toast").length === 0, null, { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(300);
  },
  async "impulse-skybreaker"(page) {
    await page.waitForFunction(() => window.__SKYBREAKER_DEBUG__, null, { timeout: 20000 });
    await button(page, /FIRST FLIGHT|CONTINUE/);
    await page.waitForFunction(() => {
      const phase = window.__SKYBREAKER_DEBUG__.getState().phase;
      return phase === "hangar" || phase === "playing";
    }, null, { timeout: 20000 });
    const phase = await page.evaluate(() => window.__SKYBREAKER_DEBUG__.getState().phase);
    if (phase !== "playing") {
      await page.keyboard.press("Enter");
      await page.waitForFunction(() => window.__SKYBREAKER_DEBUG__.getState().phase === "playing", null, { timeout: 20000 });
    }
    await page.waitForFunction(() => {
      const debug = window.__SKYBREAKER_DEBUG__;
      const state = debug.getState();
      const turn = state.tick % 90 < 30;
      debug.setInput({ thrust: true, fire: true, right: turn, left: false });
      return state.phase === "playing" && state.enemyCount >= 1 && state.projectileCount >= 2;
    }, null, { timeout: 25000 });
    let best = { score: -1, file: "" };
    for (let frame = 0; frame < 8; frame += 1) {
      await page.evaluate((turn) => {
        window.__SKYBREAKER_DEBUG__.setInput({ thrust: true, fire: true, right: turn, left: false });
      }, frame % 3 !== 2);
      await page.waitForTimeout(260);
      const file = path.join(os.tmpdir(), `sky-frame-${frame}.png`);
      await page.screenshot({ path: file });
      const score = await scoreSkyFrame(file);
      if (score > best.score) best = { score, file };
    }
    page._shot = best.file;
  },
  async "impulse-tato"(page) {
    await page.waitForFunction(() => window.__KRUNKED_DEBUG__, null, { timeout: 20000 });
    await button(page, /NEW RUN/);
    for (let step = 0; step < 8; step += 1) {
      const screen = await page.evaluate(() => window.__KRUNKED_DEBUG__.getState().screen);
      if (screen === "combat") break;
      const clicked = await clickNamed(page, /SELECT|CONFIRM|CONTINUE|START|BEGIN|FIGHT|PLAY|NEXT/i);
      if (!clicked) await page.keyboard.press("Enter");
      await page.waitForTimeout(350);
    }
    await page.waitForFunction(() => window.__KRUNKED_DEBUG__.getState().screen === "combat", null, { timeout: 15000 });
    await page.getByRole("button", { name: /GOT IT/i }).click({ timeout: 3000 }).catch(() => {});
    await page.evaluate(() => {
      const debug = window.__KRUNKED_DEBUG__;
      const state = debug.getState();
      if (!state.autoAim) debug.dispatch({ type: "toggle_auto_aim" });
      debug.dispatch({ type: "debug_set_godmode", enabled: true });
      debug.dispatch({ type: "debug_warp_wave", wave: 5 });
    });
    let best = { score: -1, file: "" };
    for (let step = 0; step < 48; step += 1) {
      const snap = await page.evaluate(() => {
        const debug = window.__KRUNKED_DEBUG__;
        const state = debug.getState();
        if (state.screen === "level_up") debug.dispatch({ type: "level_up_pick", index: 0 });
        if (state.screen === "shop") debug.dispatch({ type: "shop_next_wave" });
        if (state.screen === "crate_modal") debug.dispatch({ type: "crate_keep" });
        state.camera.zoom = 2.25;
        const hints = document.querySelector(".kt-hud-hints");
        if (hints) hints.style.visibility = "hidden";
        const coach = document.querySelector(".kt-coach");
        if (coach) coach.style.display = "none";
        let ax = 0;
        let ay = 0;
        let near = 0;
        for (const enemy of state.enemies || []) {
          const dx = enemy.x - state.player.x;
          const dy = enemy.y - state.player.y;
          ax += dx;
          ay += dy;
          if (Math.hypot(dx, dy) < 260) near += 1;
        }
        return {
          screen: state.screen,
          near,
          shots: (state.projectiles || []).length,
          ax,
          ay,
          count: (state.enemies || []).length,
        };
      });
      if (snap.screen === "combat" && snap.near >= 6 && step >= 18) {
        const file = path.join(os.tmpdir(), `tato-frame-${step}.png`);
        await page.screenshot({ path: file });
        const score = snap.near * 40 + snap.shots * 20 + await scoreTatoFrame(file);
        if (score > best.score) best = { score, file };
        if (snap.near >= 8 && score > best.score - 1 && step >= 28) break;
      }
      if (snap.count > 0 && snap.near < 6) {
        const key = Math.abs(snap.ax) > Math.abs(snap.ay)
          ? (snap.ax > 0 ? "KeyD" : "KeyA")
          : (snap.ay > 0 ? "KeyS" : "KeyW");
        await page.keyboard.down(key);
        await page.waitForTimeout(200);
        await page.keyboard.up(key);
      } else {
        await page.waitForTimeout(160);
      }
    }
    if (!best.file) throw new Error("tato never reached a crowded later wave");
    page._shot = best.file;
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
    await page.waitForFunction(() => window.__ARENA__?.horde, null, { timeout: 20000 });
    await page.locator('button.map[data-map="crucible"]').click();
    await page.evaluate(async () => {
      await window.__ARENA__.pose("deck");
      const { player, horde } = window.__ARENA__;
      player.x = 0.15;
      player.y = 0;
      player.z = -9.2;
      player.pitch = -0.02;
      player.yaw = 0;
      const byKind = (kind) => horde.pool.find((enemy) => enemy.kind === kind && enemy.group);
      const place = (enemy, x, z, attack) => {
        enemy.active = true;
        enemy.x = x;
        enemy.z = z;
        enemy.floorY = 0;
        enemy.group.visible = true;
        enemy.group.position.set(x, 0, z);
        enemy.yaw = Math.atan2(-(player.x - x), -(player.z - z));
        enemy.group.rotation.y = enemy.yaw;
        if (attack) {
          enemy.state = "lunge";
          enemy.timer = 8;
          enemy.poseAttack();
          enemy.rig?.play("attack");
        }
      };
      place(byKind("skitter"), -0.85, -11.6, true);
      place(byKind("caster"), 3.8, -18.6, false);
      const bulwark = byKind("bulwark");
      bulwark.active = false;
      bulwark.group.visible = false;
      const banner = document.getElementById("banner");
      if (banner) banner.hidden = true;
    });
    await page.waitForTimeout(650);
    await hideAim(page);
  },
};

async function scoreTatoFrame(file) {
  const script = `
from PIL import Image
im = Image.open(__import__("sys").argv[1]).convert("RGB")
w, h = im.size
px = im.load()
teal = orange = 0
for y in range(int(h * 0.18), int(h * 0.82), 2):
    for x in range(int(w * 0.18), int(w * 0.82), 2):
        r, g, b = px[x, y]
        if 30 < r < 190 and g > 110 and b > 90 and g + 15 > r:
            teal += 1
        if r > 185 and 50 < g < 170 and b < 100:
            orange += 1
print(teal + orange * 3)
`;
  const { stdout } = await execFileAsync("python3", ["-c", script, file]);
  return Number(stdout.trim()) || 0;
}

async function scoreCardFrame(file) {
  const script = `
from PIL import Image
im = Image.open(__import__("sys").argv[1]).convert("RGB")
w, h = im.size
px = im.load()
faces = backs = 0
for y in range(int(h * 0.18), int(h * 0.62), 2):
    for x in range(int(w * 0.28), int(w * 0.86), 2):
        r, g, b = px[x, y]
        if r > 210 and g > 190 and b > 160:
            faces += 1
        if r < 70 and b > 70 and g < 60 and b > r + 20:
            backs += 1
print(faces - backs * 2)
`;
  const { stdout } = await execFileAsync("python3", ["-c", script, file]);
  return Number(stdout.trim()) || 0;
}

async function scoreSkyFrame(file) {
  const script = `
from PIL import Image
im = Image.open(__import__("sys").argv[1]).convert("RGB")
w, h = im.size
px = im.load()
ship = enemy = bullet = 0
cx, cy = w * 0.5, h * 0.62
sun2 = (h * 0.2) ** 2
for y in range(0, h, 2):
    for x in range(0, w, 2):
        r, g, b = px[x, y]
        in_sun = (x - cx) ** 2 + (y - cy) ** 2 < sun2
        if y > h * 0.58 and r > 215 and g > 185 and b > 145 and not in_sun:
            ship += 1
        if in_sun or y < 12 or x < 12 or x > w - 12:
            continue
        if r > 145 and b > 120 and g < 165 and r + b > g + 150:
            enemy += 1
        if r > 205 and 70 < g < 185 and b < 85:
            bullet += 1
print((enemy + bullet * 3) if ship > 25 else enemy // 4)
`;
  const { stdout } = await execFileAsync("python3", ["-c", script, file]);
  return Number(stdout.trim()) || 0;
}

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
const live = catalog.games.filter((game) => game.status === "live" && drivers[game.slug] && (only.size === 0 || only.has(game.slug)));
const browser = await chromium.launch({
  executablePath: chrome,
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--use-angle=swiftshader",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
  ],
});
await mkdir(outDir, { recursive: true });

for (const game of live) {
  const page = await openGame(browser, game.slug);
  try {
    await drivers[game.slug](page);
    const png = path.join(os.tmpdir(), `impulse-${game.slug}.png`);
    if (page._shot) await copyFile(page._shot, png);
    else await page.screenshot({ path: png });
    const wide = await writeWebp(png, path.join(outDir, `${game.slug}-1280.webp`), 1280);
    const narrow = await writeWebp(png, path.join(outDir, `${game.slug}-640.webp`), 640);
    console.log(`${game.slug} ${Math.round(wide / 1024)}KB ${Math.round(narrow / 1024)}KB`);
  } catch (error) {
    console.error(`${game.slug} failed: ${error.message}`);
    const png = path.join(os.tmpdir(), `impulse-${game.slug}-failed.png`);
    await page.screenshot({ path: png }).catch(() => {});
    console.error(`saved ${png}`);
    process.exitCode = 1;
  }
  await page.context().close();
}
await browser.close();
