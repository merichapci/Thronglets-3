// Thronglets — standalone entry point. No server: the whole colony,
// with every mind, memory and word, persists in localStorage.
import {
  COLS, ROWS, BORDER_TREES, BORDER_ROCKS, seedWorld, stepWorld, isRiver, clamp, rand, moodOf,
  ensureMind, playerKindness, teachWord, speak, think, colonyLog, crushAt, recordCaretakerVisit,
  dominantFeeling, MEANINGS,
} from "./world.js?v=42";
import { LESSONS } from "./science.js?v=12";
import { ensureCivilisationHistory, advanceCivilisationHistory, getCivilisationHistory } from "./history.js?v=1";
import { drawWorld, project, unproject } from "./render.js?v=19";
import { portraitSVG } from "./sprite.js?v=5";
import { getPoliticalSummary } from "./politics.js?v=2";

const SAVE_KEY = "thronglets-3-world-v1";
const MAX_OFFLINE_SIMULATION_STEPS = 120;
const MAX_OFFLINE_PAIR_CHECKS = 500000;

function offlineStepCount(elapsedSeconds) {
  const population = Math.max(1, world?.creatures?.length || 1);
  const workBound = Math.floor(MAX_OFFLINE_PAIR_CHECKS / (population * population));
  return Math.max(0, Math.min(
    Math.floor(Math.min(elapsedSeconds, 86400) / 5),
    MAX_OFFLINE_SIMULATION_STEPS,
    workBound,
  ));
}
const TOOL_HINTS = {
  inspect: "Tap a Thronglet to meet it",
  feed: "Tap the grass to drop berries",
  tree: "Tap the grass to plant a tree",
  rock: "Tap the grass to place a rock",
  egg: "Tap the grass to nestle an egg",
  remove: "Tap a tree or rock to remove it",
};
const $ = (id) => document.getElementById(id);
const canvas = $("game");
const ctx = canvas.getContext("2d");

let world = null;
let particles = [];
let view = { ox: 0, oy: 0, tw: 30, th: 15, w: 0, h: 0 };
let tool = "inspect";
let paused = false;
let selectedId = null;
let dirty = false;
let toastTimer = 0;
let confirmReset = false;
let lastSavedAt = Date.now();
let caretakerLookUntil = 0;
let lastCaretakerSignal = -Infinity;

function startCaretakerLook() {
  const now = performance.now();
  // pageshow and visibilitychange can fire together; treat them as one return.
  if (now - lastCaretakerSignal < 1200) return false;
  lastCaretakerSignal = now;
  caretakerLookUntil = now + 2000;
  dirty = true;
  return true;
}

function caretakerReturned() {
  if (document.visibilityState !== "visible") return;
  if (startCaretakerLook()) recordCaretakerVisit(world);
  catchUpWhileAway();
}

function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 5200);
}

function save() {
  if (!world) return;
  try {
    const savedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify({ world, savedAt }));
    lastSavedAt = savedAt;
    dirty = false;
  } catch (e) { /* storage full/blocked: keep playing */ }
}

function load() {
  let awayNote = "";
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      world = ensureMind(data.world);
      ensureCivilisationHistory(world);
      const elapsed = Math.max(0, (Date.now() - (data.savedAt || Date.now())) / 1000);
      lastSavedAt = data.savedAt || Date.now();
      if (elapsed > 2) {
        const before = world.creatures.length;
        const awaySeconds = Math.min(elapsed, 86400);
        const steps = offlineStepCount(awaySeconds);
        for (let i = 0; i < steps; i++) stepWorld(world, 5, null);
        advanceCivilisationHistory(world, elapsed);
        const gained = world.creatures.length - before;
        awayNote = gained > 0
          ? `While you were away, ${gained} new Thronglet${gained === 1 ? "" : "s"} hatched!`
          : "Welcome back! Your colony has been safely caught up.";
        colonyLog(world, "👋 The caretaker returned.");
        lastSavedAt = Date.now();
        for (const c of world.creatures.slice(0, 6)) {
          c.feelings.gratitude = clamp(c.feelings.gratitude + 18, 0, 100);
          c.feelings.joy = clamp(c.feelings.joy + 14, 0, 100);
        }
      }
    }
  } catch (e) { world = null; }
  if (!world || !world.creatures || !world.creatures.length) {
    world = seedWorld();
    dirty = true;
  }
  ensureCivilisationHistory(world);
  return awayNote;
}

function tidyAccidentSites(dt) {
  if (!world) return;
  world.splats ||= [];
  world.graves ||= [];
  for (let i = world.splats.length - 1; i >= 0; i--) {
    const mark = world.splats[i];
    mark.age = (mark.age || 0) + dt;
    if (mark.age >= 12) {
      world.graves.push({ x: mark.x, y: mark.y, id: mark.id, name: mark.name || "A friend", age: 0 });
      world.splats.splice(i, 1);
      let nearest = -1, nearestDistance = 1.2;
      for (let j = 0; j < world.placed.length; j++) {
        if (world.placed[j].kind !== "rock") continue;
        const d = Math.hypot(world.placed[j].x - mark.x, world.placed[j].y - mark.y);
        if (d < nearestDistance) { nearest = j; nearestDistance = d; }
      }
      if (nearest >= 0) world.placed.splice(nearest, 1);
      colonyLog(world, `🪦 ${mark.name || "A Thronglet"} was buried and the accident site cleaned.`);
      dirty = true;
    }
  }
  for (const grave of world.graves) grave.age = (grave.age || 0) + dt;
  world.graves = world.graves.filter(grave => grave.age < 180);
}

