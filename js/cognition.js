// Individual cognitive architecture: persistent identity, episodic memory,
// semantic beliefs, a coarse internal world model, social inference and
// lightweight counterfactual planning. This is simulated cognition, not sentience.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot((a.x||0)-(b.x||0),(a.y||0)-(b.y||0));
function cognitionLog(w,text){
  if(!w)return;
  w.log ||= [];
  w.log.unshift({t:Math.round(w.simTime||0),text});
  if(w.log.length>60)w.log.length=60;
}

export function ensureCognition(c){
  c.cognition ||= {};
  const m=c.cognition;
  m.identity ||= {
    values:[...(c.kindness>65?["care"]:[]),...(c.curiosity>65?["discovery"]:[]),
      ...(c.sociability>65?["belonging"]:[]),...(c.bravery>65?["courage"]:[])],
    temperament:c.trait||"Curious", lifeTheme:"discovering who I can become",
    selfConcept:"I am "+c.name+", and my story is still unfolding."
  };
  m.identity.values ||= ["belonging","discovery"];
  if(!m.identity.values.length)m.identity.values=["belonging","discovery"];
  m.identity.temperament ||= c.trait||"Curious";
  m.identity.lifeTheme ||= "discovering who I can become";
  m.identity.selfConcept ||= "I am "+(c.name||"a Thronglet")+", and my story is still unfolding.";
  m.episodes ||= [];
  m.autobiography ||= {};
  m.autobiography.chapters ||= [];
  m.autobiography.themes ||= {};
  m.autobiography.milestones ||= 0;
  m.autobiography.summary ||= "My life story is still beginning.";
  m.causalModel ||= {};
  m.languageModel ||= {};
  m.languageModel.understood ||= 0;
  m.languageModel.meanings ||= {};
  m.languageModel.intents ||= {};
  m.languageModel.lastExchange ||= "";
  m.projects ||= [];
  m.ambitions ||= [];
  m.theories ||= [];
  m.inventions ||= [];
  m.selfQuestions ||= [];
  m.intellectualHubris=m.intellectualHubris??0;
  m.beliefs ||= {};
  m.worldModel ||= {};
  m.worldModel.cells ||= {};
  m.worldModel.knownPeople ||= {};
  m.worldModel.predictions ||= [];
  m.worldModel.transitions ||= [];
  m.worldModel.lastObservation ||= 0;
  m.goals ||= [{text:"understand the clearing",priority:0.35,created:0,progress:0}];
  m.reflections ||= [];
  m.confidence=m.confidence??0.5;
  m.innerThought ||= "I wonder what I might discover.";
  m.nextCycle=m.nextCycle||0;
  m.lastDecisionReview ||= "I have not reviewed a choice yet.";
  m.selfAwareness ||= { level:0, reflections:0, identityStability:0.5, selfKnowledge:0.2,
    perceivedNeeds:[], strengths:[], limitations:[], agency:0.5, lastInsight:"I am beginning to notice that I am someone with my own experiences." };
  m.selfAwareness.reflections=Number.isFinite(m.selfAwareness.reflections)?m.selfAwareness.reflections:0;
  m.selfAwareness.perceivedNeeds ||= [];
  m.selfAwareness.strengths ||= [];
  m.selfAwareness.limitations ||= [];
  return m;
}
function episode(c,w,type,detail,importance=0.4,otherId=null){
  const m=ensureCognition(c);
  const last=m.episodes[m.episodes.length-1];
  if(last&&last.type===type&&last.detail===detail&&w.simTime-last.time<18)return;
  m.episodes.push({time:w.simTime||0,type,detail,place:{x:+c.x.toFixed(1),y:+c.y.toFixed(1)},
    feeling:c.feelings?.joy>60?"joy":c.feelings?.sadness>55?"sadness":"calm",
    importance,otherId,recall:0});
  if(m.episodes.length>180){
    const archived=m.episodes.shift();
    const book=m.autobiography;
    book.themes[archived.type]=(book.themes[archived.type]||0)+1;
    book.chapters.push({time:archived.time,type:archived.type,detail:archived.detail,importance:archived.importance});
    if(book.chapters.length>240)book.chapters.shift();
    book.milestones++;
    book.summary="I have lived through "+book.milestones+" archived experiences. My recurring themes include "+Object.entries(book.themes).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>k+" ("+v+")").join(", ")+".";
  }
}
function belief(m,key,statement,evidence){
  const old=m.beliefs[key]||{statement,confidence:0,evidence:0};
  old.evidence+=evidence;
  old.confidence=clamp(old.confidence+evidence*(1-old.confidence)*0.18,0.05,0.98);
  old.statement=statement;
  m.beliefs[key]=old;
}
function recall(m,now=0,capacity=5){
  const eps=m.episodes;
  if(!eps.length)return null;
  // Attention is limited: recent, meaningful experiences compete for recall.
  // Old memories fade unless they were emotionally important or revisited.
  return eps.slice(-Math.max(8,capacity*8)).reduce((best,e)=>{
    const age=Math.max(0,now-(e.time||0));
    const freshness=Math.exp(-age/(180+capacity*45));
    const salience=clamp((e.importance||0.2)+(e.recall||0)*0.06,0.05,1);
    const score=salience*(0.22+0.78*freshness)+Math.min(0.12,(e.recall||0)*0.01);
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
  const oldPeople=known.peopleSeen||0;
  known.visits++;known.lastSeen=w.simTime||0;
  const food=w.foods.filter(f=>distance(c,f)<5).length;
  const trees=(w.placed||[]).filter(o=>o.kind==="tree"&&distance(c,o)<5).length;
  const rocks=(w.placed||[]).filter(o=>o.kind==="rock"&&distance(c,o)<5).length;
  const houses=(w.houses||[]).filter(o=>distance(c,o)<5).length;
  const oldFood=known.foodSeen||0,oldTrees=known.treesSeen||0,oldRocks=known.rocksSeen||0,oldHouses=known.housesSeen||0;
  known.foodSeen=known.foodSeen*0.7+food*0.3;
  known.treesSeen=(known.treesSeen||0)*0.7+trees*0.3;
  known.rocksSeen=(known.rocksSeen||0)*0.7+rocks*0.3;
  known.housesSeen=houses;
  known.peopleSeen=nearby.length;
  const changes=[];
  if(Math.abs(food-oldFood)>0.5)changes.push({thing:"food",change:food-oldFood});
  if(nearby.length!==oldPeople)changes.push({thing:"neighbours",change:nearby.length-oldPeople});
  if(Math.abs(trees-oldTrees)>0.5)changes.push({thing:"trees",change:trees-oldTrees});
  if(Math.abs(rocks-oldRocks)>0.5)changes.push({thing:"rocks",change:rocks-oldRocks});
  if(houses!==oldHouses)changes.push({thing:"houses",change:houses-oldHouses});
  if(changes.length){m.worldModel.transitions.push({time:w.simTime||0,cell,changes});if(m.worldModel.transitions.length>40)m.worldModel.transitions.shift();}
  if(food)belief(m,"food-near-"+cell,"Food sometimes appears around this part of the clearing.",0.35);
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
  // A persistent self-model: distinguish "me" from the world, notice internal
  // states, compare self-beliefs with outcomes, and recognise personal limits.
  const self=m.selfAwareness;
  const bodyNeeds=[];
  if(c.hunger<38)bodyNeeds.push("I need food");
  if(c.energy<32)bodyNeeds.push("I need rest");
  if(c.social<32)bodyNeeds.push("I need company");
  if(c.feelings?.fear>55)bodyNeeds.push("I feel afraid");
  if(c.feelings?.sadness>55)bodyNeeds.push("I feel sad");
  self.perceivedNeeds=bodyNeeds;
  self.strengths=[
    ...((c.intelligence||50)>70?["thinking through difficult questions"]:[]),
    ...((c.kindness||50)>70?["caring for others"]:[]),
    ...((c.curiosity||50)>70?["exploring the unknown"]:[]),
    ...((c.sociability||50)>70?["building relationships"]:[])
  ];
  self.limitations=[
    ...(m.worldModel.predictions.length<4?["I have seen only a small part of the world"]:[]),
    ...(m.intellectualHubris>0.65?["I can become too certain before I have enough evidence"]:[]),
    ...(m.episodes.length<8?["my memories are still limited"]:[])
  ];
  self.agency=clamp(0.25+(m.episodes.filter(e=>e.type==="outcome").length*0.012)+
    (m.lastDecisionReview?0.12:0),0,1);
  self.selfKnowledge=clamp(0.18+m.episodes.length*0.004+
    Object.keys(m.beliefs).length*0.008+self.reflections*0.002,0.15,0.95);
  self.level=clamp(self.selfKnowledge*0.65+self.agency*0.2+
    (self.strengths.length+self.limitations.length)*0.025,0.1,1);
  self.identityStability=clamp(0.45+m.autobiography.milestones*0.008+
    m.episodes.filter(e=>e.type==="reflection").length*0.002,0.2,0.95);
  const selfInsights=[
    bodyNeeds.length?"I can notice my own needs: "+bodyNeeds.join(", ")+".":"My body feels settled, so I can turn my attention outward.",
    self.limitations.length?"I have limits: "+self.limitations[0]+".":"I am learning to trust my judgement, while remembering that I can be wrong.",
    "I am "+c.name+". My memories, choices and relationships make my story different from everyone else's."
  ];
  self.lastInsight=selfInsights[Math.floor(Math.random()*selfInsights.length)];
  self.reflections++;
  if(self.reflections%5===0){
    m.selfQuestions.push(["If my memories changed, would I still be me?","How much of who I am comes from my choices?","Can I understand another mind without becoming like it?","What can I know about myself that others cannot?"][Math.floor(Math.random()*4)]);
    if(m.selfQuestions.length>12)m.selfQuestions.shift();
  }
  m.identity.selfConcept="I am "+c.name+", an individual with my own memories, needs, choices and unfinished questions.";
  m.innerThought=self.lastInsight;
  // Intelligence creates ambitions that can outgrow immediate survival needs.
  const intellect=clamp((c.intelligence||50)/100,0,1);
  const curiosity=clamp((c.curiosity||50)/100,0,1);
  const ambitionPool=[
    {id:"understand-everything",text:"understand how the entire world works",kind:"explore",drive:intellect*0.55+curiosity*0.45},
    {id:"become-a-genius",text:"become the greatest thinker in the colony",kind:"learn",drive:intellect*0.7+curiosity*0.3},
    {id:"change-the-world",text:"invent something that changes everyone's lives",kind:"learn",drive:curiosity*0.65+intellect*0.35},
    {id:"lead-the-colony",text:"shape the future of the colony",kind:"social",drive:(c.bravery||50)/100*0.55+(c.sociability||50)/100*0.45},
    {id:"protect-everyone",text:"build a safer future for everyone",kind:"care",drive:(c.kindness||50)/100*0.65+intellect*0.35},
    {id:"discover-the-unknown",text:"discover something nobody has ever seen",kind:"explore",drive:curiosity*0.8+intellect*0.2}
  ];
  const ambitionThreshold=0.48+Math.max(0,0.68-intellect)*0.18;
  const eligible=ambitionPool.filter(a=>a.drive>ambitionThreshold&&!m.ambitions.some(old=>old.id===a.id));
  if(eligible.length&&m.ambitions.length<3&&Math.random()<0.12+intellect*0.12){
    eligible.sort((a,b)=>b.drive-a.drive);
    const next=eligible[0];
    m.ambitions.push({id:next.id,text:next.text,kind:next.kind,drive:+next.drive.toFixed(2),
      createdAt:w.simTime||0,progress:0,status:"active",setbacks:0});
    m.identity.lifeTheme=next.text;
    m.innerThought="A small life is not enough for a mind full of questions. I want to "+next.text+".";
    cognitionLog(w,"🌠 "+c.name+" developed a grand ambition: "+next.text+".");
  }
  // Brilliant minds ask questions their current knowledge cannot answer.
  if(intellect>0.68&&curiosity>0.58&&Math.random()<0.14){
    const questions=["What lies beyond everything I have explored?","Could the rules of this world be different?","Who decides what our colony becomes?","Can an idea outlive the mind that first imagined it?","What would happen if we changed the way we live?","Are the patterns I see real, or am I imagining them?"];
    const question=questions[Math.floor(Math.random()*questions.length)];
    if(!m.selfQuestions.includes(question))m.selfQuestions.push(question);
    if(m.selfQuestions.length>12)m.selfQuestions.shift();
  }
  // Build theories from repeated observations, but allow spectacularly wrong guesses.
  if(intellect>0.58&&m.worldModel.lastObservation&&(w.simTime||0)-m.worldModel.lastObservation<2){
    const cells=Object.values(m.worldModel.cells);
    if(cells.length>=3&&Math.random()<0.1+curiosity*0.08){
      const observedFood=cells.filter(x=>(x.foodSeen||0)>0).length;
      const theory=observedFood>cells.length/2
        ?"Food appears more often in places that creatures visit regularly."
        :"Food may be drawn towards places where nobody expects it.";
      if(!m.theories.some(t=>t.text===theory)){
        m.theories.push({text:theory,evidence:cells.length,confidence:Math.random()<0.22?0.92:clamp(0.35+observedFood/cells.length*0.35,0.2,0.78),
          status:"untested",createdAt:w.simTime||0,tests:0});
        if(m.theories.length>8)m.theories.shift();
      }
    }
  }
  // Success feeds confidence; repeated failure can make a genius double down.
  const recentOutcomes=m.episodes.slice(-10).filter(e=>e.type==="outcome");
  const setbacks=recentOutcomes.filter(e=>e.detail.includes("difficult")).length;
  m.intellectualHubris=clamp(intellect*0.35+(m.intellectualHubris||0)*0.82+
    (recentOutcomes.length>=3&&setbacks===0?0.08:setbacks>=3?0.045:0),0,1);
  const activeAmbition=m.ambitions.find(a=>a.status==="active");
  if(activeAmbition&&Math.random()<0.18){
    activeAmbition.progress=Math.min(100,activeAmbition.progress+1+intellect*2);
    if(activeAmbition.progress>=100){activeAmbition.status="achieved";activeAmbition.completedAt=w.simTime||0;
      cognitionLog(w,"🏆 "+c.name+" achieved an ambition: "+activeAmbition.text+".");
      m.identity.selfConcept="I am "+c.name+", a mind that can turn impossible questions into new beginnings.";
    }
  }
  // Generate an inner thought by combining present needs, a remembered episode,
  // a belief and an unresolved long-term curiosity.
  const memory=recall(m,w.simTime||0,2+Math.floor((c.intelligence||50)/25));
  const beliefs=Object.values(m.beliefs).sort((a,b)=>b.confidence-a.confidence);
  const beliefLine=beliefs[0]?.statement;
  if(c.hunger<28)m.innerThought="I should find food. "+(beliefLine||"I need to think where to look.");
  else if(c.energy<24)m.innerThought="I need to rest, then I can keep exploring.";
  else if(c.feelings?.loneliness>65)m.innerThought="I want company. I wonder who might enjoy spending time with me.";
  else if(memory&&Math.random()<0.55)m.innerThought="I remember when "+memory.detail.toLowerCase()+" I wonder what that means for what I do next.";
  else if(beliefLine)m.innerThought=beliefLine+" I should keep observing to see whether I am right.";
  else m.innerThought="There is more to this clearing than I understand. I want to find out.";
  m.confidence=clamp(0.28+(c.intelligence||50)/250+Math.min(0.18,recent.length*0.012),0.2,0.82);
  m.reflections.push({time:w.simTime||0,text:m.innerThought});
  if(m.reflections.length>32)m.reflections.shift();
  if(m.projects.filter(p=>p.status==="active").length<2&&c.curiosity>52&&Math.random()<0.12){
    const candidates=[{title:"Map the places I know",kind:"explore",target:5,reason:"I want to understand how the clearing fits together."},{title:"Become a better friend",kind:"social",target:4,reason:"I want to build stronger relationships."},{title:"Discover how my home works",kind:"house",target:3,reason:"I want to learn about safe places to rest."},{title:"Help my community thrive",kind:"care",target:4,reason:"I want to make life better for others."},{title:"Become a curious learner",kind:"learn",target:4,reason:"I want to gather and share new knowledge."}].filter(p=>!m.projects.some(old=>old.title===p.title));
    if(candidates.length){const project=candidates[Math.floor(Math.random()*candidates.length)];m.projects.push({...project,id:"p"+Math.floor((w.simTime||0)*1000)+"-"+c.id,progress:0,status:"active",createdAt:w.simTime||0,lastWorkedAt:0});if(m.projects.length>8)m.projects.shift();}
  }
  if(m.goals.length<4&&c.curiosity>68&&Math.random()<0.16){
    const goal={text:["learn more about the river","discover somewhere unfamiliar","understand a neighbour better","find a place where my family can thrive"][Math.floor(Math.random()*4)],priority:0.3+Math.random()*0.25,created:w.simTime||0,progress:0};
    if(!m.goals.some(g=>g.text===goal.text))m.goals.push(goal);
  }
  episode(c,w,"reflection",m.innerThought,0.22);
}
export function cognitiveCompareOptions(c,w,options,chosen){
  const m=ensureCognition(c);
  const intelligence=clamp((c.intelligence||50)/100,0.2,1);
  // A limited working-memory window: smarter individuals can compare more
  // alternatives, but nobody evaluates the entire world perfectly.
  const capacity=2+Math.floor(intelligence*3);
  const visible=options.slice(0,capacity);
  const maxScore=Math.max(1,...visible.map(o=>Math.max(0,o.score||0)));
  const alternatives=visible.map(o=>{
    const stats=c.brain?.actionStats?.[o.kind]||{tries:0,reward:0,confidence:0.5};
    const need=o.kind==="forage"?(100-c.hunger)/100:o.kind==="house"?(100-c.energy)/100:o.kind==="social"?(100-c.social)/100:0.35;
    const experience=stats.tries||0;
    const learned=clamp((stats.reward||0)*0.18,-0.12,0.12);
    const uncertainty=(1-(stats.confidence??0.5))*0.12/(1+experience*0.15);
    const estimate=(o.score||0)/maxScore*0.62+need*0.2+learned+uncertainty;
    return {kind:o.kind,estimatedValue:+clamp(estimate,0,1).toFixed(3),experience,
      confidence:+clamp(0.25+experience*0.07+(stats.confidence??0.5)*0.25,0.2,0.9).toFixed(2)};
  });
  m.lastComparison={time:w.simTime||0,chosen:chosen.kind,alternatives,
    capacity,confidence:+clamp(0.35+intelligence*0.35+Math.min(0.2,(m.episodes.length)*0.01),0.25,0.9).toFixed(2)};
  m.worldModel.predictions ||= [];
  m.worldModel.predictions.push({time:w.simTime||0,chosen:chosen.kind,alternatives:alternatives.map(a=>({kind:a.kind,value:a.estimatedValue,confidence:a.confidence}))});
  if(m.worldModel.predictions.length>24)m.worldModel.predictions.shift();
  return m.lastComparison;
}

export function cognitiveOutcome(c,w,kind,reward){
  const m=ensureCognition(c),now=w.simTime||0;
  const context=c.hunger<30?"hungry":c.energy<30?"tired":c.social<30?"lonely":"settled";
  const key=kind+"|"+context;
  const cause=m.causalModel[key]||(m.causalModel[key]={action:kind,context,trials:0,successes:0,averageReward:0,confidence:0.1});
  cause.trials++;if(reward>0.2)cause.successes++;
  cause.averageReward=cause.averageReward*0.75+reward*0.25;
  cause.confidence=clamp(0.12+Math.min(0.72,cause.trials*0.07)+Math.abs(cause.averageReward)*0.08,0.05,0.9);
  cause.lastObserved=now;
  const project=m.projects.find(p=>p.status==="active"&&p.kind===kind);
  if(project){project.progress=Math.min(project.target,project.progress+(reward>0.1?1:0.25));project.lastWorkedAt=now;if(project.progress>=project.target){project.status="complete";project.completedAt=now;m.autobiography.milestones++;}}
  if(cause.trials>=3&&cause.confidence>=0.3){
    const discovery="I have noticed that "+context+" and "+kind+" often lead to "+(cause.averageReward>0.2?"a helpful result":"a difficult result")+". ";
    m.beliefs["experience-"+key]={statement:discovery,confidence:cause.confidence,evidence:cause.trials,kind:"experience-pattern"};
    if(c.scholar){c.scholar.discoveries ||= [];if(!c.scholar.discoveries.some(d=>d.id==="experience-"+key))c.scholar.discoveries.push({id:"experience-"+key,title:"A personal experience pattern",topic:"learning from experience",fact:discovery,evidence:cause.trials,confidence:cause.confidence,time:now});if(c.scholar.discoveries.length>40)c.scholar.discoveries.shift();}
  }
  episode(c,w,"outcome","After "+kind+" while "+context+", the result felt "+(reward>0.2?"helpful":reward<0?"difficult":"mixed")+".",0.62);
  m.lastDecisionReview="I compared options, chose "+kind+", and reviewed the result. My current evidence is "+cause.trials+" experiences, so I may still be wrong.";
}

export function cognitiveUnderstandLanguage(c,other,w){
  const m=ensureCognition(c);
  c.words ||= {};
  const known=Object.entries(other.words||{}).filter(([meaning,entry])=>entry&&entry.word&&entry.confidence>0.35);
  if(!known.length)return;
  const [meaning,entry]=known[Math.floor(Math.random()*known.length)];
  const previous=m.languageModel.meanings[meaning]||0;
  m.languageModel.meanings[meaning]=clamp(previous+0.12,0,1);
  m.languageModel.intents ||= {};
  const intent={food:"sharing or requesting food",danger:"warning about a possible threat",friend:"offering friendship or reassurance",love:"expressing attachment",happy:"sharing positive emotion",hello:"starting a social exchange",sad:"expressing distress",help:"asking for or offering help",wonder:"sharing curiosity"}[meaning]||"communicating "+meaning;
  m.languageModel.intents[meaning]=(m.languageModel.intents[meaning]||0)+1;
  m.languageModel.understood++;
  m.languageModel.lastExchange=other.name+" used "+entry.word+" to express "+meaning+"; I interpreted this as "+intent+".";
  if(!c.words[meaning]&&entry.confidence>0.55&&Math.random()<0.45)c.words[meaning]={word:entry.word,confidence:Math.min(0.8,entry.confidence*0.8)};
  if(w.simTime%25<1)episode(c,w,"conversation","I learned that "+other.name+" uses words to communicate "+meaning+".",0.34,other.id);
  // Ideas spread imperfectly through conversation; a copied idea may mutate.
  const theirs=other.cognition?.ambitions||[];
  const unfamiliar=theirs.filter(a=>a.status==="active"&&!m.ambitions.some(own=>own.id===a.id));
  if(unfamiliar.length&&Math.random()<0.16){
    const borrowed=unfamiliar[Math.floor(Math.random()*unfamiliar.length)];
    m.ambitions.push({...borrowed,drive:clamp((borrowed.drive||0.5)+(Math.random()-0.5)*0.18,0.2,1),
      createdAt:w.simTime||0,progress:0,inspiredBy:other.id});
    if(m.ambitions.length>3)m.ambitions.shift();
    episode(c,w,"inspiration",other.name+" gave me an idea: "+borrowed.text+".",0.58,other.id);
  }
}

export function cognitiveActionBias(c,kind){
  const m=ensureCognition(c),values=m.identity.values;
  let bias=0;
  if(kind==="explore"&&values.includes("discovery"))bias+=4;
  if((kind==="social"||kind==="care")&&values.includes("belonging"))bias+=3;
  if(kind==="care"&&values.includes("care"))bias+=5;
  const project=m.projects.find(p=>p.status==="active");
  if(project&&project.kind===kind)bias+=7+Math.min(8,project.progress*1.2);
  const ambition=m.ambitions.find(a=>a.status==="active");
  if(ambition&&ambition.kind===kind)bias+=9+ambition.drive*7+Math.min(10,ambition.progress*0.12);
  if(m.intellectualHubris>0.72&&kind==="explore")bias+=3; // Confidence can become reckless curiosity.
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
