import assert from "node:assert/strict";
import { seedWorld, stepWorld, ensureMind } from "../js/world.js";

function checkWorld(world) {
  assert.ok(world && Array.isArray(world.creatures), "world has a creature list");
  assert.ok(world.creatures.length > 0, "colony remains populated");
  for (const c of world.creatures) {
    assert.ok(Number.isFinite(c.x) && Number.isFinite(c.y), "creature coordinates stay finite");
    assert.ok(c.cognition && c.evolution && c.emotion && c.scholar, "all mind systems are initialised");
    assert.ok(c.brain && c.brain.q, "learning brain remains initialised");
  }
}

for (let run = 0; run < 5; run++) {
  const world = ensureMind(seedWorld());
  for (let i = 0; i < 700; i++) stepWorld(world, 0.1, null);
  checkWorld(world);
  assert.ok(world.simTime >= 69, "simulation clock advances");
  const saved = JSON.parse(JSON.stringify(world));
  const restored = ensureMind(saved);
  for (let i = 0; i < 30; i++) stepWorld(restored, 0.1, null);
  checkWorld(restored);
}

const legacy = seedWorld();
for (const c of legacy.creatures) {
  delete c.evolution;
  delete c.cognition;
  delete c.emotion;
  delete c.scholar;
}
delete legacy.science;
ensureMind(legacy);
checkWorld(legacy);
console.log("Thronglets smoke tests passed: five live simulations, save/load migration, and legacy-save migration.");
