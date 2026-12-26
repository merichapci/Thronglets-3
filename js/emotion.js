// Functional artificial body and emotion model. Simulated states, not sentience.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function ensureEmotion(c){
 c.emotion ||= {}; const e=c.emotion;
 e.body ||= {hunger:0,fatigue:0,discomfort:0,safety:1,connection:0};
 e.affect ||= {contentment:0.5,distress:0,affection:0,trust:0.25,anticipation:0.2};
 e.attachments ||= {}; e.history ||= []; e.lastSignals ||= {};
 e.lastUpdate=e.lastUpdate||0;
 e.selfModel ||= "I am learning what helps me feel safe, well and connected.";
 return e;
}
function record(e,time,kind,detail,intensity){
 const last=e.history[e.history.length-1];
 if(last&&last.kind===kind&&time-last.time<14)return;
 e.history.push({time,kind,detail,intensity});
 if(e.history.length>36)e.history.shift();
}
export function emotionalCycle(c,w,dt){
 const e=ensureEmotion(c),b=e.body,a=e.affect,f=c.feelings||{};
 const hunger=1-(c.hunger||0)/100, fatigue=1-(c.energy||0)/100;
 const loneliness=(f.loneliness||0)/100, grief=(f.sadness||0)/100;
 const fear=(f.fear||0)/100, comfort=(f.comfort||0)/100;
 const partner=c.partnerId&&w.creatures.find(o=>o.id===c.partnerId);
 const nearby=w.creatures.filter(o=>o.id!==c.id&&Math.hypot(o.x-c.x,o.y-c.y)<2.4);
 const close=nearby.reduce((best,o)=>Math.max(best,(c.friends?.[o.id]||0)/100),0);
 b.hunger=hunger;b.fatigue=fatigue;b.connection=1-loneliness;
 b.safety=1-Math.max(fear,grief*0.65);
 b.discomfort=Math.max(hunger>0.82?(hunger-0.82)*2.2:0,fatigue>0.9?(fatigue-0.9)*1.7:0,(c.painSignal||0)/100);
 const attachment=partner?0.72:close>0.2?Math.min(0.65,close):0;
 a.affection=clamp(a.affection+(attachment-a.affection)*Math.min(1,dt*0.035),0,1);
 a.trust=clamp(a.trust+((c.caretakerBond?.bond||0)/100-a.trust)*Math.min(1,dt*0.018),0,1);
 const strain=clamp(hunger*0.42+fatigue*0.25+loneliness*0.18+grief*0.15,0,1);
 const relief=clamp(comfort*0.3+(1-hunger)*0.35+(1-fatigue)*0.2+close*0.15,0,1);
 a.distress=clamp(a.distress+(strain-relief-a.distress)*Math.min(1,dt*0.12),0,1);
 a.contentment=clamp(a.contentment+((1-strain+relief)/2-a.contentment)*Math.min(1,dt*0.08),0,1);
 a.anticipation=clamp(a.anticipation+((c.curiosity||50)/100-a.anticipation)*Math.min(1,dt*0.025),0,1);
 if(b.discomfort>0.3&&(!e.lastSignals.discomfort||w.simTime-e.lastSignals.discomfort>18)){
  e.lastSignals.discomfort=w.simTime||0;
  record(e,w.simTime||0,"distress",hunger>0.82?"My body is asking urgently for food.":"I feel worn down and need recovery.",b.discomfort);
 }
 if(partner&&attachment>0.5&&(!e.lastSignals.attachment||w.simTime-e.lastSignals.attachment>35)){
  e.lastSignals.attachment=w.simTime||0;e.attachments[partner.id]=clamp((e.attachments[partner.id]||0)+0.025,0,1);
  record(e,w.simTime||0,"attachment","I feel especially connected to "+partner.name+".",attachment);
 }
 if(c.hunger>65&&c.energy>55&&c.social>55&&a.distress<0.2&&(!e.lastSignals.relief||w.simTime-e.lastSignals.relief>30)){
  e.lastSignals.relief=w.simTime||0;record(e,w.simTime||0,"relief","My needs are being met. I feel settled.",0.7);
 }
 e.selfModel=b.discomfort>0.55?"I need to care for my body and find relief.":a.distress>0.65?"I am under strain and should seek safety or company.":a.affection>0.55?"My relationships matter to me; I want to stay connected.":a.contentment>0.7?"I feel settled and have room to explore.":"I am learning which experiences help me thrive.";
 e.lastUpdate=w.simTime||0;
}
