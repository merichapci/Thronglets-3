// Emergent politics: personal philosophies become factions, factions compete
// for influence, and some collective problems outgrow the colony's ability to solve them.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const PHILOSOPHIES=[
 {id:"mutual-aid",name:"The Common Hearth",principle:"A good society protects everyone, especially those who need help.",policy:"care",weights:{care:7,social:4,forage:1}},
 {id:"free-inquiry",name:"The Open Question",principle:"Knowledge should be shared freely, tested openly and never treated as sacred.",policy:"learn",weights:{learn:7,explore:4,social:1}},
 {id:"old-ways",name:"The Steady Root",principle:"Traditions, continuity and familiar homes keep a fragile society together.",policy:"house",weights:{house:5,social:3,care:2}},
 {id:"frontier",name:"The Far Horizon",principle:"Progress comes from risk, independence and discovering what lies beyond.",policy:"explore",weights:{explore:7,migrate:4,learn:2}},
 {id:"stewardship",name:"The Living Balance",principle:"Growth must respect the shared world and the needs of future generations.",policy:"care",weights:{care:4,explore:2,house:2}}
];
const byId=id=>PHILOSOPHIES.find(p=>p.id===id)||PHILOSOPHIES[0];
const ideologicalDistance=(a,b)=>{
 const pairs={"mutual-aid|frontier":0.82,"free-inquiry|old-ways":0.9,"frontier|stewardship":0.88,"old-ways|frontier":0.58,"mutual-aid|free-inquiry":0.35,"mutual-aid|old-ways":0.32,"free-inquiry|stewardship":0.28,"mutual-aid|stewardship":0.24};
 return pairs[a+"|"+b]??pairs[b+"|"+a]??0.48;
};
export function ensurePoliticsWorld(w){
 w.politics ||= {};
 const p=w.politics;
 p.factions=Array.isArray(p.factions)?p.factions:[];
 p.crises=Array.isArray(p.crises)?p.crises:[];
 p.nextAt=Number.isFinite(p.nextAt)?p.nextAt:0;
 p.nextCrisisAt=Number.isFinite(p.nextCrisisAt)?p.nextCrisisAt:90;
 p.nextFactionId=Number.isFinite(p.nextFactionId)?p.nextFactionId:1;
 p.nextCrisisId=Number.isFinite(p.nextCrisisId)?p.nextCrisisId:1;
 p.tension=Number.isFinite(p.tension)?p.tension:0;
 p.lastDebate= p.lastDebate||"The colony has not yet debated its future.";
 return p;
}
function choosePhilosophy(c){
 const scores=[
  ["mutual-aid",(c.kindness||50)*0.58+(c.sociability||50)*0.42],
  ["free-inquiry",(c.intelligence||50)*0.55+(c.curiosity||50)*0.45],
  ["old-ways",(c.sociability||50)*0.52+(100-(c.curiosity||50))*0.48],
  ["frontier",(c.bravery||50)*0.52+(c.curiosity||50)*0.48],
  ["stewardship",(c.kindness||50)*0.42+(c.curiosity||50)*0.34+(100-(c.bravery||50))*0.24]
 ];
 scores.sort((a,b)=>b[1]-a[1]);
 const top=scores[0],second=scores[1];
 return Math.random()<0.16?second[0]:top[0];
}
function log(w,text){
 w.log ||= [];
 w.log.unshift({t:Math.round(w.simTime||0),text});
 if(w.log.length>60)w.log.length=60;
}
function buildFactions(w,p){
 const groups=new Map();
 for(const c of w.creatures||[]){
  const belief=c.politics||{};
  const philosophy=byId(belief.philosophyId);
  if(!groups.has(philosophy.id))groups.set(philosophy.id,[]);
  groups.get(philosophy.id).push(c);
 }
 const old=new Map(p.factions.map(f=>[f.philosophyId,f]));
 const factions=[];
 for(const [id,members] of groups){
  if(members.length<2)continue;
  const philosophy=byId(id),previous=old.get(id);
  const faction=previous||{id:"faction-"+p.nextFactionId++,name:philosophy.name,philosophyId:id,
   principle:philosophy.principle,formedAt:w.simTime||0,policy:philosophy.policy,history:[]};
  faction.members=members.length;
  faction.support=+(members.length/Math.max(1,w.creatures.length)).toFixed(3);
  faction.influence=+(members.reduce((n,c)=>n+(c.politics?.conviction||0.5),0)/Math.max(1,w.creatures.length)).toFixed(3);
  faction.leader=members.slice().sort((a,b)=>(b.politics?.conviction||0)-(a.politics?.conviction||0))[0]?.name||"";
  factions.push(faction);
  for(const c of members)c.politics.factionId=faction.id;
 }
 for(const c of w.creatures||[])if(!factions.some(f=>f.id===c.politics?.factionId))c.politics.factionId=null;
 factions.sort((a,b)=>b.influence-a.influence);
 p.factions=factions;
 return factions;
}
function beginCrisis(w,p,type,title,detail,complexity){
 if(p.crises.some(c=>c.type===type&&c.status!=="resolved"))return null;
 const crisis={id:"crisis-"+p.nextCrisisId++,type,title,detail,complexity,
  severity:0.35,progress:0,status:"active",startedAt:w.simTime||0,attempts:0,capability:0};
 p.crises.unshift(crisis);if(p.crises.length>12)p.crises.length=12;
 log(w,"⚠️ "+title+": "+detail);
 return crisis;
}
function assessCrises(w,p,factions){
 const population=w.creatures||[];
 if(!population.length)return;
 const averageHubris=population.reduce((n,c)=>n+(c.cognition?.intellectualHubris||0),0)/population.length;
 const strongest=factions.slice(0,2);
 const deadlock=strongest.length===2&&strongest[0].support>0.17&&strongest[1].support>0.17
  ?ideologicalDistance(strongest[0].philosophyId,strongest[1].philosophyId):0;
 p.tension=clamp(deadlock*Math.min(1,(strongest[0]?.support||0)+(strongest[1]?.support||0))*1.25,0,1);
 if((w.inventions?.library||[]).length>=3&&averageHubris>0.56)
  beginCrisis(w,p,"runaway-progress","The Unintended Consequences of Progress",
   "A powerful invention is being deployed faster than the colony can understand its risks.",0.82);
 else if(p.tension>0.48)
  beginCrisis(w,p,"ideological-deadlock","The Great Ideological Deadlock",
   strongest[0].name+" and "+strongest[1].name+" cannot agree on what the colony should become.",0.78+p.tension*0.12);
 else if(population.length>18&&(w.foods||[]).length<Math.max(3,population.length*0.12))
  beginCrisis(w,p,"resource-strain","The Resource Allocation Crisis",
   "The colony's needs have grown faster than its shared supply.",0.72);
 for(const crisis of p.crises.filter(x=>x.status==="active"||x.status==="unresolved")){
  const capability=population.reduce((n,c)=>n+(c.intelligence||50)*0.004+(c.kindness||50)*0.002,0)/population.length
   +Math.min(0.2,population.length/100);
  crisis.capability=+clamp(capability,0,1).toFixed(3);
  crisis.attempts++;
  if(crisis.capability>=crisis.complexity*0.88){
   crisis.status="active";crisis.progress=Math.min(100,crisis.progress+Math.max(5,(crisis.capability-crisis.complexity*0.55)*18));
   crisis.severity=Math.max(0.1,crisis.severity-0.025);
   if(crisis.progress>=100){crisis.status="resolved";crisis.resolvedAt=w.simTime||0;log(w,"🤝 The colony resolved "+crisis.title+" through cooperation and hard lessons.");}
  }else{
   crisis.status="unresolved";crisis.severity=clamp(crisis.severity+0.045,0,1);
   if(crisis.type==="runaway-progress"){
    const effects=w.technology?.effects;
    if(effects&&Number.isFinite(effects.researchBonus))effects.researchBonus=Math.max(0,effects.researchBonus-0.015);
   }else if(crisis.type==="ideological-deadlock"){
    for(const c of population){c.politics.dissent=clamp((c.politics.dissent||0)+0.025,0,1);c.social=clamp((c.social||0)-0.25,0,100);}
   }else if(crisis.type==="resource-strain"){
    if((w.foods||[]).length)w.foods.pop();
    for(const c of population)c.hunger=clamp((c.hunger||0)-0.45,0,100);
   }
   if(crisis.attempts===1||crisis.attempts%4===0)log(w,"🧩 "+crisis.title+" remains beyond the colony's current ability to solve. The consequences are worsening.");
  }
 }
}
export function politicalCycle(w,dt){
 const p=ensurePoliticsWorld(w);
 p.nextAt-=dt;
 if(p.nextAt>0)return p;
 p.nextAt=12;
 for(const c of w.creatures||[]){
  c.politics ||= {};
  if(!c.politics.philosophyId)c.politics.philosophyId=choosePhilosophy(c);
  c.politics.conviction=clamp((c.politics.conviction??(0.38+(c.intelligence||50)/250))+
   ((c.friends&&Object.keys(c.friends).length>1)?0.012:0),0.2,1);
  c.politics.dissent=clamp(c.politics.dissent||0,0,1);
 }
 const factions=buildFactions(w,p);
 if(factions.length>1&&p.lastFactionCount!==factions.length){
  p.lastFactionCount=factions.length;
  log(w,"🏛️ Competing philosophies have organised into "+factions.length+" political factions.");
 }
 const strongest=factions[0];
 if(strongest)p.lastDebate=strongest.name+" argues: "+strongest.principle;
 if((w.simTime||0)>=p.nextCrisisAt){
  assessCrises(w,p,factions);
  p.nextCrisisAt=(w.simTime||0)+48;
 }
 return p;
}
export function politicalActionBias(c,kind){
 if(!c.politics?.philosophyId)return 0;
 const philosophy=byId(c.politics.philosophyId);
 const base=philosophy.weights[kind]||0;
 const conviction=c.politics?.conviction||0.4;
 const crisisPenalty=c.politics?.dissent>0.65&&kind==="social"?-2:0;
 return base*conviction+crisisPenalty;
}
export function getPoliticalSummary(w){
 const p=ensurePoliticsWorld(w);
 return {factions:p.factions,crises:p.crises,tension:p.tension,lastDebate:p.lastDebate};
}
