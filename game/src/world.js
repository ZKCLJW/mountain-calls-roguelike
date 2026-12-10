// World generation: a seeded pass of nine connected regions (3 x 3).
// Each region is 16x9 tiles; carved corridors join neighbours in a snake
// (1-2-3-6-5-4-7-8-9) so the whole pass is always reachable on foot.
import { makeRng } from "./rng.js";

export const W = 48;
export const H = 27;
export const REGION_NAMES = [
  "Trailhead Pines", "Shepherd's Shelf", "Wind Gap",
  "Scree Fields", "The Dark Hollow", "Frozen Tarn",
  "Goat Stair", "Avalanche Bowl", "Summit Shrine",
];
export const QUESTS = [
  { id: "relic", verb: "Recover the Sun Relic", glyph: "*", gear: "rope",
    gearName: "climbing rope", danger: "the chasm before the shrine" },
  { id: "curse", verb: "Break the Hollow Curse", glyph: "&", gear: "bell",
    gearName: "ward bell", danger: "the curse-warded hollow" },
  { id: "beast", verb: "Drive out the White Beast", glyph: "B", gear: "spear",
    gearName: "silver spear", danger: "the beast's icy lair" },
];

export function regionOf(x, y) {
  const col = Math.min(2, Math.floor(x / 16));
  const row = Math.min(2, Math.floor(y / 9));
  return row * 3 + col; // 0..8
}

function carveRoom(grid, rng, rx, ry) {
  const x0 = rx * 16 + 1, y0 = ry * 9 + 1;
  const w = rng.range(11, 14), h = rng.range(5, 7);
  const ox = x0 + rng.int(14 - w + 1), oy = y0 + rng.int(7 - h + 1);
  for (let y = oy; y < oy + h; y++)
    for (let x = ox; x < ox + w; x++) grid[y][x] = ".";
  return { cx: ox + (w >> 1), cy: oy + (h >> 1), x0: ox, y0: oy, w, h };
}

function corridor(grid, a, b) {
  let { cx: x, cy: y } = a;
  while (x !== b.cx) { grid[y][x] = "."; x += Math.sign(b.cx - x); }
  while (y !== b.cy) { grid[y][x] = "."; y += Math.sign(b.cy - y); }
  grid[y][x] = ".";
}

function scatter(grid, rng, room, glyph, count) {
  let placed = 0, guard = 0;
  while (placed < count && guard++ < 200) {
    const x = room.x0 + rng.int(room.w), y = room.y0 + rng.int(room.h);
    if (grid[y][x] === ".") { grid[y][x] = glyph; placed++; }
  }
}

export function buildWorld(seed) {
  const rng = makeRng(seed * 2654435761);
  const grid = Array.from({ length: H }, () => Array(W).fill("#"));
  const rooms = [];
  for (let ry = 0; ry < 3; ry++)
    for (let rx = 0; rx < 3; rx++) rooms.push(carveRoom(grid, rng, rx, ry));
  const snake = [0, 1, 2, 5, 4, 3, 6, 7, 8];
  for (let i = 0; i + 1 < snake.length; i++)
    corridor(grid, rooms[snake[i]], rooms[snake[i + 1]]);

  // Terrain that makes gear matter: scree, ice, dark, chasm, pines.
  scatter(grid, rng, rooms[3], "~", 10);        // scree: slow, hurts barefoot pride
  scatter(grid, rng, rooms[5], "=", 12);        // ice: slips without crampons
  scatter(grid, rng, rooms[4], ":", 14);        // dark hollow: blind without lantern
  scatter(grid, rng, rooms[0], "T", 6);
  scatter(grid, rng, rooms[1], "T", 5);
  scatter(grid, rng, rooms[6], "^", 6);
  scatter(grid, rng, rooms[7], "~", 8);
  // Re-carve the snake after scattering so terrain can never seal the pass.
  for (let i = 0; i + 1 < snake.length; i++)
    corridor(grid, rooms[snake[i]], rooms[snake[i + 1]]);
  for (const r of rooms) grid[r.cy][r.cx] = ".";

  const quest = QUESTS[seed % 3];
  const start = { x: rooms[0].cx, y: rooms[0].cy };
  const goalRoom = rooms[8];
  const goal = { x: goalRoom.cx, y: goalRoom.cy };
  // A chasm ring guards the shrine: only the quest gear gets you through.
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++)
      if (dx || dy) grid[goal.y + dy][goal.x + dx] = "O";
  grid[goal.y][goal.x] = quest.glyph;

  const freeTile = (room) => {
    for (let tries = 0; tries < 300; tries++) {
      const x = room.x0 + rng.int(room.w), y = room.y0 + rng.int(room.h);
      if (grid[y][x] === ".") return { x, y };
    }
    return { x: room.cx, y: room.cy };
  };

  // Gear is placed before the danger it answers, so finds shape the route.
  const items = [
    { id: "lantern", glyph: "!", name: "storm lantern", ...freeTile(rooms[1]) },
    { id: "crampons", glyph: "c", name: "iron crampons", ...freeTile(rooms[2]) },
    { id: quest.gear, glyph: quest.gear === "rope" ? "r" : quest.gear === "bell" ? "b" : "s",
      name: quest.gearName, ...freeTile(rooms[6]) },
    { id: "ration", glyph: "%", name: "trail ration", ...freeTile(rooms[3]) },
    { id: "ration", glyph: "%", name: "trail ration", ...freeTile(rooms[5]) },
    { id: "ration", glyph: "%", name: "trail ration", ...freeTile(rooms[7]) },
  ];
  const clue = { ...freeTile(rooms[2]), glyph: "?" };
  const exit = { x: start.x, y: start.y, glyph: "<" };

  const foes = [];
  const kinds = [
    { glyph: "w", name: "pass wolf", hp: 4, dmg: 2 },
    { glyph: "g", name: "horned goat", hp: 5, dmg: 2 },
    { glyph: "k", name: "toll bandit", hp: 6, dmg: 3 },
  ];
  [1, 3, 4, 5, 6, 7].forEach((r, i) => {
    const k = kinds[i % kinds.length];
    foes.push({ ...k, maxHp: k.hp, ...freeTile(rooms[r]), home: r, awake: false });
  });

  return { grid, rooms, quest, start, goal, items, clue, exit, foes, rng };
}
