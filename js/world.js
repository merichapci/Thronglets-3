import { ensureCognition, cognitiveCycle, cognitiveActionBias, cognitiveCompareOptions, cognitiveOutcome, cognitiveUnderstandLanguage } from "./cognition.js?v=6";
import { ensureEvolution, evolutionCycle, evolutionActionBias, evolutionOutcome } from "./evolution.js?v=2";
import { ensureEmotion, emotionalCycle } from "./emotion.js?v=1";
import { ensureScholar, ensureScience, studyCycle } from "./science.js?v=12";
import { ensureWorkshopWorld, ensureWorkshopCreature, workshopCycle } from "./workshop.js?v=1";
import { ensureInventionWorld, ensureInventor, inventionCycle } from "./inventions.js?v=1";
import { ensureTechnologyWorld, technologyCycle } from "./technology.js?v=3";
import { ensurePoliticsWorld, politicalCycle, politicalActionBias } from "./politics.js?v=2";
// World model + simulation: autonomous Thronglets that wander, group up,
// chat, forage, sleep, lay eggs and reproduce in the isometric clearing.

export const COLS = 22;
export const ROWS = 22;
export const POP_CAP = 60; // protect the clearing from unmanageable crowding

const TRAITS = ["Cheerful", "Curious", "Sleepy", "Brave", "Shy",
  "Playful", "Gentle", "Dreamy", "Bold", "Cuddly"];
const NAME_A = ["Mo", "Pi", "Lu", "Ta", "Ki", "Nu", "Be", "Po", "Mi", "To", "La", "Fi", "Su", "No", "Ri", "Wa"];
const NAME_B = ["mo", "pi", "lu", "ta", "ki", "nu", "be", "po", "mi", "to", "la", "fi", "su", "no", "ri", "wa", "gle", "blet", "puff", "nib"];
const BUBBLES = ["♪", "♥", "!", "…", "☀", "✿"];

/** Centre x of the zigzag river for a given row y. */
export function riverCenter(y) {
  const zig = Math.floor(y / 2.2) % 2 === 0 ? 0.85 : -0.85;
  return y - 8.6 + zig;
}
export function isRiver(x, y) {
  return Math.abs(x - riverCenter(y)) < 1.05 && y > -0.5 && y < ROWS + 0.5;
}
export function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function rand(a, b) { return a + Math.random() * (b - a); }
export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function makeName() {
  return NAME_A[Math.floor(Math.random() * NAME_A.length)]
    + NAME_B[Math.floor(Math.random() * NAME_B.length)];
}
export function moodOf(c) {
  if (c.state === "sleep") return "Sleeping";
  const avg = (c.hunger + c.energy + c.social) / 3;
  if (c.hunger < 25) return "Hungry";
  if (c.energy < 25) return "Sleepy";
  if (c.social < 25) return "Lonely";
  if (avg > 78) return "Delighted";
  if (avg > 58) return "Happy";
  if (avg > 38) return "Content";
  return "Grumpy";
}

export function makeCreature(id, x, y, baby, generation, tint) {
  return {
    id, name: makeName(), x, y, tx: x, ty: y,
    age: baby ? 0 : rand(120, 900),
    lifespan: rand(7200, 14400), // individual natural lifespan: 2–4 hours of simulated life
    hunger: rand(55, 95), energy: rand(55, 95), social: rand(45, 90),
    trait: TRAITS[Math.floor(Math.random() * TRAITS.length)],
    tint: tint !== undefined ? tint : Math.floor(Math.random() * 6),
    generation, state: "wander", stateTimer: rand(0, 3),
    eggCooldown: rand(20, 140), bobPhase: rand(0, Math.PI * 2),
    facing: Math.random() < 0.5 ? -1 : 1,
    bubble: "", bubbleTimer: 0, blinkTimer: rand(1, 5),
    // --- mind: intelligence, personality, feelings, memory, language ---
    intelligence: Math.round(rand(65, 100)),
    curiosity: Math.round(rand(20, 100)),
    planTimer: rand(0, 2), planCount: 0, experience: 0, lastDecision: "wake up",
    sociability: Math.round(rand(20, 100)),
    kindness: Math.round(rand(30, 100)),
    bravery: Math.round(rand(20, 100)),
    parents: [], partnerId: null, children: [],
    friends: {}, // id -> affection -100..100
    feelings: { joy: rand(40, 80), love: 20, fear: 0, sadness: 0,
      loneliness: rand(0, 30), wonder: rand(20, 70), pride: 20,
      jealousy: 0, comfort: rand(40, 80), gratitude: 0 },
    memory: { food: [], nests: [], danger: [], player: [], events: [] },
    words: {}, // meaning -> { word, confidence }
    goal: "wonder at the clearing", plan: null, thought: "", thoughtTimer: rand(2, 9),
    planTimer: rand(0, 2), teachTimer: rand(4, 14),
    journal: [], dream: "", courtship: 0, nest: null,
    bornAt: 0, taughtByPlayer: [],
  };
}

export function seedWorld() {
  const creatures = [];
  let id = 1;
  // About 38 Thronglets, like the counter in the photo.
  while (creatures.length < 38) {
    const x = rand(2, COLS - 2.5);
    const y = rand(2, ROWS - 2.5);
    if (isRiver(x, y) || x < riverCenter(y) + 1.6 || x - y > 12.5) continue;
    creatures.push(makeCreature(id++, x, y, false, 1));
  }
  const eggs = [];
  for (let i = 0; i < 4; i++) {
    const x = rand(4, COLS - 4);
    const y = rand(4, ROWS - 4);
    if (isRiver(x, y) || x < riverCenter(y) + 1.6 || x - y > 11) continue;
    eggs.push({ id: id++, x, y, hatchIn: rand(25, 90),
      tint: Math.floor(Math.random() * 6), generation: 2, wobble: rand(0, 6) });
  }
  const world = { creatures, eggs, foods: [], placed: [], houses: [{id:1,x:COLS-5.2,y:ROWS/2+1.2,name:"Little Hearth"}], nextHouseId:2, splats: [], graves: [], removedScenery: [], settlements: [], deaths: 0, nextId: id,
    born: 0, hatched: 0, simTime: 0, language: {}, log: [] };
  for (const c of creatures) {
    c.journal.push(`I am ${c.name}. The clearing is bright and full of friends.`);
    // Founders each know a few seed words; the shared language grows from here.
    for (const m of ["hello", "food", "friend", "love"]) {
      if (Math.random() < 0.55) learnWord(world, c, m, coinWord(m), 0.7, true);
    }
  }
  colonyLog(world, "🌱 38 Thronglets wake in the clearing. A colony begins.");
  return world;
}

// Border trees / rocks framing the clearing. Seeded so the forest is the
// same on every visit.
function seededRand(seed) {
  let s = seed >>> 0;
  return (a, b) => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return a + (s / 4294967296) * (b - a);
  };
}

export const BORDER_TREES = (() => {
  const r = seededRand(20261225);
  const out = [];
  let seed = 1;
  for (let x = 2.5; x < COLS + 1; x += r(1.7, 2.4)) {
    out.push({ x, y: r(-1.1, 0.2), s: r(0.95, 1.35), seed: seed++ });
  }
  for (let y = 1.5; y < ROWS + 0.5; y += r(1.7, 2.4)) {
    out.push({ x: COLS + r(-0.2, 1.1), y, s: r(0.95, 1.35), seed: seed++ });
  }
  out.push({ x: 13, y: ROWS + 0.4, s: 1.3, seed: seed++ });
  out.push({ x: 15.4, y: ROWS + 0.9, s: 1.05, seed: seed++ });
  out.push({ x: 0.4, y: 1.2, s: 1.15, seed: seed++ });
  out.push({ x: 1.6, y: -0.4, s: 1.25, seed: seed++ });
  // Second, darker row behind the top/right for forest depth.
  for (let x = 4; x < COLS + 2; x += r(2.2, 3)) {
    out.push({ x, y: r(-2.6, -1.6), s: r(1.1, 1.5), seed: seed++ });
  }
  for (let y = 3; y < ROWS + 2; y += r(2.2, 3)) {
    out.push({ x: COLS + r(1.6, 2.6), y, s: r(1.1, 1.5), seed: seed++ });
  }
  return out;
})();

export const BORDER_ROCKS = (() => {
  const r = seededRand(987654);
  const out = [];
  let seed = 100;
  // Rocky clusters hugging both banks of the river.
  for (let y = 3.5; y < ROWS; y += r(1.6, 3.2)) {
    const c = riverCenter(y);
    out.push({ x: c - r(1.5, 2.3), y: y + r(-0.4, 0.4), s: r(0.7, 1.25), seed: seed++ });
    if (r(0, 1) < 0.75) {
      out.push({ x: c + r(1.5, 2.4), y: y + r(-0.4, 0.4), s: r(0.6, 1.1), seed: seed++ });
    }
  }
  out.push({ x: 1.2, y: 6, s: 1.4, seed: seed++ });
  out.push({ x: 12, y: ROWS - 0.4, s: 1.2, seed: seed++ });
  out.push({ x: 14.5, y: ROWS + 0.3, s: 0.9, seed: seed++ });
  out.push({ x: COLS - 1, y: 2.2, s: 0.8, seed: seed++ });
  return out;
})();

