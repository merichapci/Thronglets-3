import assert from "node:assert/strict";
import { seedWorld, stepWorld, ensureMind } from "../js/world.js";
import { cognitiveCompareOptions, cognitiveOutcome, cognitiveUnderstandLanguage, cognitiveActionBias, ensureCognition } from "../js/cognition.js";
import { studyCycle, LESSONS, discoveryCycle, ensureDiscoverySystems, teachPeer, ensureTheoremWorld, theoremCycle, provePolynomial, derivativeExpr } from "../js/science.js";
import { runToyProgram, workshopCycle, ensureWorkshopWorld } from "../js/workshop.js";
import { INVENTIONS, ensureInventionWorld, ensureInventor, inventionCycle } from "../js/inventions.js";
import { ensureTechnologyWorld, technologyCycle } from "../js/technology.js";
import { ensurePoliticsWorld, politicalCycle, politicalActionBias } from "../js/politics.js";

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


const theoremProof=provePolynomial({type:"mul",left:{type:"var",name:"x"},right:{type:"add",left:{type:"var",name:"y"},right:{type:"var",name:"z"}}},{type:"add",left:{type:"mul",left:{type:"var",name:"x"},right:{type:"var",name:"y"}},right:{type:"mul",left:{type:"var",name:"x"},right:{type:"var",name:"z"}}});
assert.equal(theoremProof.proved,true,"formal checker verifies distributivity");
const falseProof=provePolynomial({type:"pow",base:{type:"add",left:{type:"var",name:"x"},right:{type:"var",name:"y"}},power:2},{type:"add",left:{type:"pow",base:{type:"var",name:"x"},power:2},right:{type:"pow",base:{type:"var",name:"y"},power:2}});
assert.equal(falseProof.proved,false,"formal checker rejects an invalid identity");
const theoremWorld=ensureMind(seedWorld());
const theoremResearcher=theoremWorld.creatures[0];
ensureTheoremWorld(theoremWorld).nextAttemptAt=0;
theoremWorld.simTime=1000;
theoremResearcher.scholar.knowledge["math-count"]={topic:"mathematics",mastery:3};
theoremResearcher.scholar.theoremNextAt=0;
const discoveredTheorem=theoremCycle(theoremWorld,theoremResearcher,0);
assert.ok(discoveredTheorem&&discoveredTheorem.certificate.checkedMonomials>0,"independent theorem search produces a checked proof certificate");

const calculusExpr={type:"add",left:{type:"add",left:{type:"mul",left:{type:"var",name:"a"},right:{type:"pow",base:{type:"var",name:"x"},power:3}},right:{type:"mul",left:{type:"var",name:"b"},right:{type:"pow",base:{type:"var",name:"x"},power:2}}},right:{type:"add",left:{type:"mul",left:{type:"var",name:"c"},right:{type:"var",name:"x"}},right:{type:"var",name:"d"}}};
const calculusDerivative={type:"add",left:{type:"add",left:{type:"mul",left:{type:"num",value:3},right:{type:"mul",left:{type:"var",name:"a"},right:{type:"pow",base:{type:"var",name:"x"},power:2}}},right:{type:"mul",left:{type:"num",value:2},right:{type:"mul",left:{type:"var",name:"b"},right:{type:"var",name:"x"}}}},right:{type:"var",name:"c"}};
assert.equal(provePolynomial(derivativeExpr(calculusExpr),calculusDerivative).proved,true,"symbolic differentiation proves the cubic power rule");
assert.equal(provePolynomial(derivativeExpr({type:"pow",base:{type:"var",name:"x"},power:4}),{type:"mul",left:{type:"num",value:4},right:{type:"pow",base:{type:"var",name:"x"},power:3}}).proved,true,"symbolic differentiation proves the quartic power rule");
const geometryProof=provePolynomial({type:"pow",base:{type:"add",left:{type:"var",name:"u"},right:{type:"mul",left:{type:"num",value:-1},right:{type:"var",name:"v"}}},power:2},{type:"pow",base:{type:"add",left:{type:"var",name:"v"},right:{type:"mul",left:{type:"num",value:-1},right:{type:"var",name:"u"}}},power:2});
assert.equal(geometryProof.proved,true,"coordinate distance identity is verified algebraically");
const oddProof=provePolynomial({type:"add",left:{type:"pow",base:{type:"add",left:{type:"var",name:"n"},right:{type:"num",value:1}},power:2},right:{type:"mul",left:{type:"num",value:-1},right:{type:"pow",base:{type:"var",name:"n"},power:2}}},{type:"add",left:{type:"mul",left:{type:"num",value:2},right:{type:"var",name:"n"}},right:{type:"num",value:1}});
assert.equal(oddProof.proved,true,"number theory consecutive-square identity is verified");

