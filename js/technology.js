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
 "orbital-probe": {structures:[["probe",19.2,4.5]],effects:{researchBonus:0.12}},
 "field-robot": {structures:[["robot-factory",12.2,6.2]],robots:[{role:"gatherer",name:"Field worker"}]},
 "cleaner-bot": {structures:[["robot-cleaning-station",9.2,7.2]],robots:[{role:"cleaner",name:"Sanitation worker"}]},
 "research-drone": {structures:[["drone-dock",16.2,6.2]],robots:[{role:"researcher",name:"Research assistant"}]},
 "builder-bot": {structures:[["robot-workshop",14.2,5.2]],robots:[{role:"builder",name:"Construction worker"}]},
 "advanced-battery": {structures:[["advanced-storage",17.2,14.2]],effects:{energyEfficiency:0.12,researchBonus:0.04}}
};
export function ensureTechnologyWorld(w){
 w.technology ||= {installed:[],structures:[],effects:{},installations:0,automationTicks:0,farmTimer:0,researchTimer:0,robots:[],robotTimer:0,resources:{materials:0,foodCollected:0,cleanups:0,research:0,builds:0}};
 const t=w.technology;
 for(const k of ["installed","structures","robots"])if(!Array.isArray(t[k]))t[k]=[];
 t.resources ||= {materials:0,foodCollected:0,cleanups:0,research:0,builds:0};
 for(const k of ["materials","foodCollected","cleanups","research","builds"])if(!Number.isFinite(t.resources[k]))t.resources[k]=0;
 t.effects ||= {};
 for(const k of ["installations","automationTicks","farmTimer","researchTimer","robotTimer"])if(!Number.isFinite(t[k]))t[k]=0;

 return t;
}
export function technologyCycle(w,dt){
 const t=ensureTechnologyWorld(w), library=w.inventions?.library||[];
 w.log ||= [];
 for(const invention of library){
  const id=invention.id, blueprint=BLUEPRINTS[id];
  if(!blueprint||t.installed.includes(id))continue;
  t.installed.push(id);t.installations++;
  for(const [kind,x,y] of blueprint.structures)t.structures.push({id:id+"-"+kind+"-"+t.structures.length,kind,x,y,inventionId:id});
  for(const [key,value] of Object.entries(blueprint.effects || {}))t.effects[key]=(t.effects[key]||0)+value;
  for(const spec of (blueprint.robots||[])){
   if(!t.robots.some(r=>r.role===spec.role)){
    t.robots.push({id:"worker-"+spec.role,name:spec.name,role:spec.role,x:12+Math.random()*2,y:10+Math.random()*2,tx:12,ty:10,task:"initialising",taskTimer:0,work:0,cycles:0});
    w.log.unshift({text:"🤖 "+spec.name+" has been assembled. A specialised robotic worker is joining the colony.",time:w.simTime||0});
   }
  }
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
  // stepWorld owns accident-site ageing; this system only records automation.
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
 // Specialist robots are persistent simulated agents with their own jobs and movement.
 t.robotTimer+=dt;
 for(const robot of t.robots){
  robot.taskTimer=Math.max(0,(robot.taskTimer||0)-dt);
  if(robot.role==="gatherer"){
   if(robot.task!=="collecting"||robot.taskTimer<=0){
    const target=(w.foods||[]).filter(f=>!f.robotClaimed).sort((a,b)=>Math.hypot(a.x-robot.x,a.y-robot.y)-Math.hypot(b.x-robot.x,b.y-robot.y))[0];
    if(target){robot.targetFoodId=target.id;target.robotClaimed=robot.id;robot.tx=target.x;robot.ty=target.y;robot.task="collecting";robot.taskTimer=5;}
    else {robot.tx=8+Math.random()*8;robot.ty=8+Math.random()*8;robot.task="patrolling";robot.taskTimer=4;}
   }
   if(robot.task==="collecting"&&Math.hypot(robot.x-robot.tx,robot.y-robot.ty)<0.35){
    const index=(w.foods||[]).findIndex(f=>f.id===robot.targetFoodId);
    if(index>=0){w.foods.splice(index,1);t.resources.foodCollected++;t.resources.materials+=1;robot.cycles++;}
    robot.task="returning";robot.tx=12;robot.ty=10;robot.taskTimer=4;
   }
  } else if(robot.role==="cleaner"){
   const mark=(w.splats||[]).slice().sort((a,b)=>Math.hypot(a.x-robot.x,a.y-robot.y)-Math.hypot(b.x-robot.x,b.y-robot.y))[0];
   if(mark){robot.tx=mark.x;robot.ty=mark.y;robot.task="cleaning";if(Math.hypot(robot.x-mark.x,robot.y-mark.y)<0.6){mark.age=(mark.age||0)+dt*3;robot.work+=dt;if(mark.age>=12){t.resources.cleanups++;robot.cycles++;}}}
   else {robot.tx=10+Math.random()*5;robot.ty=9+Math.random()*5;robot.task="patrolling";}
  } else if(robot.role==="researcher"){
   robot.task="researching";robot.work+=dt;
   robot.tx=15+Math.sin((w.simTime||0)*0.12)*2;robot.ty=8+Math.cos((w.simTime||0)*0.12)*2;
   if(robot.work>=20){robot.work-=20;t.resources.research++;robot.cycles++;for(const c of (w.creatures||[])){if(c.scholar&&Number.isFinite(c.scholar.nextStudyAt))c.scholar.nextStudyAt=Math.max(w.simTime||0,c.scholar.nextStudyAt-2);}}
  } else if(robot.role==="builder"){
   robot.task="constructing";robot.work+=dt;robot.tx=13+Math.sin((w.simTime||0)*0.08)*1.5;robot.ty=7+Math.cos((w.simTime||0)*0.08)*1.5;
   if(robot.work>=45){robot.work-=45;if(t.resources.materials>=2){t.resources.materials-=2;t.resources.builds++;robot.cycles++;t.structures.push({id:"robot-built-"+t.resources.builds,kind:"robot-built",x:8+Math.random()*8,y:7+Math.random()*8});}}
  }
  const dx=robot.tx-robot.x,dy=robot.ty-robot.y,d=Math.hypot(dx,dy);
  if(d>0.05){const move=Math.min(d,dt*0.8);robot.x+=dx/d*move;robot.y+=dy/d*move;}
  robot.x=Math.max(1,Math.min(21,robot.x));robot.y=Math.max(1,Math.min(21,robot.y));
 }
 if(t.robots.length)t.automationTicks+=dt*0.02;
 return t;
}