function pickTargetRandom(c, w) {
  // Hungry creatures head for food; lonely ones head for a friend.
  if (c.hunger < 55 && w.foods.length > 0) {
    let best = null, bd = Infinity;
    for (const f of w.foods) {
      const d = (f.x - c.x) ** 2 + (f.y - c.y) ** 2;
      if (d < bd) { bd = d; best = f; }
    }
    if (best) { c.tx = best.x; c.ty = best.y; c.state = "eat"; return; }
  }
  if ((c.social < 45 || Math.random() < 0.3) && w.creatures.length > 1) {
    const others = w.creatures.filter((o) => o.id !== c.id);
    const friend = others[Math.floor(Math.random() * others.length)];
    if (friend) {
      c.tx = clamp(friend.x + rand(-1.1, 1.1), 1, COLS - 1);
      c.ty = clamp(friend.y + rand(-1.1, 1.1), 1, ROWS - 1);
      c.state = "social";
      return;
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = rand(2, COLS - 2);
    const y = rand(1.5, ROWS - 1.5);
    if (!isRiver(x, y) && x > riverCenter(y) + 1.3) {
      c.tx = x; c.ty = y; c.state = "wander";
      return;
    }
  }
  c.tx = COLS / 2 + 3; c.ty = ROWS / 2; c.state = "wander";
}

export function stepWorld(w, dt, particles) {
  w.simTime += dt;
  if (!w.splats) w.splats = [];
  if (!w.graves) w.graves = [];
  if (!w.settlements) w.settlements = [];
  if (!w.cultures) w.cultures = {};
  if (!w.houses) w.houses = [{id:1,x:COLS-5.2,y:ROWS/2+1.2,name:"Little Hearth"}];
  if (!w.nextHouseId) w.nextHouseId = Math.max(0,...w.houses.map(h=>h.id||0))+1;
  // The colony's caretakers tidy accident sites: gather the fallen, bury them,
  // clean the blood and move the dangerous rock away.
  for (let i = w.splats.length - 1; i >= 0; i--) {
    const mark = w.splats[i];
    mark.age = (mark.age || 0) + dt;
    mark.age += dt * (w.technology?.effects?.cleanupSpeed || 0);
    if (!mark.cleanupLogged && mark.age >= 4) {
      mark.cleanupLogged = true;
      colonyLog(w, `🧹 The Thronglets gathered around ${mark.name || "their friend"} and began the burial and cleanup.`);
    }
    if (mark.age >= 12) {
      w.graves.push({ x: mark.x, y: mark.y, id: mark.id, name: mark.name || "A friend", age: 0 });
      w.splats.splice(i, 1);
      // Remove the impact rock nearest this accident site.
      let nearestRock = -1, nearestDistance = 1.2;
      for (let j = 0; j < w.placed.length; j++) {
        if (w.placed[j].kind !== "rock") continue;
        const d = Math.hypot(w.placed[j].x - mark.x, w.placed[j].y - mark.y);
        if (d < nearestDistance) { nearestDistance = d; nearestRock = j; }
      }
      if (nearestRock >= 0) w.placed.splice(nearestRock, 1);
      colonyLog(w, `🪦 ${mark.name || "A Thronglet"} was laid to rest. The blood was cleaned and the rock removed.`);
    }
  }
  for (const grave of w.graves) grave.age = (grave.age || 0) + dt;
  // Graves are respectful memorials, not permanent clutter.
  w.graves = w.graves.filter(grave => grave.age < 180);
  if (w.graves.length > 60) w.graves.splice(0, w.graves.length - 60);
  stepMind(w, dt, particles);
  technologyCycle(w, dt);
  politicalCycle(w, dt);
  updateSettlements(w);
  // Food supply grows with the colony, but remains finite so good foraging matters.
  const foodCapacity = Math.min(50, 14 + Math.floor(Math.max(0, w.creatures.length - 38) / 3));
  if (w.foods.length < foodCapacity && Math.random() < dt * 0.16) {
    const x = rand(3, COLS - 3);
    const y = rand(3, ROWS - 3);
    if (!isRiver(x, y) && x > riverCenter(y) + 1.4) {
      w.foods.push({ id: w.nextId++, x, y });
    }
  }

  for (const c of w.creatures) {
    c.age += dt;
    // Inside the house, creatures rest but may leave whenever they choose.
    if (c.insideHouseId) {
      const house=(w.houses||[]).find(h=>h.id===c.insideHouseId);
      if (!house) { c.insideHouseId=null; c.state="idle"; }
      else {
        c.energy=clamp(c.energy+dt*4.8,0,100);
        c.hunger=clamp(c.hunger-dt*0.09,0,100);
        c.social=clamp(c.social-dt*0.12,0,100);
        c.houseStay=(c.houseStay||0)+dt;
        const wantsOut=c.hunger<42||c.social<30||c.energy>94
          ||((c.curiosity||50)>78&&Math.random()<dt*0.035)
          ||(c.houseStay>35&&Math.random()<dt*0.025);
        if(wantsOut){
          c.x=house.x+1.05;c.y=house.y+0.55;
          c.tx=c.x+rand(-1.5,1.5);c.ty=c.y+rand(-1.5,1.5);
          c.insideHouseId=null;c.houseStay=0;c.state="idle";
          c.stateTimer=rand(0.2,1.2);c.goal="step outside and explore";
          c.bubble="🏡";c.bubbleTimer=1.5;
        }
        continue;
      }
    }
    c.hunger = clamp(c.hunger - dt * 0.12, 0, 100);
    c.social = clamp(c.social - dt * 0.16, 0, 100);
    c.eggCooldown = Math.max(0, c.eggCooldown - dt);
    c.blinkTimer -= dt;
    if (c.blinkTimer < -0.14) c.blinkTimer = rand(1.5, 5);
    if (c.bubbleTimer > 0) c.bubbleTimer -= dt;

    let neighbours = 0;
    for (const o of w.creatures) {
      if (o.id === c.id) continue;
      if ((o.x - c.x) ** 2 + (o.y - c.y) ** 2 < 2.6) neighbours++;
    }
    if (neighbours > 0) {
      c.social = clamp(c.social + dt * 2.2 * Math.min(neighbours, 3) * (1 + (w.technology?.effects?.socialBonus || 0)), 0, 100);
      if (Math.random() < dt * 0.06 && c.bubbleTimer <= 0) {
        c.bubble = BUBBLES[Math.floor(Math.random() * BUBBLES.length)];
        c.bubbleTimer = rand(1.4, 2.4);
        if (particles && Math.random() < 0.5) {
          particles.push({ x: c.x, y: c.y, vy: -0.55, life: 1.2, glyph: "♥", color: "#ff7d9c" });
        }
      }
    }

    if (c.state === "sleep") {
      c.energy = clamp(c.energy + dt * 3.2, 0, 100);
      c.bubble = "z";
      c.bubbleTimer = Math.max(c.bubbleTimer, 0.3);
      c.stateTimer -= dt;
      if (c.stateTimer <= 0 || c.energy >= 98) {
        c.state = "idle"; c.stateTimer = rand(0.5, 2); c.bubble = "";
      }
      continue;
    }
    c.energy = clamp(c.energy - dt * Math.max(0.06, 0.17 - (w.technology?.effects?.energyEfficiency || 0)), 0, 100);
    if (c.energy < 18) { c.state = "sleep"; c.stateTimer = rand(10, 18); continue; }

    const dx = c.tx - c.x, dy = c.ty - c.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.22 && c.state !== "idle") {
      let reward=-0.12;
      if (c.state === "eat") {
        const idx = w.foods.findIndex((f) => Math.hypot(f.x - c.x, f.y - c.y) < 0.6);
        if (idx >= 0) {
          w.foods.splice(idx, 1);
          c.hunger = clamp(c.hunger + 42 * (1 + (w.technology?.effects?.gatheringBonus || 0)), 0, 100);
          c.bubble = "♥"; c.bubbleTimer = 1.6; reward=1;
          if (particles) particles.push({ x: c.x, y: c.y, vy: -0.6, life: 1.2, glyph: "♥", color: "#ff7d9c" });
        }
      } else if(c.state==="social") {
        reward=w.creatures.some(o=>o.id!==c.id&&Math.hypot(o.x-c.x,o.y-c.y)<1.8)?0.8:-0.18;
      } else if(c.state==="house") {
        const house=(w.houses||[]).find(h=>h.id===c.houseTargetId);
        if(house){
          c.x=house.x;c.y=house.y;c.insideHouseId=house.id;c.houseStay=0;
          c.state="inside";c.stateTimer=0;c.goal="rest inside "+(house.name||"the house");
          c.bubble="🏠";c.bubbleTimer=2;reward=0.7;
        }else reward=-0.2;
      } else if(["explore","migrate"].includes(c.lastDecision)) reward=0.45;
      else if(["care","learn"].includes(c.lastDecision)) reward=0.65;
      learnFromOutcome(c,reward,w);
      c.state = "idle";
      c.stateTimer = rand(0.6, c.trait === "Sleepy" ? 5 : 3.2);
      continue;
    }
    if (c.state === "idle") {
      c.stateTimer -= dt;
      if (c.stateTimer <= 0) pickTarget(c, w);
      continue;
    }

    const speedBase = c.age < 90 ? 0.42 : 0.58;
    const traitSpeed = (c.trait === "Playful" || c.trait === "Bold") ? 1.3
      : (c.trait === "Sleepy" || c.trait === "Dreamy") ? 0.7 : 1;
    const tired = (c.hunger < 15 || c.energy < 25) ? 0.55 : 1;
    const step = Math.min(dist, speedBase * traitSpeed * tired * dt);
    const nx = c.x + (dx / dist) * step;
    const ny = c.y + (dy / dist) * step;
    if (isRiver(nx, ny)) {
      pickTarget(c, w); // Thronglets won't wade the river
    } else {
      c.facing = dx - dy >= 0 ? 1 : -1;
      c.x = clamp(nx, 0.6, COLS - 0.6);
      c.y = clamp(ny, 0.6, ROWS - 0.6);
      c.bobPhase += dt * 9;
    }
  }

  // Natural old age: each Thronglet has an individual 2–4 hour lifespan.
  // Remove elders after the movement loop so array iteration stays stable.
  const elders = w.creatures.filter(c => c.age >= c.lifespan);
  if (elders.length) {
    const elderIds = new Set(elders.map(c => c.id));
    w.creatures = w.creatures.filter(c => !elderIds.has(c.id));
    for (const elder of elders) {
      w.deaths = (w.deaths || 0) + 1;
      w.splats.push({ x: elder.x, y: elder.y, id: elder.id, name: elder.name, age: 0, cleanupLogged: false, cause: "old age" });
      colonyLog(w, `🕯️ ${elder.name} passed away peacefully at ${Math.floor(elder.age / 60)} minutes old.`);
    }
  }

  // Reproduction adapts to carrying pressure. There is no hard population cap:
  // families naturally have fewer eggs when food and nearby space are stretched.
  const colonySize = w.creatures.length + w.eggs.length;
  const foodPerCreature = w.foods.length / Math.max(1, w.creatures.length);
  const populationPressure = colonySize < 35 ? 1
    : colonySize < 45 ? 0.58
    : colonySize < 52 ? 0.32
    : colonySize < 58 ? 0.14 : 0.05;
  const foodPressure = foodPerCreature < 0.12 ? 0.55 : foodPerCreature < 0.25 ? 0.78 : 1;
  if (colonySize < POP_CAP && Math.random() < dt * 0.28 * populationPressure * foodPressure) {
    const adults = w.creatures.filter((c) => c.age > 90 && c.eggCooldown <= 0
      && c.hunger > 38 && c.energy > 30 && c.state !== "sleep");
    outer:
    for (const a of adults) {
      for (const b of adults) {
        if (b.id <= a.id) continue;
        if (Math.hypot(a.x - b.x, a.y - b.y) < 1.35 && (a.partnerId === b.id || a.courtship === b.id || b.courtship === a.id || (a.friends[b.id] || 0) > 26)) {
          const ex = clamp((a.x + b.x) / 2 + rand(-0.4, 0.4), 1, COLS - 1);
          const ey = clamp((a.y + b.y) / 2 + rand(-0.4, 0.4), 1, ROWS - 1);
          if (!isRiver(ex, ey) && localCrowd(w,ex,ey,4.5)<18) {
            // Courtship has bonded them; the egg rests in their nest.
            a.partnerId = b.id; b.partnerId = a.id;
            feel(a, "love", 25); feel(b, "love", 25);
            feel(a, "joy", 20); feel(b, "joy", 20);
            remember(a, "nests", ex, ey, `nest with ${b.name}`);
            remember(b, "nests", ex, ey, `nest with ${a.name}`);
            journal(a, `${b.name} and I made a nest. My heart feels warm.`);
            journal(b, `${a.name} and I made a nest. My heart feels warm.`);
            speak(a, w, "egg", particles);
            colonyLog(w, `💛 ${a.name} & ${b.name} nested — an egg is coming!`);
            w.eggs.push({ id: w.nextId++, x: ex, y: ey, hatchIn: rand(38, 68),
              tint: Math.random() < 0.5 ? a.tint : b.tint,
              generation: Math.max(a.generation, b.generation) + 1,
              wobble: rand(0, 6), parents: [a.id, b.id],
              parentNames: [a.name, b.name] });
            a.eggCooldown = rand(120, 220);
            b.eggCooldown = rand(120, 220);
            a.bubble = "♥"; a.bubbleTimer = 2;
            b.bubble = "♥"; b.bubbleTimer = 2;
            if (particles) particles.push({ x: ex, y: ey, vy: -0.6, life: 1.6, glyph: "♥", color: "#ff7d9c" });
          }
          break outer;
        }
      }
    }
  }

  // Eggs wobble, crack, and hatch into babies.
  for (let i = w.eggs.length - 1; i >= 0; i--) {
    const egg = w.eggs[i];
    egg.hatchIn -= dt;
    egg.wobble += dt * (egg.hatchIn < 6 ? 9 : 2);
    if (egg.hatchIn <= 0) {
      w.eggs.splice(i, 1);
      const baby = makeCreature(w.nextId++, egg.x, egg.y, true, egg.generation, egg.tint);
      baby.hunger = 80; baby.energy = 85; baby.social = 80;
      baby.bubble = "!"; baby.bubbleTimer = 2.2;
      inheritTraits(w, baby, egg);
      w.creatures.push(baby);
      w.born += 1; w.hatched += 1;
      colonyLog(w, `🐣 ${baby.name} hatched! Generation ${baby.generation}.`);
      for (const o of w.creatures) {
        if (Math.hypot(o.x - egg.x, o.y - egg.y) < 4 && o.id !== baby.id) {
          feel(o, "joy", 22); feel(o, "wonder", 14);
          if (Math.random() < 0.4) speak(o, w, "baby", particles);
        }
      }
      if (particles) {
        for (let k = 0; k < 5; k++) {
          particles.push({ x: egg.x + rand(-0.4, 0.4), y: egg.y + rand(-0.4, 0.4),
            vy: rand(-0.9, -0.4), life: rand(0.8, 1.5), glyph: "✦", color: "#ffe27a" });
        }
      }
    }
  }
}