const theoremSave=JSON.parse(JSON.stringify(theoremWorld));
assert.ok(ensureTheoremWorld(theoremSave).library.length===1,"verified theorems persist in the colony save");
assert.ok(["algebra","geometry","calculus","number theory"].includes(discoveredTheorem.domain),"researcher selects a named theorem domain");
assert.ok(Array.isArray(discoveredTheorem.lemmaKeys),"proof records its available lemma ancestry");
const researchWorld = ensureMind(seedWorld());
const researcher = researchWorld.creatures[0];
const colleague = researchWorld.creatures[1];
ensureCognition(researcher);
researcher.words.hello = { word: "mira", confidence: 0.9 };
colleague.words.food = { word: "noka", confidence: 0.9 };
cognitiveUnderstandLanguage(researcher, colleague, researchWorld);
assert.ok(researcher.cognition.languageModel.understood > 0, "language comprehension records understood meanings");
cognitiveCompareOptions(researcher, researchWorld, [
  { kind: "forage", score: 50 }, { kind: "social", score: 42 }
], { kind: "forage" });
assert.equal(researcher.cognition.lastComparison.chosen, "forage", "counterfactual comparison records the selected option");
assert.ok(researcher.cognition.lastComparison.capacity>=2&&researcher.cognition.lastComparison.capacity<=5,"working memory limits the number of options compared");
assert.ok(researcher.cognition.lastComparison.confidence>0&&researcher.cognition.lastComparison.confidence<1,"decision confidence remains calibrated rather than absolute");
assert.ok(researcher.cognition.lastComparison.alternatives.every(a=>a.confidence>0&&a.confidence<=0.9),"each option carries uncertainty based on experience");
for (let i = 0; i < 4; i++) cognitiveOutcome(researcher, researchWorld, "forage", 0.8);
assert.ok(researcher.cognition.causalModel["forage|hungry"] || Object.keys(researcher.cognition.causalModel).length, "outcomes build evidence records");
researcher.scholar.nextStudyAt = 0;
studyCycle(researchWorld, researcher, 1);
assert.ok(Array.isArray(researchWorld.science.projects), "shared research projects are initialised");
assert.ok(researchWorld.science.projects.length > 0, "individual study contributes to a colony research project");
assert.ok(researcher.cognition.autobiography && researcher.cognition.projects, "autobiography and self-directed projects are initialised");
assert.ok(Array.isArray(researcher.cognition.ambitions)&&Array.isArray(researcher.cognition.theories)&&Array.isArray(researcher.cognition.selfQuestions),"ambitious cognition systems initialise for every creature");
researcher.cognition.ambitions=[{id:"change-the-world",text:"invent something that changes everyone's lives",kind:"learn",drive:0.95,status:"active",progress:0}];
const ambitionBias=cognitiveActionBias(researcher,"learn");
assert.ok(ambitionBias>=15,"a grand ambition strongly influences autonomous decisions");
researcher.cognition.intellectualHubris=0;
const cautiousExploreBias=cognitiveActionBias(researcher,"explore");
researcher.cognition.intellectualHubris=0.8;
assert.ok(cognitiveActionBias(researcher,"explore")>cautiousExploreBias,"overconfidence can make a brilliant creature favour risky exploration");
const religionLessons = LESSONS.filter(l => l.topic === "religion and worldviews");
assert.ok(religionLessons.length >= 30, "expanded religious literacy curriculum is available");
for (const id of ["religion-quran","religion-hadith","religion-bible-library","religion-hindu-texts","religion-buddhist-history","religion-sikh-history","religion-indigenous-sources","religion-evidence"]) assert.ok(religionLessons.some(l=>l.id===id), "religious curriculum includes "+id);
assert.ok(religionLessons.every(l=>l.question && l.test), "religion lessons include inquiry questions and activities");
const techTopics = new Set(["computer science","programming","web engineering","software engineering","computer systems","computer hardware","networks","cybersecurity","robotics","engineering","artificial intelligence","machine learning","AI safety","AI organisations","AI research","computing infrastructure","technology ethics","technology futures"]);
const techLessons = LESSONS.filter(l=>techTopics.has(l.topic));
assert.ok(techLessons.length >= 45, "broad computing, engineering and AI curriculum is available");
for (const id of ["coding-javascript","coding-git","coding-cpu","coding-networks","coding-security","coding-robotics","coding-ml","coding-neural","coding-transformers","coding-llms","coding-openai","coding-safety","coding-datacentres"]) assert.ok(techLessons.some(l=>l.id===id), "technology curriculum includes "+id);
assert.ok(techLessons.every(l=>l.question && l.test && l.fact), "technology lessons include explanations, questions and investigations");


