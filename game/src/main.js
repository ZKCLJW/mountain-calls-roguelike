// Entry point: keyboard turns, restart/new-seed, and staged screenshot
// states (?shot=start|encounter|return|end) that render the real game.
import { newGame, move, encounterChoice, say } from "./game.js";
import { render } from "./render.js";
import { seedFromQuery } from "./rng.js";

let seed = seedFromQuery();
let game = newGame(seed);

function stageShot(kind) {
  const g = game;
  if (kind === "encounter") {
    // Mid-pass: clue read, lantern + crampons carried, wolf at your throat.
    g.gear.add("lantern"); g.gear.add("crampons"); g.clueRead = true;
    g.x = g.world.rooms[4].cx; g.y = g.world.rooms[4].cy;
    const wolf = g.world.foes[0];
    wolf.x = g.x + 1; wolf.y = g.y; wolf.awake = true;
    g.turns = 87; g.hp = 11;
    say(g, "TRUE CLUE read: the gear waits in region 7 (Goat Stair).");
    say(g, "A pass wolf blocks the Dark Hollow — choose!");
  } else if (kind === "return") {
    g.gear.add("lantern"); g.gear.add("crampons"); g.gear.add(g.world.quest.gear);
    g.clueRead = true; g.questDone = true;
    g.x = g.world.rooms[7].cx; g.y = g.world.rooms[7].cy - 2;
    g.turns = 164; g.hp = 9;
    for (const f of g.world.foes) if (f.hp > 0) { f.awake = true; f.dmg += 1; }
    say(g, `QUEST DONE: ${g.world.quest.verb}.`);
    say(g, "THE PASS HAS CHANGED: avalanche in region 8, beasts enraged.");
    say(g, "Now get back to the Trailhead exit (<) in region 1.");
  } else if (kind === "end") {
    g.gear.add("lantern"); g.gear.add("crampons"); g.gear.add(g.world.quest.gear);
    g.clueRead = true; g.questDone = true; g.over = true; g.won = true;
    g.turns = 231; g.hp = 6;
    g.outcome = `You returned through the changed pass in 231 turns with 6 HP left. ` +
      `Quest complete: ${g.world.quest.verb}. Seed ${g.seed} conquered.`;
    say(g, "You made it home. The mountain lets you go — this time.");
  }
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);
render(game);

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
};
addEventListener("keydown", (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (key === "r") { game = newGame(seed); }
  else if (key === "n") { seed = (seed * 31 + 17) % 100000; game = newGame(seed); }
  else if (key === "1") encounterChoice(game, "strike");
  else if (key === "2") encounterChoice(game, "brace");
  else if (key === "3") encounterChoice(game, "ration");
  else if (key === "4") encounterChoice(game, "gear");
  else if (key === "f") encounterChoice(game, "flee");
  else if (key === ".") { game.turns++; say(game, "You wait, listening to the wind."); }
  else if (MOVES[key]) { move(game, ...MOVES[key]); e.preventDefault(); }
  else return;
  render(game);
});