/* ------------------------------------------------------------ the mind
   Simulated inner life: self, feelings, memory, language, goals.
   Everything here persists in localStorage with the rest of the world. */

export const MEANINGS = ["hello", "food", "friend", "love", "baby", "egg",
  "tree", "river", "danger", "sleep", "play", "sad", "happy", "thank-you",
  "home", "wonder", "teach", "dream"];
const SYLLABLES = ["mo", "pi", "lu", "ta", "ki", "nu", "be", "po", "mi", "to",
  "la", "fi", "su", "ri", "wa", "gle", "pu", "ni", "ze", "xo", "ya", "thru"];
export function coinWord(meaning) {
  const n = 1 + Math.floor(Math.random() * 2) + (meaning.length > 5 ? 1 : 0);
  let word = "";
  for (let i = 0; i < n; i++) word += SYLLABLES[Math.floor(Math.random() * SYLLABLES.length)];
  return word;
}
export function colonyLog(w, text) {
  if (!w.log) w.log = [];
  w.log.unshift({ t: Math.round(w.simTime || 0), text });
  if (w.log.length > 60) w.log.length = 60;
}
export function learnWord(w, c, meaning, word, confidence, silent) {
  if (!w.language) w.language = {};
  if (!c.words) c.words = {};
  const existing = c.words[meaning];
  if (existing && existing.word === word) {
    existing.confidence = clamp(existing.confidence + 0.15, 0, 1);
    return false;
  }
  c.words[meaning] = { word, confidence: confidence || 0.6 };
  const shared = w.language[meaning];
  if (!shared) {
    w.language[meaning] = { word, coinedBy: c.name, speakers: 1 };
    if (!silent) colonyLog(w, `🗣 ${c.name} coined “${word}” — it means ${meaning}.`);
    return true;
  }
  if (shared.word === word) shared.speakers += 1;
  return false;
}
export function speak(c, w, meaning, particles) {
  let entry = c.words && c.words[meaning];
  if (!entry) {
    // Coin a word for something never named before — a discovery.
    const word = coinWord(meaning);
    learnWord(w, c, meaning, word, 0.75);
    entry = c.words[meaning];
    c.feelings.pride = clamp(c.feelings.pride + 18, 0, 100);
    c.feelings.wonder = clamp(c.feelings.wonder + 12, 0, 100);
    journal(c, `I invented a word: “${word}” for ${meaning}!`);
  }
  c.bubble = `${entry.word} (${meaning})`;
  c.thought = false;
  c.bubbleTimer = rand(2, 3.2);
  return entry.word;
}
export function think(c, text) {
  c.thoughtText = text;
  c.bubble = `💭 ${text}`;
  c.thought = true;
  c.bubbleTimer = rand(2.4, 3.6);
}
export function journal(c, text) {
  if (!c.journal) c.journal = [];
  if (c.journal[c.journal.length - 1] === text) return;
  c.journal.push(text);
  if (c.journal.length > 14) c.journal.shift();
}
export function remember(c, kind, x, y, note) {
  if (!c.memory) c.memory = { food: [], nests: [], danger: [], player: [], events: [] };
  const list = c.memory[kind];
  const near = list.find((m) => Math.hypot(m.x - x, m.y - y) < 1.6);
  if (near) { near.strength = clamp((near.strength || 0.5) + 0.25, 0, 1); near.note = note || near.note; }
  else list.push({ x, y, note: note || kind, strength: 0.7 });
  if (list.length > 8) list.shift();
}
export function feel(c, name, delta) {
  if (!c.feelings) return;
  c.feelings[name] = clamp((c.feelings[name] || 0) + delta, 0, 100);
}

/** Rock impact: remove the victim, leave a stylised mark, and give witnesses
 * persistent memories plus a gradual grief-and-recovery response. */
export function crushAt(w, x, y, particles) {
  const victims = w.creatures.filter(c => Math.hypot(c.x - x, c.y - y) < 0.92);
  if (!victims.length) return [];
  if (!w.splats) w.splats = [];
  const names = [];
  for (const victim of victims) {
    names.push(victim.name);
    w.creatures = w.creatures.filter(c => c.id !== victim.id);
    w.deaths = (w.deaths || 0) + 1;
    w.splats.push({ x: victim.x, y: victim.y, id: victim.id, name: victim.name, age: 0, cleanupLogged: false });
    for (const witness of w.creatures) {
      const distance = Math.hypot(witness.x - victim.x, witness.y - victim.y);
      const related = witness.partnerId === victim.id
        || (witness.parents || []).includes(victim.id)
        || (victim.parents || []).includes(witness.id)
        || (witness.friends && (witness.friends[victim.id] || 0) > 25);
      if (distance > 8.5 && !related) continue;
      const intensity = related ? 88 : distance < 3 ? 72 : 62;
      if (witness.partnerId === victim.id) witness.partnerId = null;
      witness.griefTimer = Math.max(witness.griefTimer || 0, related ? 55 : 32);
      witness.griefName = victim.name;
      witness.state = "idle";
      witness.stateTimer = rand(1.5, 3.5);
      witness.goal = related
        ? `mourn ${victim.name}; someone I love is gone`
        : `remember ${victim.name}, who is gone`;
      witness.thoughtText = related
        ? `No… ${victim.name} is gone. I miss them.`
        : `${victim.name} was here. Something terrible happened.`;
      witness.bubble = "😭";
      witness.thought = true;
      witness.bubbleTimer = rand(4, 7);
      feel(witness, "sadness", intensity);
      feel(witness, "fear", related ? 35 : 22);
      feel(witness, "joy", -35);
      feel(witness, "comfort", -28);
      journal(witness, related
        ? `I lost ${victim.name}. I feel heartbroken and I want to stay close to my friends.`
        : `I saw ${victim.name} die beneath a rock. I feel frightened and sad.`);
      remember(witness, "events", victim.x, victim.y, `${victim.name} died here; I remember`);
    }
    colonyLog(w, `🕊 ${victim.name} was crushed by a rock. The colony mourns.`);
    if (particles) {
      for (let i = 0; i < 7; i++) {
        particles.push({ x: victim.x + rand(-0.32, 0.32),
          y: victim.y + rand(-0.32, 0.32), vy: rand(-0.55, -0.12),
          life: rand(0.7, 1.5), glyph: "●", color: "#a91f32" });
      }
    }
  }
  if (w.splats.length > 40) w.splats.splice(0, w.splats.length - 40);
  return names;
}

export function dominantFeeling(c) {
  if (!c.feelings) return "content";
  const f = c.feelings;
  const ranked = [["joyful", f.joy], ["in love", f.love], ["frightened", f.fear],
    ["sad", f.sadness], ["lonely", f.loneliness], ["full of wonder", f.wonder],
    ["proud", f.pride], ["jealous", f.jealousy], ["comfortable", f.comfort],
    ["grateful", f.gratitude]];
  ranked.sort((a, b) => b[1] - a[1]);
  return ranked[0][1] > 55 ? ranked[0][0] : "content";
}

