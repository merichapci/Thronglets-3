// Individual cognitive architecture: persistent identity, episodic memory,
// semantic beliefs, a coarse internal world model, social inference and
// lightweight counterfactual planning. This is simulated cognition, not sentience.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot((a.x||0)-(b.x||0),(a.y||0)-(b.y||0));

export function ensureCognition(c){
  c.cognition ||= {};
  const m=c.cognition;
  m.identity ||= {
    values:[...(c.kindness>65?["care"]:[]),...(c.curiosity>65?["discovery"]:[]),
      ...(c.sociability>65?["belonging"]:[]),...(c.bravery>65?["courage"]:[])],
    temperament:c.trait||"Curious", lifeTheme:"discovering who I can become",
    selfConcept:"I am "+c.name+", and my story is still unfolding."
  };
  if(!m.identity.values.length)m.identity.values=["belonging","discovery"];
  m.episodes ||= [];
  m.beliefs ||= {};
  m.worldModel ||= {cells:{},knownPeople:{},predictions:[],lastObservation:0};
  m.goals ||= [{text:"understand the clearing",priority:0.35,created:0,progress:0}];
  m.reflections ||= [];
  m.confidence=m.confidence??0.5;
  m.innerThought ||= "I wonder what I might discover.";
  m.nextCycle=m.nextCycle||0;
  m.lastDecisionReview ||= "I have not reviewed a choice yet.";
  return m;
}
function episode(c,w,type,detail,importance=0.4,otherId=null){
  const m=ensureCognition(c);
  const last=m.episodes[m.episodes.length-1];
  if(last&&last.type===type&&last.detail===detail&&w.simTime-last.time<18)return;
  m.episodes.push({time:w.simTime||0,type,detail,place:{x:+c.x.toFixed(1),y:+c.y.toFixed(1)},
    feeling:c.feelings?.joy>60?"joy":c.feelings?.sadness>55?"sadness":"calm",
    importance,otherId,recall:0});
  if(m.episodes.length>48)m.episodes.shift();
}
function belief(m,key,statement,evidence){
  const old=m.beliefs[key]||{statement,confidence:0,evidence:0};
  old.evidence+=evidence;
  old.confidence=clamp(old.confidence+evidence*(1-old.confidence)*0.18,0.05,0.98);
  old.statement=statement;
  m.beliefs[key]=old;
}
function recall(m){
  const eps=m.episodes;
  if(!eps.length)return null;
  return eps.reduce((best,e)=> {
    const score=e.importance+(e.recall||0)*0.04+(e.time||0)*0.00001;
    return !best||score>best.score?{e,score}:best;
  },null)?.e;
}
export function cognitiveCycle(c,w,dt){
  const m=ensureCognition(c);
  m.nextCycle-=dt;
  if(m.nextCycle>0)return;
  m.nextCycle=4.5+(100-(c.intelligence||50))*0.045;
  const nearby=w.creatures.filter(o=>o.id!==c.id&&distance(c,o)<5);
  const cell=Math.floor(c.x/3)+":"+Math.floor(c.y/3);
  const known=m.worldModel.cells[cell]||(m.worldModel.cells[cell]={visits:0,foodSeen:0,peopleSeen:0,lastSeen:0});
  known.visits++;known.peopleSeen=nearby.length;known.lastSeen=w.simTime||0;
  const food=w.foods.filter(f=>distance(c,f)<5).length;
  if(food){known.foodSeen=known.foodSeen*0.7+food*0.3;belief(m,"food-near-"+cell,"Food sometimes appears around this part of the clearing.",0.35);}
  if(nearby.length)belief(m,"company-near-"+cell,"Other Thronglets often gather around here.",0.22);
  m.worldModel.lastObservation=w.simTime||0;
  const friend=nearby.sort((a,b)=>(c.friends?.[b.id]||0)-(c.friends?.[a.id]||0))[0];
  if(friend){
    const p=m.worldModel.knownPeople[friend.id]||(m.worldModel.knownPeople[friend.id]={name:friend.name,trust:0.3,kindness:0.5,observations:0});
    p.observations++;p.name=friend.name;
    p.kindness=clamp(p.kindness+(friend.kindness/100-p.kindness)*0.08,0,1);
    p.trust=clamp(p.trust+((c.friends?.[friend.id]||0)>15?0.025:-0.01),0,1);
    episode(c,w,"social",friend.name+" was nearby; I considered how well we know each other.",0.25,friend.id);
  }
  if(c.lastDecision&&c.plan?.lastResult){
    episode(c,w,"decision", "I chose to "+c.lastDecision+" because "+(c.plan.reason||"it seemed worthwhile")+". "+c.plan.lastResult,0.48);
    m.lastDecisionReview="I tried "+c.lastDecision+"; "+c.plan.lastResult.toLowerCase()+".";
  }
  if(c.hunger<28)belief(m,"food-need","When my hunger gets low, finding food becomes important.",0.4);
  if(c.energy<25)belief(m,"rest-need","Rest helps me recover when my energy is low.",0.4);
  if(c.feelings?.loneliness>65)belief(m,"company-need","Being with others can ease my loneliness.",0.35);
  // Consolidate repeated experiences into durable autobiographical themes.
  const recent=m.episodes.slice(-12);
  const counts={};
  for(const e of recent)counts[e.type]=(counts[e.type]||0)+1;
  const dominant=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0]?.[0];
  if(dominant&&counts[dominant]>=3){
    const theme={social:"building relationships",decision:"learning from my choices",exploration:"discovering unfamiliar places",care:"looking after others"}[dominant];
    if(theme&&!m.identity.lifeTheme.includes(theme))m.identity.lifeTheme=theme;
  }
  // Generate an inner thought by combining present needs, a remembered episode,
  // a belief and an unresolved long-term curiosity.
  const memory=recall(m);
  const beliefs=Object.values(m.beliefs).sort((a,b)=>b.confidence-a.confidence);
  const beliefLine=beliefs[0]?.statement;
  if(c.hunger<28)m.innerThought="I should find food. "+(beliefLine||"I need to think where to look.");
  else if(c.energy<24)m.innerThought="I need to rest, then I can keep exploring.";
  else if(c.feelings?.loneliness>65)m.innerThought="I want company. I wonder who might enjoy spending time with me.";
  else if(memory&&Math.random()<0.55)m.innerThought="I remember when "+memory.detail.toLowerCase()+" I wonder what that means for what I do next.";
  else if(beliefLine)m.innerThought=beliefLine+" I should keep observing to see whether I am right.";
  else m.innerThought="There is more to this clearing than I understand. I want to find out.";
  m.confidence=clamp(0.35+Math.min(0.45,recent.length*0.025),0.2,0.9);
  m.reflections.push({time:w.simTime||0,text:m.innerThought});
  if(m.reflections.length>16)m.reflections.shift();
  if(m.goals.length<4&&c.curiosity>68&&Math.random()<0.16){
    const goal={text:["learn more about the river","discover somewhere unfamiliar","understand a neighbour better","find a place where my family can thrive"][Math.floor(Math.random()*4)],priority:0.3+Math.random()*0.25,created:w.simTime||0,progress:0};
    if(!m.goals.some(g=>g.text===goal.text))m.goals.push(goal);
  }
  episode(c,w,"reflection",m.innerThought,0.22);
}
export function cognitiveActionBias(c,kind){
  const m=ensureCognition(c),values=m.identity.values;
  let bias=0;
  if(kind==="explore"&&values.includes("discovery"))bias+=4;
  if((kind==="social"||kind==="care")&&values.includes("belonging"))bias+=3;
  if(kind==="care"&&values.includes("care"))bias+=5;
  const goal=m.goals.find(g=>g.priority>0.35&&!g.done);
  if(goal){
    if(goal.text.includes("river")&&kind==="explore")bias+=3;
    if(goal.text.includes("neighbour")&&kind==="social")bias+=3;
    if(goal.text.includes("unfamiliar")&&kind==="explore")bias+=4;
  }
  return bias;
}
export function cognitiveDecision(c,kind,goal,result){
  const m=ensureCognition(c);
  m.lastDecisionReview="I considered "+goal+" and chose "+kind+". "+result;
  episode(c,{simTime:0},"choice",m.lastDecisionReview,0.45);
}
