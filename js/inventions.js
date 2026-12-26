// A deterministic invention pipeline: knowledge unlocks designs, teams test prototypes,
// and successful designs become shared colony technology. This is a simulation system.
export const INVENTIONS = [
 {id:"stone-tools",name:"Stone tools",field:"materials",era:1,needs:1,parts:["stone","binding fibre"],benefit:"more efficient gathering"},
 {id:"seed-farm",name:"Seed farming",field:"agriculture",era:1,needs:2,parts:["seeds","soil beds","water"],benefit:"steadier food production"},
 {id:"water-wheel",name:"Water wheel",field:"mechanics",era:2,needs:3,parts:["wooden axle","paddles","river flow"],benefit:"mechanical power"},
 {id:"kiln",name:"Clay kiln",field:"materials",era:2,needs:3,parts:["clay","insulation","controlled heat"],benefit:"stronger building materials"},
 {id:"windmill",name:"Windmill",field:"energy",era:2,needs:4,parts:["sails","axle","gears"],benefit:"renewable mechanical energy"},
 {id:"printing-press",name:"Printing press",field:"communication",era:3,needs:5,parts:["type blocks","ink","press frame"],benefit:"faster knowledge sharing"},
 {id:"battery",name:"Stored electricity",field:"energy",era:3,needs:6,parts:["conductors","electrolyte","insulator"],benefit:"portable electrical power"},
 {id:"radio",name:"Radio transmitter",field:"communication",era:3,needs:7,parts:["circuit","antenna","oscillator"],benefit:"long-distance communication"},
 {id:"robot-arm",name:"Programmable robot arm",field:"robotics",era:4,needs:8,parts:["motors","sensors","control program"],benefit:"automated precision work"},
 {id:"solar-grid",name:"Solar energy grid",field:"energy",era:4,needs:9,parts:["solar cells","inverters","storage"],benefit:"distributed clean electricity"},
 {id:"research-computer",name:"Research computer",field:"computing",era:4,needs:10,parts:["processor","memory","software"],benefit:"faster calculations and modelling"},
 {id:"orbital-probe",name:"Orbital research probe",field:"space",era:5,needs:12,parts:["computer","power system","navigation","communications"],benefit:"space exploration"},
 {id:"field-robot",name:"Autonomous field worker",field:"robotics",era:5,needs:12,parts:["mobility chassis","vision sensors","task controller","battery"],benefit:"specialised gathering and field work"},
 {id:"cleaner-bot",name:"Colony sanitation robot",field:"robotics",era:5,needs:13,parts:["sensors","gripper","safe navigation","cleaning tools"],benefit:"autonomous cleanup and sanitation"},
 {id:"research-drone",name:"Research assistant drone",field:"robotics",era:6,needs:15,parts:["flight controller","scientific sensors","onboard computer","energy storage"],benefit:"automated research support"},
 {id:"builder-bot",name:"Construction robot",field:"robotics",era:6,needs:16,parts:["precision arms","spatial mapping","materials feeder","safety controller"],benefit:"automated construction support"},
 {id:"advanced-battery",name:"Advanced energy-storage cell",field:"energy",era:6,needs:18,parts:["stable electrode materials","engineered electrolyte","thermal safety system","charge controller"],benefit:"more efficient and reliable stored energy",requiresConnection:"Chemistry and engineering energy storage"}
];
const TOPIC_FIELDS = {
 "engineering":"mechanics","physics":"mechanics","materials science":"materials",
 "agriculture":"agriculture","biology":"agriculture","ecology":"agriculture",
 "computer science":"computing","programming":"computing","robotics":"robotics",
 "artificial intelligence":"robotics","machine learning":"computing",
 "astronomy":"space","astrophysics":"space","cosmology":"space",
 "networks":"communication","web engineering":"communication",
 "energy":"energy","chemistry":"materials","medicine":"biology","human biology":"biology","ancient civilisations":"history","geography":"space","climate science":"energy","economics":"communication","ethics":"communication","philosophy":"computing","political systems":"communication"
};
export function ensureInventionWorld(w){
 w.inventions ||= {projects:[],library:[],started:0,completed:0,prototypes:0,tests:0,failedTests:0,technologyLevel:0};
 const s=w.inventions;
 for(const k of ["projects","library"]) if(!Array.isArray(s[k]))s[k]=[];
 for(const k of ["started","completed","prototypes","tests","failedTests","technologyLevel"])if(!Number.isFinite(s[k]))s[k]=0;
 for(const p of s.projects){p.team ||= [];p.parts ||= [];p.versions ||= [];p.tests ||= [];p.status ||= "designing";}
 return s;
}
export function ensureInventor(c){
 c.inventor ||= {skill:0,projectsStarted:0,projectsCompleted:0,discoveries:[],nextAt:0,preferredField:""};
 const s=c.inventor;s.discoveries ||= [];s.skill ||= 0;return s;
}
function knowledgeProfile(w){
 const counts={}, mastered=new Set();
 for(const c of w.creatures||[]){
  for(const [id,k] of Object.entries(c.scholar?.knowledge||{})){
   if((k.mastery||0)>=1){mastered.add(id);counts[k.topic]=(counts[k.topic]||0)+1;}
  }
 }
 const fields=new Set(Object.entries(counts).filter(([,n])=>n>=1).map(([topic])=>TOPIC_FIELDS[topic]).filter(Boolean));
 const connections=new Set((w.science?.interdisciplinary||[]).map(x=>x.id));\n return {count:mastered.size,fields,counts,connections};
}
export function inventionCycle(w,c){
 const s=ensureInventionWorld(w),inv=ensureInventor(c),now=w.simTime||0;
 if(now<(inv.nextAt||0)||!c.scholar)return null;
 inv.nextAt=now+Math.max(85,190-(c.curiosity||50)*0.8);
 const profile=knowledgeProfile(w);
 const owned=new Set(s.library.map(x=>x.id));
 const available=INVENTIONS.filter(x=>!owned.has(x.id)&&x.needs<=Math.max(1,Math.floor(profile.count/2)+1)&&
  (x.era===1||profile.fields.has(x.field)||profile.fields.has("computing")&&x.era>=3)&&(!x.requiresConnection||profile.connections.has(x.requiresConnection)));
 if(!available.length)return null;
 available.sort((a,b)=>(a.needs-b.needs)||a.id.localeCompare(b.id));
 const recipe=available[Math.min(available.length-1,(inv.projectsStarted+c.id)%Math.min(3,available.length))];
 const peers=(w.creatures||[]).filter(o=>o.id!==c.id&&Math.hypot(o.x-c.x,o.y-c.y)<5&&
  Object.keys(o.scholar?.knowledge||{}).length>0).slice(0,3);
 const team=[c.id,...peers.map(o=>o.id)];
 const project={id:"invention-"+c.id+"-"+(inv.projectsStarted+1),inventionId:recipe.id,name:recipe.name,
  field:recipe.field,era:recipe.era,lead:c.name,team,parts:[...recipe.parts],benefit:recipe.benefit,
  status:"prototype testing",createdAt:now,versions:[],tests:[],attempts:0};
 s.started++;s.prototypes++;
 const complexity=recipe.needs;
 const support=team.length+Math.floor(inv.skill/4)+Math.floor(profile.count/3);
 const firstPass=support>=complexity+2;
 project.versions.push({number:1,design:recipe.parts.join(" + "),passed:firstPass,notes:firstPass?"Initial prototype meets its design checks.":"Prototype failed a stress or reliability check."});
 project.tests.push({version:1,passed:firstPass,checks:["function","safety","reliability"],result:firstPass?"passed":"failed"});
 s.tests++;if(!firstPass){s.failedTests++;project.attempts++;project.versions.push({number:2,design:recipe.parts.join(" + ")+" (reinforced and recalibrated)",passed:true,notes:"The team revised weak components and repeated the tests."});project.tests.push({version:2,passed:true,checks:["function","safety","reliability"],result:"passed after revision"});}
 project.status="invented and tested";
 project.completedAt=now;
 s.completed++;s.technologyLevel=Math.max(s.technologyLevel,recipe.era);
 s.library.push({id:recipe.id,name:recipe.name,field:recipe.field,era:recipe.era,benefit:recipe.benefit,parts:[...recipe.parts],inventedBy:c.name,team:[...team],inventedAt:now});
 if(s.library.length>INVENTIONS.length)s.library.shift();
 inv.projectsStarted++;inv.projectsCompleted++;inv.skill=Math.min(100,inv.skill+Math.max(1,Math.ceil(complexity/3)));
 inv.preferredField=recipe.field;inv.discoveries.unshift(recipe.id);if(inv.discoveries.length>12)inv.discoveries.length=12;
 for(const id of team){const member=(w.creatures||[]).find(o=>o.id===id);if(member){const state=ensureInventor(member);if(id!==c.id)state.skill=Math.min(100,state.skill+1);member.journal ||= [];member.journal.push("I helped develop "+recipe.name+".");if(member.journal.length>35)member.journal.shift();}}
 s.projects.push(project);if(s.projects.length>35)s.projects.shift();
 w.log ||= [];w.log.unshift({text:"🛠 "+c.name+" and a team invented "+recipe.name+" ("+project.status+").",time:now});if(w.log.length>100)w.log.length=100;
 return project;
}
