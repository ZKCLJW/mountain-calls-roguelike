// Rendering: the ASCII map plus panels a judge can read at a glance —
// seed, region, quest, clue, gear, and the encounter choice when it matters.
import { REGION_NAMES, regionOf, W, H } from "./world.js";
import { adjacentFoe } from "./game.js";

const COLORS = {
  "@": "#ffd75e", "#": "#3d5a76", "T": "#4caf7d", "^": "#8d9db0",
  "~": "#c2a15c", "=": "#aee6ff", ":": "#5a4a7a", "O": "#ff7b72",
  "?": "#7fd1ff", "<": "#7ee787", "*": "#f2c14e", "&": "#e08fff",
  "B": "#ffffff", "w": "#ff9e64", "g": "#d8b4fe", "k": "#ff7b72",
  "!": "#ffe08a", "r": "#7ee787", "b": "#e08fff", "s": "#dfe9f5",
  "c": "#aee6ff", "%": "#ffb86b", ".": "#54677c",
};
const esc = (c) => (c === "<" ? "&lt;" : c === "&" ? "&amp;" : c);

export function render(g) {
  const { world } = g;
  const dark = !g.gear.has("lantern");
  const cells = world.grid.map((row) => row.slice());
  if (!g.questDone || true) cells[world.exit.y][world.exit.x] = "<";
  if (!g.clueRead) cells[world.clue.y][world.clue.x] = "?";
  for (const it of world.items) if (!it.taken) cells[it.y][it.x] = it.glyph;
  for (const f of world.foes) if (f.hp > 0) cells[f.y][f.x] = f.glyph;
  cells[g.y][g.x] = "@";

  let html = "";
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let c = cells[y][x];
      // The Dark Hollow stays dark until the lantern is carried in.
      if (dark && world.grid[y][x] === ":" &&
          Math.abs(x - g.x) + Math.abs(y - g.y) > 2 && c !== "@") c = " ";
      html += `<span style="color:${COLORS[c] || "#d8e2ec"}">${esc(c)}</span>`;
    }
    html += "\n";
  }
  document.getElementById("map").innerHTML = html;

  const region = regionOf(g.x, g.y);
  const gearList = [...g.gear].join(", ") || "none yet — find some!";
  document.getElementById("status").innerHTML =
    `<h2>SEED ${g.seed} · REGION ${region + 1}/9 — ${REGION_NAMES[region]}</h2>` +
    `<div>HP <b class="hp">${g.hp}/${g.maxHp}</b> · Rations % x${g.rations} · Turn ${g.turns}</div>` +
    `<div>Gear carried: <b class="ok">${gearList}</b></div>`;
  document.getElementById("quest").innerHTML =
    `<h2>QUEST: ${world.quest.verb} ${world.quest.glyph}</h2>` +
    `<div>${g.questDone
      ? "<b class='warn'>Done — the pass has changed. Return to &lt; in region 1!</b>"
      : `Goal in region 9 (Summit Shrine), guarded by ${world.quest.danger}.`}</div>` +
    `<div>${g.clueRead
      ? `Clue: the ${world.quest.gearName} waits in region 7 (Goat Stair).`
      : "Clue: unread — a true clue (?) waits in region 3 (Wind Gap)."}</div>`;

  const foe = adjacentFoe(g);
  document.getElementById("choice").innerHTML = g.over
    ? `<h2>${g.won ? "RUN COMPLETE" : "RUN ENDED"}</h2><div>${g.outcome}</div>` +
      `<div>Press R to retry seed ${g.seed}, N for a new seed.</div>`
    : foe
      ? `<h2>ENCOUNTER: ${foe.name} ${foe.glyph} (HP ${foe.hp}/${foe.maxHp}, hits ${foe.dmg}) — CHOOSE</h2>` +
        `<div><b>1 Strike</b> — trade blows now &nbsp; <b>2 Brace</b> — take no damage, +1 HP</div>` +
        `<div><b>3 Throw ration</b> — safe passage, -1 meal &nbsp; <b>4 Gear trick</b> — lantern/bell</div>` +
        `<div><b>F Flee</b> — give up ground, keep your skin</div>`
      : `<h2>THE PASS</h2><div>Nine regions, one quest. Gear gates the danger: ` +
        `lantern for the dark, crampons for ice, ${world.quest.gearName} for region 9.</div>`;

  document.getElementById("log").innerHTML =
    `<h2>LOG</h2>` + g.log.map((m) => `<div>${m}</div>`).join("");
}
