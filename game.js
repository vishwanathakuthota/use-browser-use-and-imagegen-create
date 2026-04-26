const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const MAP_W = 42;
const MAP_H = 42;
const TILE_W = 64;
const TILE_H = 32;

const terrainPalette = {
  grass: { top: "#95ca7b", sideL: "#6ba15f", sideR: "#5a8f53" },
  water: { top: "#5db7d4", sideL: "#448da7", sideR: "#3f7d95" },
};

const CATALOG = {
  path: { label: "Path", kind: "path", cost: 14, icon: "⬛" },
  erase: { label: "Erase", kind: "erase", cost: 0, icon: "⌫" },
  inspect: { label: "Inspect", kind: "inspect", cost: 0, icon: "🔎" },
  carousel: {
    label: "Carousel",
    kind: "ride",
    cost: 920,
    upkeep: 7,
    ticket: 18,
    fun: 18,
    hungerDelta: 2,
    cycle: 12,
    capacity: 8,
    footprint: [2, 2],
    icon: "🎠",
  },
  wheel: {
    label: "Wheel",
    kind: "ride",
    cost: 1600,
    upkeep: 12,
    ticket: 24,
    fun: 28,
    hungerDelta: 4,
    cycle: 20,
    capacity: 10,
    footprint: [2, 2],
    icon: "🎡",
  },
  coaster: {
    label: "Mini Coaster",
    kind: "ride",
    cost: 2600,
    upkeep: 19,
    ticket: 38,
    fun: 42,
    hungerDelta: 8,
    cycle: 24,
    capacity: 12,
    footprint: [3, 2],
    icon: "🎢",
  },
  flume: {
    label: "Log Flume",
    kind: "ride",
    cost: 2100,
    upkeep: 15,
    ticket: 31,
    fun: 35,
    hungerDelta: 6,
    cycle: 21,
    capacity: 9,
    footprint: [2, 3],
    icon: "🚤",
  },
  drop: {
    label: "Drop Tower",
    kind: "ride",
    cost: 1880,
    upkeep: 14,
    ticket: 28,
    fun: 34,
    hungerDelta: 5,
    cycle: 18,
    capacity: 8,
    footprint: [2, 2],
    icon: "🏗️",
  },
  food: {
    label: "Food Stall",
    kind: "food",
    cost: 540,
    upkeep: 4,
    sale: 16,
    hungerFill: 44,
    footprint: [1, 1],
    icon: "🍔",
  },
  restroom: {
    label: "Restroom",
    kind: "service",
    cost: 390,
    upkeep: 2,
    cleanlinessBoost: 10,
    footprint: [1, 1],
    icon: "🚻",
  },
  tree: { label: "Tree", kind: "scenery", cost: 52, beauty: 6, footprint: [1, 1], icon: "🌳" },
  flower: {
    label: "Flower Bed",
    kind: "scenery",
    cost: 34,
    beauty: 4,
    footprint: [1, 1],
    icon: "🌼",
  },
  lamp: { label: "Lamp", kind: "scenery", cost: 26, beauty: 3, footprint: [1, 1], icon: "💡" },
  statue: {
    label: "Statue",
    kind: "scenery",
    cost: 105,
    beauty: 9,
    footprint: [1, 1],
    icon: "🗿",
  },
};

const TOOL_ORDER = [
  "inspect",
  "path",
  "erase",
  "carousel",
  "wheel",
  "coaster",
  "flume",
  "drop",
  "food",
  "restroom",
  "tree",
  "flower",
  "lamp",
  "statue",
];

const state = {
  map: [],
  objects: new Map(),
  occupancy: new Map(),
  guests: [],
  tool: "path",
  selection: null,
  hovered: null,
  speed: 1,
  paused: false,
  tick: 0,
  nextObjectId: 1,
  nextGuestId: 1,
  money: 15000,
  day: 1,
  time: 8 * 60,
  cleanliness: 92,
  happiness: 72,
  guestsServed: 0,
  lifetimeGuests: 0,
  guestsSpawnCooldown: 1.2,
  parkRep: 36,
  stats: {
    litter: 0,
    queueFrustration: 0,
    incomeToday: 0,
    expensesToday: 0,
  },
  camera: {
    x: canvas.width * 0.5,
    y: 114,
    zoom: 1,
    vx: 0,
    vy: 0,
  },
  input: {
    drag: false,
    dragStart: null,
    keys: new Set(),
  },
};

const entrance = { x: 4, y: 20 };
const rng = mulberry32(2301);
const spriteCache = createSprites();

initWorld();
buildToolUi();
attachUi();
attachCanvasInteraction();

let last = performance.now();
requestAnimationFrame(loop);

function initWorld() {
  for (let y = 0; y < MAP_H; y += 1) {
    const row = [];
    for (let x = 0; x < MAP_W; x += 1) {
      const water =
        x > 30 && y < 10
          ? rng() < 0.85
          : (x + y > 65 && rng() < 0.3) || (x < 6 && y > 30 && rng() < 0.2);
      row.push({
        terrain: water ? "water" : "grass",
        path: false,
        litter: 0,
      });
    }
    state.map.push(row);
  }
  carveEntryPath();
  seedScenery();
}

function carveEntryPath() {
  const route = [
    [4, 20],
    [5, 20],
    [6, 20],
    [7, 20],
    [8, 20],
    [9, 20],
    [10, 20],
    [11, 20],
    [12, 20],
    [12, 19],
    [12, 18],
  ];
  for (const [x, y] of route) {
    if (inBounds(x, y) && state.map[y][x].terrain === "grass") state.map[y][x].path = true;
  }
}

