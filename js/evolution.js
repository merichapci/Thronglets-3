// Cognitive Evolution Engine: integrates observation, causal evidence,
// counterfactual action scoring and outcome-based reflection. This is a
// deterministic/heuristic simulation, not a conscious or general AI system.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot((a.x||0)-(b.x||0),(a.y||0)-(b.y||0));

export function ensureEvolution(c){
  c.evolution ||= {};
  const e=c.evolution;
  e.model ||= {cells:{},causes:{},observations:0};
  e.goals ||= [];
  e.predictions ||= [];
  e.reflections ||= [];
  e.simulations ||= 0;
  e.decisionsReviewed ||= 0;
  e.nextThink=e.nextThink||0;
  e.lastForecast ||= "I am still learning how this world works.";
  e.lastReflection ||= "I have not reviewed an outcome yet.";
  return e;
}
function cause(e,key,delta){
  const old=e.model.causes[key]||{evidence:0,confidence:0.12};
  old.evidence++;
  old.confidence=clamp(old.confidence+(delta-old.confidence)*0.12,0.03,0.97);
  e.model.causes[key]=old;
}
function observe(c,w,e){
  const cell=Math.floor(c.x/3)+":"+Math.floor(c.y/3);
  const record=e.model.cells[cell]||(e.model.cells[cell]={visits:0,food:0,crowd:0,lastSeen:0});
  record.visits++;record.food=w.foods.filter(f=>dist(c,f)<4).length;
  record.crowd=w.creatures.filter(o=>o.id!==c.id&&dist(c,o)<4).length;
  record.lastSeen=w.simTime||0;e.model.observations++;
  if(record.food>0)cause(e,"food-found-near-observed-places",0.72);
  if(record.crowd>3)cause(e,"crowding-means-more-neighbours",0.68);
  if(c.hunger<35)cause(e,"low-hunger-means-food-is-urgent",0.9);
  if(c.energy<30)cause(e,"low-energy-means-rest-is-valuable",0.9);
  const friend=w.creatures.find(o=>o.id!==c.id&&dist(c,o)<2.5);
  if(friend&&(c.friends?.[friend.id]||0)>15)cause(e,"time-with-trusted-friends-supports-connection",0.65);
  const beliefs=Object.entries(e.model.causes).sort((a,b)=>b[1].confidence-a[1].confidence);
  e.lastForecast=beliefs.length
    ? "I currently predict that "+beliefs[0][0].replaceAll("-"," ")+" (confidence "+Math.round(beliefs[0][1].confidence*100)+"%)."
    : "I need more observations before making a useful prediction.";
}
export function evolutionCycle(c,w,dt){
  const e=ensureEvolution(c);
  e.nextThink-=dt;
  if(e.nextThink>0)return;
  e.nextThink=7+(100-(c.intelligence||50))*0.055;
  observe(c,w,e);
  const priorities=[
    {kind:"forage",text:"find food and protect my energy",value:(65-c.hunger)/65},
    {kind:"house",text:"rest somewhere safe",value:(55-c.energy)/55},
    {kind:"social",text:"strengthen a friendship",value:(48-c.social)/48},
    {kind:"explore",text:"investigate a place I do not know",value:(c.curiosity||50)/115}
  ].filter(g=>g.value>0.22).sort((a,b)=>b.value-a.value);
  const chosen=priorities[0];
  if(chosen){
    const old=e.goals.find(g=>g.kind===chosen.kind);
    if(old){old.priority=clamp(old.priority*0.72+chosen.value*0.28,0,1);old.updatedAt=w.simTime||0;}
    else e.goals.push({kind:chosen.kind,text:chosen.text,priority:chosen.value,createdAt:w.simTime||0,updatedAt:w.simTime||0});
  }
  e.goals.sort((a,b)=>b.priority-a.priority);
  if(e.goals.length>5)e.goals.length=5;
  const recent=e.reflections.slice(-4);
  const pattern=recent.length>=3?"I am comparing recent choices to see which patterns help me.":"I am collecting experiences before drawing a conclusion.";
  e.lastReflection=pattern;
}
export function evolutionActionBias(c,kind){
  const e=ensureEvolution(c);
  const goal=e.goals.find(g=>g.kind===kind);
  if(!goal)return 0;
  // Counterfactual score: estimate whether this action addresses the strongest
  // current need, then temper it by how much evidence the creature has.
  const evidence=Math.min(1,(e.model.observations||0)/12);
  const forecast=goal.priority*(4+evidence*4);
  e.simulations=(e.simulations||0)+1;
  e.predictions.push({kind,score:forecast,time:0});
  if(e.predictions.length>12)e.predictions.shift();
  return forecast;
}
export function evolutionOutcome(c,w,kind,reward){
  const e=ensureEvolution(c);
  const causeKey=kind+"-action-outcome";
  cause(e,causeKey,reward>0.25?0.78:reward<0?0.22:0.5);
  const review=reward>0.25
    ? "That worked. I should remember when "+kind+" is useful."
    : reward<0
      ? "That did not work as hoped. I should reconsider when I choose "+kind+"."
      : "The result was mixed. I need more evidence about "+kind+".";
  e.lastReflection=review;e.decisionsReviewed++;
  e.reflections.push({time:w?.simTime||0,kind,reward,review});
  if(e.reflections.length>24)e.reflections.shift();
  const goal=e.goals.find(g=>g.kind===kind);
  if(goal)goal.priority=clamp(goal.priority+(reward>0.25?-0.12:0.035),0.05,1);
  e.lastForecast=review;
}
