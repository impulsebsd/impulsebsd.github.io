const SVG_NS = "http://www.w3.org/2000/svg";

const GROUNDS = {
  flower: "#07091c",
  "sri-yantra": "#120a24",
  metatron: "#061412",
  spiral: "#07140f",
  merkaba: "#16110e",
  "star-tiles": "#140e0c",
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
  const r = 20;
  const centers = [[cx, cy]];
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 3) * i - Math.PI / 2;
    centers.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle)]);
  }
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 3) * i + Math.PI / 6;
    centers.push([cx + r * Math.sqrt(3) * Math.cos(angle), cy + r * Math.sqrt(3) * Math.sin(angle)]);
  }
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 3) * i - Math.PI / 2;
    centers.push([cx + 2 * r * Math.cos(angle), cy + 2 * r * Math.sin(angle)]);
  }
  for (const [x, y] of centers) {
    g.append(circle(x, y, r, { stroke: ink, "stroke-width": "3.2", "stroke-opacity": "0.14" }));
  }
  centers.forEach(([x, y], index) => {
    const stroke = index === 0 ? ink : index < 7 ? ink3 : index < 13 ? ink2 : ink;
    const opacity = index === 0 ? "1" : "0.88";
    g.append(circle(x, y, r, { stroke, "stroke-width": "0.9", "stroke-opacity": opacity }));
  });
  g.append(circle(cx, cy, 2.6, { fill: ink, stroke: "none" }));
  return g;
}

