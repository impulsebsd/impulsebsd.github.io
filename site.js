const SVG_NS = "http://www.w3.org/2000/svg";

const GROUNDS = {
  flower: "#07091c",
  "sri-yantra": "#120a24",
  metatron: "#061412",
  spiral: "#07140f",
  merkaba: "#16110e",
  "star-tiles": "#140e0c",
  iris: "#14101f",
  kiln: "#141210",
};

function el(name, attrs, kids) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value != null) node.setAttribute(key, String(value));
  }
  for (const kid of kids || []) node.append(kid);
  return node;
}

function hexColor(value, fallback) {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim()) ? value.trim() : fallback;
}

function safeUrl(url) {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") return trimmed;
  } catch {
    return "";
  }
  return "";
}

function slugId(slug, index) {
  const clean = String(slug || "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || `game-${index}`;
}

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a, b, t) {
  const pa = rgb(a);
  const pb = rgb(b);
  const c = pa.map((channel, i) => Math.round(channel + (pb[i] - channel) * t));
  return `#${c.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

function points(pairs) {
  return pairs.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
}

function polyline(pairs, attrs) {
  const ring = pairs.concat([pairs[0]]);
  return el("polyline", { points: points(ring), fill: "none", ...attrs });
}

function polygon(pairs, attrs) {
  return el("polygon", { points: points(pairs), ...attrs });
}

function circle(cx, cy, r, attrs) {
  return el("circle", { cx: cx.toFixed(2), cy: cy.toFixed(2), r: r.toFixed(2), ...attrs });
}

function line(x1, y1, x2, y2, attrs) {
  return el("line", {
    x1: x1.toFixed(2),
    y1: y1.toFixed(2),
    x2: x2.toFixed(2),
    y2: y2.toFixed(2),
    ...attrs,
  });
}

function drawFlower(ink, ink2, ink3) {
  const g = el("g", { fill: "none", "stroke-linecap": "round" });
  const cx = 80;
  const cy = 80;
  const radius = 28;
  const centers = [[cx, cy]];
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 3) * i - Math.PI / 2;
    centers.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
  }
  centers.forEach(([x, y], index) => {
    g.append(circle(x, y, radius, {
      stroke: index === 0 ? ink : index % 2 ? ink2 : ink3,
      "stroke-width": "0.85",
      "stroke-opacity": index === 0 ? "0.9" : "0.42",
    }));
  });
  g.append(circle(cx, cy, 2.1, { fill: ink, stroke: "none" }));
  return g;
}

function drawYantra(ink, ink2) {
  const g = el("g", { fill: "none", "stroke-linejoin": "round" });
  g.append(circle(80, 80, 48, { stroke: ink2, "stroke-width": "0.7", "stroke-opacity": "0.4" }));
  g.append(polygon(trianglePoints(80, 80, 34, -Math.PI / 2), {
    fill: "none",
    stroke: ink,
    "stroke-width": "1.05",
  }));
  g.append(polygon(trianglePoints(80, 80, 34, Math.PI / 2), {
    fill: "none",
    stroke: ink2,
    "stroke-width": "1.05",
    "stroke-opacity": "0.75",
  }));
  g.append(circle(80, 80, 2, { fill: ink, stroke: "none" }));
  return g;
}

function drawMetatron(ink, ink2) {
  const g = el("g", { fill: "none", "stroke-linejoin": "round" });
  const cx = 80;
  const cy = 80;
  const radius = 40;
  const ring = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 3) * i - Math.PI / 2;
    ring.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
  }
  g.append(polyline(ring, { stroke: ink2, "stroke-width": "1", "stroke-opacity": "0.8" }));
  for (const [x, y] of ring) {
    g.append(line(cx, cy, x, y, { stroke: ink, "stroke-width": "0.7", "stroke-opacity": "0.45" }));
    g.append(circle(x, y, 1.8, { fill: ink2, stroke: "none" }));
  }
  g.append(circle(cx, cy, 2.2, { fill: ink, stroke: "none" }));
  return g;
}

function spiralPoints(phase, turns, start) {
  const phi = (1 + Math.sqrt(5)) / 2;
  const growth = Math.log(phi) / (Math.PI / 2);
  const pts = [];
  const steps = 240;
  for (let i = 0; i <= steps; i += 1) {
    const theta = phase + (i / steps) * turns * Math.PI * 2;
    const radius = start * Math.exp(growth * (theta - phase));
    if (radius > 60) break;
    pts.push([80 + radius * Math.cos(theta), 80 + radius * Math.sin(theta)]);
  }
  return pts;
}

function spiralPath(pts, attrs) {
  const d = pts.map((pair, index) => `${index ? "L" : "M"}${pair[0].toFixed(2)} ${pair[1].toFixed(2)}`).join("");
  return el("path", { d, fill: "none", "stroke-linecap": "round", ...attrs });
}

function drawSpiral(ink, ink2) {
  const g = el("g", { fill: "none" });
  const pts = spiralPoints(0.4, 1.7, 2.2);
  g.append(spiralPath(pts, { stroke: ink, "stroke-width": "1.15", "stroke-opacity": "0.8" }));
  for (let i = 18; i < pts.length; i += 36) {
    g.append(circle(pts[i][0], pts[i][1], 1.5, { fill: ink2, stroke: "none", "fill-opacity": "0.85" }));
  }
  g.append(circle(80, 80, 2, { fill: ink2, stroke: "none" }));
  return g;
}

function trianglePoints(cx, cy, radius, rotation) {
  const pts = [];
  for (let i = 0; i < 3; i += 1) {
    const angle = rotation + (i * 2 * Math.PI) / 3;
    pts.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
  }
  return pts;
}

function drawMerkaba(ink, ink2) {
  const g = el("g", { fill: "none", "stroke-linejoin": "round" });
  g.append(circle(80, 80, 46, { stroke: ink2, "stroke-width": "0.7", "stroke-opacity": "0.4" }));
  g.append(polygon(trianglePoints(80, 78, 34, -Math.PI / 2), { stroke: ink, "stroke-width": "1.1" }));
  g.append(polygon(trianglePoints(80, 84, 34, Math.PI / 2), { stroke: ink2, "stroke-width": "1.1", "stroke-opacity": "0.75" }));
  g.append(circle(80, 80, 2.2, { fill: ink, stroke: "none" }));
  return g;
}

function squarePoints(cx, cy, radius, rotation) {
  const pts = [];
  for (let i = 0; i < 4; i += 1) {
    const angle = rotation + (i * Math.PI) / 2 + Math.PI / 4;
    pts.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
  }
  return pts;
}

function octagram(cx, cy, radius, stroke, fill) {
  const g = el("g", { "stroke-linejoin": "round" });
  g.append(polygon(squarePoints(cx, cy, radius, 0), {
    fill,
    "fill-opacity": "0.16",
    stroke,
    "stroke-width": "0.85",
  }));
  g.append(polygon(squarePoints(cx, cy, radius, Math.PI / 4), {
    fill: "none",
    stroke: fill,
    "stroke-width": "0.85",
  }));
  g.append(circle(cx, cy, Math.max(0.7, radius * 0.09), { fill: stroke, stroke: "none" }));
  return g;
}

function drawTiles(ink, ink2) {
  const g = el("g");
  g.append(circle(80, 80, 52, { fill: "none", stroke: ink2, "stroke-width": "0.6", "stroke-opacity": "0.28" }));
  g.append(octagram(80, 80, 34, ink, ink2));
  return g;
}

function drawIris(ink, ink2, ink3) {
  const g = el("g", { fill: "none", "stroke-linecap": "round" });
  g.append(el("path", {
    d: "M26 112 Q80 96 134 112",
    stroke: ink,
    "stroke-width": "0.8",
    "stroke-opacity": "0.4",
  }));
  g.append(circle(80, 76, 40, { stroke: ink2, "stroke-width": "0.7", "stroke-opacity": "0.32" }));
  g.append(circle(80, 76, 24, { stroke: ink3, "stroke-width": "0.9", "stroke-opacity": "0.75" }));
  g.append(el("path", {
    d: "M46 98 Q80 46 114 98",
    stroke: ink2,
    "stroke-width": "1.15",
    "stroke-opacity": "0.85",
  }));
  g.append(circle(80, 76, 2.3, { fill: ink3, stroke: "none" }));
  return g;
}

function drawKiln(ink, ink2, ink3) {
  const g = el("g", { fill: "none", "stroke-linecap": "round" });
  g.append(circle(80, 78, 40, { stroke: ink2, "stroke-width": "0.75", "stroke-opacity": "0.4" }));
  g.append(circle(80, 78, 22, { stroke: ink, "stroke-width": "1.05", "stroke-opacity": "0.85" }));
  g.append(line(80, 100, 80, 124, { stroke: ink3, "stroke-width": "1.1", "stroke-opacity": "0.8" }));
  g.append(circle(80, 78, 2.2, { fill: ink3, stroke: "none" }));
  return g;
}

const MOTIFS = {
  flower: drawFlower,
  "sri-yantra": drawYantra,
  metatron: drawMetatron,
  spiral: drawSpiral,
  merkaba: drawMerkaba,
  "star-tiles": drawTiles,
  iris: drawIris,
  kiln: drawKiln,
};

function artSvg(game, index) {
  const ink = game.accents[0];
  const ink2 = game.accents[1] || ink;
  const ink3 = game.accents[2] || ink2;
  const ground = game.ground;
  const id = `plate-${slugId(game.slug, index)}`;
  const svg = el("svg", {
    viewBox: "0 0 160 160",
    preserveAspectRatio: "xMidYMid slice",
    role: "presentation",
    focusable: "false",
    "aria-hidden": "true",
  });
  const defs = el("defs");
  const gradient = el("radialGradient", { id, cx: "50%", cy: "42%", r: "72%" });
  gradient.append(
    el("stop", { offset: "0%", "stop-color": mix(ground, ink, 0.22) }),
    el("stop", { offset: "100%", "stop-color": ground }),
  );
  defs.append(gradient);
  svg.append(defs);
  svg.append(el("rect", { width: "160", height: "160", fill: `url(#${id})` }));
  const draw = MOTIFS[game.motif] || drawFlower;
  svg.append(draw(ink, ink2, ink3));
  svg.append(el("rect", {
    x: "5.5",
    y: "5.5",
    width: "149",
    height: "149",
    fill: "none",
    stroke: ink2,
    "stroke-opacity": "0.4",
    "stroke-width": "0.6",
  }));
  return svg;
}

function normalize(raw, index) {
  if (!raw || typeof raw !== "object") return null;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (!name) return null;
  const motif = typeof raw.motif === "string" && MOTIFS[raw.motif.trim()] ? raw.motif.trim() : "flower";
  const accents = (Array.isArray(raw.accents) ? raw.accents : [])
    .map((color) => hexColor(color, ""))
    .filter(Boolean)
    .slice(0, 3);
  while (accents.length < 2) accents.push(accents[0] || "#e4c27a");
  const playUrl = safeUrl(raw.playUrl);
  const status = raw.status === "live" && playUrl ? "live" : "coming-soon";
  return {
    name,
    slug: slugId(raw.slug, index),
    tagline: typeof raw.tagline === "string" ? raw.tagline.trim() : "",
    playUrl,
    sourceUrl: safeUrl(raw.sourceUrl),
    status,
    accents,
    thumbnail: safeUrl(typeof raw.thumbnail === "string" ? raw.thumbnail : ""),
    motif,
    ground: hexColor(raw.ground, GROUNDS[motif] || "#100e16"),
    original: raw.original === true,
  };
}

function renderHero(games) {
  const slot = document.getElementById("hero-actions");
  if (!slot) return;
  const live = games.filter((game) => game.status === "live" && game.playUrl);
  if (!live.length) return;
  const fragment = document.createDocumentFragment();
  live.forEach((game, index) => {
    const link = document.createElement("a");
    link.className = index === 0 ? "btn btn-play" : "btn btn-ghost";
    link.href = game.playUrl;
    link.textContent = `Play ${game.name}`;
    fragment.append(link);
  });
  const current = [...slot.querySelectorAll("a")].map((link) => `${link.getAttribute("href")}|${link.textContent}`);
  const next = live.map((game) => `${game.playUrl}|Play ${game.name}`);
  if (current.join("\n") !== next.join("\n")) slot.replaceChildren(fragment);
}

function renderCount(games) {
  const count = document.getElementById("arcade-count");
  if (!count) return;
  const live = games.filter((game) => game.status === "live").length;
  const soon = games.length - live;
  const bits = [];
  if (live) bits.push(`${live} live`);
  if (soon) bits.push(`${soon} in the works`);
  count.textContent = bits.join(" · ");
}

function renderCard(game, index) {
  const article = document.createElement("article");
  article.className = "plate";
  article.id = game.slug;
  article.dataset.status = game.status;
  if (game.original) article.dataset.origin = "original";
  article.style.setProperty("--accent", game.accents[0]);

  const art = document.createElement("div");
  art.className = "plate-art";
  const mount = (node) => art.insertBefore(node, art.firstChild);
  if (game.thumbnail) {
    const image = document.createElement("img");
    image.className = "thumb";
    image.src = game.thumbnail;
    image.alt = "";
    image.decoding = "async";
    image.loading = "lazy";
    image.addEventListener("error", () => {
      image.replaceWith(artSvg(game, index));
    });
    art.append(image);
  } else {
    mount(artSvg(game, index));
  }

  const seal = document.createElement("p");
  seal.className = "seal";
  seal.setAttribute("aria-hidden", "true");
  seal.textContent = game.status === "live" ? "Live" : "Soon";
  art.append(seal);

  const body = document.createElement("div");
  body.className = "plate-body";
  const title = document.createElement("h3");
  title.textContent = game.name;
  const tagline = document.createElement("p");
  tagline.className = "tagline";
  tagline.textContent = game.tagline;
  body.append(title, tagline);
  if (game.original) {
    const origin = document.createElement("p");
    origin.className = "origin";
    origin.textContent = "Original";
    body.append(origin);
  }

  const actions = document.createElement("div");
  actions.className = game.status === "live" ? "actions actions-live" : "actions";
  if (game.status === "live") {
    const play = document.createElement("a");
    play.className = "btn btn-play";
    play.href = game.playUrl;
    play.textContent = "Play";
    play.setAttribute("aria-label", `Play ${game.name}`);
    actions.append(play);
  } else {
    const state = document.createElement("p");
    state.className = "state";
    const label = document.createElement("span");
    label.textContent = "In the works";
    state.append(label);
    actions.append(state);
  }
  if (game.sourceUrl) {
    const source = document.createElement("a");
    source.className = "btn btn-ghost";
    source.href = game.sourceUrl;
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    source.textContent = "Source";
    source.setAttribute("aria-label", `Source for ${game.name} (opens in a new tab)`);
    actions.append(source);
  }
  body.append(actions);
  article.append(art, body);
  return article;
}

async function loadGames() {
  const grid = document.getElementById("grid");
  try {
    const response = await fetch(new URL("games.json", import.meta.url));
    if (!response.ok) throw new Error("status");
    const data = await response.json();
    const games = (Array.isArray(data.games) ? data.games : []).map(normalize).filter(Boolean);
    if (!games.length) throw new Error("empty");
    renderHero(games);
    renderCount(games);
    const fragment = document.createDocumentFragment();
    games.forEach((game, index) => fragment.append(renderCard(game, index)));
    grid.replaceChildren(fragment);
    grid.setAttribute("aria-busy", "false");
  } catch {
    grid.setAttribute("aria-busy", "false");
    const message = document.createElement("p");
    message.className = "load-error";
    message.setAttribute("role", "alert");
    message.textContent = "The arcade list did not load. Refresh the page to try again.";
    grid.replaceChildren(message);
  }
}

function initMotion() {
  const bezel = document.querySelector(".bezel");
  if (!bezel) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = navigator.connection && navigator.connection.saveData;
  if (reduce || saveData) return;
  let onScreen = true;
  const sync = () => {
    bezel.style.animationPlayState = document.hidden || !onScreen ? "paused" : "running";
  };
  document.addEventListener("visibilitychange", sync);
  const hero = document.querySelector(".hero-art");
  if (hero && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      onScreen = entries[0].isIntersecting;
      sync();
    }, { threshold: 0.05 });
    observer.observe(hero);
  }
}

function initServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(new URL("sw.js", import.meta.url)).catch(() => {});
  });
}

loadGames();
initMotion();
initServiceWorker();
