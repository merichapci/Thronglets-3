// A small, curated learning library. Facts are explicit source material;
// creatures practise curiosity, evidence tracking and peer teaching around it.
export const LESSONS=[
 {id:"cell",topic:"biology",title:"Living things are made of cells",fact:"Cells are tiny living units. Many organisms are made of one cell; humans are made of many specialised cells.",question:"What might cells need to keep working?",test:"Compare what a living cell needs with what a whole organism needs."},
 {id:"dna",topic:"biology",title:"DNA carries inherited instructions",fact:"DNA stores biological instructions. Children inherit combinations of genetic material from their biological parents.",question:"Why are offspring similar to, but not identical to, their parents?",test:"Compare inherited traits across several generations in the colony."},
 {id:"organs",topic:"human biology",title:"Organs work together",fact:"The heart moves blood, lungs exchange gases, the brain processes information, and the digestive system breaks down food.",question:"How do different organs cooperate to keep a human alive?",test:"Trace how food, oxygen and signals support the body."},
 {id:"homeostasis",topic:"human biology",title:"Bodies regulate internal conditions",fact:"Homeostasis keeps conditions such as temperature, water balance and blood glucose within workable ranges.",question:"Why might a body need to detect changes inside itself?",test:"Look for feedback loops that counter a change."},
 {id:"neurons",topic:"neuroscience",title:"Nervous systems carry information",fact:"Neurons communicate using electrical and chemical signals. Nervous systems help organisms sense, learn and coordinate actions.",question:"How could information from a sense change behaviour?",test:"Map a stimulus, a signal, a decision and an action."},
 {id:"evolution",topic:"evolution",title:"Populations change across generations",fact:"Evolution is change in inherited characteristics of populations over generations. Natural selection is one process that can cause such change.",question:"How could a useful inherited variation become more common?",test:"Compare inherited traits and reproductive outcomes over generations."},
 {id:"ecosystem",topic:"ecology",title:"Life is connected in ecosystems",fact:"Organisms interact with one another and with their physical environment. Energy and nutrients move through ecosystems.",question:"What happens when one part of an ecosystem changes?",test:"Draw a food web and predict indirect effects."},
 {id:"microbes",topic:"biology",title:"Microorganisms are diverse",fact:"Bacteria, archaea and microscopic eukaryotes are diverse forms of life. Many microbes are essential to ecosystems and human health.",question:"Why are tiny organisms important even when we cannot see them?",test:"Find examples of microbes helping recycle nutrients or digest food."},
 {id:"gravity",topic:"physics",title:"Gravity attracts masses",fact:"Gravity is an interaction between masses. On Earth it gives objects weight and influences their motion.",question:"How does gravity affect objects when they are dropped?",test:"Predict and compare the motion of objects released from the same height."},
 {id:"atoms",topic:"chemistry",title:"Matter is made of atoms",fact:"Ordinary matter is made from atoms. Atoms can join into molecules, and chemical reactions rearrange atoms.",question:"How can new substances form while atoms are conserved?",test:"Track atoms before and after a simple reaction model."},
 {id:"water",topic:"earth science",title:"Water cycles through environments",fact:"Water evaporates, condenses and falls as precipitation, moving between oceans, land, air and living things.",question:"How does the Sun help drive the water cycle?",test:"Model evaporation, condensation and precipitation."},
 {id:"humans",topic:"human life",title:"Humans are social mammals",fact:"Humans are mammals. They learn language and culture, cooperate in groups and depend on biological and social systems.",question:"How do learning and cooperation shape human societies?",test:"Compare how knowledge spreads through families and communities."}
];
export function ensureScholar(c){
 c.scholar ||= {knowledge:{},interests:[],questions:[],hypotheses:[],experiments:[],discoveries:[],lessonsCompleted:0,nextStudyAt:0,lastLesson:null};
 const s=c.scholar;s.knowledge ||= {};s.interests ||= [];s.questions ||= [];s.hypotheses ||= [];s.experiments ||= [];s.discoveries ||= [];
 return s;
}
export function ensureScience(w){
 w.science ||= {library:{},discoveries:[],researchCount:0,sharedLessons:0};
 w.science.library ||= {};w.science.discoveries ||= [];
 for(const c of w.creatures||[])ensureScholar(c);
 return w.science;
}
export function studyCycle(w,c,dt){
 const s=ensureScholar(c),science=ensureScience(w),now=w.simTime||0;
 if(now<(s.nextStudyAt||0))return;
 s.nextStudyAt=now+Math.max(28,82-(c.curiosity||50)*0.42);
 const available=LESSONS.filter(l=>!s.knowledge[l.id]||s.knowledge[l.id].mastery<3);
 if(!available.length)return;
 available.sort((a,b)=>{
  const ai=(s.interests.includes(a.topic)?5:0)+(a.topic===s.lastTopic?-2:0)+Math.random()*2;
  const bi=(s.interests.includes(b.topic)?5:0)+(b.topic===s.lastTopic?-2:0)+Math.random()*2;
  return bi-ai;
 });
 const lesson=available[0],old=s.knowledge[lesson.id]||{mastery:0,evidence:0};
 old.mastery=Math.min(3,old.mastery+1);old.evidence=(old.evidence||0)+1;old.lastStudied=now;
 old.fact=lesson.fact;old.topic=lesson.topic;old.title=lesson.title;s.knowledge[lesson.id]=old;
 s.lastLesson=lesson.id;s.lastTopic=lesson.topic;s.lessonsCompleted++;
 if(!s.interests.includes(lesson.topic))s.interests.push(lesson.topic);
 if(s.interests.length>5)s.interests.shift();
 const question={text:lesson.question,lesson:lesson.id,time:now,status:"open"};
 s.questions.push(question);if(s.questions.length>8)s.questions.shift();
 s.hypotheses.push({text:"I think this may be explained by: "+lesson.test,lesson:lesson.id,time:now,confidence:0.35+old.mastery*0.12});
 if(s.hypotheses.length>8)s.hypotheses.shift();
 const prior=science.library[lesson.id]||{title:lesson.title,topic:lesson.topic,learners:0,mastery:0};
 prior.learners++;prior.mastery=Math.max(prior.mastery,old.mastery);prior.fact=lesson.fact;
 science.library[lesson.id]=prior;science.researchCount++;
 if(!science.discoveries.some(d=>d.lesson===lesson.id)){
  science.discoveries.push({lesson:lesson.id,title:lesson.title,topic:lesson.topic,by:c.name,time:now});
  if(science.discoveries.length>24)science.discoveries.shift();
 }
 // Nearby peers can learn a known lesson through conversation, not instant omniscience.
 const peer=w.creatures.filter(o=>o.id!==c.id&&Math.hypot(o.x-c.x,o.y-c.y)<2.2)
  .filter(o=>!o.scholar?.knowledge?.[lesson.id]||o.scholar.knowledge[lesson.id].mastery<old.mastery);
 if(peer.length&&Math.random()<0.28){
  const other=peer[Math.floor(Math.random()*peer.length)],os=ensureScholar(other);
  os.knowledge[lesson.id]={...old,mastery:Math.max(1,old.mastery-1),evidence:1,lastStudied:now};
  os.lastLesson=lesson.id;science.sharedLessons++;
 }
 if(c.journal){c.journal.push("I studied "+lesson.title+". I wonder: "+lesson.question);if(c.journal.length>35)c.journal.shift();}
 if(w.log){w.log.unshift({text:"🔬 "+c.name+" studied "+lesson.title+" ("+lesson.topic+").",time:now});if(w.log.length>100)w.log.length=100;}
}