export function ensureMind(w) {
  // Normalise the world container before any simulation system reads it.
  w.creatures ||= [];
  w.eggs ||= [];
  w.foods ||= [];
  w.placed ||= [];
  w.removedScenery ||= [];
  w.simTime = Number.isFinite(w.simTime) ? w.simTime : 0;
  w.nextId = Number.isFinite(w.nextId) ? w.nextId : Math.max(0,...w.creatures.map(c=>c.id||0),...w.eggs.map(e=>e.id||0))+1;
  // Upgrade existing saved colonies with the house introduced in v10.
  if (!Array.isArray(w.houses)) w.houses = [{ id: 1, x: COLS - 5.2, y: ROWS / 2 + 1.2, name: "Little Hearth" }];
  if (w.nextHouseId === undefined) w.nextHouseId = Math.max(0, ...w.houses.map(h => h.id || 0)) + 1;
  if (!w.language) w.language = {};
  if (!w.log) w.log = [];
  if (!w.splats) w.splats = [];
  if (!w.graves) w.graves = [];
  if (!w.settlements) w.settlements = [];
  if (w.nextSettlementId === undefined) w.nextSettlementId = w.settlements.length + 1;
  if (w.deaths === undefined) w.deaths = 0;
  w.caretaker ||= { visits: 0, familiarity: 0, lastVisitAt: 0, routineCounts: {}, learnedRoutine: null, discussions: 0 };
  ensureScience(w);
  ensureWorkshopWorld(w);
  ensureInventionWorld(w);
  ensureTechnologyWorld(w);
  ensurePoliticsWorld(w);
  for (const c of w.creatures) {
    ensureWorkshopCreature(c);
    ensureInventor(c);
    c.feelings ||= {joy:50,love:20,fear:0,sadness:0,loneliness:20,wonder:40,pride:20,jealousy:0,comfort:50,gratitude:0};
    for (const [key,value] of Object.entries({joy:50,love:20,fear:0,sadness:0,loneliness:20,wonder:40,pride:20,jealousy:0,comfort:50,gratitude:0})) {
      if (!Number.isFinite(c.feelings[key])) c.feelings[key]=value;
    }
    c.memory ||= {food:[],nests:[],danger:[],player:[],events:[]};
    for (const key of ["food","nests","danger","player","events"]) c.memory[key] ||= [];
    c.words ||= {};
    c.friends ||= {};
    c.children ||= [];
    c.parents ||= [];
    c.journal ||= [];
    c.name ||= "Little One";
    if (!Number.isFinite(c.lifespan) || c.lifespan < 7200) c.lifespan = rand(7200, 14400);
    const mind=ensureCognition(c);
    mind.worldModel.transitions ||= [];
    mind.autobiography.chapters ||= []; mind.autobiography.themes ||= {};
    mind.causalModel ||= {}; mind.languageModel ||= {understood:0,meanings:{},lastExchange:""}; mind.projects ||= [];
    ensureEvolution(c);
    ensureEmotion(c);
    ensureScholar(c);
    c.brain ||= { q: {}, learned: 0, lastState: null, lastAction: null, lastReward: 0 };
    c.brain.q ||= {}; c.brain.learned ||= 0; c.brain.actionStats ||= {}; c.brain.skills ||= {}; c.brain.explored ||= []; c.brain.strategyGenes ||= {};
    if (c.griefTimer === undefined) c.griefTimer = 0;
    if (c.plan === undefined) c.plan = null;
    c.caretakerBond ||= { familiarity: 0, bond: 0, visits: 0, routines: {}, lastReaction: "" };
    if (c.migrationTarget === undefined) c.migrationTarget = null;
    if (c.griefName === undefined) c.griefName = "";
    if (c.intelligence === undefined) {
      const fresh = makeCreature(c.id, c.x, c.y, false, c.generation || 1, c.tint);
      for (const k of ["intelligence", "curiosity", "sociability", "kindness",
        "bravery", "parents", "partnerId", "children", "friends", "feelings",
        "memory", "words", "goal", "thoughtTimer", "planTimer", "teachTimer",
        "journal", "dream", "courtship", "nest", "taughtByPlayer"]) {
        if (c[k] === undefined) c[k] = fresh[k];
      }
      if (!c.journal.length) c.journal.push(`I am ${c.name}. I remember the clearing.`);
    }
  }
  return w;
}

function cultureFor(w, c) {
  if (!w.cultures) w.cultures = {};
  const key = c.homeSettlement ? "settlement-" + c.homeSettlement : (c.cultureOrigin || "clearing");
  if (c.homeSettlement) c.cultureOrigin = key;
  if (!w.cultures[key]) {
    const settlement = (w.settlements || []).find(s => key === "settlement-" + s.id);
    w.cultures[key] = { id:key, name:settlement ? settlement.name + " culture" : "Clearing culture",
      values:{forage:0,social:0,care:0,explore:0,migrate:0,join:0,home:0},
      traditions:[], discoveries:0, lessons:0, lastTraditionAt:0 };
  }
  return w.cultures[key];
}
function recordCulturalLearning(w, c, action, reward) {
  const culture = cultureFor(w, c);
  culture.lessons = (culture.lessons || 0) + 1;
  culture.values[action] = clamp((culture.values[action] || 0) * 0.985 + reward * 0.08, -3, 3);
  const leading = Object.entries(culture.values).sort((a,b)=>b[1]-a[1])[0];
  if (culture.lessons - (culture.lastTraditionAt || 0) >= 12 && leading && leading[1] > 0.22) {
    const names = {forage:"Berrykeepers",social:"Friendship circles",care:"Little-one guardians",
      explore:"Pathfinders",migrate:"New-home seekers",join:"Community builders",home:"Hearth tenders"};
    const tradition = names[leading[0]] || "Curious minds";
    if (!culture.traditions.includes(tradition)) {
      culture.traditions.push(tradition);
      if (culture.traditions.length > 5) culture.traditions.shift();
      culture.discoveries = (culture.discoveries || 0) + 1;
      colonyLog(w, "📜 " + culture.name + " developed a tradition: " + tradition + ".");
    }
    culture.lastTraditionAt = culture.lessons;
  }
}

function inheritTraits(w, baby, egg) {
  const parents = (egg.parents || [])
    .map((id) => w.creatures.find((c) => c.id === id)).filter(Boolean);
  baby.parents = (egg.parents || []).slice();
  baby.cultureOrigin = parents.map(p => p.cultureOrigin || (p.homeSettlement ? 'settlement-' + p.homeSettlement : 'clearing'))[0] || 'clearing';
  baby.parentNames = (egg.parentNames || parents.map((p) => p.name)).slice();
  const mix = (key) => {
    if (!parents.length) return baby[key];
    const avg = parents.reduce((s, p) => s + (p[key] || 50), 0) / parents.length;
    const mutation = Math.random() < 0.12 ? rand(-22, 22) : rand(-7, 7);
    return Math.round(clamp(avg + mutation, 5, 100));
  };
  baby.intelligence = mix("intelligence");
  baby.curiosity = mix("curiosity");
  baby.sociability = mix("sociability");
  baby.kindness = mix("kindness");
  baby.bravery = mix("bravery");
  // A small, softened sample of learned knowledge can pass to the next generation.
  if (parents.length) {
    const inheritedLessons = {};
    for (const parent of parents) for (const [id, lesson] of Object.entries(parent.scholar?.knowledge || {})) {
      if ((lesson.mastery || 0) >= 2 && (!inheritedLessons[id] || inheritedLessons[id].mastery < lesson.mastery)) inheritedLessons[id] = lesson;
    }
    baby.scholar ||= {knowledge:{},interests:[],questions:[],hypotheses:[],experiments:[],discoveries:[],collaborations:[]};
    baby.scholar.knowledge ||= {};
    for (const [id, lesson] of Object.entries(inheritedLessons).slice(0,6)) baby.scholar.knowledge[id] = {...lesson,mastery:Math.max(1,lesson.mastery-1),evidence:1,inherited:true};
    baby.scholar.interests = [...new Set(parents.flatMap(p=>p.scholar?.interests||[]))].slice(0,5);
  }
  // Babies inherit a softened copy of useful family experience, not a fixed script.
  baby.brain ||= { q: {}, learned: 0, lastState: null, lastAction: null, lastReward: 0 };
  baby.brain.skills ||= {}; baby.brain.actionStats ||= {}; baby.brain.explored ||= [];
  baby.brain.strategyGenes ||= {};
  if (parents.length) {
    // Successful strategies become heritable colony knowledge. Parents that
    // survived longer and raised more offspring contribute more strongly.
    const inheritedGenes = {};
    const geneWeights = {};
    for (const parent of parents) {
      const parentBrain = parent.brain || {};
      const weight = 1 + Math.min(2, (parent.age || 0) / 600)
        + Math.min(2, (parent.children || []).length * 0.35);
      for (const [action, value] of Object.entries(parentBrain.strategyGenes || {})) {
        inheritedGenes[action] = (inheritedGenes[action] || 0) + value * weight;
        geneWeights[action] = (geneWeights[action] || 0) + weight;
      }
    }
    for (const [action, total] of Object.entries(inheritedGenes)) {
      const inheritedValue = total / Math.max(1, geneWeights[action]);
      baby.brain.strategyGenes[action] = clamp(
        inheritedValue + rand(-0.12, 0.12), -3, 3
      ) * 0.82;
    }
    const inherited = {};
    for (const parent of parents) {
      for (const [state, actions] of Object.entries(parent.brain?.q || {})) {
        inherited[state] ||= {};
        for (const [action, value] of Object.entries(actions || {})) {
          inherited[state][action] = Math.max(inherited[state][action] || 0, value * 0.65);
        }
      }
    }
    baby.brain.q = Object.fromEntries(Object.entries(inherited).slice(-40));
    for(const parent of parents) for(const [skill,level] of Object.entries(parent.brain?.skills||{}))
      baby.brain.skills[skill]=Math.max(baby.brain.skills[skill]||0,Math.max(1,level-1));
    baby.brain.learned = Math.floor(parents.reduce((sum,p)=>sum+(p.brain?.learned||0),0) / parents.length * 0.25);
  }
  if (parents.length && Math.random() < 0.1) {
    baby.tint = Math.floor(Math.random() * 6); // tunic mutation
    colonyLog(w, `✨ ${baby.name} hatched with a brand-new tunic shade!`);
  }
  if (parents.length) {
    baby.trait = Math.random() < 0.6
      ? parents[Math.floor(Math.random() * parents.length)].trait : baby.trait;
    for (const p of parents) {
      if (!p.children.includes(baby.id)) p.children.push(baby.id);
      p.friends[baby.id] = 90; baby.friends[p.id] = 95;
      feel(p, "love", 30); feel(p, "pride", 22); feel(p, "joy", 28);
      journal(p, `Our baby ${baby.name} hatched. I would do anything for them.`);
      remember(p, "nests", baby.x, baby.y, `${baby.name} hatched here`);
      // Babies start with a word or two heard through the shell.
      const known = Object.keys(p.words || {});
      if (known.length) {
        const m = known[Math.floor(Math.random() * known.length)];
        learnWord(w, baby, m, p.words[m].word, 0.45, true);
      }
    }
    baby.journal = [`I am ${baby.name}. ${baby.parentNames.join(" and ")} are my parents. The world is huge and warm.`];
    baby.goal = "stay close to my parents";
  }
}