function seedScenery() {
  for (let i = 0; i < 35; i += 1) {
    const x = Math.floor(rng() * MAP_W);
    const y = Math.floor(rng() * MAP_H);
    if (!inBounds(x, y)) continue;
    if (state.map[y][x].terrain !== "grass" || state.map[y][x].path) continue;
    const name = rng() < 0.8 ? "tree" : "flower";
    placeObject(name, x, y, true);
  }
}

function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (!state.paused) step(dt * state.speed);
  render();
  requestAnimationFrame(loop);
}

function step(dt) {
  state.tick += dt;
  state.time += dt * 1.3;
  if (state.time >= 24 * 60) {
    state.time -= 24 * 60;
    state.day += 1;
    state.stats.incomeToday = 0;
    state.stats.expensesToday = 0;
  }

  updateCamera(dt);
  updateObjects(dt);
  updateGuests(dt);
  updateCleanlinessAndMood(dt);
  maybeSpawnGuest(dt);
}

function updateCamera(dt) {
  const cam = state.camera;
  let inputX = 0;
  let inputY = 0;
  if (state.input.keys.has("a")) inputX += 1;
  if (state.input.keys.has("d")) inputX -= 1;
  if (state.input.keys.has("w")) inputY += 1;
  if (state.input.keys.has("s")) inputY -= 1;
  cam.vx = inputX * 460;
  cam.vy = inputY * 250;
  cam.x += cam.vx * dt;
  cam.y += cam.vy * dt;
}

function updateObjects(dt) {
  for (const obj of state.objects.values()) {
    if (obj.kind !== "ride") continue;

    if (obj.running) {
      obj.progress += dt;
      if (obj.progress >= obj.cycle) {
        obj.running = false;
        obj.progress = 0;
        for (const guestId of obj.riders) {
          const guest = state.guests.find((g) => g.id === guestId);
          if (!guest) continue;
          guest.state = "walking";
          guest.target = null;
          guest.path = [];
          guest.fun = clamp(guest.fun + obj.fun * 0.7, 0, 100);
          guest.hunger = clamp(guest.hunger + obj.hungerDelta, 0, 100);
          guest.happiness = clamp(guest.happiness + obj.fun * 0.28, 10, 100);
          guest.x = obj.access.x + 0.1 - rng() * 0.2;
          guest.y = obj.access.y + 0.1 - rng() * 0.2;
        }
        obj.riders = [];
      }
    } else if (obj.queue.length > 0) {
      const seats = Math.min(obj.capacity, obj.queue.length);
      const riders = obj.queue.splice(0, seats);
      obj.riders = riders;
      for (const guestId of riders) {
        const guest = state.guests.find((g) => g.id === guestId);
        if (!guest) continue;
        guest.state = "riding";
        guest.money -= obj.ticket;
        state.money += obj.ticket;
        state.stats.incomeToday += obj.ticket;
        guest.spent += obj.ticket;
      }
      obj.running = true;
      obj.progress = 0;
      state.money -= obj.upkeep * 0.08;
      state.stats.expensesToday += obj.upkeep * 0.08;
    }
  }
}

function updateGuests(dt) {
  for (let i = state.guests.length - 1; i >= 0; i -= 1) {
    const guest = state.guests[i];
    guest.age += dt;
    guest.hunger = clamp(guest.hunger + dt * 1.35, 0, 100);
    guest.happiness = clamp(guest.happiness - dt * 0.4, 0, 100);
    guest.fun = clamp(guest.fun - dt * 1.8, 0, 100);
    guest.litterCooldown -= dt;

    if (guest.state === "queue") {
      guest.queueTime += dt;
      guest.happiness = clamp(guest.happiness - dt * 0.52, 0, 100);
      state.stats.queueFrustration += dt * 0.006;
      continue;
    }

    if (guest.state === "riding") continue;

    if (!guest.target || guest.path.length === 0) guest.target = chooseTargetForGuest(guest);

    if (guest.target && guest.path.length === 0) {
      guest.path = findPath({ x: Math.round(guest.x), y: Math.round(guest.y) }, guest.target);
    }

    if (guest.path.length > 0) {
      const next = guest.path[0];
      const dx = next.x - guest.x;
      const dy = next.y - guest.y;
      const dist = Math.hypot(dx, dy);
      const travel = guest.speed * dt;
      if (dist <= travel) {
        guest.x = next.x;
        guest.y = next.y;
        guest.path.shift();
        if (guest.path.length === 0) onGuestArrive(guest);
      } else if (dist > 0) {
        guest.x += (dx / dist) * travel;
        guest.y += (dy / dist) * travel;
      }
    } else {
      guest.happiness = clamp(guest.happiness - dt * 0.15, 0, 100);
    }

    if (guest.litterCooldown <= 0 && rng() < dt * 0.08 && state.cleanliness < 75) {
      const tx = Math.round(guest.x);
      const ty = Math.round(guest.y);
      if (inBounds(tx, ty) && state.map[ty][tx].path) {
        state.map[ty][tx].litter = clamp(state.map[ty][tx].litter + 0.35, 0, 2);
        state.stats.litter += 0.4;
        guest.litterCooldown = 18 + rng() * 18;
      }
    }

    if (guest.age > 220 + rng() * 120 || guest.happiness < 10 || guest.money < 8) {
      guideGuestToExit(guest);
      const nearExit = Math.hypot(guest.x - entrance.x, guest.y - entrance.y) < 0.9;
      if (nearExit) {
        state.guests.splice(i, 1);
        state.guestsServed += 1;
      }
    }
  }
}

