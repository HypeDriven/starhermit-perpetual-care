// Persistent hospital policy, professional development, research and contracts.
// Navigation and clinical flow live in model.js; this module changes only data.
import {ROOM_TYPES,EQUIPMENT,STAFF_TYPES,CONDITIONS,WARD_THEMES,EXAM_OPTIONS,OUTREACH_MISSIONS,CAMPAIGN_SITES} from './catalogue.js';
import {initializeOperations,operationsSaveValid,SUPPLIES,stockCapacity} from './operations.js';

export const YEAR_DAYS=5;

export const RESEARCH={
 protocols:{name:'Diagnostic protocols',cost:2200,work:90,description:'+7% diagnostic confidence throughout the hospital.'},
 formulary:{name:'Better medicines',cost:3400,work:130,requires:['protocols'],description:'+6% treatment success and 15% faster pharmacy care.'},
 engineering:{name:'Reliable machines',cost:3000,work:110,description:'35% less machine wear; unlocks level III and IV room refits.'},
 training:{name:'Teaching hospital',cost:2800,work:100,requires:['protocols'],description:'Staff train 35% faster and gain experience twice as quickly.'},
 hospitality:{name:'Patient hospitality',cost:2000,work:95,description:'Amenities restore more comfort; queuing patients lose patience 20% slower.'},
 precision:{name:'Precision medicine',cost:5000,work:160,requires:['formulary','engineering'],cures:16,description:'+5% success in advanced departments; thorough diagnoses are faster.'},
};
export const TRAITS={
 steady:{name:'Steady hands',description:'+3% treatment success.'},
 quick:{name:'Quick thinker',description:'Works 10% faster.'},
 kind:{name:'People person',description:'Calms nearby waiting patients.'},
 learner:{name:'Fast learner',description:'Trains 40% faster.'},
 tireless:{name:'Tireless',description:'Uses 20% less energy.'},
};
export const POLICY_CHOICES={fees:[80,100,125],queue:['fifo','urgent'],diagnosis:['balanced','thorough','fast'],maintenance:['balanced','preventive','economy']};
export const INSURERS={
 cedar:{name:'Cedar Mutual',department:'pharmacy'},
 harbor:{name:'Harbor Mutual',department:'ward'},
};
const validInsurer=id=>id==null||Object.hasOwn(INSURERS,id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),fail=error=>({ok:false,error});
function record(s,title,text,kind='info'){s.log.unshift({title,text,kind,time:s.time});s.log.length=Math.min(40,s.log.length);}
function spend(s,n){s.cash-=n;s.spent+=n;}
function earn(s,n){s.cash+=n;s.earned+=n;}
const price=n=>'$'+Math.round(n).toLocaleString('en-US');
export function initializeDepth(s){
 s.depthVersion=1;
 s.site??='st_margin';
 s.campaign??={unlocked:['st_margin'],completed:[]};
 if(!s.campaign.unlocked.includes(s.site))s.campaign.unlocked.push(s.site);
 s.siteDeadline??=CAMPAIGN_SITES[s.site]?.deadline??null;
 s.siteFailed??=false;
 s.insurer??=null;s.treatmentPrices??={};
 s.policies={fees:100,queue:'fifo',diagnosis:'balanced',maintenance:'balanced',...s.policies};
 s.research??={completed:[],active:null};s.contract??=null;s.contractsWon??=0;s.contractsFailed??=0;s.contractCooldown??=0;s.contractSequence??=0;
 s.litter??=[];s.litterRevision??=0;s.failedTreatments??=0;s.rating??=s.won?1:0;s.satisfaction??=75;
 s.dayStart??={earned:s.earned,spent:s.spent,cured:s.cured,lost:s.lost};
 s.awardsWon??=0;s.lastAward??=null;
 s.labQueue??=[];s.labSequence??=0;
 s.prefabs??=[];s.prefabSequence??=0;
 s.outreach??=null;s.outreachCompleted??=0;s.outreachSequence??=0;
 s.ambulanceTimer??=60;s.ambulanceSaved??=0;
 s.surge??=null;s.hardCaseCount??=0;
 for(const r of s.rooms){r.level??=0;r.closed??=false;r.upgrading??=0;r.floor??=0;r.theme??='standard';}
 for(const i of s.items)i.floor??=0;
 const traits=Object.keys(TRAITS);
 for(const a of s.staff){a.trait??=traits[a.id%traits.length];a.rank??=0;a.experience??=0;a.morale??=85;a.payBonus??=0;a.training??=null;a.floor??=0;a.outreach??=null;}
 for(const p of s.patients){p.thirst??=25;p.bladder??=20;p.boredom??=15;p.confidence??=0;p.attempts??=0;p.urgency??=1;p.amenity??=null;p.seat??=null;p.bed??=null;p.arrived??=s.time;p.floor??=0;p.boughtGift??=false;p.labTested??=false;p.hardCase??=false;p.examHistory??=[];p.nextExam??=null;p.ambulance??=false;p.ambulanceDeadline??=null;p.surge??=false;}
 return initializeOperations(s);
}
export const researched=(s,id)=>s.research.completed.includes(id);
export const wage=a=>Math.round(STAFF_TYPES[a.type].wage*(1+a.rank*.15+a.payBonus));
export function setPolicy(s,key,value){if(!POLICY_CHOICES[key]?.includes(value))return fail('Choose one of the listed policies.');s.policies[key]=value;record(s,'Policy updated',key==='fees'?'Treatment fees are now '+value+'% of the standard tariff.':key==='queue'?(value==='urgent'?'Urgent patients move to the front of clinical queues.':'Patients are treated in arrival order.'):'The '+key+' policy is now '+value+'.');return {ok:true};}
export function selectInsurer(s,id){
 if(!validInsurer(id))return fail('Choose one of the listed policies.');
 s.insurer=id??null;
 return {ok:true};
}
export function referral(s,eligible,roll){
 const plan=s.insurer&&INSURERS[s.insurer];
 if(!plan)return {condition:eligible[Math.floor(roll*eligible.length)],insurer:null};
 const covered=eligible.filter(c=>c.treatment===plan.department);
 const regular=eligible.filter(c=>c.treatment!==plan.department);
 if(!covered.length)return {condition:regular[Math.floor(roll*regular.length)],insurer:null};
 if(!regular.length)return {condition:covered[Math.floor(roll*covered.length)],insurer:s.insurer};
 if(roll<.75)return {condition:covered[Math.floor(roll/.75*covered.length)],insurer:s.insurer};
 return {condition:regular[Math.floor((roll-.75)/.25*regular.length)],insurer:null};
}
export const TREATMENT_PRICES=[80,100,125,150];
export const treatmentPrice=(s,type)=>s.treatmentPrices?.[type]??100;
export function setTreatmentPrice(s,type,value){
 if(!ROOM_TYPES[type]?.fee)return fail('Choose a department that charges a treatment fee.');
 if(!TREATMENT_PRICES.includes(value))return fail('Choose one of the listed prices.');
 s.treatmentPrices??={};if(value===100)delete s.treatmentPrices[type];else s.treatmentPrices[type]=value;
 record(s,'Price updated',ROOM_TYPES[type].name+' treatment is now '+value+'% of the standard tariff.'+(value>=125?' Patients queuing there will lose patience faster.':''));return {ok:true};
}
// Walkout pressure for a patient waiting on a department whose price is above or below standard.
export function priceStrain(s,type){const v=treatmentPrice(s,type);return v>100?1+(v-100)*.007:v<100?1-(100-v)*.0025:1;}
export function careFee(s,p,roomType){
 const coverage=p.insurer&&roomType!=='gp'?115:100;
 return Math.round(ROOM_TYPES[roomType].fee*s.policies.fees*treatmentPrice(s,roomType)*coverage/1000000);
}
export function researchAvailable(s,id){
 const r=RESEARCH[id];if(!r)return 'Choose a research project.';
 if(researched(s,id))return 'Research complete.';
 if(r.cures&&s.cured<r.cures)return 'Requires '+r.cures+' cures.';
 const missing=(r.requires||[]).filter(p=>!researched(s,p));if(missing.length)return 'First research '+missing.map(p=>RESEARCH[p].name.toLowerCase()).join(' and ')+'.';
 return null;
}
export function startResearch(s,id){
 const why=researchAvailable(s,id);if(why)return fail(why);
 if(s.research.active)return fail('Finish the current project first.');
 const r=RESEARCH[id];if(s.cash<r.cost)return fail('Research funding needs '+price(r.cost)+'.');
 spend(s,r.cost);s.research.active={id,progress:0};record(s,'Research commissioned',r.name+'. A furnished lab and researcher will carry out the work.','good');return {ok:true};
}
export function roomQuality(s,r){const decor=s.items.filter(i=>i.room===r.id&&['plant','radiator'].includes(i.type)).length;return clamp(48+Math.min(24,r.w*r.h*.9)+Math.min(12,decor*4)+(r.level||0)*6,0,100);}
export function upgradeCost(r){return Math.round((1800+ROOM_TYPES[r.type].base*.4)*(1+(r.level||0)*.75));}
export function upgradeRoom(s,id){
 const r=s.rooms.find(r=>r.id===id);if(!r)return fail('Choose a room first.');
 if((r.level||0)>=3)return fail('This room is fully upgraded.');
 if(r.level>=1&&!researched(s,'engineering'))return fail('Research Reliable machines to unlock level III and IV refits.');
 if(r.upgrading>0)return fail('The refit is already underway.');
 if(s.patients.some(p=>p.room===id&&['enter','service'].includes(p.state)))return fail('Pause room intake and finish the current treatment before refitting.');
 if(s.patients.some(p=>p.amenity&&s.items.some(i=>i.id===p.amenity.id&&i.room===id))||s.staff.some(a=>a.resting&&a.restRoom===id))return fail('Pause room intake and wait for the current visitors to leave before refitting.');
 const cost=upgradeCost(r);if(s.cash<cost)return fail('This refit costs '+price(cost)+'.');
 spend(s,cost);r.level=(r.level||0)+1;r.upgrading=12;r.condition=100;s.revision++;
 record(s,'Refit approved',ROOM_TYPES[r.type].name+' upgrade '+r.level+' will be ready in 12 seconds.','good');return {ok:true};
}
export function toggleRoom(s,id){const r=s.rooms.find(r=>r.id===id);if(!r)return fail('Choose a room first.');r.closed=!r.closed;return {ok:true};}
export function trainingCost(a){return 900+700*(a.rank||0);}
export function trainStaff(s,id){
 const a=s.staff.find(a=>a.id===id);if(!a)return fail('Choose an employee.');
 if(a.outreach)return fail('Wait for this employee to return from outreach.');
 if(a.covering)return fail('Finish temporary cover before starting a course.');
 if(a.training)return fail('Training is already in progress.');if(a.rank>=3)return fail('This employee has completed all training.');
 if(s.patients.some(p=>p.room===a.room&&['enter','service'].includes(p.state)))return fail('Let this employee finish their current patient first.');
 const cost=trainingCost(a);if(s.cash<cost)return fail('Training costs '+price(cost)+'.');
 spend(s,cost);a.training={remaining:45+15*a.rank,total:45+15*a.rank};a.resting=false;record(s,'Professional development',a.name+' is attending training. Their room temporarily needs cover.');return {ok:true};
}
export function raisePay(s,id){const a=s.staff.find(a=>a.id===id);if(!a)return fail('Choose an employee.');if(a.payBonus>=.5)return fail('The maximum pay bonus is 50%.');a.payBonus=Math.min(.5,a.payBonus+.1);a.morale=clamp(a.morale+18,0,100);record(s,'A little appreciation',a.name+' receives a permanent 10% pay increase.');return {ok:true};}
export function assignEmployee(s,id,roomId){
 const a=s.staff.find(a=>a.id===id),r=s.rooms.find(r=>r.id===roomId);
 if(!a||!r||ROOM_TYPES[r.type].staff!==a.type)return fail('Choose a room matching this employee’s role.');
 if(a.outreach)return fail('Wait for this employee to return from outreach.');
 if(a.covering)return fail('Finish temporary cover before changing assignments.');
 const current=s.rooms.find(r=>r.id===a.room);
 if(s.patients.some(p=>(p.room===r.id||p.room===current?.id)&&['enter','service'].includes(p.state)))return fail('Wait until both employees have finished their patients.');
 const other=s.staff.find(b=>b.id===r.staff);
 if(other?.outreach)return fail('Wait for the assigned employee to return from outreach.');
 if(current)current.staff=other?.id||null;
 if(other){other.room=current?.id||null;other.path=[];other.routeRevision=-1;other.resting=false;}
 r.staff=a.id;a.room=r.id;a.path=[];a.routeRevision=-1;a.resting=false;return {ok:true};
}
export function diagnosisConfidence(s,r,a){return clamp(.77+(a.skill-1)*.19+(r.level||0)*.025+(roomQuality(s,r)-65)*.001+(researched(s,'protocols')?.07:0)+(s.policies.diagnosis==='thorough'?.07:s.policies.diagnosis==='fast'?-.09:0),.55,.99);}
export function treatmentChance(s,r,a,p){return clamp(.87+(a.skill-1)*.12+(r.level||0)*.022+(a.trait==='steady'?.03:0)+(p.confidence-.8)*.35+(r.condition-70)*.00045+(researched(s,'formulary')?.06:0)+(researched(s,'precision')&&['scanner','surgery'].includes(r.type)?.05:0)-(a.energy<25?.07:0)-(s.cleanliness<65?.06:0)-(r.type==='surgery'?.05:r.type==='scanner'?.02:0),.55,.995);}
export function serviceDuration(s,r){let n=ROOM_TYPES[r.type].time||1;n/=1+(r.level||0)*.12;if(r.type==='gp')n*=s.policies.diagnosis==='thorough'?(researched(s,'precision')?1.08:1.25):s.policies.diagnosis==='fast'?.8:1;if(r.type==='pharmacy'&&researched(s,'formulary'))n*=.85;return n;}
export function queuePriority(s,a,b){if(s.policies.queue==='urgent'){const ua=(a.urgency||1)+(100-a.health)/25,ub=(b.urgency||1)+(100-b.health)/25;if(Math.abs(ua-ub)>.1)return ub-ua;}return a.id-b.id;}
function equipped(s,type){return s.rooms.some(r=>r.type===type&&r.condition>10&&r.staff&&ROOM_TYPES[type].required.every(t=>s.items.some(i=>i.room===r.id&&i.type===t)));}
export function contractOffers(s){
 return [
  {id:'grant',name:'Community care grant',description:'Cure six patients in three minutes. Every successful discharge counts.',target:6,duration:180,reward:4500,penalty:700,ready:s.cured>=3},
  {id:'inspection',name:'Quality inspection',description:'Two cures, no deaths or walkouts, and at least 85% cleanliness when the inspector returns.',target:2,duration:120,reward:3800,penalty:500,ready:s.cured>=3},
  {id:'emergency',name:'Emergency referral',description:'Four urgent arrivals need care within three minutes. Prepare space and consider urgent-first triage.',target:4,duration:180,reward:6500,penalty:1200,ready:s.cured>=3&&equipped(s,'gp')&&(equipped(s,'pharmacy')||equipped(s,'ward'))},
 ];
}
export function acceptContract(s,id){
 if(s.contract)return fail('Finish the active contract first.');if(s.time<s.contractCooldown)return fail('New contracts are available after the current review period.');
 const offer=contractOffers(s).find(c=>c.id===id);if(!offer?.ready)return fail('Cure three patients and prepare the required departments first.');
 const c={...offer,uid:++s.contractSequence,start:s.time,deadline:s.time+offer.duration,baseline:s.cured,lost:s.lost,cured:0,pending:0};
 if(id==='emergency'){c.treatment=equipped(s,'pharmacy')?'pharmacy':'ward';c.condition=CONDITIONS.findIndex(v=>v.treatment===c.treatment);c.pending=4;}
 s.contract=c;record(s,'Contract accepted',offer.name+'. The deadline is '+offer.duration+' simulation seconds away.','good');return {ok:true};
}
export function contractProgress(s){const c=s.contract;if(!c)return 0;return c.id==='emergency'?c.cured:s.cured-c.baseline;}
function finishContract(s,success){const c=s.contract;if(success){earn(s,c.reward);s.contractsWon++;s.reputation=clamp(s.reputation+3,0,100);}else{spend(s,c.penalty);s.contractsFailed++;s.reputation=clamp(s.reputation-2,0,100);}record(s,success?'Contract completed':'Contract missed',c.name+(success?' · '+price(c.reward)+' awarded.':' · '+price(c.penalty)+' administrative penalty.'),success?'good':'bad');s.contract=null;s.contractCooldown=s.time+35;}
export function hospitalRatings(s){return [
 {stars:1,title:'A promising practice',reward:8000,done:s.cured>=30&&s.reputation>=65&&s.rooms.length>=5,requirements:'30 cures · 65 reputation · 5 rooms'},
 {stars:2,title:'A regional institution',reward:12000,done:s.cured>=70&&s.reputation>=75&&s.research.completed.length>=2&&s.staff.filter(a=>a.rank>0).length>=2,requirements:'70 cures · 75 reputation · 2 discoveries · 2 trained staff'},
 {stars:3,title:'A centre of excellence',reward:18000,done:s.cured>=130&&s.reputation>=85&&s.contractsWon>=3&&s.research.completed.length>=5&&s.rooms.filter(r=>r.level>=2).length>=3,requirements:'130 cures · 85 reputation · 3 contracts · 5 discoveries · 3 level-III rooms'},
 ];}