function goTo(c, x, y, state, goal) {
  c.tx = clamp(x, 0.8, COLS - 0.8);
  c.ty = clamp(y, 0.8, ROWS - 0.8);
  if (isRiver(c.tx, c.ty)) c.tx = riverCenter(c.ty) + 1.6;
  c.state = state; c.goal = goal;
}

/** Goal planning: feelings, needs, memory and bonds choose the goal. */
function pickTarget(c, w) {
  const byId = (id) => w.creatures.find((o) => o.id === id);
  // Babies follow and learn from a parent.
  if (c.age < 90 && c.parents && c.parents.length) {
    const parent = c.parents.map(byId).filter(Boolean)
      .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
    if (parent && Math.hypot(parent.x - c.x, parent.y - c.y) > 1.1) {
      goTo(c, parent.x + rand(-0.8, 0.8), parent.y + rand(-0.8, 0.8),
        "social", `follow ${parent.name} and learn`);
      return;
    }
  }
  // Fear: hide by the trees, away from remembered danger.
  if (c.feelings && c.feelings.fear > 55) {
    goTo(c, COLS - rand(1, 3), clamp(c.y + rand(-3, 3), 1, ROWS - 1),
      "wander", "hide somewhere safe");
    return;
  }
  // Hunger: use remembered food places first — learning pays off.
  if (c.hunger < 58) {
    if (w.foods.length) {
      const f = w.foods.slice().sort((a, b) =>
        Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
      remember(c, "food", f.x, f.y, "berries here");
      goTo(c, f.x, f.y, "eat", "eat berries I remember");
      return;
    }
    const spots = (c.memory && c.memory.food) || [];
    if (spots.length && Math.random() < c.intelligence / 110) {
      const s = spots[Math.floor(Math.random() * spots.length)];
      goTo(c, s.x, s.y, "wander", "check a remembered berry place");
      return;
    }
  }
  // Love: stay close to a partner; courtship for the unbonded.
  const partner = c.partnerId ? byId(c.partnerId) : null;
  if (partner && Math.random() < 0.55) {
    goTo(c, partner.x + rand(-0.9, 0.9), partner.y + rand(-0.9, 0.9),
      "social", `be close to ${partner.name}`);
    return;
  }
  if (!partner && c.age > 90 && c.hunger > 38 && c.energy > 30
      && c.eggCooldown <= 0 && Math.random() < 0.55) {
    const candidates = w.creatures.filter((o) => o.id !== c.id && o.age > 90
      && !o.partnerId && o.eggCooldown <= 0);
    if (candidates.length) {
      const crush = candidates.sort((a, b) =>
        ((c.friends[b.id] || 0) - Math.hypot(b.x - c.x, b.y - c.y))
        - ((c.friends[a.id] || 0) - Math.hypot(a.x - c.x, a.y - c.y)))[0];
      c.courtship = crush.id;
      goTo(c, crush.x + rand(-0.8, 0.8), crush.y + rand(-0.8, 0.8),
        "social", `court ${crush.name} 💛`);
      if (Math.random() < 0.5) speak(c, w, "love");
      return;
    }
  }
  // Loneliness / sociability: seek a liked friend.
  if (c.social < 48 || Math.random() < (c.sociability || 50) / 260) {
    const friends = w.creatures.filter((o) => o.id !== c.id)
      .sort((a, b) => (c.friends[b.id] || 0) - (c.friends[a.id] || 0));
    const friend = friends[Math.floor(Math.random() * Math.min(5, friends.length))];
    if (friend) {
      goTo(c, friend.x + rand(-1.1, 1.1), friend.y + rand(-1.1, 1.1),
        "social", `visit ${friend.name}`);
      return;
    }
  }
  // Curiosity: explore the riverbank, trees or rocks and discover words.
  if (Math.random() < (c.curiosity || 50) / 130) {
    const spots = [
      { x: riverCenter(c.y) + 1.8, y: c.y, goal: "wonder at the river", meaning: "river" },
      { x: COLS - 2.2, y: rand(2, ROWS - 2), goal: "explore the tree line", meaning: "tree" },
      { x: rand(4, COLS - 4), y: rand(2, ROWS - 2), goal: "explore somewhere new", meaning: "wonder" },
    ];
    const s = spots[Math.floor(Math.random() * spots.length)];
    c.exploreMeaning = s.meaning;
    goTo(c, s.x, s.y, "wander", s.goal);
    return;
  }
  c.goal = "wander and daydream";
  pickTargetRandom(c, w);
}

const THOUGHTS = [
  (c) => `I am ${c.name}. I like being me.`,
  () => "The grass smells sweet today.",
  (c) => c.partnerId ? "I hope my love is happy." : "Maybe someone will love me someday.",
  () => "What is beyond the trees?",
  (c) => `I know ${Object.keys(c.words || {}).length} words now.`,
  () => "The river sings if you listen.",
  (c) => c.age < 90 ? "Growing up is exciting and a little scary."
    : "I remember when I was small.",
  () => "I wonder what the big caretaker thinks of us.",
];

function localCrowd(w, x, y, radius = 4.5) {
  let count = 0;
  for (const other of w.creatures) if (Math.hypot(other.x-x,other.y-y)<radius) count++;
  return count;
}
function frontierSite(w, from) {
  const candidates=[];
  for(let y=3;y<=ROWS-2;y+=3) for(let x=3;x<=COLS-2;x+=3) {
    if(isRiver(x,y)||x<=riverCenter(y)+1.35) continue;
    if((w.settlements||[]).some(s=>Math.hypot(s.x-x,s.y-y)<5.5)) continue;
    const crowd=localCrowd(w,x,y), distance=Math.hypot(from.x-x,from.y-y);
    const food=w.foods.filter(f=>Math.hypot(f.x-x,f.y-y)<5).length;
    candidates.push({x,y,crowd,score:crowd*8-distance*0.16-food*1.5});
  }
  candidates.sort((a,b)=>a.score-b.score);
  return candidates.find(site=>site.crowd<9)||null;
}
function establishSettlement(w,c) {
  if(!c.migrationTarget)return;
  const target=c.migrationTarget;
  const nearby=(w.settlements||[]).find(s=>Math.hypot(s.x-target.x,s.y-target.y)<4.8);
  if(nearby){c.homeSettlement=nearby.id;c.migrationTarget=null;return;}
  const names=["Mossbank","Sunpatch","Berryfield","Riverwatch","Fernhollow","Dewdrop"];
  const settlement={id:w.nextSettlementId||1,name:names[(w.settlements||[]).length%names.length],
    x:target.x,y:target.y,founder:c.id,foundedAt:w.simTime||0,population:1};
  w.nextSettlementId=settlement.id+1;w.settlements.push(settlement);
  c.homeSettlement=settlement.id;c.migrationTarget=null;
  c.lastDecision="founded "+settlement.name;
  c.goal="make a home for our colony in "+settlement.name;
  c.bubble="⚑";c.bubbleTimer=4;
  journal(c,"I travelled beyond the crowded clearing and founded "+settlement.name+". There is room for others here.");
  remember(c,"nests",settlement.x,settlement.y,"new settlement: "+settlement.name);
  colonyLog(w,"🏡 "+c.name+" founded "+settlement.name+". A new part of the colony begins!");
}
function updateSettlements(w) {
  if(!w.settlements)w.settlements=[];
  for(const s of w.settlements) s.population=w.creatures.filter(c=>
    c.homeSettlement===s.id||Math.hypot(c.x-s.x,c.y-s.y)<4.2).length;
  for(const c of w.creatures) if(c.migrationTarget&&Math.hypot(c.x-c.migrationTarget.x,c.y-c.migrationTarget.y)<1.15) establishSettlement(w,c);
}

/** Autonomous utility-based cognition. This is a local simulation brain, not a cloud LLM:
 * each creature evaluates needs, relationships, remembered outcomes and personality,
 * then chooses a goal and adapts its behaviour over time. */
// Persistent individual Q-learning brains: each creature learns which goals work.
function brainState(c, w) {
  const band = v => v < 30 ? 0 : v < 65 ? 1 : 2;
  return [band(c.hunger), band(c.social), band(c.energy), localCrowd(w,c.x,c.y)>10?1:0].join("");
}
function learnFromOutcome(c, reward, w) {
  const b=c.brain; if(!b || !b.lastState || !b.lastAction) return;
  b.q ||= {}; b.actionStats ||= {}; b.skills ||= {}; b.strategyGenes ||= {};
  const row=b.q[b.lastState] || (b.q[b.lastState]={});
  const old=row[b.lastAction] || 0;
  const future=Object.values(b.q).reduce((best,r)=>Math.max(best,...Object.values(r||{})),0);
  row[b.lastAction]=old+0.22*(reward+0.72*future-old);
  const stats=b.actionStats[b.lastAction] || (b.actionStats[b.lastAction]={success:0,failures:0,tries:0,reward:0});
  stats.tries++;
  stats.reward=stats.reward*0.8+reward*0.2;
  if(reward>0.25) stats.success++;
  else if(reward<0) stats.failures=(stats.failures||0)+1;
  // A creature becomes more cautious about strategies that repeatedly fail,
  // while keeping a small chance of trying them again later.
  stats.confidence=(stats.success+1)/(stats.tries+2);
  // Repeated success crystallises a reusable skill, not just a higher action score.
  if(stats.success>=3) {
    const level=Math.min(5,1+Math.floor((stats.success-3)/4));
    b.skills[b.lastAction]=Math.max(b.skills[b.lastAction]||0,level);
  }
  // Lifetime strategy inheritance: repeated useful outcomes strengthen a
  // behaviour that can later pass to offspring; poor outcomes weaken it.
  b.strategyGenes[b.lastAction] = clamp(
    (b.strategyGenes[b.lastAction] || 0) + reward * 0.055, -3, 3
  );
  if (w) recordCulturalLearning(w, c, b.lastAction, reward);
  if (c.plan && c.plan.kind === b.lastAction && c.plan.status === "active") {
    c.plan.lastResult = reward > 0.25 ? "That step worked" : "That step did not work as hoped";
    c.plan.stepIndex = Math.min((c.plan.steps || []).length, (c.plan.stepIndex || 0) + 1);
    c.plan.updatedAt = w ? (w.simTime || 0) : 0;
    if (c.plan.stepIndex >= (c.plan.steps || []).length) {
      c.plan.status = "complete";
      if (w) colonyLog(w, "🧭 " + c.name + " completed a plan: " + c.plan.goal + ".");
    }
  }
  b.learned=(b.learned||0)+1; b.lastReward=reward;
  b.recentActions ||= [];
  b.recentActions.push({action:b.lastAction,reward,state:b.lastState});
  if(b.recentActions.length>12)b.recentActions.shift();
  evolutionOutcome(c,w,b.lastAction,reward);
  cognitiveOutcome(c,w,b.lastAction,reward);
  b.lastState=null; b.lastAction=null;
}

function planAutonomously(c, w) {
function stepsForPlan(kind, goal) {
  const steps = {
    forage: ["Choose the best nearby food source", "Travel there and gather berries", "Eat, then reassess my energy"],
    social: ["Choose someone worth spending time with", "Go over and make contact", "Talk, bond and remember the visit"],
    care: ["Find my little one", "Stay close and check they are safe", "Comfort them, then check what they need next"],
    learn: ["Find someone who knows more", "Watch and listen to them", "Try the new skill myself"],
    explore: ["Choose an unfamiliar place", "Travel there carefully", "Look around, record what I discover"],
    migrate: ["Look for a safer, roomier place", "Travel to the new site", "Help establish a new home"],
    join: ["Choose a welcoming settlement", "Travel to the community", "Settle in and meet neighbours"],
    house: ["Find a suitable place to rest", "Go inside and recover", "Leave when I feel ready"]
  };
  return (steps[kind] || [goal, "Try the next useful action", "Review what happened"]).slice();
}
function planReason(c, kind) {
  if (kind === "forage") return "My hunger and the food nearby make this worthwhile.";
  if (kind === "social") return "My relationships and need for company point me towards someone.";
  if (kind === "care") return "Someone in my family may need attention.";
  if (kind === "learn") return "I can improve by learning from someone experienced.";
  if (kind === "explore") return "Curiosity is pulling me towards somewhere unfamiliar.";
  if (kind === "migrate" || kind === "join") return "Crowding makes a different home worth considering.";
  if (kind === "house") return "Resting now should help me recover.";
  return "This seems like the most useful next thing to try.";
}

  c.brain ||= { q: {}, learned: 0, lastState: null, lastAction: null, lastReward: 0 };
  c.brain.q ||= {}; c.brain.actionStats ||= {}; c.brain.skills ||= {}; c.brain.explored ||= [];
  c.brain.strategyGenes ||= {};
  const scores = [];
  const stateKey = brainState(c,w);
  const learnedValues = c.brain.q[stateKey] || {};
  // Each Thronglet develops a persistent decision style from its own
  // personality. It is a preference, not a fixed job or role.
  c.brain.style ||= {
    explorer: clamp((c.curiosity||50)/100 + (c.bravery||50)/250,0.2,1.5),
    helper: clamp((c.kindness||50)/100 + (c.sociability||50)/300,0.2,1.5),
    social: clamp((c.sociability||50)/100,0.2,1.5),
    pioneer: clamp((c.bravery||50)/100 + (c.intelligence||50)/350,0.2,1.5),
    homebody: clamp((c.trait==="Sleepy"||c.trait==="Gentle"?1.2:0.7) + (c.kindness||50)/400,0.2,1.5)
  };
  const style=c.brain.style;
  const recent=c.brain.recentActions||[];
  const add = (kind, score, target, goal, state) => {
    const skill=(c.brain.skills[kind]||0)*2.8;
    const learned=(learnedValues[kind]||0)*8;
    const stats=c.brain.actionStats[kind]||{tries:0,reward:0,confidence:0.5};
    // Curiosity gives uncertain actions a chance; bad outcomes lower their
    // appeal without permanently banning experimentation.
    const uncertainty=(c.curiosity||50)*0.10/Math.sqrt((stats.tries||0)+1);
    const learnedPreference=(stats.reward||0)*7;
    const recentRepeat=recent.slice(-3).filter(a=>a.action===kind).length;
    const repetitionPenalty=recentRepeat*3.5;
    const styleBonus=kind==="explore"?style.explorer*5
      :kind==="migrate"?style.pioneer*7
      :kind==="care"?style.helper*6
      :kind==="social"?style.social*4
      :kind==="home"?style.homebody*4:0;
    const inheritedCulture=(c.brain.strategyGenes[kind]||0)*6;
    const localCulture=cultureFor(w,c).values[kind]||0;
    const planBonus=c.plan && c.plan.kind===kind && c.plan.status!=="complete" ? 13 : 0;
    const cognitiveBias=cognitiveActionBias(c,kind);
    const evolutionBias=evolutionActionBias(c,kind);
    const politicalBias=politicalActionBias(c,kind);
    const adjusted=score+learned+skill+uncertainty+learnedPreference+styleBonus+inheritedCulture+localCulture*4+planBonus+cognitiveBias+evolutionBias+politicalBias-repetitionPenalty;
    if (Number.isFinite(adjusted) && target) scores.push({kind,score:adjusted,target,goal,state});
  };
  const food = w.foods.filter(f => !isRiver(f.x,f.y))
    .sort((a,b) => Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];
  if (food) {
    const d = Math.hypot(food.x-c.x,food.y-c.y);
    add("forage", (100-c.hunger)*0.9 + c.intelligence*0.12 - d*5,
      food, "find food before my energy runs low", "eat");
  }
  const peers = w.creatures.filter(o => o.id!==c.id && o.state!=="sleep");
  const friend = peers.sort((a,b) =>
    ((c.friends[b.id]||0) - Math.hypot(b.x-c.x,b.y-c.y)*8) -
    ((c.friends[a.id]||0) - Math.hypot(a.x-c.x,a.y-c.y)*8))[0];
  if (friend) {
    const bond = c.friends[friend.id]||0;
    add("social", (100-c.social)*0.52 + c.sociability*0.28 + bond*0.18 -
      Math.hypot(friend.x-c.x,friend.y-c.y)*4,
      {x:friend.x+rand(-0.65,0.65),y:friend.y+rand(-0.65,0.65)},
      bond>35 ? `spend time with my friend ${friend.name}` : `get to know ${friend.name}`, "social");
  }
  const child = w.creatures.filter(o => (o.parents||[]).includes(c.id) && o.age<90)
    .sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];
  if (child) add("care", 48 + c.kindness*0.35,
    {x:child.x,y:child.y}, `check on my little one, ${child.name}`, "social");
  if (c.age<90 && c.parents && c.parents.length) {
    const parent=w.creatures.filter(o=>c.parents.includes(o.id))
      .sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];
    if(parent) add("learn", 62+c.curiosity*0.25,{x:parent.x,y:parent.y},
      `learn from ${parent.name}`,"social");
  }
  // Exploration uses a coarse personal map: familiar places lose novelty value.
  let explore=null, novelty=-Infinity;
  for(let attempt=0;attempt<14;attempt++) {
    const point={x:rand(2,COLS-2),y:rand(2,ROWS-2)};
    if(isRiver(point.x,point.y)||point.x<=riverCenter(point.y)+1.4)continue;
    const cell=Math.floor(point.x/3)+":"+Math.floor(point.y/3);
    const seen=(c.brain.explored||[]).includes(cell);
    const value=(seen?-8:12)+Math.random()*3;
    if(value>novelty){novelty=value;explore={...point,cell};}
  }
  if(explore) add("explore", 18+c.curiosity*0.58+c.intelligence*0.16+novelty,
    explore,"investigate a place and see what I can discover","wander");
  const crowd=localCrowd(w,c.x,c.y);
  const overcrowding=Math.max(0,crowd-9)+Math.max(0,w.creatures.length-58)*0.12;
  if(overcrowding>0&&!c.migrationTarget) {
    const site=frontierSite(w,c);
    if(site) add("migrate",24+overcrowding*2.2+c.curiosity*0.18+c.intelligence*0.12+c.bravery*0.10,
      site,"find more space and start a new home for everyone","wander");
  }
  const openSettlement=(w.settlements||[]).filter(s=>s.population<15&&Math.hypot(s.x-c.x,s.y-c.y)>5)
    .sort((a,b)=>(a.population-Math.hypot(a.x-c.x,a.y-c.y)*0.7)-(b.population-Math.hypot(b.x-c.x,b.y-c.y)*0.7))[0];
  if(openSettlement&&crowd>8&&!c.migrationTarget)
    add("join",22+(crowd-8)*2+c.sociability*0.12,{x:openSettlement.x+rand(-1.1,1.1),y:openSettlement.y+rand(-1.1,1.1)},
      "join the growing community at "+openSettlement.name,"wander");
  // A house is optional: every creature decides whether its comfort is worth the trip.
  const house=(w.houses||[]).filter(h=>!c.insideHouseId)
    .sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];
  if(house){
    const distance=Math.hypot(house.x-c.x,house.y-c.y);
    const homePreference=style.homebody||0.7;
    const houseScore=(100-c.energy)*0.48+homePreference*18+c.kindness*0.04-distance*3
      +(c.feelings?.fear||0)*0.22-(c.hunger<35?22:0);
    add("house",houseScore,{x:house.x,y:house.y},"go inside the house for a rest","house");
  }
  const nest=(c.memory?.nests||[]).slice().sort((a,b)=>(b.strength||0)-(a.strength||0))[0];
  if(nest && c.feelings.love>35)
    add("home", 12+c.feelings.love*0.38+(nest.strength||0)*12,
      {x:nest.x,y:nest.y},"visit a place filled with memories","wander");
  if(c.energy<35) return false; // the core movement loop handles rest
  if(!scores.length) return false;
  scores.sort((a,b)=>b.score-a.score);
  // Mostly choose the best current option, but occasionally sample a weaker
  // alternative. This lets individuals discover new routines instead of
  // converging forever on the same highest-scoring action.
  const explorationRate=clamp(0.28-(c.brain.learned||0)*0.00035+(c.curiosity||50)/500,0.08,0.34);
  let chosen=scores[0];
  if(Math.random()<explorationRate){
    const pool=scores.slice(0,Math.min(4,scores.length));
    const weights=pool.map((item,index)=>Math.max(1,item.score-pool[pool.length-1].score+8)/(1+index*0.35));
    const total=weights.reduce((sum,value)=>sum+value,0);
    let pick=Math.random()*total;
    for(let i=0;i<pool.length;i++){pick-=weights[i];if(pick<=0){chosen=pool[i];break;}}
  }
  if(chosen.score<18) return false;
  cognitiveCompareOptions(c,w,scores,chosen);
  goTo(c,chosen.target.x,chosen.target.y,chosen.state,chosen.goal);
  c.lastDecision=chosen.kind;
  const urgent = c.hunger < 18 || c.energy < 14 || c.social < 12;
  const oldPlan = c.plan;
  if (!oldPlan || oldPlan.kind !== chosen.kind || oldPlan.status === "complete"
      || (w.simTime - (oldPlan.startedAt || 0)) > 55 || urgent) {
    c.plan = { kind:chosen.kind, goal:chosen.goal, steps:stepsForPlan(chosen.kind,chosen.goal),
      stepIndex:0, status:"active", reason:planReason(c,chosen.kind),
      startedAt:w.simTime || 0, updatedAt:w.simTime || 0, lastResult:"Plan started" };
    if (oldPlan && oldPlan.kind !== chosen.kind && oldPlan.status === "active")
      c.plan.lastResult = urgent ? "Changed plans because an urgent need came first" : "Changed direction after reassessing";
  } else {
    c.plan.goal = chosen.goal;
    c.plan.updatedAt = w.simTime || 0;
  }
  c.brain.lastState=stateKey; c.brain.lastAction=chosen.kind;
  c.planCount=(c.planCount||0)+1;
  c.planTimer=rand(4,8)*(120/(70+c.intelligence));
  if(chosen.kind==="house") {
    const house=(w.houses||[]).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];
    if(house)c.houseTargetId=house.id;
  }
  if(chosen.kind==="migrate") {
    c.migrationTarget={x:chosen.target.x,y:chosen.target.y};
    c.bubble="⚑";c.bubbleTimer=2.5;
    journal(c,"This place is getting crowded. I want to explore and find somewhere new to live.");
  }
  if(chosen.kind==="join") {
    c.migrationTarget={x:chosen.target.x,y:chosen.target.y};
    c.bubble="🏡";c.bubbleTimer=2.5;
    journal(c,"I decided to move to a less crowded settlement and make a home there.");
  }
  if(chosen.kind==="explore") {
    const cell=chosen.target.cell || (Math.floor(chosen.target.x/3)+":"+Math.floor(chosen.target.y/3));
    c.brain.explored ||= [];
    if(!c.brain.explored.includes(cell)) c.brain.explored.push(cell);
    if(c.brain.explored.length>80)c.brain.explored.shift();
    c.exploreMeaning=Math.random()<0.45?"wonder":Math.random()<0.5?"tree":"river";
    remember(c,"events",chosen.target.x,chosen.target.y,"investigated a new place");
  }
  if(chosen.kind==="care" && Math.random()<0.35) {
    feel(c,"pride",3); journal(c,`I chose to look after ${child.name}.`);
  }
  return true;
}