function lotus(cx, cy, count, inner, outer, rot, stroke) {
  const g = el("g", { fill: "none", stroke, "stroke-width": "0.7" });
  for (let i = 0; i < count; i += 1) {
    const a0 = rot + (i * 2 * Math.PI) / count;
    const a1 = a0 + (2 * Math.PI) / count;
    const mid = (a0 + a1) / 2;
    const x0 = cx + inner * Math.cos(a0);
    const y0 = cy + inner * Math.sin(a0);
    const x1 = cx + inner * Math.cos(a1);
    const y1 = cy + inner * Math.sin(a1);
    const xm = cx + outer * Math.cos(mid);
    const ym = cy + outer * Math.sin(mid);
    g.append(el("path", {
      d: `M${x0.toFixed(2)} ${y0.toFixed(2)} Q${xm.toFixed(2)} ${ym.toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    }));
  }
  return g;
}

function yantraTriangle(cx, cy, apexY, baseY, half, stroke) {
  return polygon(
    [
      [cx, cy + apexY],
      [cx - half, cy + baseY],
      [cx + half, cy + baseY],
    ],
    { fill: "none", stroke, "stroke-width": "0.85", "stroke-linejoin": "round" },
  );
}

function drawYantra(ink, ink2, ink3) {
  const g = el("g", { fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" });
  const gate = 10;
  const door = 7;
  const walls = [
    [12, ink2, "0.8"],
    [18, ink3, "0.55"],
  ];
  for (const [m, stroke, width] of walls) {
    const edge = 160 - m;
    const mid = 80;
    const protrude = m === 12 ? door : 0;
    const d = [
      `M${m} ${m} H${mid - gate}`,
      protrude ? `M${mid - gate} ${m} V${m - protrude} H${mid + gate} V${m}` : `M${mid - gate} ${m} H${mid + gate}`,
      `M${mid + gate} ${m} H${edge} V${mid - gate}`,
      protrude ? `M${edge} ${mid - gate} H${edge + protrude} V${mid + gate} H${edge}` : `M${edge} ${mid - gate} V${mid + gate}`,
      `M${edge} ${mid + gate} V${edge} H${mid + gate}`,
      protrude ? `M${mid + gate} ${edge} V${edge + protrude} H${mid - gate} V${edge}` : `M${mid + gate} ${edge} H${mid - gate}`,
      `M${mid - gate} ${edge} H${m} V${mid + gate}`,
      protrude ? `M${m} ${mid + gate} H${m - protrude} V${mid - gate} H${m}` : `M${m} ${mid + gate} V${mid - gate}`,
      `M${m} ${mid - gate} V${m}`,
    ].join(" ");
    g.append(el("path", { d, stroke, "stroke-width": width, "stroke-opacity": "0.85" }));
  }
  g.append(circle(80, 80, 52, { stroke: ink3, "stroke-width": "0.55", "stroke-opacity": "0.7" }));
  g.append(lotus(80, 80, 16, 40, 51, 0, ink2));
  g.append(circle(80, 80, 38, { stroke: ink, "stroke-width": "0.5", "stroke-opacity": "0.55" }));
  g.append(lotus(80, 80, 8, 27, 37, Math.PI / 8, ink));
  const ups = [
    [-30, 8, 26],
    [-16, 18, 22],
    [-4, 28, 16],
    [8, 36, 10],
  ];
  const downs = [
    [30, -8, 26],
    [16, -18, 22],
    [4, -28, 16],
    [-6, -34, 11],
    [-16, -40, 6],
  ];
  for (const spec of ups) g.append(yantraTriangle(80, 80, spec[0], spec[1], spec[2], ink));
  for (const spec of downs) g.append(yantraTriangle(80, 80, spec[0], spec[1], spec[2], ink2));
  g.append(circle(80, 80, 4.2, { stroke: ink, "stroke-width": "0.7" }));
  g.append(circle(80, 80, 1.7, { fill: ink, stroke: "none" }));
  return g;
}

function drawMetatron(ink, ink2) {
  const g = el("g", { fill: "none", "stroke-linejoin": "round" });
  const cx = 80;
  const cy = 80;
  const step = 26;
  const centers = [[cx, cy]];
  for (let ring = 1; ring <= 2; ring += 1) {
    for (let i = 0; i < 6; i += 1) {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      centers.push([cx + ring * step * Math.cos(angle), cy + ring * step * Math.sin(angle)]);
    }
  }
  for (let i = 0; i < centers.length; i += 1) {
    for (let j = i + 1; j < centers.length; j += 1) {
      g.append(line(centers[i][0], centers[i][1], centers[j][0], centers[j][1], {
        stroke: ink,
        "stroke-width": "0.4",
        "stroke-opacity": "0.38",
      }));
    }
  }
  for (let i = 1; i < centers.length; i += 1) {
    g.append(line(cx, cy, centers[i][0], centers[i][1], {
      stroke: ink,
      "stroke-width": "0.9",
      "stroke-opacity": "0.9",
    }));
  }
  const hex = (radius, stroke, width, opacity) => {
    const ring = [];
    for (let i = 0; i < 6; i += 1) {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      ring.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
    }
    return polyline(ring, { stroke, "stroke-width": width, "stroke-opacity": opacity });
  };
  g.append(hex(step, ink2, "1.15", "0.95"));
  g.append(hex(step * 2, ink2, "1.25", "1"));
  centers.forEach(([x, y], index) => {
    g.append(circle(x, y, index === 0 ? 2.5 : 1.85, {
      fill: ink2,
      stroke: ink,
      "stroke-width": "0.55",
    }));
  });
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

function drawSpiral(ink, ink2, ink3) {
  const g = el("g", { fill: "none" });
  const arms = [
    [0, ink, "1.25", "0.95"],
    [Math.PI, ink3, "1.15", "0.9"],
    [Math.PI / 2, ink2, "0.7", "0.55"],
  ];
  for (const [phase, stroke, width, opacity] of arms) {
    const pts = spiralPoints(phase, 2.35, 1.15);
    g.append(spiralPath(pts, { stroke, "stroke-width": "3.4", "stroke-opacity": "0.12" }));
    g.append(spiralPath(pts, { stroke, "stroke-width": width, "stroke-opacity": opacity }));
    for (let i = 16; i < pts.length; i += 22) {
      const radius = 1 + (i / pts.length) * 1.8;
      g.append(circle(pts[i][0], pts[i][1], radius, { fill: i % 44 === 16 ? ink2 : ink3, stroke: "none", "fill-opacity": "0.9" }));
    }
  }
  g.append(circle(80, 80, 2.2, { fill: ink2, stroke: "none" }));
  g.append(circle(80, 80, 5.5, { stroke: ink2, "stroke-width": "0.6", "stroke-opacity": "0.7" }));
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

function drawMerkaba(ink, ink2, ink3) {
  const g = el("g", { "stroke-linejoin": "round", "stroke-linecap": "round" });
  g.append(circle(80, 74, 30, { fill: ink, "fill-opacity": "0.16", stroke: ink, "stroke-width": "0.8", "stroke-opacity": "0.7" }));
  g.append(circle(80, 80, 58, { fill: "none", stroke: ink2, "stroke-width": "0.55", "stroke-opacity": "0.45" }));
  g.append(line(22, 116, 138, 116, { stroke: ink3, "stroke-width": "0.6", "stroke-opacity": "0.55" }));
  g.append(line(80, 22, 80, 138, { stroke: ink2, "stroke-width": "0.45", "stroke-opacity": "0.35" }));
  const up = trianglePoints(80, 78, 48, -Math.PI / 2);
  const down = trianglePoints(80, 82, 48, Math.PI / 2);
  const upSmall = trianglePoints(80, 78, 24, -Math.PI / 2);
  const downSmall = trianglePoints(80, 82, 24, Math.PI / 2);
  g.append(polygon(up, { fill: ink, "fill-opacity": "0.06", stroke: ink, "stroke-width": "1.35" }));
  g.append(polygon(down, { fill: ink2, "fill-opacity": "0.05", stroke: ink2, "stroke-width": "1.35" }));
  g.append(polygon(upSmall, { fill: "none", stroke: ink3, "stroke-width": "0.9" }));
  g.append(polygon(downSmall, { fill: "none", stroke: ink3, "stroke-width": "0.9", "stroke-opacity": "0.85" }));
  for (const vertex of up.concat(down)) {
    g.append(circle(vertex[0], vertex[1], 1.7, { fill: ink3, stroke: "none" }));
  }
  g.append(circle(80, 80, 2.3, { fill: ink, stroke: "none" }));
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
  const centers = [38, 80, 122];
  for (const y of centers) {
    for (const x of centers) g.append(octagram(x, y, 16, ink, ink2));
  }
  for (const y of [59, 101]) {
    for (const x of [59, 101]) g.append(octagram(x, y, 7.5, ink2, ink));
  }
  return g;
}

const MOTIFS = {
  flower: drawFlower,
  "sri-yantra": drawYantra,
  metatron: drawMetatron,
  spiral: drawSpiral,
  merkaba: drawMerkaba,
  "star-tiles": drawTiles,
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