function chooseTargetForGuest(guest) {
  const tx = Math.round(guest.x);
  const ty = Math.round(guest.y);
  const rides = [];
  const food = [];
  const scenic = [];

  for (const obj of state.objects.values()) {
    if (!obj.access) continue;
    const d = Math.abs(tx - obj.access.x) + Math.abs(ty - obj.access.y);
    if (obj.kind === "ride") rides.push({ obj, score: 100 - d * 2.3 - obj.queue.length * 3.2 + obj.fun });
    if (obj.kind === "food") food.push({ obj, score: 90 - d * 2 + 35 });
    if (obj.kind === "scenery") scenic.push({ obj, score: 40 - d + obj.beauty });
  }

  if (guest.hunger > 66 && food.length > 0) {
    food.sort((a, b) => b.score - a.score);
    return { x: food[0].obj.access.x, y: food[0].obj.access.y, objectId: food[0].obj.id };
  }

  if (rides.length > 0) {
    rides.sort((a, b) => b.score - a.score);
    return { x: rides[0].obj.access.x, y: rides[0].obj.access.y, objectId: rides[0].obj.id };
  }

  if (scenic.length > 0 && rng() < 0.35) {
    scenic.sort((a, b) => b.score - a.score);
    return { x: scenic[0].obj.access.x, y: scenic[0].obj.access.y, objectId: scenic[0].obj.id };
  }

  const wander = randomPathTile();
  return wander ? { x: wander.x, y: wander.y, objectId: null } : null;
}

function onGuestArrive(guest) {
  if (!guest.target) return;
  if (!guest.target.objectId) return;
  const obj = state.objects.get(guest.target.objectId);
  if (!obj) return;

  if (obj.kind === "ride") {
    if (obj.queue.length < 22) {
      obj.queue.push(guest.id);
      guest.state = "queue";
      guest.queueTime = 0;
    } else {
      guest.happiness = clamp(guest.happiness - 4, 0, 100);
      guest.target = null;
    }
  } else if (obj.kind === "food") {
    if (guest.money >= obj.sale) {
      guest.money -= obj.sale;
      state.money += obj.sale;
      state.stats.incomeToday += obj.sale;
      guest.spent += obj.sale;
      guest.hunger = clamp(guest.hunger - obj.hungerFill, 0, 100);
      guest.happiness = clamp(guest.happiness + 10, 0, 100);
      guest.fun = clamp(guest.fun + 8, 0, 100);
    } else {
      guest.happiness = clamp(guest.happiness - 3, 0, 100);
    }
    guest.target = null;
  } else if (obj.kind === "service") {
    state.cleanliness = clamp(state.cleanliness + 4, 0, 100);
    guest.happiness = clamp(guest.happiness + 3, 0, 100);
    guest.target = null;
  } else if (obj.kind === "scenery") {
    guest.happiness = clamp(guest.happiness + obj.beauty * 0.4, 0, 100);
    guest.target = null;
  }
}

function guideGuestToExit(guest) {
  guest.target = { x: entrance.x, y: entrance.y, objectId: null };
  guest.path = findPath({ x: Math.round(guest.x), y: Math.round(guest.y) }, guest.target);
}

function updateCleanlinessAndMood(dt) {
  let litterTotal = 0;
  let sceneryPoints = 0;
  let rides = 0;
  let queuePenalty = 0;
  for (let y = 0; y < MAP_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) litterTotal += state.map[y][x].litter;
  }
  for (const obj of state.objects.values()) {
    if (obj.kind === "scenery") sceneryPoints += obj.beauty;
    if (obj.kind === "ride") {
      rides += 1;
      queuePenalty += obj.queue.length * 0.18;
    }
  }

  const pressure = state.guests.length * 0.004 + litterTotal * 0.016 + queuePenalty * 0.0015;
  const recovery = 0.035 + sceneryPoints * 0.00035;
  state.cleanliness = clamp(state.cleanliness + (recovery - pressure) * dt * 60, 16, 100);

  for (let y = 0; y < MAP_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      state.map[y][x].litter = clamp(state.map[y][x].litter - dt * (0.003 + sceneryPoints * 0.00001), 0, 2.5);
    }
  }

  const avgGuestHappy =
    state.guests.length > 0
      ? state.guests.reduce((sum, g) => sum + g.happiness, 0) / state.guests.length
      : 70;
  state.happiness = clamp(avgGuestHappy * 0.75 + state.cleanliness * 0.25 - queuePenalty * 0.35, 0, 100);
  state.parkRep = clamp(rides * 7 + state.happiness * 0.42 + Math.log10(Math.max(10, state.money)) * 4 + sceneryPoints * 0.03, 0, 100);
}

function maybeSpawnGuest(dt) {
  state.guestsSpawnCooldown -= dt * (0.3 + state.parkRep / 200);
  if (state.guestsSpawnCooldown > 0) return;
  state.guestsSpawnCooldown = 1.2 + rng() * 2.8;

  const pathConnected = state.map[entrance.y][entrance.x].path || hasPathNeighbor(entrance.x, entrance.y);
  if (!pathConnected) return;
  if (state.guests.length > 190) return;

  const count = rng() < state.parkRep / 150 ? 2 : 1;
  for (let i = 0; i < count; i += 1) {
    const guest = {
      id: state.nextGuestId++,
      x: entrance.x + 0.08 - rng() * 0.16,
      y: entrance.y + 0.08 - rng() * 0.16,
      speed: 1.3 + rng() * 0.9,
      state: "walking",
      target: null,
      path: [],
      age: 0,
      fun: 42 + rng() * 20,
      hunger: 12 + rng() * 28,
      happiness: 64 + rng() * 26,
      money: 75 + rng() * 145,
      spent: 0,
      queueTime: 0,
      litterCooldown: 8 + rng() * 12,
    };
    state.guests.push(guest);
    state.lifetimeGuests += 1;
  }
}

