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

 // Mathematics pathway: foundations through algebra, geometry and data.
 {id:"math-count",topic:"mathematics",title:"Counting and place value",fact:"Our number system uses ten digits. A digit's position gives its value: in 352, the 3 means three hundreds, the 5 means five tens and the 2 means two ones.",question:"Why does the position of a digit change its value?",test:"Build numbers from hundreds, tens and ones, then compare them."},
 {id:"math-add",topic:"mathematics",title:"Addition and subtraction",fact:"Addition combines quantities. Subtraction finds a difference or removes a quantity. They are inverse operations: if 8 + 5 = 13, then 13 - 5 = 8.",question:"How can subtraction check an addition?",test:"Solve a total in two ways and use the inverse operation to check."},
 {id:"math-multiply",topic:"mathematics",title:"Multiplication and division",fact:"Multiplication is repeated equal groups. Division shares into equal groups or asks how many groups fit. They are inverse operations.",question:"How are multiplication and division connected?",test:"Represent 4 groups of 3, then share 12 into groups of 3."},
 {id:"math-fractions",topic:"mathematics",title:"Fractions describe parts of a whole",fact:"A fraction has a numerator and denominator. The denominator tells how many equal parts make a whole; the numerator counts how many parts are selected.",question:"Why must the parts be equal for a fraction?",test:"Show one half and two quarters, and explain why they are equal."},
 {id:"math-decimals",topic:"mathematics",title:"Decimals and percentages",fact:"Decimals use place value to represent parts of a whole. One tenth is 0.1 and one hundredth is 0.01. A percentage means a number of parts per hundred.",question:"How can 0.5, one half and 50% describe the same amount?",test:"Convert simple tenths and halves between fractions, decimals and percentages."},
 {id:"math-ratio",topic:"mathematics",title:"Ratios and proportion",fact:"A ratio compares quantities. Equivalent ratios preserve the same relationship, such as 1:2 and 2:4.",question:"How can a recipe be enlarged without changing its proportions?",test:"Scale both parts of a ratio by the same factor."},
 {id:"math-algebra",topic:"mathematics",title:"Algebra uses symbols for unknowns",fact:"An algebraic variable stands for a number. An equation says two expressions have the same value. The same operation on both sides preserves equality.",question:"How can we find an unknown while keeping an equation balanced?",test:"Solve x + 4 = 11 by doing the inverse operation to both sides."},
 {id:"math-geometry",topic:"mathematics",title:"Shapes, angles and geometry",fact:"Geometry studies shapes, sizes, positions and space. A triangle has three sides; angles measure turns. A right angle is 90 degrees.",question:"What properties can distinguish one shape from another?",test:"Classify shapes by sides and angles, and find missing angles in simple examples."},
 {id:"math-measure",topic:"mathematics",title:"Measurement and units",fact:"Measurement compares a quantity with a standard unit. Length, area, volume, mass and time use different units; conversions must preserve the quantity.",question:"Why do we need shared standard units?",test:"Measure a length in centimetres and convert it to metres."},
 {id:"math-patterns",topic:"mathematics",title:"Patterns and sequences",fact:"A sequence follows a rule. A constant difference creates an arithmetic sequence; for example 3, 6, 9, 12 increases by 3 each time.",question:"How can you predict a later term from a pattern?",test:"Describe the rule and find the next two terms."},
 {id:"math-statistics",topic:"mathematics",title:"Statistics and data",fact:"Statistics helps describe and interpret data. The mean is the total divided by the count; the median is the middle value when data are ordered.",question:"When might the median describe a typical value better than the mean?",test:"Compare mean and median for a data set containing an extreme value."},
 {id:"math-probability",topic:"mathematics",title:"Probability and uncertainty",fact:"Probability measures how likely an event is, from 0 for impossible to 1 for certain. For equally likely outcomes, probability is favourable outcomes divided by all outcomes.",question:"Why does a fair coin have a one-half chance of landing heads?",test:"List equally likely outcomes and calculate a simple probability."},
 {id:"humans",topic:"human life",title:"Humans are social mammals",fact:"Humans are mammals. They learn language and culture, cooperate in groups and depend on biological and social systems.",question:"How do learning and cooperation shape human societies?",test:"Compare how knowledge spreads through families and communities."},
 // Religious literacy pathway: comparative, respectful and non-devotional.
 {id:"religion-worldviews",topic:"religion and worldviews",title:"What are religions and worldviews?",fact:"Religions and worldviews are ways people make sense of life, meaning, values and the world. Some include belief in one or more gods; others do not. People within the same tradition may disagree.",question:"What kinds of questions do religions and worldviews try to explore?",test:"Compare how different people answer questions about meaning, belonging and how to live."},
 {id:"religion-christianity",topic:"religion and worldviews",title:"An introduction to Christianity",fact:"Christianity is a diverse religion centred on the life and teachings of Jesus Christ. Christians use the Bible as a sacred collection of texts, and Christian communities include many denominations and traditions.",question:"What do Christian communities share, and how do their practices differ?",test:"Explore examples of Christian worship, festivals and community life without assuming all Christians practise in the same way."},
 {id:"religion-islam",topic:"religion and worldviews",title:"An introduction to Islam",fact:"Islam is a monotheistic religion: Muslims believe in one God, called Allah in Arabic, and regard the Qur'an as their central sacred text. Muslims are diverse, with different communities, cultures and interpretations.",question:"How can shared beliefs be expressed in different cultures?",test:"Learn about prayer, charity, fasting during Ramadan and the diversity of Muslim communities."},
 {id:"religion-hinduism",topic:"religion and worldviews",title:"An introduction to Hindu traditions",fact:"Hinduism includes a wide range of Indian religious and philosophical traditions. Ideas and practices vary; they can include dharma, karma, rebirth, devotion and different understandings of the divine.",question:"Why is it difficult to describe a large family of traditions with one simple definition?",test:"Compare different Hindu practices and explanations of the divine, noting their variety."},
 {id:"religion-buddhism",topic:"religion and worldviews",title:"An introduction to Buddhism",fact:"Buddhism is a family of traditions rooted in the teachings associated with the Buddha. Many Buddhist paths explore suffering, its causes, ethical conduct, meditation and wisdom; beliefs and practices differ between schools.",question:"How do Buddhist teachings approach suffering and compassion?",test:"Explore the Four Noble Truths and compare practices across Buddhist traditions."},
 {id:"religion-judaism",topic:"religion and worldviews",title:"An introduction to Judaism",fact:"Judaism is an ancient monotheistic religion and a diverse peoplehood and tradition. The Torah is central to Jewish religious life, alongside a rich history of interpretation, practice and community.",question:"How can shared texts and traditions shape a community over generations?",test:"Explore examples of Jewish festivals, study and practices while recognising differences among Jewish communities."},
 {id:"religion-sikhism",topic:"religion and worldviews",title:"An introduction to Sikhism",fact:"Sikhism began in the Punjab region of South Asia with Guru Nanak and the Sikh Gurus. Sikhs believe in one God; the Guru Granth Sahib is their central scripture. Seva, or selfless service, is an important value.",question:"How can service to others express a religious value?",test:"Learn about seva, equality and the role of the gurdwara in Sikh community life."},
 {id:"religion-indigenous",topic:"religion and worldviews",title:"Indigenous spiritual traditions",fact:"Indigenous peoples around the world have many distinct spiritual traditions, histories and relationships with land, ancestors and community. There is no single Indigenous religion, and traditions should be understood in their own cultural contexts.",question:"Why is it important not to treat many different peoples as if they had one belief system?",test:"Study a specific community using sources created by that community and respect what is private or sacred."},
 {id:"religion-secular",topic:"religion and worldviews",title:"Non-religious worldviews",fact:"Many people are non-religious. Atheists do not believe in gods; agnostics consider whether gods exist to be unknown or unknowable. Secular humanists often emphasise reason, compassion and human wellbeing. Individuals vary.",question:"How can people build meaning and make ethical decisions without religious belief?",test:"Compare different non-religious approaches to meaning, evidence and moral choices."},
 {id:"religion-ethics",topic:"religion and worldviews",title:"Ethics, values and moral questions",fact:"Religious and non-religious traditions offer different ways to think about right and wrong. People may draw on compassion, duties, consequences, rights, virtues, sacred teachings or reason, and may reach different conclusions.",question:"How can two thoughtful people disagree about a difficult moral question?",test:"Consider a dilemma from several viewpoints and explain the reasons behind each response."},
 {id:"religion-dialogue",topic:"religion and worldviews",title:"Respectful dialogue and freedom of belief",fact:"People have freedom of thought, conscience and religion, including the freedom to change beliefs or have no religion. Respectful dialogue means listening carefully, asking fair questions and not pressuring or discriminating against others.",question:"How can a community make room for people with different beliefs?",test:"Practise describing a viewpoint fairly before agreeing or disagreeing with it."}

];