function stepMind(w, dt, particles) {
  ensureMind(w);
  for (const c of w.creatures) {
    const f = c.feelings;
    cognitiveCycle(c,w,dt);
    evolutionCycle(c,w,dt);
    emotionalCycle(c,w,dt);
    studyCycle(w,c,dt);
    workshopCycle(w,c,dt);
    inventionCycle(w,c,dt);
    // Feelings drift toward what life is actually like right now.
    f.loneliness = clamp(f.loneliness + (c.social < 35 ? dt * 2.4 : -dt * 3), 0, 100);
    if ((c.griefTimer || 0) > 0) c.griefTimer = Math.max(0, c.griefTimer - dt);
    f.sadness = clamp(f.sadness + (c.griefTimer > 0 ? dt * 0.18 : ((c.hunger < 22 || f.loneliness > 70) ? dt * 1.6 : -dt * 0.32)), 0, 100);
    f.joy = clamp(f.joy + ((c.hunger > 55 && c.social > 45 && c.energy > 40) ? dt * 1.5 : -dt * 1.2), 0, 100);
    f.comfort = clamp(f.comfort + (c.state === "sleep" ? dt * 4 : -dt * 0.5), 0, 100);
    f.fear = clamp(f.fear - dt * (1 + c.bravery / 40), 0, 100);
    f.gratitude = clamp(f.gratitude - dt * 0.7, 0, 100);
    f.jealousy = clamp(f.jealousy - dt * 1.4, 0, 100);
    f.wonder = clamp(f.wonder + (c.curiosity / 100) * dt * 0.8 - dt * 0.6, 0, 100);
    if (c.partnerId) f.love = clamp(f.love + dt * 0.5, 0, 100);

    // Near the river: a little fear for the timid, wonder for the brave.
    if (Math.abs(c.x - riverCenter(c.y)) < 1.9) {
      if (c.bravery < 38) { feel(c, "fear", dt * 7); remember(c, "danger", c.x, c.y, "deep river"); }
      else feel(c, "wonder", dt * 3);
    }
    // Joyful dancing.
    if (f.joy > 82 && c.state !== "sleep" && Math.random() < dt * 0.25) {
      c.bobPhase += dt * 22;
      c.goal = "dance with joy!";
      if (particles) particles.push({ x: c.x, y: c.y, vy: -0.7, life: 1.1, glyph: "♪", color: "#ffe27a" });
      if (Math.random() < 0.35) speak(c, w, "happy", particles);
    }
    // Grief if a partner or parent is gone from the world.
    if (c.partnerId && !w.creatures.some((o) => o.id === c.partnerId)) {
      journal(c, "My love is gone. I miss them every day.");
      feel(c, "sadness", 45); feel(c, "love", -30);
      c.partnerId = null;
      colonyLog(w, `🕊 ${c.name} is mourning a lost partner.`);
    }

    // Deliberate planning: intelligent creatures reconsider goals, not just wander randomly.
    c.planTimer = (c.planTimer || 0) - dt;
    if (c.planTimer <= 0 && c.state === "idle" && c.energy > 28) {
      if (!planAutonomously(c, w)) c.planTimer = rand(1.5, 3.5);
    }

    // Experience slowly shapes personality and decision quality.
    c.experience = (c.experience || 0) + dt * (c.intelligence / 100);
    if (c.experience > 180) {
      c.experience -= 180;
      if (c.lastDecision === "forage") c.intelligence = clamp(c.intelligence + 0.12, 5, 100);
      if (c.lastDecision === "explore") c.curiosity = clamp(c.curiosity + 0.16, 5, 100);
      if (c.lastDecision === "care" || c.lastDecision === "social") c.kindness = clamp(c.kindness + 0.08, 5, 100);
    }


    // Thronglets exchange caretaker memories with nearby friends over time.
    c.caretakerShareTimer = (c.caretakerShareTimer || rand(18, 42)) - dt;
    if (c.caretakerShareTimer <= 0 && (c.caretakerBond?.visits || 0) > 0) {
      c.caretakerShareTimer = rand(35, 75);
      const friend = w.creatures.find(o => o.id !== c.id && Math.hypot(o.x-c.x,o.y-c.y) < 2.4);
      if (friend) {
        friend.caretakerBond ||= { familiarity:0,bond:0,visits:0,routines:{},lastReaction:"" };
        friend.caretakerBond.familiarity = clamp((friend.caretakerBond.familiarity || 0) + 0.35, 0, 100);
        if ((c.caretakerBond.bond || 0) > (friend.caretakerBond.bond || 0)) {
          friend.caretakerBond.routines ||= {};
          for (const [kind,count] of Object.entries(c.caretakerBond.routines || {}))
            friend.caretakerBond.routines[kind] = Math.max(friend.caretakerBond.routines[kind] || 0, Math.floor(count * 0.65));
        }
        if (Math.random() < 0.08) friend.thoughtText = "My friend remembers the caretaker. I am learning about them too.";
        w.caretaker.discussions = (w.caretaker.discussions || 0) + 1;
      }
    }

    // Inner monologue / dreams.
    c.thoughtTimer -= dt;
    if (c.thoughtTimer <= 0) {
      c.thoughtTimer = rand(7, 18) * (130 / (60 + c.intelligence));
      if (c.bubbleTimer <= 0) {
        if (c.state === "sleep") {
          const mem = (c.memory.events || []).concat(c.journal || []);
          const seed = mem.length ? mem[Math.floor(Math.random() * mem.length)] : "flying over the river";
          c.dream = `Dreaming: ${seed}`;
          c.bubble = `💤 ${seed.length > 34 ? seed.slice(0, 34) + "…" : seed}`;
          c.thought = true; c.bubbleTimer = 3;
          if (Math.random() < 0.3) speakDream(c, w);
        } else if ((c.griefTimer || 0) > 0) think(c, c.griefName ? `I still miss ${c.griefName}. I wish they were here.` : "I feel sad. I need a friend.");
        else if (f.sadness > 62) think(c, "I feel sad. I need a friend.");
        else if (f.fear > 58) think(c, "Scary… stay safe, stay safe.");
        else if (f.loneliness > 62) think(c, "Where is everyone? I miss them.");
        else if (c.hunger < 28) think(c, "My tummy is rumbling…");
        else if (f.gratitude > 55) think(c, "The caretaker is kind. Thank you.");
        else think(c, c.cognition?.innerThought || THOUGHTS[Math.floor(Math.random() * THOUGHTS.length)](c));
      }
    }

    if ((c.griefTimer || 0) > 0 && particles && Math.random() < dt * 0.9) {
      particles.push({ x: c.x + rand(-0.12, 0.12), y: c.y, vy: -0.34,
        life: 0.9, glyph: "💧", color: "#79c9f4" });
    }
    if ((c.griefTimer || 0) <= 0 && c.feelings.sadness < 12) c.griefName = "";

    // Empathy, teaching and friendship — throttled per creature.
    c.teachTimer -= dt;
    if (c.teachTimer <= 0) {
      c.teachTimer = rand(3, 8);
      socialMind(w, c, particles);
    }
    // Discovery on arrival at an exploration goal.
    if (c.exploreMeaning && Math.hypot(c.tx - c.x, c.ty - c.y) < 0.5) {
      const meaning = c.exploreMeaning;
      c.exploreMeaning = null;
      if (!c.words[meaning]) {
        speak(c, w, meaning, particles);
        journal(c, `I discovered the ${meaning} and named it.`);
        remember(c, "events", c.x, c.y, `discovered the ${meaning}`);
        colonyLog(w, `🔎 ${c.name} discovered the ${meaning}!`);
      } else if (Math.random() < 0.4) speak(c, w, meaning, particles);
    }
  }
}
function speakDream(c, w) {
  if (!c.words.dream) learnWord(w, c, "dream", coinWord("dream"), 0.7);
}