const spaceTopics = new Set(["astronomy","cosmology","astrophysics","planetary science","small bodies","astrobiology","physics","heliophysics"]);
const spaceLessons = LESSONS.filter(l=>spaceTopics.has(l.topic));
assert.ok(spaceLessons.length >= 45, "broad space, planetary science and physics curriculum is available");
for (const id of ["space-big-bang","space-solar-nebula","space-accretion","space-earth-formation","space-moon-origin","space-jupiter","space-exoplanets","space-black-holes","physics-newton","physics-relativity","physics-quantum","physics-orbits","space-formation-evidence"]) assert.ok(spaceLessons.some(l=>l.id===id), "space curriculum includes "+id);
assert.ok(spaceLessons.every(l=>l.question && l.test && l.fact), "space lessons include explanations, questions and investigations");
const advancedMath=LESSONS.filter(l=>l.topic==="mathematics");
for(const id of ["math-pi","math-pi-circumference","math-pi-area","math-pi-radians","math-algebra-linear","math-algebra-expand","math-algebra-quadratic","math-algebra-simultaneous","math-algebra-functions"])assert.ok(advancedMath.some(l=>l.id===id),"advanced maths includes "+id);
assert.ok(advancedMath.every(l=>l.question&&l.test&&l.fact),"mathematics lessons include explanations, questions and investigations");
const newLearningTopics=new Set(["medicine","history","ancient civilisations","geography","climate science","economics","ethics","philosophy","political systems","chemistry","engineering"]);
for(const topic of newLearningTopics)assert.ok(LESSONS.some(l=>l.topic===topic),"new interdisciplinary curriculum includes "+topic);
assert.ok(LESSONS.filter(l=>newLearningTopics.has(l.topic)).every(l=>l.fact&&l.question&&l.test),"new lessons include facts, inquiry questions and activities");
const linkWorld=ensureMind(seedWorld()),linkResearcher=linkWorld.creatures[0];
const linkScholar=ensureDiscoverySystems(linkResearcher);
for(const [id,topic] of [["med","medicine"],["bio","biology"],["chem","chemistry"],["eng","engineering"],["phys","physics"]])linkScholar.knowledge[id]={topic,mastery:2,evidence:2,title:topic};
const medicineLink=discoveryCycle(linkWorld,linkResearcher);
assert.ok(medicineLink&&medicineLink.name==="Biology and medicine","biology and medicine knowledge creates a cross-disciplinary question");
const energyLink=discoveryCycle(linkWorld,linkResearcher);
assert.ok(energyLink&&energyLink.name==="Chemistry and engineering energy storage","chemistry, engineering and physics connect around energy storage");
assert.ok(linkWorld.science.interdisciplinary.some(x=>x.id==="Chemistry and engineering energy storage"),"cross-subject discoveries persist in the colony knowledge graph");



const discoverer=researchWorld.creatures[0], learner=researchWorld.creatures[1];
const ds=ensureDiscoverySystems(discoverer);
ds.knowledge.cell={topic:"biology",mastery:3,evidence:3,title:"Cells"};
ds.knowledge.organs={topic:"human biology",mastery:2,evidence:2,title:"Organs"};
ds.knowledge.dna={topic:"biology",mastery:2,evidence:2,title:"DNA"};
discoveryCycle(researchWorld,discoverer);
assert.ok(ds.discoveryQuestions.length>0,"cross-topic learning generates new research questions");
assert.ok(ds.experiments.length>0,"curiosity starts an observation experiment");
assert.ok(teachPeer(researchWorld,discoverer,learner),"a knowledgeable Thronglet can teach another");
assert.ok(ensureDiscoverySystems(learner).knowledge.cell,"peer teaching transfers learned knowledge");
assert.ok(researchWorld.science.knowledgeGraph,"colony knowledge graph is initialised");