function catchUpWhileAway() {
  const now = Date.now();
  const elapsed = Math.max(0, (now - lastSavedAt) / 1000);
  if (!world || elapsed < 3) return;
  const simulated = Math.min(elapsed, 86400);
  advanceCivilisationHistory(world, elapsed);
  const steps = offlineStepCount(simulated);
  for (let i = 0; i < steps; i++) stepWorld(world, 5, null);
  lastSavedAt = now;
  dirty = true;
  save();
  toast("Welcome back! Your colony has been safely caught up.");
  refreshBadge();
}

function resize() {
  const wpx = window.innerWidth, hpx = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(wpx * dpr);
  canvas.height = Math.round(hpx * dpr);
  canvas.style.width = `${wpx}px`;
  canvas.style.height = `${hpx}px`;
  const sum = COLS + ROWS;
  const portrait = hpx > wpx;
  const ratio = clamp((hpx / wpx) * 0.42, 0.5, 0.85);
  const tw = Math.min((hpx * 0.9 * 2) / (sum * ratio),
    ((wpx * 2) / sum) * (portrait ? 1.85 : 1.06));
  const th = tw * ratio;
  view = { w: wpx, h: hpx, tw, th, ox: wpx / 2,
    oy: hpx / 2 - (sum * th) / 4 + hpx * 0.01 };
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
}

function selected() {
  return world.creatures.find((c) => c.id === selectedId) || null;
}
function heart(c, glyph) {
  particles.push({ x: c.x, y: c.y, vy: -0.65, life: 1.3,
    glyph: glyph || "♥", color: "#ff7d9c" });
}

function handleTap(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const sx = clientX - rect.left, sy = clientY - rect.top;
  const { x, y } = unproject(view, sx, sy);
  let nearest = null, nd = Infinity;
  for (const c of world.creatures) {
    const p = project(view, c.x, c.y);
    const d = Math.hypot(p.sx - sx, p.sy - view.tw * 0.32 - sy);
    if (d < nd) { nd = d; nearest = c; }
  }
  const hit = nearest && nd < Math.max(26, view.tw * 0.85) ? nearest : null;

  if (tool === "inspect") {
    if (hit) {
      selectedId = hit.id;
      hit.social = clamp(hit.social + 6, 0, 100);
      playerKindness(world, hit, "came to see them", particles);
      heart(hit);
      refreshPanel(true);
    } else {
      selectedId = null;
      refreshPanel(true);
    }
    return;
  }
  const gx = clamp(x, 0.8, COLS - 0.8), gy = clamp(y, 0.8, ROWS - 0.8);
  if (tool === "remove") {
    let best = null, bestD = 1.65;
    for (let i = 0; i < world.placed.length; i++) {
      const item = world.placed[i], d = Math.hypot(item.x - x, item.y - y);
      if (d < bestD) { bestD = d; best = { type: "placed", index: i, item }; }
    }
    for (const item of [...(BORDER_TREES.map(item => ({...item, kind:"tree"}))), ...(BORDER_ROCKS.map(item => ({...item, kind:"rock"})))]) {
      const d = Math.hypot(item.x - x, item.y - y);
      if (d < bestD) { bestD = d; best = { type: "border", item }; }
    }
    for (let i = 0; i < world.foods.length; i++) {
      const item = world.foods[i], d = Math.hypot(item.x - x, item.y - y);
      if (d < bestD) { bestD = d; best = { type: "food", index: i, item }; }
    }
    if (!best) { toast("Tap closer to a tree, rock, berry or placed item."); return; }
    if (best.type === "placed") world.placed.splice(best.index, 1);
    else if (best.type === "food") world.foods.splice(best.index, 1);
    else {
      if (!world.removedScenery) world.removedScenery = [];
      world.removedScenery.push(`${best.item.kind}:${best.item.seed}`);
    }
    const removedName = best.type === "food" ? "berries" : best.item.kind;
    colonyLog(world, `🪓 The caretaker removed ${best.type === "food" ? "some berries" : "a " + removedName}.`);
    toast(`${removedName === "tree" ? "Tree" : removedName === "rock" ? "Rock" : "Berries"} removed.`);
    dirty = true; save(); return;
  }
  if (isRiver(gx, gy)) { toast("Too splashy there — try the grass."); return; }
  if (tool === "feed") {
    if (hit) {
      hit.hunger = clamp(hit.hunger + 45, 0, 100);
      playerKindness(world, hit, "fed them berries", particles);
      heart(hit);
      toast(`${hit.name} munches happily.`);
    } else {
      for (let i = 0; i < 3; i++) {
        world.foods.push({ id: world.nextId++,
          x: clamp(gx + rand(-0.7, 0.7), 0.8, COLS - 0.8),
          y: clamp(gy + rand(-0.7, 0.7), 0.8, ROWS - 0.8) });
      }
      toast("Berries dropped — hungry Thronglets incoming.");
    }
  } else if (tool === "tree") {
    world.placed.push({ id: world.nextId++, x: gx, y: gy, kind: "tree", seed: Math.floor(rand(1, 999)) });
    colonyLog(world, "🌳 The caretaker planted a tree.");
    toast("A tree takes root.");
  } else if (tool === "rock") {
    world.placed.push({ id: world.nextId++, x: gx, y: gy, kind: "rock", seed: Math.floor(rand(1, 999)) });
    const selectedCreature = world.creatures.find(c => c.id === selectedId);
    const selectedIsUnderRock = selectedCreature && Math.hypot(selectedCreature.x - gx, selectedCreature.y - gy) < 0.92;
    const crushed = crushAt(world, gx, gy, particles);
    if (crushed.length) {
      if (selectedIsUnderRock) selectedId = null;
      toast(`The rock crushed ${crushed.join(" and ")}. The colony is grieving.`);
      refreshPanel(true);
      refreshBadge();
    } else toast("Rock placed. Watch where you put it.");
  } else if (tool === "egg") {
    world.eggs.push({ id: world.nextId++, x: gx, y: gy, hatchIn: rand(30, 50),
      tint: Math.floor(Math.random() * 6), generation: 1, wobble: rand(0, 6),
      parents: [], parentNames: [] });
    colonyLog(world, "🥚 The caretaker nestled an egg in the grass.");
    toast("An egg nestles into the grass…");
  }
  dirty = true;
  save();
}