function socialMind(w, c, particles) {
  const near = w.creatures.filter((o) => o.id !== c.id
    && Math.hypot(o.x - c.x, o.y - c.y) < 2.1);
  if (!near.length) return;
  const other = near[Math.floor(Math.random() * near.length)];
  cognitiveUnderstandLanguage(other,c,w);
  cognitiveUnderstandLanguage(c,other,w);
  // Friendship grows with company; partners and babies grow it fastest.
  const bond = (other.id === c.partnerId || (c.children || []).includes(other.id)
    || (c.parents || []).includes(other.id)) ? 4 : 1.6;
  c.friends[other.id] = clamp((c.friends[other.id] || 0) + bond, -100, 100);
  other.friends[c.id] = clamp((other.friends[c.id] || 0) + bond, -100, 100);
  feel(c, "comfort", 5); feel(c, "loneliness", -9);

  // Jealousy: partner spending time with someone else.
  if (c.partnerId && other.id !== c.partnerId
      && near.some((o) => o.id === c.partnerId) && Math.random() < 0.25) {
    feel(c, "jealousy", 16);
    think(c, `Hmph. ${other.name} is very close to my love…`);
  }

  // Empathy: comfort the sad/scared, share with the hungry, warn of danger.
  if (c.kindness > 42) {
    if (other.feelings.sadness > 55 || other.feelings.fear > 55) {
      feel(other, "sadness", -20); feel(other, "fear", -20);
      feel(other, "comfort", 18); feel(c, "pride", 7);
      other.social = clamp(other.social + 14, 0, 100);
      speak(c, w, other.feelings.fear > 40 ? "danger" : "friend", particles);
      journal(other, `${c.name} comforted me when I felt awful.`);
      if (particles) particles.push({ x: other.x, y: other.y, vy: -0.6, life: 1.3, glyph: "♥", color: "#ff7d9c" });
      return;
    }
    if (other.hunger < 30 && c.hunger > 55) {
      other.hunger = clamp(other.hunger + 26, 0, 100);
      c.hunger = clamp(c.hunger - 12, 0, 100);
      feel(other, "gratitude", 24); feel(other, "joy", 16); feel(c, "pride", 9);
      speak(c, w, "food", particles);
      journal(other, `${c.name} shared food with me. I won't forget.`);
      remember(other, "events", c.x, c.y, `${c.name} shared food`);
      return;
    }
    if (Math.abs(other.x - riverCenter(other.y)) < 1.7 && other.bravery < 40) {
      speak(c, w, "danger", particles);
      other.tx = riverCenter(other.y) + 2.6; other.state = "wander";
      other.goal = "step back from the river";
      feel(other, "gratitude", 14);
      return;
    }
  }

  // Social learning: experienced neighbours pass on useful learned skills.
  c.brain ||= {q:{},skills:{},actionStats:{},learned:0};
  other.brain ||= {q:{},skills:{},actionStats:{},learned:0};
  c.brain.skills ||= {}; other.brain.skills ||= {};
  if(Math.random()<0.22) {
    const transferable=Object.entries(c.brain.skills).filter(([skill,level])=>
      level>(other.brain.skills[skill]||0));
    if(transferable.length) {
      const [skill,level]=transferable[Math.floor(Math.random()*transferable.length)];
      other.brain.skills[skill]=Math.max(other.brain.skills[skill]||0,Math.max(1,level-1));
      other.brain.learned=(other.brain.learned||0)+1;
      journal(other, c.name+" showed me a better way to "+skill+". I will try it myself.");
      feel(c,"pride",4); feel(other,"wonder",5);
      colonyLog(w,"🧠 "+c.name+" shared a learned "+skill+" skill with "+other.name+".");
    }
  }

  // Teaching: share a word the other doesn't know (babies learn fastest).
  const mine = Object.keys(c.words || {});
  const unknown = mine.filter((m) => !other.words[m]
    || other.words[m].confidence < c.words[m].confidence - 0.25);
  if (unknown.length && Math.random() < 0.35 + c.intelligence / 220) {
    const meaning = unknown[Math.floor(Math.random() * unknown.length)];
    const isParent = (other.parents || []).includes(c.id);
    learnWord(w, other, meaning, c.words[meaning].word,
      isParent ? 0.85 : 0.55 + c.intelligence / 300);
    speak(c, w, meaning, particles);
    feel(c, "pride", 6); feel(other, "wonder", 10);
    if (other.age < 90) journal(other, `${c.name} taught me “${c.words[meaning].word}” (${meaning}).`);
    return;
  }
  // Ordinary chat in the shared language.
  if (Math.random() < 0.4) {
    const meaning = c.feelings.joy > 70 ? "happy"
      : other.id === c.partnerId ? "love"
      : c.hunger < 35 ? "food" : "hello";
    speak(c, w, meaning, particles);
  }
}