function render() {
  resizeCanvasToDisplay();
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawBackdrop();

  const drawList = [];
  for (let y = 0; y < MAP_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      drawList.push({ type: "tile", x, y, z: x + y });
      const key = tileKey(x, y);
      if (state.occupancy.has(key)) continue;
      if (state.map[y][x].path) drawList.push({ type: "path", x, y, z: x + y + 0.1 });
    }
  }

  for (const obj of state.objects.values()) {
    drawList.push({ type: "object", obj, x: obj.x, y: obj.y, z: obj.x + obj.y + obj.footprint[0] + obj.footprint[1] });
  }

  for (const g of state.guests) drawList.push({ type: "guest", guest: g, x: g.x, y: g.y, z: g.x + g.y + 0.7 });
  drawList.sort((a, b) => a.z - b.z);

  for (const item of drawList) {
    if (item.type === "tile") drawTile(item.x, item.y);
    if (item.type === "path") drawPath(item.x, item.y);
    if (item.type === "object") drawObject(item.obj);
    if (item.type === "guest") drawGuest(item.guest);
  }

  drawHover();
  drawEntranceMarker();
  updateUi();
}

function drawBackdrop() {
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "#d8f0ea");
  grad.addColorStop(1, "#a9d7c3");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawTile(x, y) {
  const tile = state.map[y][x];
  const p = tileToScreen(x, y);
  const c = terrainPalette[tile.terrain];
  const h = tile.terrain === "water" ? 4 : 9;

  drawDiamond(p.x, p.y, TILE_W * state.camera.zoom, TILE_H * state.camera.zoom, c.top);
  drawSide(p.x, p.y, TILE_W * state.camera.zoom, TILE_H * state.camera.zoom, h * state.camera.zoom, c.sideL, true);
  drawSide(p.x, p.y, TILE_W * state.camera.zoom, TILE_H * state.camera.zoom, h * state.camera.zoom, c.sideR, false);

  if (tile.litter > 0.1 && tile.path) {
    const n = Math.floor(tile.litter * 2.5) + 1;
    for (let i = 0; i < n; i += 1) {
      const jitterA = seededNoise(x * 73 + y * 37 + i * 11);
      const jitterB = seededNoise(x * 29 + y * 97 + i * 19);
      ctx.fillStyle = "#7f8676";
      ctx.beginPath();
      ctx.arc(
        p.x + (jitterA - 0.5) * 16 * state.camera.zoom,
        p.y + (jitterB - 0.5) * 8 * state.camera.zoom + 2 * state.camera.zoom,
        (1.2 + seededNoise(x * 13 + y * 17 + i * 43) * 1.4) * state.camera.zoom,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }
}

function drawPath(x, y) {
  const p = tileToScreen(x, y);
  const z = state.camera.zoom;
  drawDiamond(p.x, p.y - 2 * z, TILE_W * 0.72 * z, TILE_H * 0.72 * z, "#dfc6a7");
  drawDiamond(p.x, p.y - 1 * z, TILE_W * 0.64 * z, TILE_H * 0.64 * z, "#cda986");
}

function drawObject(obj) {
  const p = tileToScreen(obj.x + (obj.footprint[0] - 1) * 0.5, obj.y + (obj.footprint[1] - 1) * 0.5);
  const z = state.camera.zoom;
  const sprite = spriteCache[obj.type];
  if (sprite) {
    const bob = obj.kind === "ride" && obj.running ? Math.sin(state.tick * 6) * 2 * z : 0;
    const w = sprite.width * z;
    const h = sprite.height * z;
    ctx.drawImage(sprite, p.x - w / 2, p.y - h + 10 * z + bob, w, h);
  }

  if (obj.kind === "ride") {
    const q = obj.queue.length;
    const qpos = tileToScreen(obj.access.x, obj.access.y);
    ctx.fillStyle = q > 12 ? "#cb4f63" : q > 6 ? "#cb9d4f" : "#4f9f67";
    ctx.font = `${Math.max(11, 11 * z)}px "Avenir Next", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(`Q:${q}`, qpos.x, qpos.y - 8 * z);
  }
}

function drawGuest(guest) {
  const p = tileToScreen(guest.x, guest.y);
  const z = state.camera.zoom;
  const mood = guest.happiness > 70 ? "#53a66e" : guest.happiness > 40 ? "#d4a14a" : "#d35f66";
  ctx.fillStyle = mood;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - 8 * z, 4.7 * z, 6.6 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f8ecde";
  ctx.beginPath();
  ctx.arc(p.x, p.y - 13.5 * z, 2.3 * z, 0, Math.PI * 2);
  ctx.fill();
}

function drawHover() {
  if (!state.hovered) return;
  const { x, y } = state.hovered;
  if (!inBounds(x, y)) return;
  const p = tileToScreen(x, y);
  const z = state.camera.zoom;
  const can = canPlaceCurrentTool(x, y).ok;
  drawDiamond(p.x, p.y - 3 * z, TILE_W * 0.9 * z, TILE_H * 0.9 * z, can ? "rgba(88,182,120,0.45)" : "rgba(212,86,100,0.45)");
}

function drawEntranceMarker() {
  const p = tileToScreen(entrance.x, entrance.y);
  ctx.fillStyle = "rgba(255, 250, 233, 0.95)";
  ctx.font = `${Math.max(12, state.camera.zoom * 12)}px "Avenir Next", sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("Entrance", p.x, p.y - 15 * state.camera.zoom);
}

function drawDiamond(cx, cy, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
  ctx.fill();
}

function drawSide(cx, cy, w, h, depth, fill, left) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  if (left) {
    ctx.moveTo(cx - w / 2, cy);
    ctx.lineTo(cx, cy + h / 2);
    ctx.lineTo(cx, cy + h / 2 + depth);
    ctx.lineTo(cx - w / 2, cy + depth);
  } else {
    ctx.moveTo(cx + w / 2, cy);
    ctx.lineTo(cx, cy + h / 2);
    ctx.lineTo(cx, cy + h / 2 + depth);
    ctx.lineTo(cx + w / 2, cy + depth);
  }
  ctx.closePath();
  ctx.fill();
}

function tileToScreen(tx, ty) {
  const z = state.camera.zoom;
  return {
    x: (tx - ty) * (TILE_W * 0.5) * z + state.camera.x,
    y: (tx + ty) * (TILE_H * 0.5) * z + state.camera.y,
  };
}

function screenToTile(sx, sy) {
  const z = state.camera.zoom;
  const x = ((sx - state.camera.x) / (TILE_W * 0.5 * z) + (sy - state.camera.y) / (TILE_H * 0.5 * z)) * 0.5;
  const y = ((sy - state.camera.y) / (TILE_H * 0.5 * z) - (sx - state.camera.x) / (TILE_W * 0.5 * z)) * 0.5;
  return { x: Math.round(x), y: Math.round(y) };
}

function attachCanvasInteraction() {
  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    state.hovered = screenToTile(x, y);

    if (state.input.drag && state.input.dragStart) {
      const dx = e.clientX - state.input.dragStart.x;
      const dy = e.clientY - state.input.dragStart.y;
      state.camera.x = state.input.dragStart.camX + dx;
      state.camera.y = state.input.dragStart.camY + dy;
    }
  });

  canvas.addEventListener("mousedown", (e) => {
    if (e.button === 1) {
      state.input.drag = true;
      state.input.dragStart = { x: e.clientX, y: e.clientY, camX: state.camera.x, camY: state.camera.y };
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const sy = (e.clientY - rect.top) * (canvas.height / rect.height);
    const tile = screenToTile(sx, sy);
    if (!inBounds(tile.x, tile.y)) return;
    if (e.button === 2 || state.tool === "inspect") {
      inspect(tile.x, tile.y);
      return;
    }
    applyTool(tile.x, tile.y);
  });

  canvas.addEventListener("mouseup", () => {
    state.input.drag = false;
    state.input.dragStart = null;
  });
  canvas.addEventListener("mouseleave", () => {
    state.input.drag = false;
    state.input.dragStart = null;
  });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const scale = e.deltaY < 0 ? 1.09 : 0.92;
      state.camera.zoom = clamp(state.camera.zoom * scale, 0.55, 1.75);
    },
    { passive: false }
  );

  window.addEventListener("keydown", (e) => {
    state.input.keys.add(e.key.toLowerCase());
    if (e.key === " ") state.paused = !state.paused;
  });
  window.addEventListener("keyup", (e) => {
    state.input.keys.delete(e.key.toLowerCase());
  });
}