export function makeMathExercise(){
 const r=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
 const kind=["addition","subtraction","multiplication","division","fractions","algebra","geometry","sequence","mean"][r(0,8)];
 let a,b,answer,question,working;
 if(kind==="addition"){a=r(12,89);b=r(11,79);answer=a+b;question=a+" + "+b+" = ?";working="Add the tens and ones: "+a+" + "+b+" = "+answer+".";}
 else if(kind==="subtraction"){a=r(35,99);b=r(11,a-1);answer=a-b;question=a+" − "+b+" = ?";working="Find the difference: "+a+" − "+b+" = "+answer+".";}
 else if(kind==="multiplication"){a=r(2,12);b=r(2,12);answer=a*b;question=a+" × "+b+" = ?";working="Count "+a+" groups of "+b+": "+a+" × "+b+" = "+answer+".";}
 else if(kind==="division"){b=r(2,12);answer=r(2,12);a=b*answer;question=a+" ÷ "+b+" = ?";working="Share "+a+" into "+b+" equal groups: "+a+" ÷ "+b+" = "+answer+".";}
 else if(kind==="fractions"){a=r(1,4);answer=a/4;question="What is "+a+"/4 as a decimal?";working=a+"/4 means "+a+" divided by 4, which is "+answer+".";}
 else if(kind==="algebra"){a=r(2,15);b=r(3,18);answer=b-a;question="If x + "+a+" = "+b+", what is x?";working="Subtract "+a+" from both sides: x = "+b+" − "+a+" = "+answer+".";}
 else if(kind==="geometry"){a=r(25,80);b=r(25,80);answer=180-a-b;question="A triangle has angles "+a+"° and "+b+"°. What is the third angle?";working="Angles in a triangle total 180°: 180 − "+a+" − "+b+" = "+answer+"°.";}
 else if(kind==="sequence"){a=r(2,9);b=r(2,7);answer=a+4*b;question:"";question="Continue the sequence "+[a,a+b,a+2*b,a+3*b].join(", ")+", __";working="The pattern adds "+b+" each time, so the next term is "+answer+".";}
 else {const values=[r(1,9),r(1,9),r(1,9)];answer=(values[0]+values[1]+values[2])/3;question="Find the mean of "+values.join(", ")+".";
 working="Add the values and divide by 3: ("+values.join(" + ")+") ÷ 3 = "+answer+".";}
 return {kind,question,answer,working};
}

