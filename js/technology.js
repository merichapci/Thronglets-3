// Working technology turns completed inventions into persistent world effects.
const BLUEPRINTS = {
 "stone-tools": {structures:[["workshop",5.5,5.5]],effects:{gatheringBonus:0.18}},
 "seed-farm": {structures:[["farm",7.2,13.2],["farm",9.1,14.1]],effects:{farmProduction:1}},
 "water-wheel": {structures:[["water-wheel",3.8,10.5]],effects:{energyEfficiency:0.025}},
 "kiln": {structures:[["kiln",12.2,15.2]],effects:{energyEfficiency:0.015}},
 "windmill": {structures:[["windmill",17.5,6.5]],effects:{energyEfficiency:0.045}},
 "printing-press": {structures:[["press",13.5,11.5]],effects:{researchBonus:0.08}},
 "battery": {structures:[["battery",15.2,14.2]],effects:{energyEfficiency:0.035}},
 "radio": {structures:[["radio",17.2,11.5]],effects:{socialBonus:0.12}},
 "robot-arm": {structures:[["robot",11.2,8.2]],effects:{cleanupSpeed:1}},
 "solar-grid": {structures:[["solar",19.2,15.2]],effects:{energyEfficiency:0.075}},
 "research-computer": {structures:[["computer",15.5,8.5]],effects:{researchBonus:0.2}},
 "orbital-probe": {structures:[["probe",19.2,4.5]],effects:{researchBonus:0.12}}
};
export function ensureTechnologyWorld(w){
 w.technology ||= {installed:[],structures:[],effects:{},installations:0,automationTicks:0,farmTimer:0,researchTimer:0};
 const t=w.technology;
 for(const k of ["installed","structures"])if(!Array.isArray(t[k]))t[k]=[];
 t.effects ||= {};
 for(const k of ["installations","automationTicks","farmTimer","researchTimer"])if(!Number.isFinite(t[k]))t[k]=0;
 return t;
}
export function technologyCycle(w,dt){
 const t=ensureTechnologyWorld(w), library=w.inventions?.library||[];
 for(const invention of library){
  const id=invention.id, blueprint=BLUEPRINTS[id];
  if(!blueprint||t.installed.includes(id))continue;
  t.installed.push(id);t.installations++;
  for(const [kind,x,y] of blueprint.structures)t.structures.push({id:id+"-"+kind+"-"+t.structures.length,kind,x,y,inventionId:id});
  for(const [key,value] of Object.entries(blueprint.effects))t.effects[key]=(t.effects[key]||0)+value;
  w.log ||= [];w.log.unshift({text:"⚙️ "+invention.name+" is now working in the colony. Its technology has changed the world.",time:w.simTime||0});
  if(w.log.length>100)w.log.length=100;
 }
 if(t.effects.farmProduction){
  t.farmTimer+=dt;
  while(t.farmTimer>=18){
   t.farmTimer-=18;
   const farms=t.structures.filter(s=>s.kind==="farm");
   for(const farm of farms){
    if((w.foods||[]).length>=Math.min(65,18+Math.floor((w.creatures||[]).length/2)))break;
    w.foods ||= [];
    w.foods.push({id:w.nextId++,x:farm.x+(Math.random()-.5)*.8,y:farm.y+(Math.random()-.5)*.8,source:"seed-farm"});
   }
   t.automationTicks++;
  }
 }
 if(t.effects.cleanupSpeed&&(w.splats||[]).length){
  for(const mark of w.splats)mark.age=(mark.age||0)+dt*t.effects.cleanupSpeed;
  t.automationTicks+=dt*0.05;
 }
 if(t.effects.researchBonus){
  t.researchTimer+=dt;
  if(t.researchTimer>=30){
   t.researchTimer=0;t.automationTicks++;
   for(const c of (w.creatures||[])){
    if(c.scholar&&Number.isFinite(c.scholar.nextStudyAt))c.scholar.nextStudyAt=Math.max(w.simTime||0,c.scholar.nextStudyAt-5*t.effects.researchBonus);
   }
  }
 }
 return t;
}
