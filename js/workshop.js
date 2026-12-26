// A tiny, deterministic teaching language for Thronglet coding projects.
// It is deliberately not JavaScript: no eval, host APIs, filesystem or network.
const MAX_STEPS=120, MAX_VALUE=1000000;
export function runToyProgram(source){
 const lines=String(source||"").split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 const vars=Object.create(null),output=[],errors=[],pairs=new Map(),stack=[];
 for(let i=0;i<lines.length;i++){
  const op=lines[i].split(/\s+/)[0].toUpperCase();
  if(op==="REPEAT"||op==="IF")stack.push({op,line:i});
  else if(op==="END"||op==="ENDIF"){
   const want=op==="END"?"REPEAT":"IF",top=stack.pop();
   if(!top||top.op!==want)errors.push("Line "+(i+1)+": unmatched "+op);
   else{pairs.set(top.line,i);pairs.set(i,top.line);}
  }
 }
 if(stack.length)errors.push("Unclosed "+stack[stack.length-1].op+" block");
 if(errors.length)return{ok:false,output,variables:{},errors,steps:0};
 let pc=0,steps=0;const loops=[];
 while(pc<lines.length&&steps<MAX_STEPS){
  steps++;const line=lines[pc],parts=line.match(/(?:[^\s"]+|"[^"]*")+/g)||[],op=(parts[0]||"").toUpperCase(),name=parts[1],n=Number(parts[2]);
  const read=v=>Object.prototype.hasOwnProperty.call(vars,v)?vars[v]:NaN;
  const write=(v,value)=>{if(!/^[a-z][a-z0-9_]{0,15}$/i.test(v||"")||!Number.isFinite(value)||Math.abs(value)>MAX_VALUE)throw Error("Invalid variable or number");vars[v]=value;};
  try{
   if(op==="SET"&&parts.length===3)write(name,n);
   else if(["ADD","SUB","MUL"].includes(op)&&parts.length===3){const a=read(name);if(!Number.isFinite(a)||!Number.isFinite(n))throw Error("Unknown variable or number");write(name,op==="ADD"?a+n:op==="SUB"?a-n:a*n);}
   else if(op==="PRINT"&&parts.length===2){if(parts[1].startsWith('"'))output.push(parts[1].slice(1,-1));else{const value=read(name);if(!Number.isFinite(value))throw Error("Unknown variable "+name);output.push(String(value));}if(output.length>20)throw Error("Output limit reached");}
   else if(op==="REPEAT"&&parts.length===2&&Number.isInteger(Number(parts[1]))&&Number(parts[1])>=0&&Number(parts[1])<=20){const end=pairs.get(pc);if(end===undefined)throw Error("Invalid loop");if(Number(parts[1])===0)pc=end;else loops.push({start:pc,end,remaining:Number(parts[1])});}
   else if(op==="END"&&parts.length===1){const loop=loops[loops.length-1];if(!loop||loop.end!==pc)throw Error("Invalid loop end");loop.remaining--;if(loop.remaining>0)pc=loop.start;else loops.pop();}
   else if(op==="IF"&&parts.length===4&&["GT","LT","EQ"].includes(parts[2])){const value=read(name),target=Number(parts[3]);if(!Number.isFinite(value)||!Number.isFinite(target))throw Error("Unknown comparison value");const pass=parts[2]==="GT"?value>target:parts[2]==="LT"?value<target:value===target;if(!pass)pc=pairs.get(pc);}
   else if(op==="ENDIF"&&parts.length===1){}
   else throw Error("Unknown instruction or incorrect arguments");
  }catch(e){return{ok:false,output,variables:{...vars},errors:["Line "+(pc+1)+": "+e.message],steps};}
  pc++;
 }
 if(pc<lines.length)return{ok:false,output,variables:{...vars},errors:["Instruction limit reached"],steps};
 return{ok:true,output,variables:{...vars},errors:[],steps};
}
export function ensureWorkshopWorld(w){
 w.workshop||={projects:[],programsRun:0,bugsFound:0,bugsFixed:0,testsPassed:0};
 const s=w.workshop;s.projects||=[];
 for(const p of s.projects){p.versions||=[];p.tests||=[];p.status||="draft";}
 return s;
}
export function ensureWorkshopCreature(c){
 c.workshop||={skill:0,projectsCreated:0,bugsFixed:0,nextAt:0,projects:[]};
 const s=c.workshop;s.projects||=[];s.skill||=0;return s;
}
function challengeFor(c){
 const index=(c.workshop.projectsCreated||0)%3,count=3+((c.id+(c.workshop.projectsCreated||0))%4);
 if(index===0)return{title:"Counting loop",goal:"Count from 1 to "+count+" using a loop.",expected:String(count),bug:count-1,code:["SET total 0","REPEAT "+(count-1),"ADD total 1","END","PRINT total"].join("\n")};
 if(index===1)return{title:"Repeated addition",goal:"Add 2 to a running total "+count+" times.",expected:String(count*2),bug:count-1,code:["SET total 0","REPEAT "+(count-1),"ADD total 2","END","PRINT total"].join("\n")};
 return{title:"Conditional decision",goal:"Print 1 when the value is greater than 3.",expected:"0",bug:2,code:["SET score 3","PRINT 0","IF score GT 2","PRINT 1","ENDIF"].join("\n")};
}
function repairCode(challenge){
 if(challenge.title==="Conditional decision")return challenge.code.replace("IF score GT 2","IF score GT 3");
 return challenge.code.replace("REPEAT "+challenge.bug,"REPEAT "+(challenge.bug+1));
}
export function workshopCycle(w,c){
 const ws=ensureWorkshopWorld(w),cs=ensureWorkshopCreature(c),now=w.simTime||0;
 if(now<(cs.nextAt||0))return null;
 cs.nextAt=now+Math.max(48,125-(c.curiosity||50)*0.65);
 const challenge=challengeFor(c),id="code-"+c.id+"-"+(cs.projectsCreated+1);
 const project={id,creatorId:c.id,creator:c.name,title:challenge.title,goal:challenge.goal,code:challenge.code,expected:challenge.expected,status:"testing",versions:[],tests:[],bugsFound:0,bugsFixed:0,createdAt:now};
 let first=runToyProgram(project.code);ws.programsRun++;
 const firstPass=first.ok&&first.output.join("\n")===project.expected;
 project.versions.push({number:1,code:project.code,result:first.output.join("\n"),passed:firstPass,errors:first.errors});
 project.tests.push({version:1,passed:firstPass,expected:project.expected,actual:first.output.join("\n"),errors:first.errors});
 if(!firstPass){
  project.bugsFound++;ws.bugsFound++;project.code=repairCode(challenge);project.bugsFixed++;cs.bugsFixed++;ws.bugsFixed++;
  const second=runToyProgram(project.code);ws.programsRun++;
  const passed=second.ok&&second.output.join("\n")===project.expected;
  project.versions.push({number:2,code:project.code,result:second.output.join("\n"),passed,errors:second.errors});
  project.tests.push({version:2,passed,expected:project.expected,actual:second.output.join("\n"),errors:second.errors});
  project.status=passed?"improved and passing":"needs more debugging";
  if(passed){ws.testsPassed++;cs.skill=Math.min(100,cs.skill+2);}
 }else{project.status="passing";ws.testsPassed++;cs.skill=Math.min(100,cs.skill+1);}
 cs.projectsCreated++;cs.projects.unshift(id);if(cs.projects.length>8)cs.projects.length=8;
 ws.projects.push(project);if(ws.projects.length>40)ws.projects.shift();
 if(c.journal){c.journal.push("I built a "+challenge.title.toLowerCase()+" program. My test said: "+project.status+".");if(c.journal.length>35)c.journal.shift();}
 if(w.log){w.log.unshift({text:"💻 "+c.name+" built "+challenge.title+" and "+project.status+".",time:now});if(w.log.length>100)w.log.length=100;}
 return project;
}