export function ensureScholar(c){
 c.scholar ||= {knowledge:{},interests:[],questions:[],hypotheses:[],experiments:[],discoveries:[],collaborations:[],lessonsCompleted:0,nextStudyAt:0,lastLesson:null};
 const s=c.scholar;s.knowledge ||= {};s.interests ||= [];s.questions ||= [];s.hypotheses ||= [];s.experiments ||= [];s.discoveries ||= [];s.collaborations ||= [];
 return s;
}
export function ensureScience(w){
 w.science ||= {library:{},discoveries:[],researchCount:0,sharedLessons:0,projects:[]};
 w.science.library ||= {};w.science.discoveries ||= [];w.science.projects ||= [];
 for(const p of w.science.projects){
  p.contributors ||= [];p.findings ||= [];p.evidence ||= 0;p.status ||= "active";
 }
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
 // Colony research is a shared project: separate learners contribute evidence over time.
 let project=science.projects.find(p=>p.topic===lesson.topic&&p.status==="active");
 if(!project){
  project={id:"research-"+lesson.topic+"-"+Math.floor(now),topic:lesson.topic,title:"Investigate "+lesson.topic,question:lesson.question,contributors:[],evidence:0,findings:[],status:"active",createdAt:now};
  science.projects.push(project);
  if(science.projects.length>18)science.projects.shift();
 }
 if(!project.contributors.includes(c.id))project.contributors.push(c.id);
 project.evidence++;
 project.findings.push({by:c.name,lesson:lesson.id,mastery:old.mastery,time:now});
 if(project.findings.length>30)project.findings.shift();
 s.collaborations.push({projectId:project.id,topic:lesson.topic,role:"contributor",time:now});
 if(s.collaborations.length>24)s.collaborations.shift();
 // Nearby learners with a related interest join the investigation and exchange evidence.
 const collaborators=w.creatures.filter(o=>o.id!==c.id&&Math.hypot(o.x-c.x,o.y-c.y)<4&&
   ((o.scholar?.interests||[]).includes(lesson.topic)||o.scholar?.knowledge?.[lesson.id]));
 for(const partner of collaborators.slice(0,3)){
  const ps=ensureScholar(partner);
  if(!project.contributors.includes(partner.id))project.contributors.push(partner.id);
  if(!ps.collaborations.some(x=>x.projectId===project.id))ps.collaborations.push({projectId:project.id,topic:lesson.topic,role:"collaborator",time:now});
  if(ps.collaborations.length>24)ps.collaborations.shift();
 }
 if(project.evidence>=8&&project.status==="active"){
  project.status="finding recorded";
  project.conclusion="The colony has gathered several pieces of evidence about "+lesson.topic+". The findings are useful clues, not proof of a universal rule.";
  science.discoveries.push({lesson:"project-"+project.id,title:project.title,topic:lesson.topic,by:project.contributors.length+" collaborators",time:now});
  if(science.discoveries.length>40)science.discoveries.shift();
 }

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
 if(lesson.topic==="mathematics"){
  const exercise=makeMathExercise();s.math ||= {practice:0,solved:0,lastExercise:null,skills:{}};
  s.math.practice++;s.math.lastExercise={...exercise,time:now};
  s.math.skills[exercise.kind]=(s.math.skills[exercise.kind]||0)+1;
  if(exercise.kind==="addition"||exercise.kind==="subtraction"||exercise.kind==="multiplication"||exercise.kind==="division"||exercise.kind==="algebra")s.math.solved++;
  if(c.journal){c.journal.push("I practised maths: "+exercise.question+" The worked solution is "+exercise.answer+".");if(c.journal.length>35)c.journal.shift();}
 }
 if(c.journal){c.journal.push("I studied "+lesson.title+". I wonder: "+lesson.question);if(c.journal.length>35)c.journal.shift();}
 if(w.log){w.log.unshift({text:"🔬 "+c.name+" studied "+lesson.title+" ("+lesson.topic+").",time:now});if(w.log.length>100)w.log.length=100;}
}