// Older saves can contain partially-created mind objects from earlier releases.
const partial = seedWorld();
for (const c of partial.creatures) {
  c.cognition = { identity: {}, autobiography: {}, languageModel: {}, worldModel: {} };
  c.scholar = { knowledge: {}, interests: [], questions: [], hypotheses: [], experiments: [], discoveries: [] };
}
partial.science = { library: {}, discoveries: [], projects: [{ id: "old-project", status: "active" }] };
ensureMind(partial);
const migrated = partial.creatures[0];
assert.ok(Array.isArray(migrated.scholar.collaborations), "legacy scholar gets collaboration history");
assert.ok(Array.isArray(partial.science.projects[0].contributors), "legacy research project gets contributor list");
assert.ok(Array.isArray(partial.science.projects[0].findings), "legacy research project gets findings list");
assert.ok(Array.isArray(migrated.cognition.autobiography.chapters), "partial autobiography is migrated");
assert.ok(migrated.cognition.worldModel.cells && migrated.cognition.worldModel.knownPeople, "partial world model is migrated");
delete partial.foods; delete partial.eggs; delete partial.placed; delete partial.nextId; delete partial.simTime;
delete migrated.feelings; delete migrated.memory; delete migrated.words; delete migrated.friends;
ensureMind(partial);
assert.ok(Array.isArray(partial.foods) && Array.isArray(partial.eggs) && Array.isArray(partial.placed), "missing world collections are restored");
assert.ok(Number.isFinite(migrated.feelings.joy) && Array.isArray(migrated.memory.food), "missing creature state is restored");
cognitiveOutcome(migrated, partial, "forage", 0.7);
studyCycle(partial, migrated, 1);


// Safe toy-language interpreter and autonomous debugging loop.
const safeRun=runToyProgram("SET total 0\nREPEAT 4\nADD total 2\nEND\nPRINT total");
assert.equal(safeRun.ok,true,"safe toy-language program executes");
assert.deepEqual(safeRun.output,["8"],"loop and arithmetic produce expected output");
assert.equal(runToyProgram("PRINT window").ok,false,"unknown instructions cannot access browser globals");
assert.equal(runToyProgram("SET x 1\nREPEAT 999\nADD x 1\nEND").ok,false,"loop bounds are enforced");
assert.equal(runToyProgram("SET x 1\nREPEAT 2\nADD x 1").ok,false,"unclosed blocks are rejected");
const codingWorld=ensureMind(seedWorld());
const coder=codingWorld.creatures[0];
const firstProgram=workshopCycle(codingWorld,coder,1);
assert.ok(firstProgram&&firstProgram.versions.length===2,"a Thronglet tests a draft and creates an improved revision");
assert.equal(firstProgram.status,"improved and passing","the workshop fixes a bug and passes its test");
assert.ok(firstProgram.tests.some(t=>!t.passed)&&firstProgram.tests.some(t=>t.passed),"debugging history keeps failing and passing tests");
assert.ok(coder.workshop.bugsFixed>0&&codingWorld.workshop.bugsFound>0,"individual and colony progress is recorded");
const codingSave=JSON.parse(JSON.stringify(codingWorld));ensureMind(codingSave);
assert.ok(ensureWorkshopWorld(codingSave).projects.length>0,"coding projects survive save migration");