function applyTool(x, y) {
  const tool = state.tool;
  if (tool === "path") {
    const cell = state.map[y][x];
    if (cell.terrain !== "grass" || state.occupancy.has(tileKey(x, y))) return;
    if (state.money < CATALOG.path.cost) return;
    if (!cell.path) {
      cell.path = true;
      state.money -= CATALOG.path.cost;
      state.stats.expensesToday += CATALOG.path.cost;
    }
    return;
  }

  if (tool === "erase") {
    const key = tileKey(x, y);
    const objId = state.occupancy.get(key);
    if (objId) {
      const obj = state.objects.get(objId);
      if (!obj) return;
      removeObject(obj);
      return;
    }
    if (state.map[y][x].path && !(x === entrance.x && y === entrance.y)) {
      state.map[y][x].path = false;
      state.money += 6;
      state.stats.incomeToday += 6;
    }
    return;
  }

  if (tool === "inspect") {
    inspect(x, y);
    return;
  }

  placeObject(tool, x, y);
}

function placeObject(type, x, y, silent = false) {
  const item = CATALOG[type];
  if (!item) return false;
  const [w, h] = item.footprint;

  if (!silent && state.money < item.cost) return false;
  for (let oy = 0; oy < h; oy += 1) {
    for (let ox = 0; ox < w; ox += 1) {
      const tx = x + ox;
      const ty = y + oy;
      if (!inBounds(tx, ty)) return false;
      const cell = state.map[ty][tx];
      if (cell.terrain !== "grass" || cell.path) return false;
      if (state.occupancy.has(tileKey(tx, ty))) return false;
    }
  }

  const needsAccess = item.kind === "ride" || item.kind === "food" || item.kind === "service";
  const access = needsAccess ? findAccessTile(x, y, w, h) : { x, y };
  if (!silent && needsAccess && !access) return false;

  const obj = {
    id: state.nextObjectId++,
    type,
    name: item.label,
    kind: item.kind,
    x,
    y,
    footprint: [w, h],
    access: access ?? { x, y: y + h },
    queue: [],
    riders: [],
    running: false,
    progress: 0,
    cost: item.cost,
    upkeep: item.upkeep || 0,
    ticket: item.ticket || 0,
    sale: item.sale || 0,
    fun: item.fun || 0,
    hungerFill: item.hungerFill || 0,
    beauty: item.beauty || 0,
    cycle: item.cycle || 0,
    capacity: item.capacity || 0,
  };

  for (let oy = 0; oy < h; oy += 1) {
    for (let ox = 0; ox < w; ox += 1) {
      state.occupancy.set(tileKey(x + ox, y + oy), obj.id);
    }
  }

  state.objects.set(obj.id, obj);
  if (!silent) {
    state.money -= item.cost;
    state.stats.expensesToday += item.cost;
  }
  return true;
}