export function wardThemeMatches(r,conditionIndex){
 if(!r||r.type!=='ward'||!r.theme||r.theme==='standard')return false;
 return !!WARD_THEMES[r.theme]?.matches?.includes(conditionIndex);
}
export function setRoomTheme(s,roomId,themeId){
 const r=s.rooms.find(x=>x.id===roomId);if(!r)return fail('Choose a room first.');
 if(r.type!=='ward')return fail('Themes apply to wards.');
 const theme=WARD_THEMES[themeId];if(!theme)return fail('Choose one of the listed ward themes.');
 if((r.theme||'standard')===themeId)return {ok:true};
 if(s.cash<theme.cost)return fail('This ward theme costs '+price(theme.cost)+'.');
 if(theme.cost>0)spend(s,theme.cost);
 r.theme=themeId;s.revision++;
 record(s,'Ward redecorated',ROOM_TYPES[r.type].name+' #'+r.id+' now uses the '+theme.name.toLowerCase()+' theme.','good');
 return {ok:true};
}
export function evaluateYearAward(s){
 const year=Math.floor((s.day-1)/YEAR_DAYS);
 if(year<1)return null;
 const happiness=Math.round(s.satisfaction);
 const won=happiness>=78&&s.reputation>=65&&s.cured>=5;
 const bonus=won?4000:0;
 s.lastAward={year,won,happiness,bonus};
 if(won){
  s.awardsWon=(s.awardsWon||0)+1;earn(s,bonus);s.reputation=clamp(s.reputation+4,0,100);
  record(s,'Annual happiness award','Year '+year+' award won at '+happiness+'% happiness · '+price(bonus)+' prize.','good');
 }else{
  record(s,'Annual review','Year '+year+' happiness was '+happiness+'%. Reach 78% happiness and 65 reputation to win the award.');
 }
 return s.lastAward;
}
export function submitLabSample(s,patientId,priority=false){
 const p=s.patients.find(x=>x.id===patientId);
 if(!p||p.state==='exit')return fail('Choose a patient still in the hospital.');
 if(p.labTested)return fail('A laboratory result is already on file for this patient.');
 if(s.labQueue.some(q=>q.patientId===p.id))return fail('A sample for this patient is already in the lab queue.');
 const sample={id:++s.labSequence,patientId:p.id,progress:0,duration:8,roomId:null,priority:!!priority};
 if(priority)s.labQueue.unshift(sample);else s.labQueue.push(sample);
 return {ok:true,sample};
}
export function labTick(s,dt,roomStatusFn,workingStaffFn){
 s.labQueue=s.labQueue.filter(q=>s.patients.some(p=>p.id===q.patientId&&p.state!=='exit'));
 if(!s.labQueue.length)return;
 const labs=s.rooms.filter(r=>r.type==='pathology'&&!r.closed&&roomStatusFn(s,r).ready);
 for(const r of labs){
  const a=workingStaffFn(s,r);if(!a||a.path.length)continue;
  const benches=Math.max(1,s.items.filter(i=>i.room===r.id&&i.type==='lab_bench').length);
  const assigned=s.labQueue.filter(q=>q.roomId===r.id);
  while(assigned.length<benches){
   const next=s.labQueue.find(q=>!q.roomId);if(!next)break;
   next.roomId=r.id;assigned.push(next);
  }
  for(const sample of assigned){
   r.busyTime+=dt/assigned.length;
   sample.progress+=dt*a.skill*(1+(r.level||0)*.15);
   if(sample.progress>=sample.duration){
    const p=s.patients.find(x=>x.id===sample.patientId);
    s.labQueue=s.labQueue.filter(q=>q!==sample);
    r.completed++;r.condition=Math.max(0,r.condition-1.2*(researched(s,'engineering')?.65:1)/(1+r.level*.15));
    const fee=careFee(s,p||{},'pathology');earn(s,fee);
    if(p){
     p.billed+=fee;p.labTested=true;p.confidence=clamp(p.confidence+.14,0,.99);
     if(p.hardCase&&!p.examHistory.includes('lab'))p.examHistory.push('lab');
     record(s,'Lab result ready',p.name+' sample analysed. Diagnostic confidence is now '+Math.round(p.confidence*100)+'%.','good');
    }
   }
  }
 }
}
export function flagHardCase(s,patientId){
 const p=s.patients.find(x=>x.id===patientId);
 if(!p||p.state==='exit')return fail('Choose a patient still in the hospital.');
 p.hardCase=true;p.examHistory??=[];
 return {ok:true};
}
export function orderPatientExam(s,patientId,examId){
 const p=s.patients.find(x=>x.id===patientId);
 if(!p||p.state==='exit')return fail('Choose a patient still in the hospital.');
 if(!p.hardCase)return fail('Only flagged hard cases accept custom examination orders.');
 const exam=EXAM_OPTIONS[examId];if(!exam)return fail('Choose one of the listed examinations.');
 p.examHistory??=[];
 if(p.examHistory.includes(examId))return fail('This examination has already been ordered for this patient.');
 if(p.state==='service'||p.state==='enter')return fail('Wait until the current appointment finishes before ordering another test.');
 if(examId==='lab'){
  if(!s.rooms.some(r=>r.type==='pathology'&&!r.closed))return fail('Build an open Pathology lab to process lab samples.');
  const res=submitLabSample(s,p.id,true);if(!res.ok)return res;
  p.examHistory.push('lab');
  record(s,'Examination ordered','Lab sample queued for '+p.name+'.');
  return {ok:true};
 }
 if(examId==='scan'){
  if(!s.rooms.some(r=>r.type==='scanner'&&!r.closed))return fail('Build an open Diagnostics room before ordering a scan.');
  p.nextExam='scan';p.examHistory.push('scan');p.stage='scanner';p.state='queue';p.room=null;p.path=[];p.seat=null;p.routeRevision=-1;
  record(s,'Examination ordered','Diagnostic scan ordered for '+p.name+'.');
  return {ok:true};
 }
 p.nextExam='interview';p.examHistory.push('interview');p.stage='gp';p.state='queue';p.room=null;p.path=[];p.seat=null;p.routeRevision=-1;
 record(s,'Examination ordered','GP follow-up consult ordered for '+p.name+'.');
 return {ok:true};
}
export function dispatchOutreach(s,kind){
 if(s.outreach)return fail('Wait for the current outreach team to return.');
 const mission=OUTREACH_MISSIONS[kind];if(!mission)return fail('Choose an outreach mission.');
 if(s.cash<mission.cost)return fail('This outreach mission costs '+price(mission.cost)+'.');
 const chosen=[];
 for(const role of mission.roles){
  const candidate=s.staff.find(a=>a.type===role&&!chosen.includes(a)&&!a.outreach&&!a.training&&!a.resting&&!a.covering&&!s.patients.some(p=>p.room===a.room&&['enter','service'].includes(p.state)));
  if(!candidate)return fail('Requires an available '+STAFF_TYPES[role].name.toLowerCase()+' not in active care or training.');
  chosen.push(candidate);
 }
 spend(s,mission.cost);
 const id=++s.outreachSequence;
 for(const a of chosen){a.outreach=id;a.path=[];a.resting=false;a.routeRevision=-1;}
 s.outreach={id,kind,staffIds:chosen.map(a=>a.id),startedAt:s.time,returnAt:s.time+mission.duration,duration:mission.duration};
 record(s,'Outreach team dispatched',mission.name+' team returns in '+mission.duration+'s.','good');
 return {ok:true,mission:s.outreach};
}
export function outreachTick(s){
 if(!s.outreach||s.time<s.outreach.returnAt)return;
 const o=s.outreach,mission=OUTREACH_MISSIONS[o.kind];
 for(const id of o.staffIds){
  const a=s.staff.find(x=>x.id===id);
  if(a){a.outreach=null;a.x=13.5;a.z=20.5;a.floor=0;a.path=[];a.routeRevision=-1;a.experience+=o.kind==='field_case'?3:1;}
 }
 if(o.kind==='supplies'){
  const gains={medicine:16,linen:16,sterile:8};
  for(const [k,n]of Object.entries(gains))s.stock[k]=Math.min(stockCapacity(s,k)+n,s.stock[k]+n);
  record(s,'Outreach team returned','Supply run delivered medicines, linen and sterile kits.','good');
 }else{
  earn(s,mission.reward);s.cured++;s.reputation=clamp(s.reputation+mission.reputation,0,100);
  record(s,'Outreach team returned','Community difficult case resolved · '+price(mission.reward)+' grant awarded.','good');
 }
 s.outreachCompleted=(s.outreachCompleted||0)+1;
 s.outreach=null;
}
export function startSurgeDay(s){
 if(s.surge?.active)return fail('A surge day is already underway.');
 s.surge={active:true,day:s.day,remaining:90,treated:0};
 record(s,'Surge day','A wave of referrals is heading for reception. Open an Isolation bay to keep regular clinics clear.','bad');
 return {ok:true,surge:s.surge};
}
export function surgeTick(s,dt){
 if(!s.surge?.active)return;
 s.surge.remaining=Math.max(0,s.surge.remaining-dt);
 if(s.surge.remaining<=0){
  s.surge.active=false;
  record(s,'Surge day ended','Admissions have returned to normal. '+s.surge.treated+' surge patients were treated in isolation.','good');
 }
}
export function siteGoal(s){
 const id=s.site||'st_margin',site=CAMPAIGN_SITES[id]||CAMPAIGN_SITES.st_margin;
 if(id==='harbor_clinic'){
  const done=s.cured>=12&&s.reputation>=60&&s.lost<=2;
  const timeLeft=s.siteDeadline!=null?Math.max(0,s.siteDeadline-s.time):null;
  const failed=!done&&(s.lost>2||(timeLeft!=null&&timeLeft<=0));
  return {title:site.name,summary:site.goalSummary,done,failed,timeLeft,progress:s.cured+' / 12 cures · '+Math.round(s.reputation)+' rep · '+s.lost+' / 2 losses'};
 }
 if(id==='summit_general'){
  const upper=s.rooms.some(r=>(r.floor||0)===1);
  const done=s.cured>=45&&s.reputation>=75&&upper&&(s.awardsWon||0)>=1;
  return {title:site.name,summary:site.goalSummary,done,failed:false,timeLeft:null,progress:s.cured+' / 45 cures · '+(upper?'2F built':'needs 2F')+' · '+(s.awardsWon||0)+' / 1 award'};
 }
 const done=s.rating>=1||(s.cured>=30&&s.reputation>=65&&s.rooms.length>=5);
 return {title:site.name,summary:site.goalSummary,done,failed:false,timeLeft:null,progress:s.cured+' / 30 cures · '+Math.round(s.reputation)+' rep · '+s.rooms.length+' / 5 rooms'};
}
export function campaignTick(s){
 const id=s.site||'st_margin',site=CAMPAIGN_SITES[id]||CAMPAIGN_SITES.st_margin;
 const goal=siteGoal(s);
 if(goal.done){
  s.won=true;
  if(!s.campaign.completed.includes(id)){
   s.campaign.completed.push(id);
   if(site.next&&!s.campaign.unlocked.includes(site.next)){
    s.campaign.unlocked.push(site.next);
    record(s,'Site completed',CAMPAIGN_SITES[site.next].name+' is now open in the Campaign desk.','good');
   }else{
    record(s,'Campaign completed','All campaign hospitals have met their targets.','good');
   }
  }
 }else if(goal.failed&&!s.siteFailed){
  s.siteFailed=true;
  s.ended='The challenge deadline passed or too many patients were lost. Retry this site or switch hospitals in Campaign.';
 }
}
export function developmentTick(s,dt,researchPower){
 for(const r of s.rooms)r.upgrading=Math.max(0,r.upgrading-dt);
 const project=s.research.active;
 if(project&&researchPower>0){project.progress+=dt*researchPower;if(project.progress>=RESEARCH[project.id].work){s.research.completed.push(project.id);record(s,'Research complete',RESEARCH[project.id].name+' is now in use throughout the hospital.','good');s.research.active=null;}}
 if(s.contract){const c=s.contract,progress=contractProgress(s);if(c.id!=='inspection'&&progress>=c.target)finishContract(s,true);else if(s.time>=c.deadline)finishContract(s,progress>=c.target&&(c.id!=='inspection'||s.lost===c.lost&&s.cleanliness>=85));}
 const next=hospitalRatings(s)[s.rating];if(next?.done){s.rating=next.stars;s.won=true;earn(s,next.reward);record(s,'Hospital rating: '+next.stars+' star'+(next.stars>1?'s':''),next.title+' · '+price(next.reward)+' development grant.','good');}
 outreachTick(s);
 surgeTick(s,dt);
 campaignTick(s);
}
export function depthSaveValid(s){
 if(!validInsurer(s.insurer)||!s.patients.every(p=>validInsurer(p.insurer)))return false;
 if(s.depthVersion===undefined)return true;
 if(s.site!==undefined&&!CAMPAIGN_SITES[s.site])return false;
 if(s.campaign!==undefined&&(!Array.isArray(s.campaign.unlocked)||!Array.isArray(s.campaign.completed)))return false;
 if(s.labQueue!==undefined&&(!Array.isArray(s.labQueue)||s.labQueue.length>120))return false;
 if(s.prefabs!==undefined&&(!Array.isArray(s.prefabs)||s.prefabs.length>24))return false;
 if(s.rooms.some(r=>(r.floor!==undefined&&![0,1].includes(r.floor))||(r.theme!==undefined&&!WARD_THEMES[r.theme])))return false;
 if(s.items.some(i=>i.floor!==undefined&&![0,1].includes(i.floor)))return false;
 if(s.treatmentPrices!==undefined&&(!s.treatmentPrices||typeof s.treatmentPrices!=='object'||Array.isArray(s.treatmentPrices)||!Object.entries(s.treatmentPrices).every(([k,v])=>ROOM_TYPES[k]?.fee&&TREATMENT_PRICES.includes(v))))return false;
 if(s.depthVersion!==1||!s.policies||!Object.entries(POLICY_CHOICES).every(([k,v])=>v.includes(s.policies[k])))return false;
 if(!s.research||!Array.isArray(s.research.completed)||s.research.completed.some(id=>!RESEARCH[id])||new Set(s.research.completed).size!==s.research.completed.length)return false;
 const active=s.research.active;if(active&&(!RESEARCH[active.id]||!Number.isFinite(active.progress)||active.progress<0||s.research.completed.includes(active.id)))return false;
 if(!Array.isArray(s.litter)||s.litter.length>80||!s.litter.every(l=>Number.isInteger(l.id)&&Number.isFinite(l.x)&&Number.isFinite(l.z)))return false;
 return Number.isInteger(s.rating)&&s.rating>=0&&s.rating<=3&&s.staff.every(a=>TRAITS[a.trait]&&Number.isInteger(a.rank)&&a.rank>=0&&a.rank<=3&&Number.isFinite(a.morale)&&Number.isFinite(a.payBonus)&&(!a.training||Number.isFinite(a.training.remaining)&&Number.isFinite(a.training.total)))&&s.patients.every(p=>[p.thirst,p.bladder,p.confidence,p.attempts].every(Number.isFinite))&&(!s.contract||['grant','inspection','emergency'].includes(s.contract.id)&&Number.isFinite(s.contract.deadline))&&operationsSaveValid(s);
}
