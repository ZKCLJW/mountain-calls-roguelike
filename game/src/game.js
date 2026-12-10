// Rules: keyboard turns, gear-gated danger, tactical encounters,
// and a pass that changes once the quest is done and you turn back.
import { buildWorld, regionOf, REGION_NAMES } from "./world.js";

export function newGame(seed) {
  const world = buildWorld(seed);
  return {
    seed, world,
    x: world.start.x, y: world.start.y,
    hp: 14, maxHp: 14, rations: 2, turns: 0,
    gear: new Set(), clueRead: false, questDone: false,
    over: false, won: false, braced: false,
    log: ["The mountain calls. Cross nine regions; mind your gear."],
    outcome: "",
  };
}

const say = (g, msg) => { g.log.push(msg); if (g.log.length > 5) g.log.shift(); };
export const foeAt = (g, x, y) => g.world.foes.find((f) => f.hp > 0 && f.x === x && f.y === y);
export const adjacentFoe = (g) =>
  g.world.foes.find((f) => f.hp > 0 && Math.abs(f.x - g.x) + Math.abs(f.y - g.y) === 1);

function hurt(g, dmg, why) {
  g.hp -= dmg;
  say(g, `${why} (-${dmg} HP)`);
  if (g.hp <= 0) {
    g.hp = 0; g.over = true; g.won = false;
    g.outcome = `Died in region ${regionOf(g.x, g.y) + 1} (${REGION_NAMES[regionOf(g.x, g.y)]}) ` +
      `after ${g.turns} turns. Quest: ${g.world.quest.verb} — unfinished.`;
    say(g, "Death ends the run.");
  }
}

function foeTurn(g) {
  for (const f of g.world.foes) {
    if (f.hp <= 0) continue;
    const dist = Math.abs(f.x - g.x) + Math.abs(f.y - g.y);
    if (dist <= 6) f.awake = true;
    if (!f.awake || g.over) continue;
    if (dist === 1) {
      const dmg = g.braced ? Math.max(0, f.dmg - 2) : f.dmg;
      if (dmg > 0) hurt(g, dmg, `The ${f.name} hits you`);
      else say(g, `You brace; the ${f.name} cannot hurt you.`);
      continue;
    }
    const stepX = Math.sign(g.x - f.x), stepY = Math.sign(g.y - f.y);
    const tries = Math.abs(g.x - f.x) > Math.abs(g.y - f.y)
      ? [[f.x + stepX, f.y], [f.x, f.y + stepY]]
      : [[f.x, f.y + stepY], [f.x + stepX, f.y]];
    for (const [nx, ny] of tries) {
      const t = g.world.grid[ny]?.[nx];
      if (t && t !== "#" && t !== "O" && !foeAt(g, nx, ny) && !(nx === g.x && ny === g.y)) {
        f.x = nx; f.y = ny; break;
      }
    }
  }
  g.braced = false;
}

function endTurn(g) {
  g.turns++;
  foeTurn(g);
  // Hunger makes rations a real choice: eat or throw them at trouble.
  if (g.turns % 40 === 0 && !g.over) {
    if (g.rations > 0) { g.rations--; g.hp = Math.min(g.maxHp, g.hp + 3); say(g, "You eat a ration (+3 HP)."); }
    else hurt(g, 1, "Hunger gnaws");
  }
}

function changePass(g) {
  // The return journey: avalanche seals the old bowl, storm opens scree,
  // and everything left alive comes looking for whatever you carry.
  const { grid, rooms } = g.world;
  for (let x = rooms[7].x0; x < rooms[7].x0 + rooms[7].w; x += 2)
    if (grid[rooms[7].cy][x] === ".") grid[rooms[7].cy][x] = "^";
  for (const row of grid)
    for (let x = 0; x < row.length; x++) if (row[x] === "~") row[x] = ".";
  for (const f of g.world.foes) if (f.hp > 0) { f.awake = true; f.dmg += 1; }
  say(g, "THE PASS HAS CHANGED: avalanche in region 8, scree washed clear, beasts enraged.");
  say(g, "Now get back to the Trailhead exit (<) in region 1.");
}