function removeObject(obj) {
  for (let oy = 0; oy < obj.footprint[1]; oy += 1) {
    for (let ox = 0; ox < obj.footprint[0]; ox += 1) {
      state.occupancy.delete(tileKey(obj.x + ox, obj.y + oy));
    }
  }
  for (const guestId of obj.queue) {
    const guest = state.guests.find((g) => g.id === guestId);
    if (guest) {
      guest.state = "walking";
      guest.target = null;
      guest.path = [];
    }
  }
  state.objects.delete(obj.id);
  state.money += Math.round(obj.cost * 0.45);
  state.stats.incomeToday += Math.round(obj.cost * 0.45);
}

function findAccessTile(x, y, w, h) {
  const candidates = [
    { x: x + Math.floor(w / 2), y: y + h },
    { x: x - 1, y: y + Math.floor(h / 2) },
    { x: x + w, y: y + Math.floor(h / 2) },
    { x: x + Math.floor(w / 2), y: y - 1 },
  ];
  for (const c of candidates) {
    if (!inBounds(c.x, c.y)) continue;
    if (state.map[c.y][c.x].path) return c;
  }
  return null;
}

function findPath(from, to) {
  if (!to || !inBounds(from.x, from.y) || !inBounds(to.x, to.y)) return [];
  const q = [from];
  const seen = new Set([tileKey(from.x, from.y)]);
  const parent = new Map();
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (q.length > 0) {
    const cur = q.shift();
    if (cur.x === to.x && cur.y === to.y) {
      const path = [];
      let k = tileKey(cur.x, cur.y);
      while (parent.has(k)) {
        const [px, py] = k.split(",").map(Number);
        path.unshift({ x: px, y: py });
        k = parent.get(k);
      }
      return path;
    }
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const key = tileKey(nx, ny);
      if (seen.has(key)) continue;
      const walkable = state.map[ny][nx].path || (nx === to.x && ny === to.y);
      if (!walkable) continue;
      seen.add(key);
      parent.set(key, tileKey(cur.x, cur.y));
      q.push({ x: nx, y: ny });
    }
  }
  return [];
}

function randomPathTile() {
  for (let i = 0; i < 120; i += 1) {
    const x = Math.floor(rng() * MAP_W);
    const y = Math.floor(rng() * MAP_H);
    if (state.map[y][x].path) return { x, y };
  }
  return null;
}

function hasPathNeighbor(x, y) {
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  return dirs.some(([dx, dy]) => inBounds(x + dx, y + dy) && state.map[y + dy][x + dx].path);
}

function canPlaceCurrentTool(x, y) {
  const tool = state.tool;
  if (tool === "path") {
    if (!inBounds(x, y)) return { ok: false, reason: "Out of bounds" };
    if (state.map[y][x].terrain !== "grass") return { ok: false, reason: "Needs land" };
    if (state.occupancy.has(tileKey(x, y))) return { ok: false, reason: "Tile occupied" };
    return { ok: true };
  }
  if (tool === "erase" || tool === "inspect") return { ok: true };
  const item = CATALOG[tool];
  if (!item) return { ok: false, reason: "Unknown tool" };
  const [w, h] = item.footprint;
  for (let oy = 0; oy < h; oy += 1) {
    for (let ox = 0; ox < w; ox += 1) {
      const tx = x + ox;
      const ty = y + oy;
      if (!inBounds(tx, ty)) return { ok: false, reason: "Out of bounds" };
      if (state.map[ty][tx].terrain !== "grass" || state.map[ty][tx].path) return { ok: false, reason: "Needs empty grass" };
      if (state.occupancy.has(tileKey(tx, ty))) return { ok: false, reason: "Tile occupied" };
    }
  }
  if ((item.kind === "ride" || item.kind === "food" || item.kind === "service") && !findAccessTile(x, y, w, h)) {
    return { ok: false, reason: "Needs adjacent path" };
  }
  return { ok: true };
}

function inspect(x, y) {
  const key = tileKey(x, y);
  const objId = state.occupancy.get(key);
  if (objId) {
    state.selection = { type: "object", id: objId };
    return;
  }
  state.selection = { type: "tile", x, y };
}