// Collaborative invention pipeline: research unlocks designs, prototypes are
// tested, failures are revised, and the shared technology library persists.
const inventionWorld=ensureMind(seedWorld());
const inventor=inventionWorld.creatures[0];
inventionWorld.simTime=1000;
inventor.scholar.knowledge["engineering-basics"]={topic:"engineering",mastery:3,evidence:3,title:"Engineering"};
inventor.scholar.knowledge["physics-basics"]={topic:"physics",mastery:3,evidence:3,title:"Physics"};
inventor.scholar.knowledge["computing-basics"]={topic:"computer science",mastery:3,evidence:3,title:"Computing"};
for(let i=0;i<12;i++)inventor.scholar.knowledge["research-"+i]={topic:i%2?"engineering":"physics",mastery:2,evidence:2,title:"Research "+i};
ensureInventionWorld(inventionWorld);
ensureInventor(inventor).nextAt=0;
const invention=inventionCycle(inventionWorld,inventor);
assert.ok(invention,"research unlocks an invention project");
assert.equal(invention.status,"invented and tested","the prototype completes its test cycle");
assert.ok(invention.versions.some(v=>v.passed),"the invention has a passing design version");
assert.ok(inventionWorld.inventions.library.some(x=>x.id===invention.inventionId),"successful inventions enter the shared technology library");
const inventionSave=JSON.parse(JSON.stringify(inventionWorld));ensureMind(inventionSave);
assert.ok(ensureInventionWorld(inventionSave).library.length>0,"inventions survive save migration");
assert.ok(INVENTIONS.length>=12,"the technology roadmap includes multiple eras");
const techWorld=ensureMind(seedWorld());
const techState=ensureTechnologyWorld(techWorld);
techWorld.inventions.library.push({id:"seed-farm",name:"Seed farming",field:"agriculture",era:1,benefit:"steadier food production"});
techWorld.inventions.library.push({id:"windmill",name:"Windmill",field:"energy",era:2,benefit:"renewable mechanical energy"});
technologyCycle(techWorld,1);
assert.ok(techState.installed.includes("seed-farm")&&techState.installed.includes("windmill"),"completed inventions install working technology");
assert.ok(techState.structures.some(x=>x.kind==="farm")&&techState.structures.some(x=>x.kind==="windmill"),"working inventions create visible world structures");
assert.ok(techState.effects.energyEfficiency>0,"windmill technology improves colony energy efficiency");
const beforeFarm=techWorld.foods.length;
techState.farmTimer=0;
technologyCycle(techWorld,20);
assert.ok(techWorld.foods.length>beforeFarm,"seed farms generate food in the simulated world");
techWorld.inventions.library.push({id:"robot-arm",name:"Programmable robot arm",field:"robotics",era:4,benefit:"automated precision work"});
technologyCycle(techWorld,1);
assert.ok(techState.effects.cleanupSpeed>0,"robot technology improves world cleanup");
const techSave=JSON.parse(JSON.stringify(techWorld));ensureMind(techSave);
assert.ok(ensureTechnologyWorld(techSave).installed.includes("seed-farm"),"installed technology survives save migration");

// Technology effects must affect the simulation exactly once.
const cleanupWorld=ensureMind(seedWorld());
cleanupWorld.creatures=[];cleanupWorld.eggs=[];
cleanupWorld.splats=[{id:999,x:5,y:5,age:0,name:"Test"}];
cleanupWorld.technology.effects.cleanupSpeed=1;
stepWorld(cleanupWorld,1,null);
assert.equal(cleanupWorld.splats[0].age,2,"cleanup technology adds one bonus increment, not two");

const gatheringWorld=ensureMind(seedWorld());
const gatherer=gatheringWorld.creatures[0];
gatheringWorld.creatures=[gatherer];gatheringWorld.eggs=[];
gatherer.x=10;gatherer.y=10;gatherer.tx=10;gatherer.ty=10;
gatherer.state="eat";gatherer.hunger=0;gatherer.energy=100;gatherer.social=100;
gatheringWorld.foods=[{id:999,x:10,y:10}];
gatheringWorld.technology.effects.gatheringBonus=0.5;
stepWorld(gatheringWorld,0.01,null);
assert.ok(gatherer.hunger>60,"gathering technology improves food gained from eating");

techWorld.inventions.library.push({id:"field-robot",name:"Autonomous field worker",field:"robotics",era:5,benefit:"specialised gathering"});
technologyCycle(techWorld,1);
assert.ok(techState.robots.some(r=>r.role==="gatherer"),"robotics invention assembles a specialist field worker");
const robot=techState.robots.find(r=>r.role==="gatherer");
const robotX=robot.x;
technologyCycle(techWorld,2);
assert.ok(Number.isFinite(robot.x)&&Number.isFinite(robot.y),"robot workers maintain valid world coordinates");
assert.ok(robot.x!==robotX||robot.task==="collecting"||robot.task==="patrolling","robot workers receive autonomous simulated tasks");
techWorld.inventions.library.push({id:"research-drone",name:"Research assistant drone",field:"robotics",era:6,benefit:"automated research"});
technologyCycle(techWorld,1);
assert.ok(techState.robots.some(r=>r.role==="researcher"),"advanced robotics unlocks specialist research workers");
const robotSave=JSON.parse(JSON.stringify(techWorld));
assert.ok(ensureTechnologyWorld(robotSave).robots.length>=2,"robot workforce persists across saves");



console.log("Thronglets smoke tests passed: live simulations, save/load migration, legacy migration, language, comparisons, causal learning and collaborative research.");