const esc = (s) => String(s).replace(/[&<>"']/g,
  (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
function nameOf(id) {
  const c = world.creatures.find((o) => o.id === id);
  return c ? c.name : null;
}
function ageLabel(c) {
  const mins = Math.floor(c.age / 60);
  const expected = Math.round((c.lifespan || 10800) / 60);
  return c.age < 90 ? `baby · ${Math.floor(c.age)}s old · lifespan ${expected} min`
    : `adult · ${mins} min old · lifespan ${expected} min`;
}

function refreshPanel(force) {
  const c = selected();
  const panel = $("panel");
  $("bottom-bar").style.display = c ? "none" : "";
  if (!c) { panel.hidden = true; return; }
  panel.hidden = false;
  if (force || refreshPanel.id !== c.id) {
    refreshPanel.id = c.id;
    $("portrait").innerHTML = portraitSVG(c.tint, c.state === "sleep");
  }
  $("panel-name").innerHTML =
    `${esc(c.name)}<small>${ageLabel(c)} · gen ${c.generation}</small>`;
  $("panel-sub").textContent =
    `${c.trait} · ${moodOf(c)} · feeling ${dominantFeeling(c)}`;
  $("meters").innerHTML = [
    ["Fullness", c.hunger, "#e23b4e"],
    ["Energy", c.energy, "#f2b63c"],
    ["Friends", c.social, "#ff7d9c"],
    ["Joy", c.feelings.joy, "#ffd93c"],
    ["Love", c.feelings.love, "#ff5d85"],
    ["Wonder", c.feelings.wonder, "#7ec8f2"],
  ].map(([label, value, color]) => `
    <div class="meter"><label>${label}</label>
      <div class="track"><div class="fill" style="width:${Math.round(value)}%;background:${color}"></div></div>
      <output>${Math.round(value)}</output></div>`).join("");

  const partner = c.partnerId ? nameOf(c.partnerId) : null;
  const parents = (c.parentNames && c.parentNames.length)
    ? c.parentNames.join(" & ") : "the first generation";
  const kids = (c.children || []).map(nameOf).filter(Boolean);
  const friends = Object.entries(c.friends || {})
    .sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([id, v]) => nameOf(Number(id)) ? `${nameOf(Number(id))} (${Math.round(v)})` : null)
    .filter(Boolean);
  const words = Object.entries(c.words || {})
    .map(([m, e]) => `<span class="chip">“${esc(e.word)}” = ${esc(m)}</span>`)
    .join("") || "<span class='chip'>no words yet</span>";
  const memories = []
    .concat((c.memory.food || []).map((m) => `🍓 ${m.note}`))
    .concat((c.memory.nests || []).map((m) => `🪺 ${m.note}`))
    .concat((c.memory.danger || []).map((m) => `⚠️ ${m.note}`))
    .concat((c.memory.player || []).map((m) => `💛 ${m.note}`))
    .concat((c.memory.events || []).map((m) => `✨ ${m.note}`))
    .slice(-7);
  const journal = (c.journal || []).slice(-4);
  const skillNames = Object.entries(c.brain?.skills || {}).filter(([,level])=>level>0)
    .map(([skill,level])=>skill+" Lv."+level);
  $("mind").innerHTML = `
    <div><h3>Right now</h3>
      <p class="thought">💭 ${esc(c.thoughtText || c.goal || "…")}</p>
      <p><strong>Goal:</strong> ${esc(c.goal || "wander")}
      ${c.dream ? `<br><strong>Last dream:</strong> ${esc(c.dream)}` : ""}</p></div>
    ${(c.griefTimer || 0) > 0 || c.feelings.sadness > 35 ? `<div><h3>Grief</h3><p>${esc(c.griefName ? `Missing ${c.griefName}` : "Feeling sad")} · sadness ${Math.round(c.feelings.sadness)} · slowly healing</p></div>` : ""}
    ${c.homeSettlement ? `<div><h3>Home</h3><p>Lives in ${esc((world.settlements || []).find(s => s.id === c.homeSettlement)?.name || "a new settlement")}</p></div>` : ""}
    <div><h3>Mind</h3><p>Intelligence <strong>${c.intelligence}</strong> ·
      Curiosity ${c.curiosity} · Sociability ${c.sociability} ·
      Kindness ${c.kindness} · Bravery ${c.bravery}</p>
      <p><strong>Autonomous mind:</strong> ${esc(c.lastDecision || "thinking")} ·
      ${c.planCount || 0} decision${(c.planCount || 0) === 1 ? "" : "s"} made · ${c.brain?.learned || 0} lesson${(c.brain?.learned || 0) === 1 ? "" : "s"} learned</p>
      <p><strong>Caretaker relationship:</strong> ${Math.round(c.caretakerBond?.bond || 0)} bond ·
      ${Math.round(c.caretakerBond?.familiarity || 0)} familiarity
      <br><strong>What I remember:</strong> ${esc(c.caretakerBond?.lastReaction || "I am still getting to know the caretaker.")}
      ${c.caretakerExpectation ? `<br><strong>I have learned:</strong> ${esc(c.caretakerExpectation)}` : ""}</p>
      <p><strong>Why I chose this:</strong> ${esc(c.plan?.reason || "I am weighing my options.")}</p></div>
    <div><h3>Inner world & autobiography</h3>
      <p><strong>Who I think I am:</strong> ${esc(c.cognition?.identity?.selfConcept || "I am still learning about myself.")}<br>
      <strong>Life theme:</strong> ${esc(c.cognition?.identity?.lifeTheme || "discovering who I can become")}<br>
      <strong>Personal values:</strong> ${esc((c.cognition?.identity?.values || []).join(" · "))}</p>
      <p><strong>Self-awareness:</strong> ${Math.round((c.cognition?.selfAwareness?.level || 0)*100)}% · ${esc(c.cognition?.selfAwareness?.lastInsight || "I am beginning to understand myself.")}<br>
      <strong>What I know about myself:</strong> ${esc((c.cognition?.selfAwareness?.strengths || []).join(", ") || "Still discovering my strengths")}<br>
      <strong>My limits:</strong> ${esc((c.cognition?.selfAwareness?.limitations || []).join(", ") || "I am still learning where my knowledge ends")}<br>
      <strong>My needs:</strong> ${esc((c.cognition?.selfAwareness?.perceivedNeeds || []).join(", ") || "No urgent needs noticed")}</p>
      <p><strong>Current inner thought:</strong> ${esc(c.cognition?.innerThought || c.thoughtText || "I wonder…")}<br>
      <strong>Confidence:</strong> ${Math.round((c.cognition?.confidence || 0.5)*100)}% · <strong>Decision review:</strong> ${esc(c.cognition?.lastDecisionReview || "I am still considering my choices.")}</p>
      <p><strong>Beliefs forming:</strong> ${Object.values(c.cognition?.beliefs || {}).slice(0,4).map(b=>esc(b.statement)+" ("+Math.round((b.confidence||0)*100)+"%)").join(" · ") || "I am still gathering evidence."}</p>
      <p><strong>Mathematics:</strong> ${c.scholar?.math?.practice || 0} practice exercises · ${c.scholar?.math?.solved || 0} worked calculations<br>${c.scholar?.math?.lastExercise ? esc(c.scholar.math.lastExercise.question)+" Answer: "+esc(String(c.scholar.math.lastExercise.answer))+"<br>"+esc(c.scholar.math.lastExercise.working) : "Ready to explore numbers, patterns and shapes."}</p>
      <p><strong>Scientific learning:</strong> ${c.scholar?.lessonsCompleted || 0} lessons · ${Object.keys(c.scholar?.knowledge || {}).length} topics explored<br>${(c.scholar?.lastLesson ? (c.scholar.knowledge[c.scholar.lastLesson]?.title || "Studying") : "Curiosity is waiting for its first lesson")}<br><strong>Question I am exploring:</strong> ${esc(c.scholar?.questions?.slice(-1)[0]?.text || "What would I like to understand?")}</p>
      <p><strong>Body & emotional state:</strong> ${esc(c.emotion?.selfModel || "I am learning about my needs.")}<br>Distress ${Math.round((c.emotion?.affect?.distress || 0)*100)}% · contentment ${Math.round((c.emotion?.affect?.contentment || 0)*100)}% · affection ${Math.round((c.emotion?.affect?.affection || 0)*100)}% · trust ${Math.round((c.emotion?.affect?.trust || 0)*100)}%<br><strong>Body signals:</strong> hunger ${Math.round((c.emotion?.body?.hunger || 0)*100)}% · fatigue ${Math.round((c.emotion?.body?.fatigue || 0)*100)}% · discomfort ${Math.round((c.emotion?.body?.discomfort || 0)*100)}%</p>
      <p><strong>Emotional experiences:</strong> ${(c.emotion?.history || []).slice(-3).reverse().map(e=>esc(e.detail)).join(" · ") || "My emotional history is just beginning."}</p>
      <p><strong>Life memories:</strong> ${(c.cognition?.episodes || []).slice(-4).reverse().map(e=>esc(e.detail)).join(" · ") || "My story is just beginning."}</p>
      <p><strong>Personal ambitions:</strong> ${(c.cognition?.goals || []).map(g=>esc(g.text)).join(" · ") || "I am deciding what matters to me."}</p>
      <p><strong>Grand ambitions:</strong> ${(c.cognition?.ambitions || []).map(a=>esc(a.text)+" ("+esc(a.status)+")").join(" · ") || "No world-sized plans yet."}<br><strong>Unanswered questions:</strong> ${(c.cognition?.selfQuestions || []).slice(-3).map(q=>esc(q)).join(" · ") || "Still discovering what to ask."}<br><strong>Wild theories:</strong> ${(c.cognition?.theories || []).slice(-2).map(t=>esc(t.text)+" ("+Math.round((t.confidence||0)*100)+"% confidence, "+esc(t.status)+")").join(" · ") || "No theories yet."}<br><strong>Intellectual hubris:</strong> ${Math.round((c.cognition?.intellectualHubris || 0)*100)}%</p>
      <p><strong>Cognitive evolution:</strong> ${c.evolution?.decisionsReviewed || 0} outcomes reviewed · ${c.evolution?.model?.observations || 0} world observations · ${c.evolution?.comparisons || 0} action comparisons<br><strong>Current prediction:</strong> ${esc(c.evolution?.lastForecast || "Gathering evidence.")}<br><strong>Latest reflection:</strong> ${esc(c.evolution?.lastReflection || "I have not reviewed an outcome yet.")}<br><strong>Emerging priorities:</strong> ${(c.evolution?.goals || []).slice(0,3).map(g=>esc(g.text)).join(" · ") || "Still deciding what matters."}</p>
      <p><strong>Long-term autobiography:</strong> ${c.cognition?.episodes?.length || 0} recent memories · ${c.cognition?.autobiography?.chapters?.length || 0} archived chapters<br>${esc(c.cognition?.autobiography?.summary || "My life story is still beginning.")}</p>
      <p><strong>Internal world model:</strong> ${Object.keys(c.cognition?.worldModel?.cells || {}).length} mapped areas · ${c.cognition?.worldModel?.transitions?.length || 0} environmental changes recorded<br><strong>What changed recently:</strong> ${(c.cognition?.worldModel?.transitions || []).slice(-2).map(t=>t.changes.map(x=>x.thing+" "+(x.change>0?"increased":"decreased")).join(", ")).join(" · ") || "Still observing the clearing."}</p>
      <p><strong>Counterfactual reasoning:</strong> ${c.cognition?.lastComparison ? "Compared "+c.cognition.lastComparison.alternatives.length+" options and chose "+esc(c.cognition.lastComparison.chosen) : "Waiting to compare possible actions."}<br><strong>Alternatives considered:</strong> ${(c.cognition?.lastComparison?.alternatives || []).map(a=>esc(a.kind)+" ("+Math.round(a.estimatedValue*100)+"%)").join(" · ") || "No comparison yet."}</p>
      <p><strong>Causal evidence:</strong> ${Object.keys(c.cognition?.causalModel || {}).length} action-and-context patterns tracked<br>${Object.values(c.cognition?.causalModel || {}).slice(-3).map(a=>esc(a.action)+" while "+esc(a.context)+": "+a.trials+" observations, "+Math.round(a.confidence*100)+"% confidence").join(" · ") || "Gathering evidence from outcomes."}</p>
      <p><strong>Language comprehension:</strong> ${c.cognition?.languageModel?.understood || 0} word exchanges interpreted · ${Object.keys(c.cognition?.languageModel?.meanings || {}).length} meanings recognised<br>${esc(c.cognition?.languageModel?.lastExchange || "Listening to the colony.")}</p>
      <p><strong>Self-directed projects:</strong> ${(c.cognition?.projects || []).filter(p=>p.status==="active").length} active · ${(c.cognition?.projects || []).filter(p=>p.status==="complete").length} completed<br>${(c.cognition?.projects || []).slice(-3).map(p=>esc(p.title)+" ("+Math.floor(p.progress)+"/"+p.target+", "+esc(p.status)+")").join(" · ") || "Choosing a first ambition."}</p>
      <p><strong>Collaborative research:</strong> ${c.scholar?.collaborations?.length || 0} project contributions<br>${(world.science?.projects || []).filter(p=>p.contributors?.includes(c.id)).slice(-2).map(p=>esc(p.title)+" · "+p.contributors.length+" collaborators · "+p.evidence+" evidence").join(" · ") || "No shared investigation yet."}</p></div>
    ${c.plan ? `<div><h3>My current plan</h3>
      <p><strong>Goal:</strong> ${esc(c.plan.goal || c.goal || "Deciding")}
      <br><strong>Step ${Math.min((c.plan.stepIndex || 0) + 1, (c.plan.steps || []).length)} of ${(c.plan.steps || []).length}:</strong>
      ${esc((c.plan.steps || [])[c.plan.stepIndex] || (c.plan.status === "complete" ? "Plan completed" : "Reconsidering"))}
      <br><strong>Status:</strong> ${esc(c.plan.status || "active")} · ${esc(c.plan.lastResult || "Thinking ahead")}</p>
      <ol>${(c.plan.steps || []).map((step,index)=>`<li>${index < (c.plan.stepIndex || 0) ? "✓ " : index === (c.plan.stepIndex || 0) ? "➜ " : "○ "}${esc(step)}</li>`).join("")}</ol></div>` : ""}
      ${skillNames.length ? `<p><strong>Learned skills:</strong> ${esc(skillNames.join(" · "))}</p>` : "<p>Still experimenting and developing skills.</p>"}</div>
    <div><h3>Family & friends</h3><p>Parents: ${esc(parents)}
      ${partner ? `<br>Partner: 💛 ${esc(partner)}` : ""}
      ${kids.length ? `<br>Children: ${esc(kids.join(", "))}` : ""}
      ${friends.length ? `<br>Closest: ${esc(friends.join(", "))}` : ""}</p></div>
    <div><h3>Words ${esc(c.name)} knows</h3><div class="chips">${words}</div></div>
    ${memories.length ? `<div><h3>Memories</h3><ul>${memories.map((m) => `<li>${esc(m)}</li>`).join("")}</ul></div>` : ""}
    ${journal.length ? `<div><h3>Journal</h3><ul>${journal.map((j) => `<li>${esc(j)}</li>`).join("")}</ul></div>` : ""}`;
}

function refreshLog() {
  const history = getCivilisationHistory(world);
  const lang = Object.entries(world.language || {});
  $("language").innerHTML = lang.length
    ? `<strong>Their language so far:</strong> ` + lang
      .map(([m, e]) => `“${esc(e.word)}” = ${esc(m)}`).join(" · ")
    : "No shared words yet — they are still inventing language.";
  const science = world.science || {library:{},discoveries:[],researchCount:0,sharedLessons:0};
  const techLessons = LESSONS.filter(l => ["computer science","programming","web engineering","software engineering","computer systems","computer hardware","networks","cybersecurity","robotics","engineering","artificial intelligence","machine learning","AI safety","AI organisations","AI research","computing infrastructure","technology ethics","technology futures"].includes(l.topic));
  $("language").innerHTML += `<p><strong>Computing & AI academy:</strong> ${techLessons.length} lessons · ${Object.values(science.library || {}).filter(item => techLessons.some(l => l.id === item.id)).length} studied by the colony</p>`;
  const spaceTopics = new Set(["astronomy","cosmology","astrophysics","planetary science","small bodies","astrobiology","physics","heliophysics"]);
  const spaceLessons = LESSONS.filter(l => spaceTopics.has(l.topic));
  $("language").innerHTML += `<p><strong>Space, planets & physics academy:</strong> ${spaceLessons.length} lessons · ${Object.values(science.library || {}).filter(item => spaceLessons.some(l => l.id === item.id)).length} studied by the colony</p>`;
  const newAcademies = new Map([["medicine", "Medicine & human health"],["history","History & ancient civilisations"],["geography","Geography"],["climate science","Climate science"],["economics","Economics & trade"],["ethics","Ethics"],["philosophy","Philosophy"],["political systems","Political systems"],["chemistry","Chemistry"],["engineering","Engineering"]]);
  const interdisciplinary = science.interdisciplinary || [];
  $("language").innerHTML += `<h3>🌐 Interconnected knowledge academy</h3><p>${[...newAcademies].map(([topic,label])=>{const total=LESSONS.filter(l=>l.topic===topic).length;const studied=Object.values(science.library||{}).filter(x=>x.topic===topic).length;return esc(label)+": "+studied+"/"+total+" lessons studied";}).join(" · ")}</p>`;
  $("language").innerHTML += `<p><strong>${interdisciplinary.length} cross-subject connections discovered</strong></p>` + interdisciplinary.slice(-8).reverse().map(x=>`<div class="workshop-project"><strong>🔗 ${esc(x.id)}</strong><br>${x.topics.map(esc).join(" + ")}<br>${esc(x.question)}<small> Discovered by ${esc(x.discoveredBy)}</small></div>`).join("") || "<p>They have not connected these subjects yet. Connections emerge as individuals study related topics.</p>";
  const workshop = world.workshop || {projects:[],programsRun:0,bugsFound:0,bugsFixed:0,testsPassed:0};
  const recentPrograms = (workshop.projects || []).slice(-4).reverse();
  $("language").innerHTML += `<h3>💻 Coding workshop</h3><p><strong>${workshop.projects.length} programs</strong> · ${workshop.programsRun} test runs · ${workshop.bugsFound} bugs found · ${workshop.bugsFixed} fixes · ${workshop.testsPassed} passing tests</p>`;
  $("language").innerHTML += recentPrograms.map(p => `<div class="workshop-project"><strong>${esc(p.creator)}: ${esc(p.title)}</strong><br>${esc(p.goal)}<br><pre>${esc(p.code)}</pre><small>${esc(p.status)} · ${p.versions.length} versions · ${p.tests.filter(t=>t.passed).length}/${p.tests.length} tests passed</small></div>`).join("") || "<p>The first little programs are waiting to be written.</p>";
  const inventions = world.inventions || {library:[],projects:[],started:0,completed:0,prototypes:0,tests:0,failedTests:0,technologyLevel:0};
  const recentInventions = (inventions.library || []).slice(-5).reverse();
  $("language").innerHTML += `<h3>🛠 Invention & innovation</h3><p><strong>${inventions.completed} inventions</strong> · ${inventions.started} design projects · ${inventions.prototypes} prototypes · ${inventions.tests} test rounds · ${inventions.failedTests} failed first tests · technology era ${inventions.technologyLevel}</p>`;
  $("language").innerHTML += recentInventions.map(x => `<div class="workshop-project"><strong>${esc(x.name)}</strong><br>${esc(x.field)} · Era ${x.era}<br>${esc(x.benefit)}<br><small>Invented by ${esc(x.inventedBy)} · team of ${x.team.length} · ${x.parts.map(esc).join(", ")}</small></div>`).join("") || "<p>The first invention is waiting for enough research to unlock its design.</p>";
  $("language").innerHTML += `<p>Inventors use the colony's accumulated research to unlock designs, assemble teams, test prototypes and revise failures. Their discoveries are saved with the colony.</p>`;
  const politics = getPoliticalSummary(world);
  const factions = (politics.factions || []).slice(0,6);
  const crises = (politics.crises || []).filter(x => x.status !== "resolved").slice(0,4);
  $("language").innerHTML += "<h3>🏛️ Philosophies, factions & political crises</h3><p><strong>" + factions.length + " active factions</strong> · ideological tension " + Math.round((politics.tension || 0)*100) + "%<br>" + esc(politics.lastDebate || "The colony is still forming its political ideas.") + "</p>";
  $("language").innerHTML += factions.map(f => "<div class=workshop-project><strong>" + esc(f.name) + "</strong><br>" + esc(f.principle) + "<br><small>" + f.members + " members · " + Math.round(f.support*100) + "% support · leader: " + esc(f.leader || "emerging") + "</small></div>").join("") || "<p>No political factions have formed yet. Individual philosophies are still taking shape.</p>";
  $("language").innerHTML += crises.map(c => "<div class=workshop-project><strong>⚠️ " + esc(c.title) + "</strong><br>" + esc(c.detail) + "<br><small>" + esc(c.status) + " · severity " + Math.round(c.severity*100) + "% · colony capability " + Math.round(c.capability*100) + "% vs complexity " + Math.round(c.complexity*100) + "% · " + Math.round(c.progress) + "% resolved</small></div>").join("") || "<p>No civilisation-scale crisis is active. For now, their clever plans are behaving.</p>";
  $("language").innerHTML += "<p>Philosophies spread through social life and become factions. Rival factions can deadlock, while ambitious technology can create crises whose complexity exceeds the colony capacity to respond.</p>";
   const technology = world.technology || {structures:[],effects:{},installed:[],installations:0,automationTicks:0};
   $("language").innerHTML += "<h3>⚙️ Working technology</h3><p><strong>" + (technology.installations || 0) + " installations</strong> · " + (technology.installed || []).length + " technologies active · " + Number(technology.automationTicks || 0).toFixed(1) + " automation cycles</p>";
   const techNames = {"stone-tools":"Stone tools","seed-farm":"Seed farms","water-wheel":"Water wheel","kiln":"Clay kiln","windmill":"Windmill","printing-press":"Printing press","battery":"Stored electricity","radio":"Radio network","robot-arm":"Cleaning robot","cleaner-bot":"Cleaning robot","solar-grid":"Solar energy grid","research-computer":"Research computer","orbital-probe":"Orbital probe","orbital probe":"Orbital probe","advanced-battery":"Advanced energy-storage cell"};
   const uniqueTech = [...new Map((technology.installed || []).map(id => [({"cleaner-bot":"robot-arm","orbital probe":"orbital-probe"}[String(id).toLowerCase()] || String(id).toLowerCase()), id])).entries()];
   $("language").innerHTML += uniqueTech.map(([canonical,id]) => "<div class=\"workshop-project\"><strong>⚡ " + esc(techNames[id] || techNames[canonical] || id) + "</strong><br>Active in the world</div>").join("") || "<p>No working inventions installed yet. Their first successful invention will change the clearing.</p>";
   $("language").innerHTML += "<p><strong>World effects:</strong> " + Math.round((technology.effects?.gatheringBonus || 0)*100) + "% improved gathering · " + Math.round((technology.effects?.energyEfficiency || 0)*100) + "% reduced energy use · " + Math.round((technology.effects?.cleanupSpeed || 0)*100) + "% faster cleanup</p>";
   $("language").innerHTML += "<h3>🤖 Robotic workforce</h3><p><strong>" + (technology.robots || []).length + " specialist robots</strong> · " + (technology.robots || []).reduce((n,r)=>n+(r.cycles||0),0) + " completed work cycles</p>";
   $("language").innerHTML += (technology.robots || []).map(r => "<div class=\"workshop-project\"><strong>🤖 " + esc(r.name) + "</strong><br>" + esc(r.role) + " · " + esc(r.task || "waiting") + " · " + (r.cycles || 0) + " jobs completed</div>").join("") || "<p>Robotic workers unlock as the colony invents robotics technology.</p>";
   $("language").innerHTML += "<p><strong>Robot resources:</strong> " + (technology.resources?.foodCollected || 0) + " food collected · " + (technology.resources?.cleanups || 0) + " cleanups · " + (technology.resources?.research || 0) + " research cycles · " + (technology.resources?.materials || 0) + " materials</p>";
  $("language").innerHTML += `<p><strong>Independent discovery:</strong> ${science.discoveryCount || 0} · open questions: ${(science.openQuestions || []).length} · investigations: ${(science.experiments || []).length}</p><p><strong>Knowledge shared:</strong> ${science.teachingCount || 0} teaching exchanges · connected concepts: ${Object.keys(science.knowledgeGraph || {}).length}</p>`;
  const theoremLab=world.theorems||{attempts:0,proved:0,rejected:0,library:[]};
  const theoremDomains=["algebra","geometry","calculus","number theory"];
  $("language").innerHTML += `<h3>📐 Independent theorem laboratory</h3><p><strong>${theoremLab.proved||0} verified theorem instances</strong> · ${theoremLab.attempts||0} conjectures checked · ${theoremLab.rejected||0} rejected</p><p><strong>Research areas:</strong> ${theoremDomains.map(d=>d+": "+(theoremLab.library||[]).filter(t=>t.domain===d).length).join(" · ")}</p><p><strong>Lemma links:</strong> ${(theoremLab.library||[]).reduce((n,t)=>n+(t.lemmaKeys||[]).length,0)} recorded references to earlier verified results.</p>`;
  $("language").innerHTML += (theoremLab.library||[]).slice(-5).reverse().map(t=>`<div class="workshop-project"><strong>${esc(t.title)}</strong><br>${esc(t.statement)}<br><small>${esc(t.domain||"algebra")} · Formally checked by ${esc(t.provedBy)} · ${esc(t.method)} · ${(t.lemmaKeys||[]).length} earlier lemma references</small></div>`).join("") || "<p>The mathematics researchers are preparing their first conjectures.</p>";
  $("language").innerHTML += `<p><strong>Colony science library:</strong> ${Object.keys(science.library || {}).length} topics · ${science.researchCount || 0} study sessions · ${science.sharedLessons || 0} lessons shared</p><p><strong>Religious literacy:</strong> ${Object.values(science.library || {}).filter(item=>item.topic === "religion and worldviews").length} topics explored across history, sacred texts, traditions, practices and source evaluation</p><p><strong>Collaborative research:</strong> ${(science.projects || []).length} projects · ${(science.projects || []).filter(p=>p.status === "finding recorded").length} findings recorded</p><p><strong>Recent discoveries:</strong> ${(science.discoveries || []).slice(-5).reverse().map(d=>esc(d.title)+" ("+esc(d.topic)+")").join(" · ") || "The first discoveries are waiting."}</p>`;
  const historyEvents = history.events.slice(-18).reverse();
  $("history").innerHTML = `<section class="history-card">
    <h3>📜 The living civilisation chronicle</h3>
    <p class="history-era"><strong>Year ${history.year.toLocaleString()}</strong> · ${esc(history.era)} · ${history.events.length} recorded events</p>
    <p>${history.institutions.length ? "Institutions: " + history.institutions.map(x=>esc(x.name)).join(" · ") : "The civilisation's institutions are still emerging."}</p>
    <p class="history-note">One real hour away advances approximately one historical year. The chronicle records developments from the saved simulation; it does not run the app while it is closed.</p>
    ${historyEvents.map(e=>`<article class="history-event"><small>YEAR ${e.year.toLocaleString()} · ${esc(e.category)}</small><strong>${esc(e.title)}</strong><span>${esc(e.detail)}</span></article>`).join("") || "<p>The first chapter is waiting to be written.</p>"}
  </section>`;
  $("log-list").innerHTML = (world.log || [])
    .map((e) => `<li>${esc(e.text)}</li>`).join("")
    || "<li>The colony story begins…</li>";
}

function refreshBadge() {
  $("pop-num").textContent = world.creatures.length;
  $("pop-num").title = `${world.deaths || 0} lost · ${(world.settlements || []).length} settlements`;
  $("egg-num").textContent = world.eggs.length
    ? `+${world.eggs.length} egg${world.eggs.length === 1 ? "" : "s"}` : "";
  $("pop-badge").setAttribute("aria-label",
    `Population ${world.creatures.length}, ${world.eggs.length} egg${world.eggs.length === 1 ? "" : "s"}, ${world.deaths || 0} deaths`);
}

function chooseTool(t) {
  tool = t;
  document.querySelectorAll("#tools .tool").forEach((b) => {
    const active = b.dataset.tool === t;
    b.classList.toggle("active", active);
    b.setAttribute("aria-pressed", String(active));
  });
  $("hint").textContent = paused ? "Paused — tap ▶ to resume" : TOOL_HINTS[t];
}

function init() {
  const awayNote = load();
  $("pop-face").innerHTML = portraitSVG(0, false);
  const meaningSel = $("teach-meaning");
  meaningSel.innerHTML = MEANINGS
    .map((m) => `<option value="${m}">${m}</option>`).join("");
  meaningSel.value = "hello";
  resize();
  $("pause").setAttribute("aria-label", "Pause the world");
  window.addEventListener("resize", resize);
  canvas.addEventListener("pointerdown", (e) => handleTap(e.clientX, e.clientY));
  document.querySelectorAll("#tools .tool").forEach((b) =>
    b.addEventListener("click", () => chooseTool(b.dataset.tool)));
  $("pause").addEventListener("click", () => {
    paused = !paused;
    $("pause").textContent = paused ? "▶" : "❚❚";
    $("pause").setAttribute("aria-pressed", String(paused));
    $("pause").setAttribute("aria-label", paused ? "Resume the world" : "Pause the world");
    chooseTool(tool);
  });
  $("panel-close").addEventListener("click", () => {
    selectedId = null; refreshPanel(true);
  });
  $("pet").addEventListener("click", () => {
    const c = selected(); if (!c) return;
    c.social = clamp(c.social + 18, 0, 100);
    playerKindness(world, c, "petted them", particles);
    heart(c); dirty = true; refreshPanel();
  });
  $("feed-one").addEventListener("click", () => {
    const c = selected(); if (!c) return;
    c.hunger = clamp(c.hunger + 45, 0, 100);
    playerKindness(world, c, "fed them berries", particles);
    heart(c); dirty = true; refreshPanel();
  });
  $("talk").addEventListener("click", () => {
    const c = selected(); if (!c) return;
    c.social = clamp(c.social + 12, 0, 100);
    playerKindness(world, c, "talked with them", particles);
    const known = Object.keys(c.words || {});
    if (known.length && Math.random() < 0.7) {
      speak(c, world, known[Math.floor(Math.random() * known.length)], particles);
    } else {
      think(c, "The caretaker is talking to me. I feel special.");
    }
    heart(c, "♪"); dirty = true; refreshPanel();
  });
  $("teach").addEventListener("submit", (e) => {
    e.preventDefault();
    const c = selected(); if (!c) return;
    const word = teachWord(world, c, $("teach-word").value, $("teach-meaning").value);
    if (word) {
      toast(`${c.name} learned “${word}” = ${$("teach-meaning").value}!`);
      $("teach-word").value = "";
      heart(c, "✦"); dirty = true; save(); refreshPanel();
    } else toast("Type a word to teach first.");
  });
  $("log-btn").addEventListener("click", () => {
    const panel = $("log-panel");
    panel.hidden = !panel.hidden;
    if (!panel.hidden) refreshLog();
  });
  $("log-close").addEventListener("click", () => { $("log-panel").hidden = true; });
  $("reset").addEventListener("click", () => {
    if (!confirmReset) {
      confirmReset = true;
      $("reset").textContent = "Sure? New clearing";
      $("reset").classList.add("confirm");
      setTimeout(() => {
        confirmReset = false;
        $("reset").textContent = "New clearing";
        $("reset").classList.remove("confirm");
      }, 3500);
      return;
    }
    world = seedWorld();
    selectedId = null;
    confirmReset = false;
    $("reset").textContent = "New clearing";
    $("reset").classList.remove("confirm");
    dirty = true; save(); refreshPanel(true); refreshBadge();
    toast("A brand-new clearing! 38 Thronglets move in.");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") save();
    else if (document.visibilityState === "visible") caretakerReturned();
  });
  window.addEventListener("pageshow", caretakerReturned);
  window.addEventListener("pagehide", save);
  setInterval(() => { if (dirty) save(); }, 5000);

  refreshBadge();
  startCaretakerLook();
  recordCaretakerVisit(world);
  if (awayNote) toast(awayNote);

  let last = performance.now();
  let uiTimer = 0;
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const caretakerLooking = now < caretakerLookUntil;
    if (!paused && !caretakerLooking && dt > 0) {
      stepWorld(world, dt, particles);
      advanceCivilisationHistory(world, dt);
      dirty = true;
    } else if (paused && !caretakerLooking && dt > 0) {
      // The colony can be paused, but accident-site cleanup still completes.
      tidyAccidentSites(dt);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.y += p.vy * dt;
      p.life -= dt * 0.8;
      if (p.life <= 0) particles.splice(i, 1);
    }
    drawWorld(ctx, view, world, particles, now / 1000, selectedId, caretakerLooking);
    if (!window.__throngletsFirstFrame) { window.__throngletsFirstFrame = true; $("loading").hidden = true; }
    uiTimer += dt;
    if (uiTimer > 0.5) {
      uiTimer = 0;
      refreshBadge();
      if (selectedId !== null) refreshPanel();
      if (!$("log-panel").hidden) refreshLog();
    }
  };
  requestAnimationFrame(frame);
}

init();