function updateUi() {
  const status = document.getElementById("statusStrip");
  status.innerHTML = "";
  const chips = [
    `Day ${state.day}`,
    `${fmtTime(state.time)}`,
    `Guests ${state.guests.length}`,
    `Money $${Math.round(state.money)}`,
    `Happy ${Math.round(state.happiness)}%`,
    `Clean ${Math.round(state.cleanliness)}%`,
  ];
  for (const c of chips) {
    const el = document.createElement("div");
    el.className = "status-chip";
    el.textContent = c;
    status.appendChild(el);
  }

  const metrics = document.getElementById("metrics");
  metrics.innerHTML = "";
  const rides = [...state.objects.values()].filter((o) => o.kind === "ride");
  const attractions = rides.length;
  const running = rides.filter((r) => r.running).length;
  const queued = rides.reduce((sum, r) => sum + r.queue.length, 0);
  const rows = [
    ["Reputation", `${Math.round(state.parkRep)} / 100`],
    ["Lifetime Guests", `${state.lifetimeGuests}`],
    ["Served Guests", `${state.guestsServed}`],
    ["Attractions", `${attractions}`],
    ["Active Rides", `${running}`],
    ["Queued Guests", `${queued}`],
    ["Income Today", `$${Math.round(state.stats.incomeToday)}`],
    ["Expenses Today", `$${Math.round(state.stats.expensesToday)}`],
    ["Net Today", `$${Math.round(state.stats.incomeToday - state.stats.expensesToday)}`],
  ];
  for (const [label, value] of rows) {
    const item = document.createElement("div");
    item.className = "metric";
    item.innerHTML = `<label>${label}</label><strong>${value}</strong>`;
    metrics.appendChild(item);
  }

  const selectionEl = document.getElementById("selection");
  if (!state.selection) {
    selectionEl.textContent = "Nothing selected";
    return;
  }
  if (state.selection.type === "tile") {
    const { x, y } = state.selection;
    const t = state.map[y][x];
    selectionEl.innerHTML = `Tile ${x}, ${y}<br/>Terrain: ${t.terrain}<br/>Path: ${t.path ? "Yes" : "No"}<br/>Litter: ${t.litter.toFixed(
      2
    )}`;
    return;
  }
  const obj = state.objects.get(state.selection.id);
  if (!obj) {
    selectionEl.textContent = "Selection missing";
    return;
  }
  selectionEl.innerHTML = `${obj.name}<br/>Type: ${obj.kind}<br/>Queue: ${obj.queue?.length ?? 0}<br/>Running: ${
    obj.running ? "Yes" : "No"
  }<br/>Upkeep: $${obj.upkeep ?? 0}`;
}

function buildToolUi() {
  const wrap = document.getElementById("toolButtons");
  for (const id of TOOL_ORDER) {
    const item = CATALOG[id];
    const btn = document.createElement("button");
    btn.className = "tool-btn";
    btn.dataset.tool = id;
    btn.innerHTML = `<span>${item.icon}</span><span>${item.label}</span>`;
    if (id === state.tool) btn.classList.add("active");
    btn.addEventListener("click", () => {
      state.tool = id;
      for (const child of wrap.children) child.classList.remove("active");
      btn.classList.add("active");
    });
    wrap.appendChild(btn);
  }
}

function attachUi() {
  document.getElementById("pauseBtn").addEventListener("click", () => {
    state.paused = !state.paused;
    document.getElementById("pauseBtn").textContent = state.paused ? "Resume" : "Pause";
  });
  document.getElementById("speedBtn").addEventListener("click", () => {
    state.speed = state.speed >= 3 ? 1 : state.speed + 1;
    document.getElementById("speedBtn").textContent = `Speed x${state.speed}`;
  });
  document.getElementById("clearSelectionBtn").addEventListener("click", () => {
    state.selection = null;
  });
  document.getElementById("starterBuildBtn").addEventListener("click", () => runScriptedBuildRound(1));
  document.getElementById("expandBuildBtn").addEventListener("click", () => runScriptedBuildRound(2));
}

function runScriptedBuildRound(round) {
  if (round === 1) {
    for (const [x, y] of [
      [13, 19],
      [14, 19],
      [15, 19],
      [16, 19],
      [16, 18],
      [16, 17],
      [17, 17],
      [18, 17],
      [19, 17],
      [20, 17],
      [21, 17],
    ]) {
      placePathAt(x, y, true);
    }
    placeObject("carousel", 13, 17);
    placeObject("food", 17, 16);
    placeObject("tree", 19, 16);
    placeObject("lamp", 20, 16);
    placeObject("restroom", 15, 20);
  } else {
    for (const [x, y] of [
      [22, 17],
      [23, 17],
      [24, 17],
      [24, 16],
      [24, 15],
      [24, 14],
      [23, 14],
      [22, 14],
      [21, 14],
      [20, 14],
    ]) {
      placePathAt(x, y, true);
    }
    placeObject("wheel", 21, 15);
    placeObject("flume", 24, 12);
    placeObject("drop", 18, 14);
    placeObject("food", 23, 13);
    placeObject("statue", 20, 13);
    placeObject("flower", 22, 13);
  }
}

function placePathAt(x, y, scripted = false) {
  if (!inBounds(x, y)) return false;
  const cell = state.map[y][x];
  if (cell.terrain !== "grass" || state.occupancy.has(tileKey(x, y))) return false;
  if (cell.path) return true;
  const price = scripted ? 0 : CATALOG.path.cost;
  if (state.money < price) return false;
  cell.path = true;
  state.money -= price;
  state.stats.expensesToday += price;
  return true;
}

function createSprites() {
  const sprites = {};
  sprites.carousel = drawRideSprite("#f39a5d", "#f7dd82", "#b84e39", "carousel");
  sprites.wheel = drawRideSprite("#7098dd", "#f2f6ff", "#4668b2", "wheel");
  sprites.coaster = drawRideSprite("#e78467", "#f9ece5", "#b95944", "coaster");
  sprites.flume = drawRideSprite("#6da6c5", "#e6f6ff", "#427f9f", "flume");
  sprites.drop = drawRideSprite("#9882c9", "#f1e9ff", "#64548f", "drop");
  sprites.food = drawKioskSprite("#d57a39", "#ffe9d0");
  sprites.restroom = drawKioskSprite("#588aa2", "#dff4ff");
  sprites.tree = drawTreeSprite("#4f8b56", "#34643e");
  sprites.flower = drawFlowerSprite();
  sprites.lamp = drawLampSprite();
  sprites.statue = drawStatueSprite();
  return sprites;
}