// Living civilisation history: evidence-linked milestones, persistence and offline time.
import { ensureCivilisationHistory, advanceCivilisationHistory, getCivilisationHistory } from "../js/history.js";
const historyWorld=ensureMind(seedWorld());
ensureCivilisationHistory(historyWorld);
const historyState=getCivilisationHistory(historyWorld);
assert.equal(historyState.year,0,"new chronicle begins at year zero");
historyWorld.language={hello:{word:"mira",speakers:3}};
historyWorld.inventions={library:[{id:"seed-farm",name:"Seed farming",benefit:"steadier food"}]};
historyWorld.science={library:{biology:{topic:"biology"}},discoveries:[{id:"cell-discovery",title:"Cell structure",topic:"biology"}],sharedLessons:12};
historyWorld.technology={installed:["seed-farm"]};
advanceCivilisationHistory(historyWorld,3600*30);
assert.equal(historyState.year,30,"elapsed hours advance historical years");
assert.ok(historyState.events.some(e=>e.category==="invention"&&e.title==="Seed farming"),"real inventions enter the chronicle");
assert.ok(historyState.events.some(e=>e.category==="science"&&e.title==="Cell structure"),"scientific discoveries enter the chronicle");
assert.ok(historyState.events.some(e=>e.category==="language"),"shared language enters the chronicle");
assert.ok(historyState.events.some(e=>e.category==="institution"&&e.title==="The Shared Academy established"),"sustained shared learning establishes an academy");
assert.ok(historyState.events.some(e=>e.category==="chronicle"),"periodic historical chapters are compiled");
const historySave=JSON.parse(JSON.stringify(historyWorld));
const restoredHistory=ensureCivilisationHistory(historySave);
assert.equal(restoredHistory.year,30,"historical year persists across save/load");
const beforeFraction=restoredHistory.year;
advanceCivilisationHistory(historySave,1800);
assert.equal(restoredHistory.year,beforeFraction,"fractional year time is retained without premature advancement");
advanceCivilisationHistory(historySave,1800);
assert.equal(restoredHistory.year,beforeFraction+1,"fractional historical time completes a year");


const selfAwareWorld=ensureMind(seedWorld());
const selfAware=selfAwareWorld.creatures[0];
selfAware.intelligence=95;selfAware.curiosity=95;selfAware.hunger=10;selfAware.energy=90;
selfAware.cognition.nextCycle=0;
stepWorld(selfAwareWorld,0.1,null);
assert.ok(selfAware.cognition.selfAwareness,"self-awareness model is initialised");
assert.ok(selfAware.cognition.selfAwareness.level>0,"self-awareness develops a measurable level");
assert.ok(selfAware.cognition.selfAwareness.perceivedNeeds.includes("I need food"),"Thronglets recognise their own bodily needs");
assert.ok(selfAware.cognition.identity.selfConcept.includes(selfAware.name),"self-concept identifies the individual");
const selfSave=JSON.parse(JSON.stringify(selfAwareWorld));ensureMind(selfSave);
assert.ok(selfSave.creatures[0].cognition.selfAwareness,"self-awareness persists through save migration");

const politicalWorld=ensureMind(seedWorld());
const politicalState=ensurePoliticsWorld(politicalWorld);
politicalWorld.creatures.forEach((c,i)=>{
  c.politics={philosophyId:i<Math.ceil(politicalWorld.creatures.length/2)?"free-inquiry":"frontier",conviction:0.9};
  c.cognition.intellectualHubris=1;
});
politicalWorld.inventions.library.push({id:"test-a"},{id:"test-b"},{id:"test-c"});
politicalWorld.technology.effects.researchBonus=0.2;
politicalWorld.simTime=100;
politicalState.nextAt=0;
politicalState.nextCrisisAt=0;
politicalCycle(politicalWorld,1);
assert.ok(politicalState.factions.length>=2,"different philosophies organise into competing factions");
assert.ok(politicalState.factions.every(f=>f.members>=2),"factions require more than one committed member");
assert.ok(politicalState.crises.some(c=>c.type==="runaway-progress"&&c.status==="unresolved"),"technology can create a crisis beyond current collective capability");
assert.ok(politicalState.crises[0].severity>0.35,"an unsolved crisis grows more severe");
assert.ok(politicalWorld.technology.effects.researchBonus<0.2,"an unresolved runaway invention crisis damages research efficiency");
const frontierMember=politicalWorld.creatures.find(c=>c.politics.philosophyId==="frontier");
assert.ok(politicalActionBias(frontierMember,"explore")>politicalActionBias(frontierMember,"care"),"philosophical beliefs influence autonomous choices");
const politicsSave=JSON.parse(JSON.stringify(politicalWorld));
assert.ok(ensurePoliticsWorld(politicsSave).factions.length>=2,"political factions persist through save migration");

console.log("Political philosophy, faction formation and unresolved civilisation-crisis tests passed.");