export function move(g, dx, dy) {
  if (g.over) return;
  const nx = g.x + dx, ny = g.y + dy;
  const foe = foeAt(g, nx, ny);
  if (foe) { strike(g, foe); return; }
  const t = g.world.grid[ny]?.[nx];
  if (!t || t === "#" || t === "T" || t === "^") { say(g, "Rock blocks the way."); return; }
  if (t === "O") {
    if (!g.gear.has(g.world.quest.gear)) {
      say(g, `A chasm of ${g.world.quest.danger}. You need the ${g.world.quest.gearName}.`);
      return;
    }
    say(g, `Your ${g.world.quest.gearName} gets you across the chasm.`);
  }
  g.x = nx; g.y = ny;
  if (t === "=" && !g.gear.has("crampons")) hurt(g, 1, "Ice! You slip without crampons");
  if (t === "~") say(g, "Scree shifts underfoot — slow going.");
  if (t === ":" && !g.gear.has("lantern")) say(g, "Pitch dark. A lantern would help.");
  pickups(g);
  if (nx === g.world.goal.x && ny === g.world.goal.y && !g.questDone) {
    g.questDone = true;
    say(g, `QUEST DONE: ${g.world.quest.verb}.`);
    changePass(g);
  }
  if (g.questDone && nx === g.world.exit.x && ny === g.world.exit.y) {
    g.over = true; g.won = true;
    g.outcome = `You returned through the changed pass in ${g.turns} turns with ${g.hp} HP left. ` +
      `Quest complete: ${g.world.quest.verb}. Seed ${g.seed} conquered.`;
    say(g, "You made it home. The mountain lets you go — this time.");
  }
  endTurn(g);
}

function pickups(g) {
  const { items, clue } = g.world;
  for (const it of items) {
    if (!it.taken && it.x === g.x && it.y === g.y) {
      it.taken = true;
      if (it.id === "ration") { g.rations++; say(g, "Picked up a trail ration (%)."); }
      else { g.gear.add(it.id); say(g, `GEAR: ${it.name} (${it.glyph}) — new routes open.`); }
    }
  }
  if (!g.clueRead && clue.x === g.x && clue.y === g.y) {
    g.clueRead = true;
    say(g, `TRUE CLUE: "The ${g.world.quest.gearName} waits in region 7 (Goat Stair); ` +
      `${g.world.quest.danger} guards region 9."`);
  }
}

export function strike(g, foe) {
  const bonus = g.gear.has("spear") ? 2 : 0;
  const dmg = 2 + g.world.rng.int(3) + bonus;
  foe.hp -= dmg;
  say(g, `You strike the ${foe.name} for ${dmg}${bonus ? " (silver spear!)" : ""}.`);
  if (foe.hp <= 0) say(g, `The ${foe.name} flees the pass.`);
  endTurn(g);
}

// The ordinary-encounter choice: four honest options, none free.
export function encounterChoice(g, choice) {
  const foe = adjacentFoe(g);
  if (!foe || g.over) return;
  if (choice === "strike") strike(g, foe);
  else if (choice === "brace") {
    g.braced = true;
    say(g, "You brace behind your pack and catch your breath (+1 HP, no damage taken).");
    g.hp = Math.min(g.maxHp, g.hp + 1);
    endTurn(g);
  } else if (choice === "ration") {
    if (g.rations <= 0) { say(g, "No rations left to throw!"); return; }
    g.rations--;
    foe.awake = false;
    foe.x += Math.sign(foe.x - g.x) * 2; foe.y += Math.sign(foe.y - g.y) * 2;
    say(g, `You throw a ration; the ${foe.name} stops to eat. Safe passage, one meal poorer.`);
    endTurn(g);
  } else if (choice === "gear") {
    if (g.gear.has("lantern")) {
      foe.hp -= 2; foe.awake = false;
      say(g, `Lantern flare! The ${foe.name} is blinded and backs off (-2 HP to it).`);
      if (foe.hp <= 0) say(g, `The ${foe.name} flees the pass.`);
    } else if (g.gear.has("bell")) {
      foe.awake = false; foe.x += Math.sign(foe.x - g.x) * 3;
      say(g, `The ward bell tolls; the ${foe.name} will not come near.`);
    } else { say(g, "No gear trick available — find a lantern or ward bell."); return; }
    endTurn(g);
  } else if (choice === "flee") {
    const dx = Math.sign(g.x - foe.x), dy = Math.sign(g.y - foe.y);
    say(g, "You flee — ground given up, skin kept.");
    move(g, dx || 1, dy);
  }
}
export { say };
