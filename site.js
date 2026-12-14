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

function safeAsset(url) {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes("..") || trimmed.includes("\\") || trimmed.startsWith("//")) return "";
  if (/^https:\/\//i.test(trimmed) || trimmed.startsWith("/")) return trimmed;
  if (/^[\w./-]+$/.test(trimmed)) return trimmed;
  return "";
}

function normalizeShot(raw, name) {
  if (!raw || typeof raw !== "object") return null;
  const src = safeAsset(raw.src);
  if (!src) return null;
  const width = Number(raw.width) || 1280;
  const height = Number(raw.height) || 720;
  return {
    src,
    srcset: typeof raw.srcset === "string" ? raw.srcset : "",
    width,
    height,
    alt: typeof raw.alt === "string" && raw.alt.trim() ? raw.alt.trim() : `${name} gameplay`,
  };
}

function slugId(slug, index) {
  const clean = String(slug || "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean || `game-${index}`;
}

function normalize(raw, index) {
  if (!raw || typeof raw !== "object") return null;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (!name) return null;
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
    screenshot: normalizeShot(raw.screenshot, name),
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

function renderCard(game) {
  const article = document.createElement("article");
  article.className = "plate";
  article.id = game.slug;
  article.dataset.status = game.status;
  if (game.original) article.dataset.origin = "original";
  article.style.setProperty("--accent", game.accents[0]);

  const art = document.createElement("div");
  art.className = "plate-art";
  if (game.screenshot) {
    const image = document.createElement("img");
    image.className = "shot";
    image.src = game.screenshot.src;
    if (game.screenshot.srcset) image.srcset = game.screenshot.srcset;
    image.sizes = "(min-width: 760px) 540px, 100vw";
    image.width = game.screenshot.width;
    image.height = game.screenshot.height;
    image.alt = game.screenshot.alt;
    image.decoding = "async";
    image.loading = "lazy";
    art.append(image);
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
    games.forEach((game) => fragment.append(renderCard(game)));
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
