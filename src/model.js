// Pure construction, navigation, staffing, treatment and finance simulation.
export const WIDTH=28, DEPTH=22, FLOORS=2, DAY_LENGTH=180, ENTRY={x:13,z:20,floor:0};
import { ROOM_TYPES, EQUIPMENT, STAFF_TYPES, CONDITIONS, WARD_THEMES, EXAM_OPTIONS, OUTREACH_MISSIONS, CAMPAIGN_SITES } from './catalogue.js';
export { ROOM_TYPES, EQUIPMENT, STAFF_TYPES, CONDITIONS, WARD_THEMES, EXAM_OPTIONS, OUTREACH_MISSIONS, CAMPAIGN_SITES } from './catalogue.js';
import * as management from './management.js';
export * from './management.js';
import * as operations from './operations.js';
export * from './operations.js';
const FIRST=['Robin','Sam','Jules','Casey','Alex','Noor','Jamie','Drew','Ari','Morgan','Lee','Billie','Elliot','Ash','Pip','Frankie'];
const LAST=['Wells','Okafor','Chen','Patel','Moss','Bell','Flores','Stone','Reed','Brooks','Finch','Park'];
const key=(x,z,floor=0)=>(floor||0)*WIDTH*DEPTH+z*WIDTH+x, flatKey=(x,z)=>z*WIDTH+x;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z)+Math.abs((a.floor||0)-(b.floor||0))*4, integer=Number.isInteger;
const fail=error=>({ok:false,error}), DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
const navigationCache=new WeakMap();
function connectorLandingCells(i){
 const f=footprint(i.type,i.rotation),cells=[];
 for(let x=i.x;x<i.x+f.w;x++)cells.push({x,z:i.z+f.h},{x,z:i.z-1});
 for(let z=i.z;z<i.z+f.h;z++)cells.push({x:i.x+f.w,z},{x:i.x-1,z});
 return cells.filter(c=>within(c.x,c.z));
}
function navigation(s){
 let n=navigationCache.get(s);if(n&&n.revision===s.revision)return n;
 const total=FLOORS*WIDTH*DEPTH;
 n={revision:s.revision,rooms:new Array(total).fill(null),blocked:new Uint8Array(total),connected:new Map(),landings:new Map()};
 for(const r of s.rooms){const fl=r.floor||0;for(let z=r.z;z<r.z+r.h;z++)for(let x=r.x;x<r.x+r.w;x++)n.rooms[key(x,z,fl)]=r;}
 for(const i of s.items){
  const f=footprint(i.type,i.rotation),conn=!!EQUIPMENT[i.type]?.connector;
  for(const fl of conn?[0,1]:[i.floor||0])for(let z=i.z;z<i.z+f.h;z++)for(let x=i.x;x<i.x+f.w;x++)n.blocked[key(x,z,fl)]=1;
 }
 for(const i of s.items){
  const e=EQUIPMENT[i.type];if(!e?.connector)continue;
  for(const c of connectorLandingCells(i)){
   const k0=key(c.x,c.z,0),k1=key(c.x,c.z,1);
   if(!n.blocked[k0]&&!n.blocked[k1]&&!n.rooms[k0]&&!n.rooms[k1]){
    const fk=flatKey(c.x,c.z);
    n.landings.set(fk,Math.max(n.landings.get(fk)||0,e.speed||1));
   }
  }
 }
 navigationCache.set(s,n);return n;
}
export const money=n=>'$'+Math.round(n).toLocaleString('en-US');
export const within=(x,z)=>integer(x)&&integer(z)&&x>=1&&z>=1&&x<WIDTH-1&&z<DEPTH-1;
export function roomAt(s,x,z,floor=0){const fl=floor||0;return s.rooms.find(r=>(r.floor||0)===fl&&x>=r.x&&z>=r.z&&x<r.x+r.w&&z<r.z+r.h)||null;}
export function footprint(type,rotation=0){const e=EQUIPMENT[type];return rotation%2?{w:e.h,h:e.w}:{w:e.w,h:e.h};}
export function itemAt(s,x,z,floor=0){const fl=floor||0;return s.items.find(i=>{if(!EQUIPMENT[i.type]?.connector&&(i.floor||0)!==fl)return false;const f=footprint(i.type,i.rotation);return x>=i.x&&z>=i.z&&x<i.x+f.w&&z<i.z+f.h;})||null;}
export const roomItems=(s,r)=>s.items.filter(i=>i.room===r.id);
export const hasUpperAccess=s=>s.items.some(i=>EQUIPMENT[i.type]?.connector);
export function log(s,title,text,kind='info'){s.log.unshift({title,text,kind,time:s.time});s.log.length=Math.min(s.log.length,40);}
function spend(s,n){s.cash-=n;s.spent+=n;}
function earn(s,n){s.cash+=n;s.earned+=n;}
export function fresh(seed=73,siteId='st_margin',campaign=null){
 const site=CAMPAIGN_SITES[siteId]||CAMPAIGN_SITES.st_margin;
 const baseCampaign=campaign?{unlocked:[...new Set([...(campaign.unlocked||['st_margin']),site.id])],completed:[...(campaign.completed||[])]}:{unlocked:['st_margin'],completed:[]};
 if(!baseCampaign.unlocked.includes(site.id))baseCampaign.unlocked.push(site.id);
 return management.initializeDepth({version:2,site:site.id,campaign:baseCampaign,siteDeadline:site.deadline,siteFailed:false,seed:seed>>>0,cash:site.cash,earned:0,spent:0,time:0,day:1,rooms:[],items:[],staff:[],patients:[],nextId:1,cured:0,lost:0,deaths:0,reputation:50,arrival:site.challenge?5:8,dispatch:0,revision:0,log:[{title:'A fresh start',text:'Build something people can get better in.',kind:'good',time:0}],loan:0,won:false,ended:null,cleanliness:100,open:false,history:[],lastReport:null});
}
export function openCampaignSite(s,siteId,force=false){
 const site=CAMPAIGN_SITES[siteId];if(!site)return fail('Choose one of the campaign sites.');
 if(!force&&!s.campaign?.unlocked?.includes(siteId))return fail('Complete the previous site to unlock '+site.name+'.');
 const next=fresh(((s.seed||73)+siteId.length*97)>>>0,siteId,s.campaign);
 if(Array.isArray(s.prefabs)&&s.prefabs.length){next.prefabs=JSON.parse(JSON.stringify(s.prefabs));next.prefabSequence=s.prefabSequence||s.prefabs.length;}
 return {ok:true,state:next};
}
export function restoreSave(value){return validSave(value)?management.initializeDepth(JSON.parse(JSON.stringify(value))):null;}
function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
export function doorOutside(r){const d=r.door;return {x:d.x+(d.side==='east'?1:d.side==='west'?-1:0),z:d.z+(d.side==='south'?1:d.side==='north'?-1:0),floor:r.floor||0};}
function sameDoor(a,b,r){if((a.floor||0)!==(r.floor||0)||(b.floor||0)!==(r.floor||0))return false;const d=r.door,o=doorOutside(r);return(a.x===d.x&&a.z===d.z&&b.x===o.x&&b.z===o.z)||(b.x===d.x&&b.z===d.z&&a.x===o.x&&a.z===o.z);}
export function canStep(s,a,b,ignoreItems=false){
 if(!within(b.x,b.z))return false;
 const af=a.floor||0,bf=b.floor||0;
 if(af<0||af>=FLOORS||bf<0||bf>=FLOORS)return false;
 const n=navigation(s);
 if(!ignoreItems&&n.blocked[key(b.x,b.z,bf)])return false;
 if(af!==bf)return a.x===b.x&&a.z===b.z&&n.landings.has(flatKey(b.x,b.z));
 const ar=n.rooms[key(a.x,a.z,af)],br=n.rooms[key(b.x,b.z,bf)];
 if(ar?.id!==br?.id){if(ar&&!sameDoor(a,b,ar))return false;if(br&&!sameDoor(a,b,br))return false;}
 return true;
}
export function pathfind(s,start,end,ignoreItems=false){
 const from={x:Math.floor(start.x),z:Math.floor(start.z),floor:start.floor||0},to={x:Math.floor(end.x),z:Math.floor(end.z),floor:end.floor||0};
 if(!within(from.x,from.z)||!within(to.x,to.z)||from.floor<0||from.floor>=FLOORS||to.floor<0||to.floor>=FLOORS)return null;
 if(from.x===to.x&&from.z===to.z&&from.floor===to.floor)return [];
 const nav=navigation(s),queue=[from],prev=new Map([[key(from.x,from.z,from.floor),null]]);
 for(let n=0;n<queue.length;n++){
  const a=queue[n];
  const neighbors=DIRS.map(([dx,dz])=>({x:a.x+dx,z:a.z+dz,floor:a.floor}));
  if(nav.landings.has(flatKey(a.x,a.z)))neighbors.push({x:a.x,z:a.z,floor:1-a.floor});
  for(const b of neighbors){
   const k=key(b.x,b.z,b.floor);
   if(prev.has(k)||!canStep(s,a,b,ignoreItems))continue;prev.set(k,a);
   if(b.x===to.x&&b.z===to.z&&b.floor===to.floor){const path=[b];let p=a;while(p.x!==from.x||p.z!==from.z||p.floor!==from.floor){path.push(p);p=prev.get(key(p.x,p.z,p.floor));}return path.reverse();}
   queue.push(b);
  }
 }
 return null;
}
export function roomCost(type,w,h){const r=ROOM_TYPES[type];return r.base+w*h*r.tile;}
function chooseDoor(s,r){
 const fl=r.floor||0,candidates=[];
 for(let x=r.x+1;x<r.x+r.w-1;x++)candidates.push({x,z:r.z,side:'north'},{x,z:r.z+r.h-1,side:'south'});
 for(let z=r.z+1;z<r.z+r.h-1;z++)candidates.push({x:r.x,z,side:'west'},{x:r.x+r.w-1,z,side:'east'});
 candidates.sort((a,b)=>Math.abs(a.x-13.5)*3+Math.abs(a.z-18)-Math.abs(b.x-13.5)*3-Math.abs(b.z-18));
 for(const d of candidates){const o=doorOutside({...r,door:d});if(within(o.x,o.z)&&!roomAt(s,o.x,o.z,fl)&&!itemAt(s,o.x,o.z,fl)&&pathfind(s,ENTRY,o))return d;}return null;
}
export function canBuild(s,type,x,z,w,h,floor=0){
 const t=ROOM_TYPES[type],fl=floor||0;if(!t||![x,z,w,h,fl].every(integer)||fl<0||fl>=FLOORS)return fail('Choose a room and draw its footprint.');
 if(s.ended)return fail('This hospital has closed.');
 if(fl===1&&t.groundOnly)return fail('Build this department on the ground floor.');
 if(fl===1&&!hasUpperAccess(s))return fail('Build a staircase or patient lift first to reach the upper storey.');
 if(s.rooms.length>=50)return fail('The hospital has reached its 50-room limit.');
 if(s.cured<(t.unlock||0))return fail('Cure '+t.unlock+' patients to unlock this room.');
 if(w<t.min||h<t.min)return fail('Minimum room size: '+t.min+' × '+t.min+'.');
 if(w>10||h>10)return fail('Rooms may be at most 10 × 10 tiles.');
 if(!within(x,z)||!within(x+w-1,z+h-1))return fail('Keep the room inside the hospital floor.');
 for(let zz=z;zz<z+h;zz++)for(let xx=x;xx<x+w;xx++){
  if(fl===0&&xx>=12&&xx<=15)return fail('Keep the central entrance corridor clear.');
  if(roomAt(s,xx,zz,fl)||itemAt(s,xx,zz,fl))return fail('That space is already occupied.');
  if([...s.patients,...s.staff].some(p=>(p.floor||0)===fl&&Math.floor(p.x)===xx&&Math.floor(p.z)===zz))return fail('Someone is standing in the construction area.');
 }
 const cost=roomCost(type,w,h);if(s.cash<cost)return fail('Not enough cash: '+money(cost)+' needed.');
 const room={id:-1,type,x,z,w,h,floor:fl};room.door=chooseDoor(s,room);if(!room.door)return fail('The room needs a door onto a connected corridor.');
 const temp={...s,rooms:[...s.rooms,room],revision:s.revision+1};
 if(s.rooms.some(r=>!pathfind(temp,ENTRY,doorOutside(r))))return fail('This would block another room.');
 return {ok:true,cost,door:room.door};
}
export function buildRoom(s,type,x,z,w,h,floor=0){
 const c=canBuild(s,type,x,z,w,h,floor);if(!c.ok)return c;
 const room={id:s.nextId++,type,x,z,w,h,floor:floor||0,theme:'standard',door:c.door,staff:null,cover:null,condition:100,completed:0,level:0,closed:false,upgrading:0,openedAt:s.time,busyTime:0,waitTotal:0,started:0};spend(s,c.cost);s.rooms.push(room);s.revision++;
 log(s,ROOM_TYPES[type].name+' built','Place the required equipment inside.','good');return {ok:true,room};
}
export function interiorAccessible(s,r){
 const fl=r.floor||0,reached=new Set(),q=[r.door];
 for(let i=0;i<q.length;i++){const a=q[i],k=flatKey(a.x,a.z);if(reached.has(k)||itemAt(s,a.x,a.z,fl))continue;reached.add(k);
  for(const[dx,dz]of DIRS){const b={x:a.x+dx,z:a.z+dz};if(roomAt(s,b.x,b.z,fl)?.id===r.id&&!reached.has(flatKey(b.x,b.z)))q.push(b);}}
 if(reached.size<2)return false;
 return roomItems(s,r).every(i=>{const f=footprint(i.type,i.rotation);for(let z=i.z;z<i.z+f.h;z++)for(let x=i.x;x<i.x+f.w;x++)for(const[dx,dz]of DIRS)if(reached.has(flatKey(x+dx,z+dz)))return true;return false;});
}
export function moveDoor(s,id,x,z){
 const r=s.rooms.find(r=>r.id===id);if(!r)return fail('Choose a room first.');const fl=r.floor||0;let side=null;
 if(x===r.x&&z>r.z&&z<r.z+r.h-1)side='west';else if(x===r.x+r.w-1&&z>r.z&&z<r.z+r.h-1)side='east';else if(z===r.z&&x>r.x&&x<r.x+r.w-1)side='north';else if(z===r.z+r.h-1&&x>r.x&&x<r.x+r.w-1)side='south';
 if(!side)return fail('Choose a wall tile away from the corners.');
 const d={x,z,side},o=doorOutside({...r,door:d});if(itemAt(s,x,z,fl)||itemAt(s,o.x,o.z,fl)||roomAt(s,o.x,o.z,fl)||!pathfind(s,ENTRY,o))return fail('The door needs clear floor on both sides.');
 const old=r.door;r.door=d;if(!interiorAccessible(s,r)){r.door=old;return fail('The equipment would block the new doorway.');}s.revision++;return {ok:true};
}
export function canPlace(s,type,x,z,rotation=0,floor=0){
 const e=EQUIPMENT[type],fl=floor||0;if(!e||![x,z,fl].every(integer)||fl<0||fl>=FLOORS)return fail('Point at an empty floor tile.');
 if(s.items.length>=350)return fail('The furnishing limit is 350 objects.');
 if(e.connector&&fl!==0)return fail('Place stairs and lifts on the ground floor.');
 if(fl===1&&!hasUpperAccess(s))return fail('Build a staircase or patient lift first to reach the upper storey.');
 const f=footprint(type,rotation),r=roomAt(s,x,z,fl);if(s.cash<e.cost)return fail('Not enough cash: '+money(e.cost)+' needed.');
 if(e.corridor&&r)return fail('Place this in a corridor.');if(e.rooms&&!e.rooms.includes(r?.type))return fail('Place this inside '+e.rooms.map(t=>ROOM_TYPES[t].name).join(' or ')+'.');
 for(let zz=z;zz<z+f.h;zz++)for(let xx=x;xx<x+f.w;xx++){
  if(!within(xx,zz)||roomAt(s,xx,zz,fl)?.id!==r?.id||itemAt(s,xx,zz,fl))return fail('The whole object needs empty floor.');
  if(e.connector&&(roomAt(s,xx,zz,1)||itemAt(s,xx,zz,1)))return fail('Keep the upper-storey shaft clear for stairs or a lift.');
  if((r&&r.door.x===xx&&r.door.z===zz)||s.rooms.some(rr=>{if((rr.floor||0)!==fl&&!(e.connector&&(rr.floor||0)===1))return false;const o=doorOutside(rr);return o.x===xx&&o.z===zz;}))return fail('Keep the doorway clear.');
  if(!r&&fl===0&&xx>=12&&xx<=15)return fail('Keep the central entrance corridor clear.');
  if([...s.patients,...s.staff].some(p=>(p.floor||0)===fl&&Math.floor(p.x)===xx&&Math.floor(p.z)===zz))return fail('Someone is standing there.');
 }
 const candidate={id:-1,type,x,z,rotation:rotation%4,room:r?.id||null,floor:fl};
 const temp={...s,items:[...s.items,candidate],revision:s.revision+1};
 if(e.connector&&!connectorLandingCells(candidate).some(c=>navigation(temp).landings.has(flatKey(c.x,c.z))))return fail('Leave a clear landing tile beside the stairs or lift on both floors.');
 if(r&&!interiorAccessible(temp,r))return fail('Leave a walkable path from the door to every object.');
 if(!r&&s.rooms.some(rr=>!pathfind(temp,ENTRY,doorOutside(rr))))return fail('This would block a room entrance.');return {ok:true,room:r?.id||null};
}
export function placeItem(s,type,x,z,rotation=0,floor=0){const c=canPlace(s,type,x,z,rotation,floor);if(!c.ok)return c;const item={id:s.nextId++,type,x,z,rotation:rotation%4,room:c.room,floor:floor||0};spend(s,EQUIPMENT[type].cost);s.items.push(item);s.revision++;return {ok:true,item};}
export function removeItem(s,id){
 const i=s.items.find(i=>i.id===id);if(!i)return fail('Choose an object to sell.');
 if(i.room&&s.patients.some(p=>p.room===i.room&&p.state==='service'))return fail('Wait for treatment to finish.');
 if(EQUIPMENT[i.type]?.connector&&s.rooms.some(r=>(r.floor||0)===1)&&s.items.filter(x=>x!==i&&EQUIPMENT[x.type]?.connector).length===0)return fail('Keep at least one staircase or lift while rooms exist on the upper storey.');
 s.cash+=Math.round(EQUIPMENT[i.type].cost*.5);s.items=s.items.filter(x=>x!==i);s.revision++;return {ok:true};
}
function roomBusy(s,id){return id!=null&&(s.patients.some(p=>p.room===id&&['enter','service'].includes(p.state)||p.amenity&&s.items.some(i=>i.id===p.amenity.id&&i.room===id))||s.staff.some(a=>a.resting&&a.restRoom===id));}
export function canMoveItem(s,id,x,z,rotation=0,floor=null){
 const i=s.items.find(i=>i.id===id);if(!i)return fail('Choose a furnishing to move.');const fl=floor??i.floor??0;const destination=roomAt(s,x,z,fl);
 if(roomBusy(s,i.room)||roomBusy(s,destination?.id))return fail('Pause intake and finish current care before rearranging this room.');
 const temp={...s,cash:Math.max(s.cash,EQUIPMENT[i.type].cost),items:s.items.filter(a=>a.id!==id),revision:s.revision+1};
 return canPlace(temp,i.type,x,z,rotation,fl);
}
export function moveItem(s,id,x,z,rotation=0,floor=null){
 const c=canMoveItem(s,id,x,z,rotation,floor);if(!c.ok)return c;const i=s.items.find(i=>i.id===id);
 Object.assign(i,{x,z,rotation:rotation%4,room:c.room,floor:floor??i.floor??0});s.revision++;
 for(const p of s.patients){if(p.seat?.id===id)p.seat=null;if(p.amenity?.id===id){p.amenity=null;p.state='queue';p.path=[];}}
 return {ok:true,item:i};
}
export function canExpandRoom(s,id,x,z,w,h){
 const r=s.rooms.find(r=>r.id===id);if(!r)return fail('Choose a room to expand.');const fl=r.floor||0;
 if(![x,z,w,h].every(integer)||!within(x,z)||!within(x+w-1,z+h-1)||w>10||h>10)return fail('Keep the new footprint inside the floor and within 10 × 10 tiles.');
 if(x>r.x||z>r.z||x+w<r.x+r.w||z+h<r.z+r.h||w*h<=r.w*r.h)return fail('Draw a larger rectangle containing the whole existing room.');
 if(roomBusy(s,id)||r.upgrading>0)return fail('Pause room intake and finish current care before expanding.');
 for(let zz=z;zz<z+h;zz++)for(let xx=x;xx<x+w;xx++){
  if(xx>=r.x&&xx<r.x+r.w&&zz>=r.z&&zz<r.z+r.h)continue;
  if(fl===0&&xx>=12&&xx<=15)return fail('Keep the central entrance corridor clear.');
  if(roomAt(s,xx,zz,fl)||itemAt(s,xx,zz,fl))return fail('The extension overlaps another room or object.');
  if([...s.staff,...s.patients].some(a=>(a.floor||0)===fl&&Math.floor(a.x)===xx&&Math.floor(a.z)===zz))return fail('Someone is standing in the extension.');
 }
 const cost=(w*h-r.w*r.h)*ROOM_TYPES[r.type].tile+300;if(s.cash<cost)return fail('The extension costs '+money(cost)+'.');
 const base={...s,rooms:s.rooms.filter(a=>a!==r),revision:s.revision+1},expanded={...r,x,z,w,h};
 const d=r.door,onWall=d.side==='west'?d.x===x:d.side==='east'?d.x===x+w-1:d.side==='north'?d.z===z:d.z===z+h-1;
 expanded.door=onWall?{...d}:chooseDoor(base,expanded);
 if(!expanded.door)return fail('The extension needs a clear door onto a corridor.');
 const temp={...s,rooms:s.rooms.map(a=>a===r?expanded:a),revision:s.revision+1};
 if(itemAt(s,expanded.door.x,expanded.door.z,fl)||!interiorAccessible(temp,expanded)||temp.rooms.some(a=>!pathfind(temp,ENTRY,doorOutside(a))))return fail('Keep every room door and furnishing accessible.');
 return {ok:true,cost,room:expanded};
}
export function expandRoom(s,id,x,z,w,h){const c=canExpandRoom(s,id,x,z,w,h);if(!c.ok)return c;const r=s.rooms.find(r=>r.id===id);spend(s,c.cost);Object.assign(r,c.room);s.revision++;log(s,'Room expanded',ROOM_TYPES[r.type].name+' now has '+w+' × '+h+' tiles. Furnishings and staff were retained.','good');return {ok:true,room:r};}
export function demolish(s,id){
 const r=s.rooms.find(r=>r.id===id);if(!r)return fail('Choose a room to demolish.');if(s.patients.some(p=>p.room===id&&p.state==='service'))return fail('Wait for treatment to finish.');
 s.cash+=Math.round((roomCost(r.type,r.w,r.h)+roomItems(s,r).reduce((n,i)=>n+EQUIPMENT[i.type].cost,0))*.5);s.items=s.items.filter(i=>i.room!==id);s.rooms=s.rooms.filter(x=>x!==r);
 for(const a of [...s.patients,...s.staff])if(a.room===id){const inside=(a.floor||0)===(r.floor||0)&&a.x>=r.x&&a.x<r.x+r.w&&a.z>=r.z&&a.z<r.z+r.h;a.room=null;a.path=[];if(inside){const o=doorOutside(r);a.x=o.x+.5;a.z=o.z+.5;a.floor=r.floor||0;}if(a.state&&a.state!=='amenity')a.state='queue';}s.revision++;return {ok:true};
}
export function prefabCost(prefab){
 return roomCost(prefab.type,prefab.w,prefab.h)+prefab.items.reduce((n,i)=>n+EQUIPMENT[i.type].cost,0)+(WARD_THEMES[prefab.theme]?.cost||0);
}
export function saveRoomPrefab(s,roomId,customName=''){
 const r=s.rooms.find(x=>x.id===roomId);if(!r)return fail('Choose a room to save as a prefab.');
 const items=roomItems(s,r);
 if(!items.length)return fail('Furnish this room before saving it as a prefab.');
 if(s.prefabs.length>=12)return fail('You can store up to 12 room prefabs.');
 const prefab={
  id:++s.prefabSequence,
  name:customName||ROOM_TYPES[r.type].name+' '+r.w+'×'+r.h,
  type:r.type,w:r.w,h:r.h,theme:r.theme||'standard',
  door:{dx:r.door.x-r.x,dz:r.door.z-r.z,side:r.door.side},
  items:items.map(i=>({type:i.type,dx:i.x-r.x,dz:i.z-r.z,rotation:i.rotation})),
 };
 s.prefabs.push(prefab);
 log(s,'Prefab saved',prefab.name+' saved with '+items.length+' furnishings.','good');
 return {ok:true,prefab};
}
export function deletePrefab(s,prefabId){
 const before=s.prefabs.length;s.prefabs=s.prefabs.filter(p=>p.id!==prefabId);
 return s.prefabs.length<before?{ok:true}:fail('Choose a saved prefab.');
}
export function canStampPrefab(s,prefabId,x,z,floor=0){
 const prefab=s.prefabs.find(p=>p.id===prefabId);if(!prefab)return fail('Choose a saved prefab.');
 const fl=floor||0,cost=prefabCost(prefab);
 if(s.cash<cost)return fail('Not enough cash: '+money(cost)+' needed.');
 if(s.items.length+prefab.items.length>350)return fail('The furnishing limit is 350 objects.');
 const check=canBuild(s,prefab.type,x,z,prefab.w,prefab.h,fl);if(!check.ok)return check;
 const preferred={x:x+prefab.door.dx,z:z+prefab.door.dz,side:prefab.door.side};
 const po=doorOutside({x,z,w:prefab.w,h:prefab.h,floor:fl,door:preferred});
 const door=within(po.x,po.z)&&!roomAt(s,po.x,po.z,fl)&&!itemAt(s,po.x,po.z,fl)&&pathfind(s,ENTRY,po)?preferred:check.door;
 const room={id:-1,type:prefab.type,x,z,w:prefab.w,h:prefab.h,floor:fl,theme:prefab.theme||'standard',door};
 const placed=prefab.items.map((it,idx)=>({id:-10-idx,type:it.type,x:x+it.dx,z:z+it.dz,rotation:it.rotation,room:-1,floor:fl}));
 if(placed.some(it=>{const f=footprint(it.type,it.rotation);return door.x>=it.x&&door.x<it.x+f.w&&door.z>=it.z&&door.z<it.z+f.h;}))return fail('Keep the prefab doorway clear.');
 const temp={...s,rooms:[...s.rooms,room],items:[...s.items,...placed],revision:s.revision+1};
 if(!interiorAccessible(temp,room))return fail('Prefab furnishings would block the room doorway.');
 return {ok:true,cost,door,prefab};
}
export function stampPrefab(s,prefabId,x,z,floor=0){
 const c=canStampPrefab(s,prefabId,x,z,floor);if(!c.ok)return c;
 const fl=floor||0,p=c.prefab;
 const room={id:s.nextId++,type:p.type,x,z,w:p.w,h:p.h,floor:fl,theme:p.theme||'standard',door:c.door,staff:null,cover:null,condition:100,completed:0,level:0,closed:false,upgrading:0,openedAt:s.time,busyTime:0,waitTotal:0,started:0};
 spend(s,c.cost);s.rooms.push(room);
 for(const it of p.items)s.items.push({id:s.nextId++,type:it.type,x:x+it.dx,z:z+it.dz,rotation:it.rotation%4,room:room.id,floor:fl});
 s.revision++;assignStaff(s);
 log(s,'Prefab stamped',p.name+' built and furnished.','good');
 return {ok:true,room};
}
export function roomStatus(s,r){
 const t=ROOM_TYPES[r.type],items=roomItems(s,r),missing=t.required.filter(k=>!items.some(i=>i.type===k));
 if(missing.length)return {ready:false,label:'Needs '+missing.map(k=>EQUIPMENT[k].name.toLowerCase()).join(' + '),missing};
 if(r.upgrading>0)return {ready:false,label:'Refitting · '+Math.ceil(r.upgrading)+'s',missing:[]};
 const nav=navigation(s);if(!nav.connected.has(r.id))nav.connected.set(r.id,!!pathfind(s,ENTRY,{...r.door,floor:r.floor||0}));
 if(!nav.connected.get(r.id))return {ready:false,label:'Door is blocked',missing:[]};if(r.condition<=10)return {ready:false,label:'Machine broken — hire a caretaker',missing:[]};
 const a=workingStaff(s,r);if(t.staff&&!a)return {ready:false,label:'Needs a '+STAFF_TYPES[t.staff].name.toLowerCase(),missing:[]};if(a?.outreach)return {ready:false,label:'Staff on outreach',missing:[]};if(a?.training)return {ready:false,label:'Employee in training',missing:[]};if(a?.resting)return {ready:false,label:'Staff taking a break',missing:[]};
 const supply=operations.supplyFor(r.type),intake=!r.closed&&operations.supplyReady(s,r.type);
 return {ready:true,intake,label:r.closed?'Intake paused':!intake?'Awaiting '+operations.SUPPLIES[supply].name.toLowerCase():r.cover?'Covered by '+a.name:t.staff?'Open · '+a.name:'Open',missing:[]};
}
export function workingStaff(s,r){return s.staff.find(a=>a.id===r.cover)||s.staff.find(a=>a.id===r.staff)||null;}
export function roomMetrics(s,r){
 const queue=s.patients.filter(p=>p.room===r.id&&p.state==='queue'),active=s.patients.filter(p=>p.room===r.id&&['enter','service'].includes(p.state)),capacity=r.type==='ward'?Math.max(1,roomItems(s,r).filter(i=>i.type==='bed').length):1,a=workingStaff(s,r),duration=management.serviceDuration(s,r)/Math.max(.5,a?.skill||1),elapsed=Math.max(1,s.time-r.openedAt);
 return {queue:queue.length,active:active.length,capacity,averageWait:r.started?r.waitTotal/r.started:0,estimatedWait:queue.length?Math.ceil((Math.max(0,queue.length-1)/2+active.length)/capacity*duration):0,utilisation:Math.min(100,r.busyTime/(elapsed*capacity)*100),casesPerDay:r.completed/elapsed*DAY_LENGTH};
}
function workCell(s,r){
 const fl=r.floor||0,cells=[];for(let z=r.z;z<r.z+r.h;z++)for(let x=r.x;x<r.x+r.w;x++)if(!itemAt(s,x,z,fl)&&!(x===r.door.x&&z===r.door.z))cells.push({x,z,floor:fl});
 cells.sort((a,b)=>dist(a,{x:r.x+r.w/2,z:r.z+r.h/2,floor:fl})-dist(b,{x:r.x+r.w/2,z:r.z+r.h/2,floor:fl}));return cells.find(c=>pathfind(s,{...r.door,floor:fl},c))||{...r.door,floor:fl};
}
function patientCell(s,r,p){
 const fl=r.floor||0,staff=workingStaff(s,r),occupied=s.patients.filter(a=>a!==p&&a.room===r.id&&['enter','service'].includes(a.state));
 const primary=s.items.find(i=>i.id===p.bed)||roomItems(s,r).find(i=>i.type===(r.type==='ward'?'bed':ROOM_TYPES[r.type].required[0]));
 const target=primary?{x:primary.x,z:primary.z,floor:fl}:{x:r.x+r.w/2,z:r.z+r.h/2,floor:fl},candidates=[];
 for(let z=r.z;z<r.z+r.h;z++)for(let x=r.x;x<r.x+r.w;x++){
  if(itemAt(s,x,z,fl)||x===r.door.x&&z===r.door.z||staff&&(staff.floor||0)===fl&&Math.floor(staff.x)===x&&Math.floor(staff.z)===z||occupied.some(a=>a.destination?.x===x&&a.destination?.z===z&&(a.destination?.floor||0)===fl))continue;
  candidates.push({x,z,floor:fl});
 }
 candidates.sort((a,b)=>dist(a,target)-dist(b,target));return candidates.find(c=>pathfind(s,{...r.door,floor:fl},c))||workCell(s,r);
}
function route(s,a,to){const p=pathfind(s,a,to);a.path=p||[];a.routeRevision=s.revision;return p!==null;}
function move(s,a,dt,speed=1.6){
 let travel=dt*speed;const nav=navigation(s);
 while(a.path?.length&&travel>0){
  const n=a.path[0],here={x:Math.floor(a.x),z:Math.floor(a.z),floor:a.floor||0},nf=n.floor||0;
  if((dist(here,n)>0||here.floor!==nf)&&!canStep(s,here,n)){a.path=[];return;}
  if(here.floor!==nf){
   const factor=nav.landings.get(flatKey(n.x,n.z))||1,stepCost=1.2/factor;
   if(travel>=stepCost*.25){a.floor=nf;a.x=n.x+.5;a.z=n.z+.5;a.path.shift();travel=Math.max(0,travel-stepCost);}else travel=0;
   continue;
  }
  const dx=n.x+.5-a.x,dz=n.z+.5-a.z,d=Math.hypot(dx,dz);a.angle=Math.atan2(dx,dz);
  if(d<=travel+.0001){a.x=n.x+.5;a.z=n.z+.5;a.path.shift();travel-=d;}else{a.x+=dx/d*travel;a.z+=dz/d*travel;travel=0;}
 }
}
export function assignStaff(s){
 for(const r of s.rooms)if(r.staff&&!s.staff.some(a=>a.id===r.staff))r.staff=null;
 for(const a of s.staff){if(a.type==='janitor')continue;if(a.room&&!s.rooms.some(r=>r.id===a.room)){a.room=null;a.path=[];}
  if(a.covering&&!s.rooms.some(r=>r.id===a.covering&&r.cover===a.id))a.covering=null;
  if(!a.room&&!a.covering&&!a.outreach){const r=s.rooms.find(r=>ROOM_TYPES[r.type].staff===a.type&&!r.staff);if(r){r.staff=a.id;a.room=r.id;route(s,a,workCell(s,r));}}}
 for(const r of s.rooms){
  let primary=s.staff.find(a=>a.id===r.staff);const cover=s.staff.find(a=>a.id===r.cover);
  if(!primary&&cover){r.staff=cover.id;cover.room=r.id;cover.covering=null;r.cover=null;primary=cover;}
  if(r.cover&&(!cover||cover.resting||cover.training||cover.outreach||primary&&!primary.training&&!primary.resting&&!primary.outreach&&!primary.path.length)){if(cover){cover.covering=null;if(!cover.resting&&!cover.outreach)route(s,cover,{x:14,z:16,floor:0});}r.cover=null;}
  if(primary&&(primary.training||primary.resting||primary.outreach)&&!r.cover){const spare=s.staff.find(a=>a.type===ROOM_TYPES[r.type].staff&&!a.room&&!a.covering&&!a.training&&!a.resting&&!a.outreach);if(spare){r.cover=spare.id;spare.covering=r.id;route(s,spare,workCell(s,r));}}
 }
}
export function hire(s,type){
 const t=STAFF_TYPES[type];if(!t)return fail('Choose a staff role.');if(s.cash<t.cost)return fail('Not enough cash for recruitment.');if(s.staff.length>=24)return fail('The staffing limit is 24.');
 const id=s.nextId++,a={id,type,name:FIRST[id%FIRST.length]+' '+LAST[id%LAST.length],x:13.5,z:20.5,floor:0,energy:100,skill:1+random(s)*.3,room:null,path:[],resting:false,outreach:null};spend(s,t.cost);s.staff.push(a);management.initializeDepth(s);assignStaff(s);log(s,t.name+' hired',a.name+' has joined the team.','good');return {ok:true,staff:a};
}
export function fire(s,id){const a=s.staff.find(a=>a.id===id);if(!a)return fail('Choose a staff member.');if(a.outreach)return fail('Wait for this employee to return from outreach.');for(const r of s.rooms){if(r.staff===id)r.staff=null;if(r.cover===id)r.cover=null;}s.staff=s.staff.filter(x=>x!==id);assignStaff(s);return {ok:true};}
export const dailyCost=s=>260+s.rooms.reduce((n,r)=>n+45+(r.level||0)*35,0)+s.staff.reduce((n,a)=>n+management.wage(a),0)+(s.policies.maintenance==='preventive'?100:0);
export function takeLoan(s){if(s.loan)return fail('Repay the current loan first.');s.loan=20000;s.cash+=20000;log(s,'Bank loan','A $20,000 lifeline. Daily interest is $200.');return {ok:true};}
export function repayLoan(s){if(!s.loan)return fail('There is no outstanding loan.');if(s.cash<s.loan)return fail('You need '+money(s.loan)+' to repay the loan.');s.cash-=s.loan;s.loan=0;return {ok:true};}
export function setOpen(s,v){s.open=!!v;log(s,v?'Doors open':'Admissions paused',v?'Reception is ready for the first patients.':'Existing patients will continue treatment.');}
function spawn(s,contract=null,extra={}){
 if(s.patients.length>=55)return false;
 const arrival=contract
  ? {condition:CONDITIONS[contract.condition],insurer:null}
  : management.referral(s,CONDITIONS.filter(c=>s.cured>=(c.unlock||0)),random(s));
 const id=s.nextId++;
 const isSurge=!!extra.surge;
 const hasIso=isSurge&&s.rooms.some(r=>r.type==='isolation'&&!r.closed&&roomStatus(s,r).ready);
 const hardCase=!contract&&!extra.ambulance&&!isSurge&&s.cured>=2&&((++s.hardCaseCount)%6===0);
 const stage=extra.stage||(hasIso?'isolation':'reception');
 const state=stage==='reception'?'walk':'queue';
 const p={id,name:FIRST[id%FIRST.length]+' '+LAST[(id*3)%LAST.length],condition:CONDITIONS.indexOf(arrival.condition),health:extra.health??(contract?58:90),patience:100,x:extra.x??13.5,z:extra.z??20.5,floor:extra.floor??0,stage,state,room:null,path:[],progress:0,billed:0,routeRevision:-1,wait:0,angle:Math.PI,thirst:20+random(s)*15,bladder:15+random(s)*15,boredom:15,confidence:0,attempts:0,urgency:extra.urgency??(contract?4:1),contract:contract?.uid||null,amenity:null,seat:null,bed:null,arrived:s.time,careStep:0,careHistory:[],supplyReserved:false,roomWait:0,boughtGift:false,labTested:false,hardCase,examHistory:[],nextExam:null,ambulance:!!extra.ambulance,ambulanceDeadline:extra.ambulanceDeadline??null,surge:isSurge,...(arrival.insurer?{insurer:arrival.insurer}:{})};
 s.patients.push(p);
 if(hardCase)log(s,'Hard case flagged',p.name+' arrived with a complex case. Inspect them to steer examinations.');
 return true;
}
function queuePosition(s,p){
 const index=s.patients.filter(q=>q.stage===p.stage&&q.room===p.room&&management.queuePriority(s,q,p)<0&&q.state!=='exit').length;
 if(p.stage==='reception')return {x:13+index%2,z:18+Math.floor(index/2)%3,floor:0};
 if(p.seat){const bench=s.items.find(i=>i.id===p.seat.id);if(bench&&pathfind(s,p,p.seat.destination))return p.seat.destination;p.seat=null;}
 for(const bench of s.items.filter(i=>i.type==='bench'&&(i.floor||0)===(p.floor||0))){
  if(s.patients.filter(q=>q!==p&&q.seat?.id===bench.id).length>=2)continue;
  const dest=amenityApproach(s,p,bench);if(dest&&dist(dest,p)<9){p.seat={id:bench.id,destination:dest};return dest;}
 }
 const r=s.rooms.find(r=>r.id===p.room);if(!r)return {x:12+p.id%4,z:4+p.id%13,floor:p.floor||0};
 const fl=r.floor||0,o=doorOutside(r),c=[];for(let z=Math.max(1,o.z-3);z<=Math.min(DEPTH-2,o.z+3);z++)for(let x=Math.max(1,o.x-3);x<=Math.min(WIDTH-2,o.x+3);x++)if(!roomAt(s,x,z,fl)&&!itemAt(s,x,z,fl))c.push({x,z,floor:fl});c.sort((a,b)=>dist(a,o)-dist(b,o));return c[index%c.length]||o;
}
export function roomFitsPatient(s,r,p){
 if(r.type!==p.stage)return false;
 const cond=CONDITIONS[p.condition];
 if(cond?.machine&&p.stage===cond.treatment&&!p.nextExam&&!roomItems(s,r).some(i=>i.type===cond.machine))return false;
 return true;
}
function candidateRoom(s,p){const c=s.rooms.filter(r=>roomFitsPatient(s,r,p)&&!r.closed&&roomStatus(s,r).ready);c.sort((a,b)=>Number(!operations.supplyReady(s,a.type))-Number(!operations.supplyReady(s,b.type))||s.patients.filter(q=>q.room===a.id).length-s.patients.filter(q=>q.room===b.id).length||a.id-b.id);return c.find(r=>pathfind(s,p,doorOutside(r)))||null;}
function finish(s,p){
 const r=s.rooms.find(r=>r.id===p.room),a=workingStaff(s,r);
 a.experience+=management.researched(s,'training')?2:1;if(a.experience%12===0)a.skill=Math.min(1.9,a.skill+.02);
 r.completed++;r.condition=Math.max(0,r.condition-(r.type==='gp'?1:2)*(management.researched(s,'engineering')?.65:1)/(1+r.level*.15));
 const fee=management.careFee(s,p,r.type),expense=r.type==='gp'?8:r.type==='pharmacy'?25:r.type==='ward'?40:r.type==='scanner'?65:r.type==='isolation'?20:120;
 spend(s,expense);
 if(p.nextExam==='interview'&&r.type==='gp'){
  p.confidence=clamp(p.confidence+.1,0,.99);p.diagnosed=true;p.nextExam=null;p.stage=operations.carePlan(p)[p.careStep||0];p.room=null;p.state='queue';p.progress=0;p.path=[];p.seat=null;p.supplyReserved=false;p.roomWait=0;
  log(s,'Follow-up consult complete',p.name+' confidence rose to '+Math.round(p.confidence*100)+'%.','good');
  return;
 }
 if(p.nextExam==='scan'&&r.type==='scanner'){
  earn(s,fee);p.billed+=fee;p.confidence=clamp(p.confidence+.18,0,.99);p.diagnosed=true;p.nextExam=null;p.stage=operations.carePlan(p)[p.careStep||0];p.room=null;p.state='queue';p.progress=0;p.path=[];p.seat=null;p.supplyReserved=false;p.roomWait=0;
  log(s,'Diagnostic scan complete',p.name+' confidence rose to '+Math.round(p.confidence*100)+'%.','good');
  return;
 }
 if(p.stage==='gp'){
  if(!p.diagnosed){earn(s,fee);p.billed+=fee;}
  p.confidence=Math.min(.99,management.diagnosisConfidence(s,r,a)+p.attempts*.03-(p.hardCase&&!p.examHistory?.length?.12:0));p.diagnosed=true;p.stage=operations.carePlan(p)[p.careStep||0];p.room=null;p.state='queue';p.progress=0;p.path=[];p.seat=null;p.supplyReserved=false;p.roomWait=0;
  if(p.confidence<.88&&!p.labTested&&s.rooms.some(lr=>lr.type==='pathology'&&!lr.closed&&roomStatus(s,lr).ready))management.submitLabSample(s,p.id);
 }else if(r.type!=='isolation'&&random(s)>management.treatmentChance(s,r,a,p)){
  s.failedTreatments++;p.attempts++;p.health=Math.max(1,p.health-8);p.patience=Math.max(0,p.patience-8);p.stage='gp';p.room=null;p.state='queue';p.progress=0;p.path=[];p.bed=null;p.supplyReserved=false;p.roomWait=0;
  log(s,'A second opinion',p.name+' needs a revised diagnosis after unsuccessful treatment. No treatment fee was charged.','bad');
  if(p.attempts>=3)abandon(s,p);
 }else{
  earn(s,fee);p.billed+=fee;p.careHistory??=[];p.careHistory.push({stage:r.type,time:s.time,fee});p.supplyReserved=false;
  const plan=operations.carePlan(p);
  if(r.type!=='isolation'&&(p.careStep||0)<plan.length-1){p.careStep=(p.careStep||0)+1;p.stage=plan[p.careStep];p.room=null;p.state='queue';p.progress=0;p.path=[];p.bed=null;p.roomWait=0;p.health=Math.min(100,p.health+8);p.patience=Math.min(100,p.patience+5);log(s,'Follow-up care',p.name+' now needs '+ROOM_TYPES[p.stage].name.toLowerCase()+'.');return;}
  s.cured++;if(s.contract&&p.contract===s.contract.uid)s.contract.cured++;
  if(r.type==='isolation'&&s.surge)s.surge.treated=(s.surge.treated||0)+1;
  const themeMatch=management.wardThemeMatches(r,p.condition);
  const ambBonus=p.ambulance&&p.ambulanceDeadline!=null&&s.time<=p.ambulanceDeadline;
  if(ambBonus){earn(s,650);s.ambulanceSaved=(s.ambulanceSaved||0)+1;s.reputation=clamp(s.reputation+1.5,0,100);log(s,'Ambulance patient saved',p.name+' cured on time · +$650 emergency bonus.','good');}
  if(themeMatch)s.reputation=clamp(s.reputation+.8,0,100);
  s.satisfaction=s.satisfaction*.92+clamp(p.patience-(p.boredom||0)*.25+(s.policies.fees===80?8:s.policies.fees===125?-12:0)+(themeMatch?8:0),0,100)*.08;
  s.reputation=clamp(s.reputation+1.2+(p.patience>80?.15:0),0,100);p.health=100;p.state='exit';p.stage='leaving';p.room=null;p.bed=null;p.seat=null;route(s,p,ENTRY);
  log(s,'Another happy discharge',p.name+' recovered from '+CONDITIONS[p.condition].name.toLowerCase()+'. +'+money(fee),'good');if(s.cured===6)log(s,'Diagnostics unlocked','Scanner rooms and specialist recruitment are now available.','good');if(s.cured===10)log(s,'Psychiatry unlocked','New referrals need talking therapies and, sometimes, follow-up prescriptions.','good');if(s.cured===16)log(s,'Surgery unlocked','Spontaneous paperwork can now be removed surgically.','good');if(s.cured===22)log(s,'Physiotherapy unlocked','Rehabilitation referrals may need ward aftercare.','good');
 }
}
function abandon(s,p,dead=false){if(p.state==='exit')return;s.lost++;if(dead){s.deaths++;spend(s,2500);}s.reputation=clamp(s.reputation-(dead?7:3),0,100);p.state='exit';p.stage='leaving';p.room=null;p.path=[];p.amenity=null;p.seat=null;p.bed=null;route(s,p,ENTRY);log(s,dead?'An unfortunate outcome':'Patient leaving',p.name+(dead?' did not receive care in time.':' left without completing treatment.'),'bad');}
export function sendHome(s,id){const p=s.patients.find(p=>p.id===id);if(!p||p.state==='exit')return fail('Choose a patient still in the hospital.');abandon(s,p);return {ok:true};}
function amenityApproach(s,p,item){
 const fl=item.floor||0,f=footprint(item.type,item.rotation),cells=[];
 for(let z=item.z-1;z<=item.z+f.h;z++)for(let x=item.x-1;x<=item.x+f.w;x++){
  if(!within(x,z)||itemAt(s,x,z,fl)||x!==item.x-1&&x!==item.x+f.w&&z!==item.z-1&&z!==item.z+f.h)continue;
  if(item.room&&roomAt(s,x,z,fl)?.id!==item.room)continue;
  if(s.patients.some(q=>q!==p&&[q.amenity?.destination,q.seat?.destination].some(t=>t&&t.x===x&&t.z===z&&(t.floor||0)===fl)))continue;cells.push({x,z,floor:fl});
 }
 cells.sort((a,b)=>dist(a,p)-dist(b,p));return cells.find(c=>pathfind(s,p,c))||null;
}
function startNeed(s,p){
 if(p.health<35||s.time<(p.needRetry||0))return false;p.needRetry=s.time+5;
 const wants=[];
 if(p.bladder>=70)wants.push('toilet');
 if(p.thirst>=55||(p.boredom||0)>=50)wants.push('cafe');
 if((p.boredom||0)>=45&&!p.boughtGift)wants.push('gift');
 if(p.thirst>=70)wants.push('drink');
 if(p.bladder>=70&&p.bladder>p.thirst&&wants[0]!=='toilet'){wants.splice(wants.indexOf('toilet'),1);wants.unshift('toilet');}
 for(const kind of wants){
  const itemType=kind==='toilet'?'toilet':kind==='cafe'?'cafe_table':kind==='gift'?'gift_counter':'vending';
  const candidates=s.items.filter(i=>i.type===itemType&&!s.patients.some(q=>q!==p&&q.amenity?.id===i.id));
  candidates.sort((a,b)=>dist(a,p)-dist(b,p));
  for(const item of candidates){
   const room=s.rooms.find(r=>r.id===item.room);
   if(kind!=='drink'&&(!room||room.closed||!roomStatus(s,room).ready))continue;
   if((kind==='cafe'||kind==='gift')&&(!workingStaff(s,room)||workingStaff(s,room).path.length))continue;
   const destination=amenityApproach(s,p,item);if(!destination)continue;
   const duration=kind==='toilet'?7/(1+(room.level||0)*.15):kind==='cafe'?6:kind==='gift'?4:4;
   p.state='amenity';p.amenity={id:item.id,kind,roomId:room?.id||null,destination,progress:0,duration};p.seat=null;route(s,p,destination);return true;
  }
 }
 return false;
}
function litter(s,p){
 if(s.items.some(i=>i.type==='bin'&&(i.floor||0)===(p.floor||0)&&dist(i,p)<4)||s.litter.length>=80)return;
 s.litter.push({id:s.nextId++,x:Math.floor(p.x)+.5,z:Math.floor(p.z)+.5,floor:p.floor||0});s.litterRevision++;
}
function amenityTick(s,p,dt){
 const a=p.amenity,item=s.items.find(i=>i.id===a?.id);
 if(!item){p.state='queue';p.amenity=null;p.path=[];return;}
 if(a.roomId){const room=s.rooms.find(r=>r.id===a.roomId);if(!room||room.closed||!roomStatus(s,room).ready){p.state='queue';p.amenity=null;p.path=[];return;}}
 if(p.routeRevision!==s.revision&&!route(s,p,a.destination)){p.state='queue';p.amenity=null;return;}
 move(s,p,dt);
 if(!p.path.length&&(p.floor||0)===(a.destination.floor||0)&&dist(p,{x:a.destination.x+.5,z:a.destination.z+.5,floor:a.destination.floor||0})<.2){
  a.progress+=dt;
  if(a.progress>=a.duration){
   if(a.kind==='drink'){p.thirst=8;earn(s,12);litter(s,p);}
   else if(a.kind==='cafe'){p.thirst=5;p.boredom=Math.max(0,(p.boredom||0)-30);earn(s,35);const r=s.rooms.find(x=>x.id===a.roomId);if(r)r.completed++;}
   else if(a.kind==='gift'){p.boredom=Math.max(0,(p.boredom||0)-35);p.boughtGift=true;earn(s,45);s.reputation=clamp(s.reputation+.15,0,100);const r=s.rooms.find(x=>x.id===a.roomId);if(r)r.completed++;}
   else p.bladder=5;
   const relief=a.kind==='cafe'?(management.researched(s,'hospitality')?28:22):a.kind==='gift'?18:(management.researched(s,'hospitality')?20:12);
   p.patience=clamp(p.patience+relief,0,100);p.amenity=null;p.state='queue';p.path=[];
  }
 }
}
function staffTick(s,a,dt){
 if(a.outreach)return;
 a.morale=clamp(a.morale+dt*(a.resting?.12:a.energy<25?-.055:.003)+dt*a.payBonus*.025+(s.cleanliness<60?-dt*.03:0),0,100);
 if(a.morale<25&&!a.moraleWarned){a.moraleWarned=true;log(s,'Staff morale is falling',a.name+' needs rest, cleaner surroundings or better pay.','bad');}
 if(a.morale>55)a.moraleWarned=false;
 if(a.training){a.training.remaining-=dt*(a.trait==='learner'?1.4:1)*(management.researched(s,'training')?1.35:1);a.energy=clamp(a.energy+dt*.4,0,100);if(a.training.remaining<=0){a.training=null;a.rank++;a.skill=Math.min(2,a.skill+.14);a.morale=clamp(a.morale+10,0,100);a.routeRevision=-1;log(s,'Training completed',a.name+' has reached professional level '+(a.rank+1)+'.','good');}return;}
 if(a.type==='janitor'){
  const threshold=s.policies.maintenance==='preventive'?95:s.policies.maintenance==='economy'?45:80;
  const r=s.rooms.filter(r=>r.condition<threshold&&!r.upgrading).sort((a,b)=>a.condition-b.condition)[0];
  const rubbish=s.litter.filter(l=>!s.staff.some(b=>b!==a&&b.cleanTarget===l.id)).sort((l,k)=>dist(l,a)-dist(k,a))[0];
  if(rubbish&&(!r||r.condition>20)){
   if(a.cleanTarget!==rubbish.id||a.routeRevision!==s.revision){a.cleanTarget=rubbish.id;a.cleanProgress=0;route(s,a,rubbish);}
   move(s,a,dt,1.8*(1+a.rank*.08));if(!a.path.length&&(a.floor||0)===(rubbish.floor||0)&&dist(a,rubbish)<.2){a.cleanProgress+=dt*a.skill;if(a.cleanProgress>=1.2){s.litter=s.litter.filter(l=>l.id!==rubbish.id);s.litterRevision++;a.cleanTarget=null;}}return;
  }
  a.cleanTarget=null;
  if(r){const t=workCell(s,r);if(a.targetRoom!==r.id||a.routeRevision!==s.revision){a.targetRoom=r.id;route(s,a,t);}move(s,a,dt,1.8*(1+a.rank*.08));if(!a.path.length)r.condition=clamp(r.condition+dt*6*a.skill,0,100);}
  else{if(!a.path.length&&dist(a,{x:14.5,z:16.5,floor:0})>1)route(s,a,{x:14,z:16,floor:0});move(s,a,dt);}
  return;
 }
 const r=s.rooms.find(r=>r.id===(a.room||a.covering));if(!r){move(s,a,dt);a.energy=clamp(a.energy+dt*(a.resting&&!a.path.length?5:.3),0,100);if(a.resting&&a.energy>=95){a.resting=false;route(s,a,{x:14,z:16,floor:0});}return;}
 const rest=s.rooms.find(r=>r.type==='staff'&&!r.closed&&roomStatus(s,r).ready&&s.staff.filter(b=>b!==a&&b.resting&&b.restRoom===r.id).length<roomItems(s,r).filter(i=>i.type==='sofa').length*2);
 if(!a.resting&&a.energy<22&&rest){a.resting=true;a.restRoom=rest.id;route(s,a,workCell(s,rest));}
 if(a.resting){const lounge=s.rooms.find(r=>r.id===a.restRoom);if(!lounge){a.resting=false;route(s,a,workCell(s,r));}else{move(s,a,dt);if(!a.path.length)a.energy=clamp(a.energy+dt*5*(1+lounge.level*.15),0,100);if(a.energy>=95){a.resting=false;route(s,a,workCell(s,r));}return;}}
 if(a.routeRevision!==s.revision)route(s,a,workCell(s,r));move(s,a,dt);a.energy=clamp(a.energy-dt*.045*(a.trait==='tireless'?.8:1),5,100);
}
function ambulanceTick(s,dt){
 const bays=s.rooms.filter(r=>r.type==='ambulance_bay'&&!r.closed&&roomStatus(s,r).missing.length===0);
 if(!s.open||!bays.length)return;
 s.ambulanceTimer-=dt;
 if(s.ambulanceTimer>0)return;
 s.ambulanceTimer=75;
 const gps=s.rooms.filter(r=>r.type==='gp'&&!r.closed);
 const bay=bays.find(b=>roomStatus(s,b).ready&&(!gps.length?pathfind(s,doorOutside(b),ENTRY):gps.some(g=>pathfind(s,doorOutside(b),doorOutside(g)))));
 if(!bay){
  s.reputation=clamp(s.reputation-2,0,100);
  log(s,'Ambulance bay blocked','An ambulance could not reach a clear corridor to the clinics.','bad');
  return;
 }
 const drop=doorOutside(bay);let arrived=0;
 for(let n=0;n<2;n++){
  if(spawn(s,null,{x:drop.x+.5,z:drop.z+.5,floor:0,stage:'gp',health:62,urgency:4,ambulance:true,ambulanceDeadline:s.time+110}))arrived++;
 }
 if(arrived)log(s,'Ambulance arrival',arrived+' timed emergency patients arrived at the Ambulance bay.','good');
}
export function tick(s,dt){
 if(s.ended||!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,.5);s.time+=dt;
 operations.suppliesTick(s);
 const day=Math.floor(s.time/DAY_LENGTH)+1;
 if(day!==s.day){
  const cost=dailyCost(s)+(s.loan?200:0);spend(s,cost);s.day=day;
  s.lastReport={day:day-1,cured:s.cured-s.dayStart.cured,earned:s.earned-s.dayStart.earned,spent:s.spent-s.dayStart.spent,payroll:cost,cash:s.cash,lost:s.lost-s.dayStart.lost};
  s.dayStart={earned:s.earned,spent:s.spent,cured:s.cured,lost:s.lost};s.history.push(s.lastReport);s.history=s.history.slice(-14);
  log(s,'Day '+s.day+' · morning accounts','Payroll and running costs: '+money(cost)+'.');
  if((day-1)%management.YEAR_DAYS===0)management.evaluateYearAward(s);
  if(s.open&&s.cured>=4&&day>=4&&day%4===0&&!s.surge?.active)management.startSurgeDay(s);
 }
 s.arrival-=dt;
 if(s.open&&s.arrival<=0){
  const surgeActive=!!s.surge?.active;
  spawn(s,null,surgeActive?{surge:true}:{});
  const base=Math.max(7,15-s.reputation*.055)*(s.policies.fees===80?.82:s.policies.fees===125?1.22:1);
  s.arrival=base*(surgeActive?.45:CAMPAIGN_SITES[s.site]?.challenge?.75:1);
 }
 if(s.contract?.pending>0&&spawn(s,s.contract))s.contract.pending--;
 ambulanceTick(s,dt);
 s.dispatch-=dt;const dispatch=s.dispatch<=0;if(dispatch){s.dispatch=1;assignStaff(s);}for(const a of s.staff)staffTick(s,a,dt);
 management.labTick(s,dt,roomStatus,workingStaff);
 const comforts=s.items.filter(i=>['plant','radiator','cafe_table','gift_counter'].includes(i.type));
 const targetClean=clamp(100-s.litter.length*5-s.patients.length*.15,0,100);s.cleanliness+=clamp(targetClean-s.cleanliness,-dt*1.5,dt*.7);
 for(const p of [...s.patients]){
  if(p.state==='exit'){if(p.routeRevision!==s.revision)route(s,p,ENTRY);move(s,p,dt,1.8);if(!p.path.length&&(p.floor||0)===0&&dist(p,{x:13.5,z:20.5,floor:0})<.2)s.patients=s.patients.filter(q=>q!==p);continue;}
  p.health=Math.max(0,p.health-dt*(p.urgency>=4?.09:.035));p.thirst=clamp(p.thirst+dt*.17,0,100);p.bladder=clamp(p.bladder+dt*.13,0,100);
  const nearDecor=comforts.filter(i=>(i.floor||0)===(p.floor||0)&&dist(i,p)<4).length;
  const comfort=nearDecor>0||p.seat&&!p.path.length,kindStaff=s.staff.some(a=>!a.outreach&&a.trait==='kind'&&(a.floor||0)===(p.floor||0)&&dist(a,p)<4);
  if(p.state==='queue'||p.stage==='reception'){
   const boredomDelta=nearDecor>=2?-.15:.26*(1-Math.min(.75,nearDecor*.25))-(p.seat&&!p.path.length?.08:0);
   p.boredom=clamp((p.boredom||0)+dt*boredomDelta,0,100);
  }
  const activeRoom=p.room?s.rooms.find(r=>r.id===p.room):null;
  const themeCalm=activeRoom&&management.wardThemeMatches(activeRoom,p.condition)?.8:1;
  p.patience=clamp(p.patience-dt*(p.state==='service'?.025:comfort?.055:.15)*themeCalm*(s.cleanliness<60?1.5:1)*(s.policies.fees===125?1.2:s.policies.fees===80?.9:1)*(p.state==='queue'?management.priceStrain(s,p.stage):1)*(p.thirst>85||p.bladder>85?1.8:1)*((p.boredom||0)>70?1.35:1)*(management.researched(s,'hospitality')?.8:1)+(kindStaff?dt*.035:0),0,100);
  if(p.patience<=0||p.health<=0){abandon(s,p,p.health<=0);continue;}
  if(p.state==='amenity'){amenityTick(s,p,dt);continue;}
  if(dispatch&&p.state==='queue'&&startNeed(s,p)){amenityTick(s,p,dt);continue;}
  if(p.stage==='reception'){
   const ahead=s.patients.some(q=>q.stage==='reception'&&q.id<p.id),target=ahead?queuePosition(s,p):{x:13,z:18,floor:0};
   if(dispatch&&(p.routeRevision!==s.revision||!p.path.length&&dist(p,{x:target.x+.5,z:target.z+.5,floor:0})>.2))route(s,p,target);move(s,p,dt);
   if(!ahead&&!p.path.length&&(p.floor||0)===0&&dist(p,{x:13.5,z:18.5,floor:0})<.2){p.progress+=dt;if(p.progress>=2.8){p.stage='gp';p.state='queue';p.progress=0;p.path=[];p.routeRevision=-1;}}continue;
  }
  let r=s.rooms.find(r=>r.id===p.room);
  if(dispatch&&p.state==='queue'&&(!r||!roomFitsPatient(s,r,p)||!roomStatus(s,r).ready||r.closed)){const replacement=candidateRoom(s,p);if(replacement?.id!==p.room){p.room=replacement?.id||null;p.path=[];p.routeRevision=-1;}r=replacement;}
  if(!r){if(dispatch&&(!p.path.length||p.routeRevision!==s.revision))route(s,p,queuePosition(s,p));move(s,p,dt);p.wait+=dt;p.roomWait=(p.roomWait||0)+dt;continue;}
  const a=workingStaff(s,r),slots=r.type==='ward'?roomItems(s,r).filter(i=>i.type==='bed').length:1,active=s.patients.filter(q=>q.room===r.id&&(q.state==='service'||q.state==='enter')),prior=s.patients.some(q=>q.room===r.id&&management.queuePriority(s,q,p)<0&&q.state==='queue');
  if(p.state==='queue'&&active.length<slots&&!prior&&roomFitsPatient(s,r,p)&&roomStatus(s,r).ready&&roomStatus(s,r).intake&&a&&!a.path.length&&operations.reserveSupply(s,p,r.type)){r.waitTotal+=p.roomWait||0;r.started++;p.roomWait=0;p.state='enter';p.seat=null;if(r.type==='ward')p.bed=roomItems(s,r).find(i=>i.type==='bed'&&!active.some(q=>q.bed===i.id))?.id||null;p.destination=patientCell(s,r,p);route(s,p,p.destination);}
  if(p.state==='queue'){const t=queuePosition(s,p);if(dispatch&&(p.routeRevision!==s.revision||!p.path.length&&dist(p,{x:t.x+.5,z:t.z+.5,floor:t.floor||0})>.3))route(s,p,t);move(s,p,dt);p.wait+=dt;p.roomWait=(p.roomWait||0)+dt;}
  else if(p.state==='enter'){if(p.routeRevision!==s.revision){p.destination=patientCell(s,r,p);route(s,p,p.destination);}move(s,p,dt);if(!p.path.length&&roomAt(s,Math.floor(p.x),Math.floor(p.z),p.floor||0)?.id===r.id){p.state='service';p.progress=0;}}
  else if(p.state==='service'&&roomStatus(s,r).ready&&a&&!a.path.length){r.busyTime+=dt;p.progress+=dt*a.skill*(.55+a.energy*.0045)*(a.trait==='quick'?1.1:1)*(a.morale<25?.85:1);a.energy=Math.max(5,a.energy-dt*.45*(a.trait==='tireless'?.8:1));if(p.progress>=management.serviceDuration(s,r))finish(s,p);}
 }
 const researchPower=s.staff.filter(a=>a.type==='researcher'&&!a.outreach&&!a.resting&&!a.training&&!a.path.length&&s.rooms.some(r=>r.id===(a.room||a.covering)&&r.type==='research'&&workingStaff(s,r)?.id===a.id&&!r.closed&&roomStatus(s,r).ready)).reduce((n,a)=>n+a.skill*(.5+a.energy*.005)*(1+s.rooms.find(r=>r.id===(a.room||a.covering)).level*.15),0);
 management.developmentTick(s,dt,researchPower);
 if(s.research.active)for(const r of s.rooms)if(r.type==='research'&&roomStatus(s,r).ready&&!r.closed&&workingStaff(s,r)&&!workingStaff(s,r).path.length)r.busyTime+=dt;
 if(s.cash<-15000)s.ended='The hospital is insolvent. Secure a loan before the cash runs out, or start again.';
}
export function objectives(s){
 const ready=t=>s.rooms.some(r=>r.type===t&&roomStatus(s,r).ready);
 if(s.site==='harbor_clinic'){
  const left=s.siteDeadline!=null?Math.max(0,Math.ceil(s.siteDeadline-s.time)):0;
  return [
   {text:'Build GP, pharmacy and ward quickly',done:ready('gp')&&ready('pharmacy')&&ready('ward')},
   {text:'Cure 12 patients before Day 4',done:s.cured>=12,progress:s.cured+' / 12 · '+left+'s left'},
   {text:'Keep reputation at 60 or higher',done:s.reputation>=60,progress:Math.round(s.reputation)+' / 60'},
   {text:'At most 2 losses or walkouts',done:s.lost<=2,progress:s.lost+' / 2'},
  ];
 }
 if(s.site==='summit_general'){
  const upper=s.rooms.some(r=>(r.floor||0)===1);
  return [
   {text:'Build stairs or a lift and an upper-storey room',done:upper},
   {text:'Cure 45 patients',done:s.cured>=45,progress:s.cured+' / 45'},
   {text:'Reach 75 reputation',done:s.reputation>=75,progress:Math.round(s.reputation)+' / 75'},
   {text:'Win an annual happiness award',done:(s.awardsWon||0)>=1,progress:(s.awardsWon||0)+' / 1'},
  ];
 }
 return [
  {text:'Build and furnish a GP office',done:ready('gp')},
  {text:'Hire a doctor and two nurses',done:s.staff.some(a=>a.type==='doctor')&&s.staff.filter(a=>a.type==='nurse').length>=2},
  {text:'Open a pharmacy and a ward',done:ready('pharmacy')&&ready('ward')},
  {text:'Open the hospital to patients',done:s.open||s.cured>0},
  {text:'Cure 30 patients',done:s.cured>=30,progress:s.cured+' / 30'},
  {text:'Reach 65 reputation with five rooms',done:s.reputation>=65&&s.rooms.length>=5,progress:Math.round(s.reputation)+' rep · '+s.rooms.length+' rooms'},
 ];
}
export function validSave(s){
 if(!s||s.version!==2||![s.cash,s.time,s.seed,s.nextId,s.cured,s.reputation].every(Number.isFinite)||s.time<0||s.nextId<1)return false;
 if(!Array.isArray(s.rooms)||s.rooms.length>50||!Array.isArray(s.items)||s.items.length>350||!Array.isArray(s.staff)||s.staff.length>24||!Array.isArray(s.patients)||s.patients.length>60)return false;
 const ids=[...s.rooms,...s.items,...s.staff,...s.patients].map(x=>x.id);if(ids.some(id=>!integer(id)||id<1)||new Set(ids).size!==ids.length)return false;
 if(!s.rooms.every(r=>ROOM_TYPES[r.type]&&[r.x,r.z,r.w,r.h].every(integer)&&r.w>=ROOM_TYPES[r.type].min&&r.h>=ROOM_TYPES[r.type].min&&within(r.x,r.z)&&within(r.x+r.w-1,r.z+r.h-1)&&r.door&&within(r.door.x,r.door.z)&&['north','south','east','west'].includes(r.door.side)&&Number.isFinite(r.condition)))return false;
 if(!s.items.every(i=>EQUIPMENT[i.type]&&within(i.x,i.z)&&integer(i.rotation)&&i.rotation>=0&&i.rotation<4))return false;
 if(![...s.staff,...s.patients].every(a=>Number.isFinite(a.x)&&Number.isFinite(a.z)&&a.x>=0&&a.x<WIDTH&&a.z>=0&&a.z<DEPTH&&Array.isArray(a.path)&&a.path.every(p=>within(p.x,p.z))))return false;
 return s.staff.every(a=>STAFF_TYPES[a.type]&&Number.isFinite(a.energy))&&s.patients.every(p=>CONDITIONS[p.condition]&&Number.isFinite(p.health)&&Number.isFinite(p.patience))&&Array.isArray(s.log)&&management.depthSaveValid(s);
}