function drawRideSprite(base, light, dark, type) {
  const c = document.createElement("canvas");
  c.width = 124;
  c.height = 118;
  const g = c.getContext("2d");
  g.fillStyle = base;
  g.beginPath();
  g.moveTo(62, 18);
  g.lineTo(104, 38);
  g.lineTo(62, 59);
  g.lineTo(20, 38);
  g.closePath();
  g.fill();
  g.fillStyle = light;
  g.fillRect(34, 44, 56, 40);
  g.fillStyle = dark;
  g.fillRect(30, 84, 64, 10);

  if (type === "wheel") {
    g.strokeStyle = "#2c4f7f";
    g.lineWidth = 6;
    g.beginPath();
    g.arc(62, 42, 22, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      g.strokeStyle = "#ffffff";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(62, 42);
      g.lineTo(62 + Math.cos(a) * 22, 42 + Math.sin(a) * 22);
      g.stroke();
    }
  } else if (type === "coaster") {
    g.strokeStyle = "#944134";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(28, 58);
    g.quadraticCurveTo(44, 14, 62, 48);
    g.quadraticCurveTo(78, 84, 96, 28);
    g.stroke();
  } else if (type === "flume") {
    g.strokeStyle = "#2e6b8a";
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(26, 58);
    g.quadraticCurveTo(48, 30, 68, 58);
    g.quadraticCurveTo(84, 74, 98, 49);
    g.stroke();
  } else if (type === "drop") {
    g.fillStyle = "#5a4b81";
    g.fillRect(57, 24, 10, 45);
    g.fillStyle = "#dbcfff";
    g.fillRect(50, 52, 24, 9);
  } else {
    g.fillStyle = "#fff4cd";
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      g.beginPath();
      g.arc(62 + Math.cos(a) * 14, 42 + Math.sin(a) * 14, 6, 0, Math.PI * 2);
      g.fill();
    }
  }
  return c;
}

function drawKioskSprite(base, accent) {
  const c = document.createElement("canvas");
  c.width = 92;
  c.height = 90;
  const g = c.getContext("2d");
  g.fillStyle = base;
  g.beginPath();
  g.moveTo(46, 14);
  g.lineTo(78, 30);
  g.lineTo(46, 46);
  g.lineTo(14, 30);
  g.closePath();
  g.fill();
  g.fillStyle = accent;
  g.fillRect(20, 34, 52, 28);
  g.fillStyle = "#7a5f4d";
  g.fillRect(16, 62, 60, 9);
  return c;
}

function drawTreeSprite(top, trunk) {
  const c = document.createElement("canvas");
  c.width = 84;
  c.height = 98;
  const g = c.getContext("2d");
  g.fillStyle = trunk;
  g.fillRect(38, 58, 8, 26);
  g.fillStyle = top;
  g.beginPath();
  g.arc(42, 50, 20, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(30, 56, 15, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(52, 56, 14, 0, Math.PI * 2);
  g.fill();
  return c;
}

function drawFlowerSprite() {
  const c = document.createElement("canvas");
  c.width = 72;
  c.height = 62;
  const g = c.getContext("2d");
  g.fillStyle = "#8a6cc3";
  for (let i = 0; i < 7; i += 1) {
    g.beginPath();
    g.arc(16 + i * 7, 36 + ((i % 2) * 3), 6, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = "#f6d65d";
  g.beginPath();
  g.arc(36, 37, 5, 0, Math.PI * 2);
  g.fill();
  return c;
}

function drawLampSprite() {
  const c = document.createElement("canvas");
  c.width = 56;
  c.height = 82;
  const g = c.getContext("2d");
  g.fillStyle = "#4c5e55";
  g.fillRect(26, 30, 4, 36);
  g.fillStyle = "#fbf3c9";
  g.beginPath();
  g.arc(28, 24, 8, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(249,230,173,0.25)";
  g.beginPath();
  g.arc(28, 24, 14, 0, Math.PI * 2);
  g.fill();
  return c;
}

function drawStatueSprite() {
  const c = document.createElement("canvas");
  c.width = 68;
  c.height = 82;
  const g = c.getContext("2d");
  g.fillStyle = "#7e8a92";
  g.fillRect(20, 48, 28, 14);
  g.fillStyle = "#95a2aa";
  g.fillRect(27, 26, 14, 24);
  g.beginPath();
  g.arc(34, 20, 8, 0, Math.PI * 2);
  g.fill();
  return c;
}

function resizeCanvasToDisplay() {
  const rect = canvas.getBoundingClientRect();
  const w = Math.round(rect.width * devicePixelRatio);
  const h = Math.round(rect.height * devicePixelRatio);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(devicePixelRatio, devicePixelRatio);
  }
}

function tileKey(x, y) {
  return `${x},${y}`;
}

function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function fmtTime(minutes) {
  const m = Math.floor(minutes % (24 * 60));
  const h = Math.floor(m / 60);
  const mins = m % 60;
  const ampm = h >= 12 ? "PM" : "AM";
  const hh = ((h + 11) % 12) + 1;
  return `${hh}:${String(mins).padStart(2, "0")} ${ampm}`;
}

function mulberry32(a) {
  return function random() {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededNoise(seed) {
  const t = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return t - Math.floor(t);
}