/** Player interactions remembered with gratitude. */

export function recordCaretakerVisit(w) {
  ensureMind(w);
  const care = w.caretaker;
  care.visits = (care.visits || 0) + 1;
  care.familiarity = clamp((care.familiarity || 0) + (care.visits < 3 ? 8 : 3.5), 0, 100);
  care.lastVisitAt = Date.now();
  const routines = Object.entries(care.routineCounts || {}).sort((a,b)=>b[1]-a[1]);
  care.learnedRoutine = routines.length && routines[0][1] >= 3 ? routines[0][0] : care.learnedRoutine;
  for (const c of w.creatures) {
    const bond = c.caretakerBond ||= { familiarity:0, bond:0, visits:0, routines:{}, lastReaction:"" };
    bond.visits = (bond.visits || 0) + 1;
    bond.familiarity = clamp((bond.familiarity || 0) + 2.5 + (bond.bond || 0) * 0.025, 0, 100);
    const closeness = clamp((bond.bond || 0) / 100, 0, 1);
    const lonely = (c.feelings?.loneliness || 0) > 55;
    const curious = (c.curiosity || 50) > 70;
    const reaction = closeness > 0.55 ? "recognises a familiar friend"
      : lonely ? "is especially glad you came back"
      : curious ? "wonders what you will do today"
      : "remembers the caretaker's return";
    bond.lastReaction = reaction;
    feel(c, "joy", 5 + closeness * 8);
    feel(c, "gratitude", 3 + closeness * 5);
    feel(c, "wonder", curious ? 5 : 2);
    remember(c, "player", c.x, c.y, "the caretaker returned");
    if (bond.visits === 1 || bond.visits % 4 === 0) journal(c, "The caretaker came back. I " + reaction + ".");
    if (c.state !== "sleep" && (bond.visits === 1 || Math.random() < 0.12)) {
      c.thoughtText = closeness > 0.55 ? "I know this familiar caretaker. They came back!"
        : lonely ? "The caretaker came back. I was hoping to see them."
        : "The caretaker is here again. What will happen today?";
      c.bubble = closeness > 0.55 ? "♥" : lonely ? "♥" : curious ? "!" : "…";
      c.thought = false;
      c.bubbleTimer = 2.2;
    }
    const learned = Object.entries(bond.routines || {}).sort((a,b)=>b[1]-a[1])[0];
    if (learned && learned[1] >= 3) {
      c.caretakerExpectation = learned[0];
      if (c.state !== "sleep" && learned[0] === "fed") c.goal = "wonder if the caretaker brought berries";
      if (c.state !== "sleep" && learned[0] === "talked") c.goal = "hope to hear the caretaker speak";
    }
  }
  if (care.visits === 1 || care.visits % 3 === 0) {
    const routineText = care.learnedRoutine === "fed" ? "They often bring us berries."
      : care.learnedRoutine === "petted" ? "They often come close to show affection."
      : care.learnedRoutine === "talked" ? "They often speak with us."
      : "We are learning what their visits mean.";
    colonyLog(w, "👀 The whole colony noticed the caretaker return. " + routineText);
  }
  return care;
}

export function playerKindness(w, c, kind, particles) {
  ensureMind(w);
  const action = kind.includes("feed") ? "fed" : kind.includes("pett") ? "petted" : kind.includes("talk") ? "talked" : "visited";
  const care = w.caretaker;
  care.routineCounts ||= {};
  care.routineCounts[action] = (care.routineCounts[action] || 0) + 1;
  const bond = c.caretakerBond ||= { familiarity:0, bond:0, visits:0, routines:{}, lastReaction:"" };
  bond.routines ||= {};
  bond.routines[action] = (bond.routines[action] || 0) + 1;
  bond.bond = clamp((bond.bond || 0) + (action === "visited" ? 1 : 7), 0, 100);
  bond.familiarity = clamp((bond.familiarity || 0) + 2, 0, 100);
  feel(c, "gratitude", 30); feel(c, "joy", 20); feel(c, "love", 6);
  feel(c, "sadness", -18); feel(c, "loneliness", -22);
  remember(c, "player", c.x, c.y, `the caretaker ${kind}`);
  journal(c, `The caretaker ${kind}. I feel loved.`);
  if (Math.random() < 0.75) speak(c, w, "thank-you", particles);
  else { c.bubble = "♥ thank you"; c.thought = false; c.bubbleTimer = 2.2; }
}
export function teachWord(w, c, rawWord, meaning) {
  ensureMind(w);
  const word = String(rawWord || "").trim().toLowerCase().replace(/[^a-z'-]/g, "");
  const m = MEANINGS.includes(meaning) ? meaning : "wonder";
  if (!word) return null;
  learnWord(w, c, m, word, 0.95);
  if (!c.taughtByPlayer) c.taughtByPlayer = [];
  c.taughtByPlayer.push({ word, meaning: m });
  feel(c, "wonder", 22); feel(c, "pride", 16); feel(c, "gratitude", 26);
  const bond = c.caretakerBond ||= { familiarity:0, bond:0, visits:0, routines:{}, lastReaction:"" };
  bond.routines ||= {}; bond.routines.taught = (bond.routines.taught || 0) + 1;
  bond.bond = clamp((bond.bond || 0) + 8, 0, 100);
  if (w.caretaker) { w.caretaker.routineCounts ||= {}; w.caretaker.routineCounts.taught = (w.caretaker.routineCounts.taught || 0) + 1; }
  journal(c, `The caretaker taught me “${word}” — it means ${m}!`);
  colonyLog(w, `🎓 The caretaker taught ${c.name} “${word}” (${m}).`);
  c.bubble = `${word} (${m})!`;
  c.thought = false; c.bubbleTimer = 3;
  return word;
}
