import { showCursor } from "./cursor.js";
import { localizedDrawOptions as __l10nDrawOptions } from "./l10n/font.js";
import { withLanguageRender as __l10nRender } from "./l10n/menu.js";
// localization-runtime:attached
import { localizedFont as __l10nFont } from "./l10n/font.js";
// display-localization:attached
import { localizedText as __displayText, wrapDisplayText as __wrapDisplay, preserveUserText as __keepDisplayText } from "./l10n/text.js";
import { frame, onStart, onUpdate, onQuit, onSuspend } from 'starhermit:engine';
import { openLocalizedOptions as __l10nOptions } from './l10n/menu.js';
import * as draw from 'starhermit:draw';
import { onAction, onGesture, onPointerButton, onWheel, isDown, pointer, setCursor } from 'starhermit:input';
import { storage } from 'starhermit:storage';
import * as M from './model.js';
import * as view from './render.js';
import * as sound from './sound.js';
import {drawManagement} from './management-ui.js';

const C={paper:'#f4f2e9',white:'#fffef7',ink:'#294a3c',muted:'#829080',line:'#dce0d1',green:'#47765b',sage:'#e3e9d8',orange:'#bc7e59',red:'#ad5c4b',dark:'#294b3d',yellow:'#e7d8b3'};
let s=M.fresh(),paused=true,speed=1,tab='rooms',tool={kind:'room',type:'gp'},selected=null,anchor=null,pending=null,hoverTile=null,rotation=0,activeFloor=0;
let buttons=[],panelRect=null,U=1,W=1440,H=900,mobile=false,scroll=0,maxScroll=0,toast='',toastTimer=0,modal=null,saveTimer=0,clock=0,wallMode=1,roomFilter=null;
let dragUI=false,pinchZoom=1,lastCured=0,showFlow=false;
let managementTab='policies',managementScroll=0,managementMax=0,managementBody=null;
let knownResearch=0,knownContracts=0,knownFailures=0,knownRating=0,knownAwards=0;
const SAVE='perpetual-care-hospital-v2', CAMPAIGN_SAVE='perpetual-care-campaign-v1';
function save(){try{storage.setJson(SAVE,s);if(s.campaign)storage.setJson(CAMPAIGN_SAVE,s.campaign);}catch{notice('The save could not be written.');}}
onQuit(save);onSuspend(save);
onStart(()=>{showCursor();try{const restored=M.restoreSave(storage.getJson(SAVE));if(restored){s=restored;tool={kind:'select'};tab='hospital';notice('Hospital restored. Take a moment before resuming.');}else{const camp=storage.getJson(CAMPAIGN_SAVE);if(camp&&Array.isArray(camp.unlocked))s.campaign={unlocked:[...new Set(['st_margin',...camp.unlocked])],completed:Array.isArray(camp.completed)?camp.completed:[]};}}catch{}view.init();sound.init();lastCured=s.cured;knownResearch=s.research.completed.length;knownContracts=s.contractsWon;knownFailures=s.contractsFailed;knownRating=s.rating;knownAwards=s.awardsWon||0;});
function notice(t){toast=t;toastTimer=4;}
function result(r,success=''){if(!r.ok){notice(r.error);sound.cue('error');return false;}sound.cue('build');if(success)notice(success);save();return true;}
function cancel(){anchor=null;pending=null;tool={kind:'select'};view.disposePreview();}
function switchFloor(fl){activeFloor=fl===1?1:0;view.setFloor(activeFloor);anchor=null;pending=null;view.disposePreview();notice(activeFloor===1?'Viewing upper storey (2F).':'Viewing ground floor (1F).');}
function selectTab(t){tab=t;scroll=0;anchor=null;pending=null;tool={kind:'select'};if(t==='equipment')roomFilter=selected?.kind==='room'?s.rooms.find(r=>r.id===selected.id)?.type:null;}
function equip(type){tool={kind:'item',type};anchor=null;pending=null;tab='equipment';}
function chooseRoom(type){tool={kind:'room',type};anchor=null;pending=null;tab='rooms';selected=null;scroll=0;notice('Drag a rectangle, or tap two opposite corners.');}
function choosePrefab(id){tool={kind:'prefab',id};anchor=null;pending=null;tab='rooms';selected=null;notice('Click an empty floor area to stamp this prefab.');}
function selectedRoom(){return selected?.kind==='room'?s.rooms.find(r=>r.id===selected.id):null;}
function manage(section='policies'){cancel();modal='manage';managementTab=section;managementScroll=0;}
function reset(siteId=null){const camp=s.campaign;s=M.fresh(73,siteId||s.site||'st_margin',camp);paused=true;modal=null;selected=null;roomFilter=null;activeFloor=0;view.setFloor(0);tab='rooms';tool={kind:'room',type:'gp'};anchor=null;pending=null;scroll=0;view.setCamera({x:14,z:11,zoom:1,rotation:0});save();notice('A new lease. A clean floor. Your hospital.');}
function openSite(siteId){
 const r=M.openCampaignSite(s,siteId);
 if(!result(r))return;
 s=r.state;paused=true;modal=null;selected=null;roomFilter=null;activeFloor=0;view.setFloor(0);tab='rooms';tool={kind:'room',type:'gp'};anchor=null;pending=null;scroll=0;view.setCamera({x:14,z:11,zoom:1,rotation:0});
 lastCured=s.cured;knownResearch=0;knownContracts=0;knownFailures=0;knownRating=0;knownAwards=0;
 save();notice('Opened '+M.CAMPAIGN_SITES[siteId].name+'.');
}
function bounds(a,b){return {x:Math.min(a.x,b.x),z:Math.min(a.z,b.z),w:Math.abs(a.x-b.x)+1,h:Math.abs(a.z-b.z)+1};}
function arrange(id){const r=s.rooms.find(x=>x.id===id);if(r&&(r.floor||0)!==activeFloor)switchFloor(r.floor||0);modal=null;selected={kind:'room',id};tool={kind:'arrange'};tab='inspect';notice('Choose a furnishing, then its new position. R rotates it.');}
function expand(id){const r=s.rooms.find(r=>r.id===id);if(r&&(r.floor||0)!==activeFloor)switchFloor(r.floor||0);modal=null;selected={kind:'room',id};tool={kind:'expand',id,type:r.type};pending=null;anchor=null;notice('Draw a larger rectangle containing the whole room.');}
function pickUp(i){tool={kind:'move',id:i.id,type:i.type};rotation=i.rotation;notice('Choose the new position. Moving is free; Cancel keeps the original.');}
function commitRoom(){
 if(!pending)return;const b=pending;
 if(tool.kind==='expand'){if(result(M.expandRoom(s,tool.id,b.x,b.z,b.w,b.h),'Room expanded. Furnishings and staff retained.')){cancel();tab='inspect';}return;}
 const r=M.buildRoom(s,tool.type,b.x,b.z,b.w,b.h,activeFloor);
 if(result(r)){selected={kind:'room',id:r.room.id};roomFilter=r.room.type;tab='equipment';tool={kind:'item',type:M.ROOM_TYPES[r.room.type].required[0]};anchor=null;pending=null;scroll=0;notice('Room built. Now place the required equipment inside.');}
}
function hitUI(x,y){return modal||panelRect&&x>=panelRect.x&&x<=panelRect.x+panelRect.w&&y>=panelRect.y&&y<=panelRect.y+panelRect.h||y<(mobile?132:110)||y>H-64||pending&&y>H-144;}
function press(x,y){
 const px=x/U,py=y/U;
 for(let i=buttons.length-1;i>=0;i--){const b=buttons[i];if(px>=b.x&&px<=b.x+b.w&&py>=b.y&&py<=b.y+b.h){if(!b.disabled){sound.cue('click');b.fn();}return;}}
 if(hitUI(px,py))return;
 const p=view.pick(x,y);if(!p)return;
 if(['room','expand'].includes(tool.kind)){
  if(pending)return;
  if(!anchor){anchor=p;notice('Choose the opposite corner.');}
  else{pending=bounds(anchor,p);anchor=null;}return;
 }
 if(tool.kind==='prefab'){
  const r=M.stampPrefab(s,tool.id,p.x,p.z,activeFloor);
  if(result(r,'Prefab built and furnished.')){selected={kind:'room',id:r.room.id};tool={kind:'select'};tab='inspect';}
  return;
 }
 if(tool.kind==='item'){
  const r=M.placeItem(s,tool.type,p.x,p.z,rotation,activeFloor);
  if(result(r,M.EQUIPMENT[tool.type].name+' placed.')){
   const room=s.rooms.find(rr=>rr.id===r.item.room);if(room){selected={kind:'room',id:room.id};const missing=M.roomStatus(s,room).missing;if(missing.length)tool={kind:'item',type:missing[0]};else{tool={kind:'select'};notice(M.roomStatus(s,room).label==='Open'?'Room ready.':M.roomStatus(s,room).label+'.');}}
  }return;
 }
 if(tool.kind==='arrange'){const i=M.itemAt(s,p.x,p.z,activeFloor);if(i)pickUp(i);else notice('Choose an existing furnishing to move.');return;}
 if(tool.kind==='move'){if(result(M.moveItem(s,tool.id,p.x,p.z,rotation,activeFloor),'Furnishing moved.')){tool={kind:'arrange'};}return;}
 if(tool.kind==='door'){
  if(result(M.moveDoor(s,selected.id,p.x,p.z),'Door relocated.'))tool={kind:'select'};return;
 }
 if(tool.kind==='sell'){
  const item=M.itemAt(s,p.x,p.z,activeFloor);if(item)result(M.removeItem(s,item.id),'Object sold at half its purchase price.');else{const r=M.roomAt(s,p.x,p.z,activeFloor);if(r){selected={kind:'room',id:r.id};modal='demolish';}else notice('Choose an object or a room to sell.');}return;
 }
 const person=[...s.patients,...s.staff].filter(a=>!a.outreach&&(a.floor||0)===activeFloor).map(a=>({a,p:view.project(a.x,.6,a.z,a.floor||0)})).find(v=>Math.hypot(v.p.x-x,v.p.y-y)<18*U);
 if(person){selected={kind:person.a.type?'staff':'patient',id:person.a.id};tab='inspect';scroll=0;return;}
 const r=M.roomAt(s,p.x,p.z,activeFloor),item=M.itemAt(s,p.x,p.z,activeFloor);
 if(r){selected={kind:'room',id:r.id};roomFilter=r.type;tab='inspect';scroll=0;}
 else if(item){selected={kind:'item',id:item.id};tab='inspect';scroll=0;}
 else selected=null;
}
onGesture(e=>{
 const x=e.x/U,y=e.y/U;
 if(e.type==='tap')press(e.x,e.y);
 if(e.type==='dragStart'){dragUI=!!hitUI(e.startX/U,e.startY/U);if(!dragUI&&['room','expand'].includes(tool.kind)&&!pending)anchor=view.pick(e.startX,e.startY);}
 if(e.type==='drag'){
  if(dragUI){if(modal==='manage'&&managementBody&&e.startY/U>=managementBody.y)managementScroll=Math.max(0,Math.min(managementMax,managementScroll-e.dy/U));else if(!modal&&panelRect&&e.startY/U>panelRect.y+80)scroll=Math.max(0,Math.min(maxScroll,scroll-e.dy/U));}
  else if(!['room','expand'].includes(tool.kind)){view.pan(-e.dx/(22*U),-e.dy/(18*U));}
 }
 if(e.type==='dragEnd'&&!dragUI&&['room','expand'].includes(tool.kind)&&anchor){const p=view.pick(e.x,e.y);if(p&&!e.cancelled)pending=bounds(anchor,p);anchor=null;}
 if(e.type==='pinchStart')pinchZoom=view.cameraState().zoom;
 if(e.type==='pinch')view.setCamera({zoom:pinchZoom*e.scale});
});
onPointerButton(e=>{if(e.button===2&&e.pressed)cancel();});
onWheel((dx,dy)=>{if(modal==='manage'){managementScroll=Math.max(0,Math.min(managementMax,managementScroll+dy*42));return;}if(modal)return;const p=pointer();if(p&&panelRect&&p.x/U<panelRect.x+panelRect.w&&p.y/U>panelRect.y)scroll=Math.max(0,Math.min(maxScroll,scroll+dy*42));else view.setCamera({zoom:view.cameraState().zoom*Math.exp(-dy*.08)});});
onAction(e=>{
 if(!e.pressed)return;
 if(e.action==='cancel'){if(modal)modal=null;else cancel();return;}
 if(e.action==='management'){if(modal==='manage')modal=null;else manage();return;}
 if(modal)return;
 if(e.action==='pause')paused=!paused;
 if(e.action==='speed')speed=speed===1?2:speed===2?4:1;
 if(e.action==='build')selectTab('rooms');
 if(e.action==='equipment'){selectTab('equipment');roomFilter=null;}
 if(e.action==='hire')selectTab('staff');
 if(e.action==='inspect'){cancel();tab='inspect';}
 if(e.action==='rotate'){if(['item','move'].includes(tool.kind))rotation=(rotation+1)%4;else view.setCamera({rotation:view.cameraState().rotation+1});}
 if(e.action==='rotate_view')view.setCamera({rotation:view.cameraState().rotation-1});
 if(e.action==='flow')showFlow=!showFlow;
 if(e.action==='walls'){wallMode=(wallMode+1)%3;view.setWalls(wallMode);}
 if(e.action==='help')modal='help';
 if(e.action==='save'){save();notice('Hospital saved.');}
 if(e.action==='confirm')commitRoom();
 if(e.action==='zoom_in')view.setCamera({zoom:view.cameraState().zoom*1.13});
 if(e.action==='zoom_out')view.setCamera({zoom:view.cameraState().zoom/1.13});
});

// Immediate UI keeps the native and browser clients identical. All hit areas use
// the same logical coordinates as the text and shapes they surround.
function rect(x,y,w,h,c,r=0){if(r)draw.roundRect(x*U,y*U,w*U,h*U,r*U,c);else draw.rect(x*U,y*U,w*U,h*U,c);}
function line(x,y,x2,y2,c=C.line,lw=1){draw.line(x*U,y*U,x2*U,y2*U,c,lw*U);}
function text(t,x,y,size=13,c=C.ink,weight=400,font='sans-serif',align='start'){draw.text(__displayText(String(t)),x*U,y*U,__l10nDrawOptions({size:size*U,color:c,weight,font: __l10nFont(font),align}));}
function pill(t,x,y,w,c=C.sage){rect(x,y,w,23,c,5);text(t,x+w/2,y+5,10,C.ink,600,'sans-serif','center');}
function label(t,x,y,c=C.muted){text(t,x,y,10,c,600);}
function wrap(t,x,y,w,size=12,c=C.muted,lh=18){
 const lines=__wrapDisplay(String(t),w,value=>draw.measureText(__displayText(__keepDisplayText(value)),__l10nDrawOptions({size:size*U})).width/U);
 lines.forEach((line,i)=>text(line,x,y+i*lh,size,c));return Math.max(1,lines.length)*lh;
}
function button(t,x,y,w,h,fn,style='plain',disabled=false){
 const p=pointer(),hot=p&&p.x/U>=x&&p.x/U<=x+w&&p.y/U>=y&&p.y/U<=y+h;
 const fill=disabled?'#e6e6dc':style==='primary'?C.green:style==='orange'?C.orange:style==='selected'?C.sage:hot?'#e8ecdE':C.white;
 rect(x,y,w,h,fill,6);if(style==='plain')draw.strokeRoundRect(x*U,y*U,w*U,h*U,6*U,C.line,U);
 text(t,x+w/2,y+(h-14)/2,13,disabled?'#a6aa9c':['primary','orange'].includes(style)?'#fffdf3':C.ink,600,'sans-serif','center');buttons.push({x,y,w,h,fn,disabled});
}
function bar(x,y,w,value,c=C.green){rect(x,y,w,5,C.line,2);rect(x,y,w*Math.max(0,Math.min(1,value)),5,c,2);}
function cross(x,y,size,c){rect(x-size*.16,y-size/2,size*.32,size,c,1);rect(x-size/2,y-size*.16,size,size*.32,c,1);}
function header(){
 const hh=mobile?132:106;rect(0,0,W,hh,C.paper);line(0,hh,W,hh);
 const site=M.CAMPAIGN_SITES[s.site]||M.CAMPAIGN_SITES.st_margin;
 rect(20,17,35,35,C.green,10);cross(37.5,34.5,23,'#f9f2de');text('PERPETUAL CARE',65,17,mobile?18:21,C.ink,600,'serif');label(mobile?'HOSPITAL RATING '+s.rating+' / 3':'A HOSPITAL OF YOUR OWN',66,43);
 if(!mobile){line(300,17,300,52);text(site.name.toUpperCase(),320,19,11,C.muted,600);text(site.subtitle,320,39,11,C.muted);}
 if(!mobile&&s.surge?.active){text('Surge day active',620,19,13,C.red,600);text(Math.ceil(s.surge.remaining)+'s remaining · '+s.surge.treated+' isolated',620,40,11,C.orange);}
 else if(!mobile&&s.contract){text(s.contract.name,620,19,13,C.green,600);text(M.contractProgress(s)+' / '+s.contract.target+' cures · '+Math.max(0,Math.ceil(s.contract.deadline-s.time))+'s remaining',620,40,11,C.orange);}
 else if(!mobile&&s.outreach){text('Outreach: '+M.OUTREACH_MISSIONS[s.outreach.kind].name,620,19,13,C.green,600);text('Returning in '+Math.max(0,Math.ceil(s.outreach.returnAt-s.time))+'s',620,40,11,C.muted);}
 else if(!mobile&&s.research.active){const r=s.research.active;text('Research: '+M.RESEARCH[r.id].name,620,19,13,C.green,600);text(Math.floor(r.progress/M.RESEARCH[r.id].work*100)+'% complete · '+s.research.completed.length+' discoveries',620,40,11,C.muted);}
 button('?',W-54,16,34,35,()=>{modal='help';});button('Options',W-144,16,82,35,__l10nOptions);
 button('Manage',W-(mobile?236:376),16,mobile?84:92,35,()=>manage());
 if(!mobile){button('Save',W-214,16,62,35,()=>{save();notice('Hospital saved.');});button('New',W-276,16,54,35,()=>{modal='reset';});}
 const y=mobile?77:70,gap=mobile?W/4:(W-320)/4,start=mobile?20:320;
 const metrics=[['CASH',M.money(s.cash)],['REPUTATION',Math.round(s.reputation)+' / 100'],['CURED',s.cured+' patients'],['ON SITE',s.patients.length+' patients']];
 metrics.forEach(([a,b],i)=>{label(a,start+i*gap,y-7);text(b,start+i*gap,y+8,mobile?16:19,i===0&&s.cash<8000?C.red:C.ink,500,'serif');});
 if(!mobile){label('HOSPITAL RATING '+('★'.repeat(s.rating)+'☆'.repeat(3-s.rating)),21,72);text(Math.round(s.satisfaction)+'% satisfaction · '+s.research.completed.length+' discoveries',21,87,11,C.muted);}
}
function footer(){
 rect(0,H-61,W,61,C.paper);line(0,H-61,W,H-61);
 const yy=H-46;
 if(!mobile){text('DAY '+s.day,20,yy+1,13,C.ink,600);text(s.open?'RECEPTION OPEN':'PLANNING · ADMISSIONS CLOSED',20,yy+21,9,s.open?C.green:C.muted);}
 else label('DAY '+s.day,15,yy+8);
 const start=mobile?65:240;
 button(paused?'▶ Play':'Ⅱ Pause',start,yy,mobile?80:100,35,()=>{paused=!paused;},paused?'orange':'plain');
 [1,2,4].forEach((v,i)=>button(v+'×',start+(mobile?87:108)+i*36,yy,31,35,()=>{speed=v;paused=false;},speed===v&&!paused?'selected':'plain'));
 if(!mobile){button(s.open?'Close admissions':'Open hospital',start+235,yy,145,35,()=>{M.setOpen(s,!s.open);if(s.open)paused=false;save();},s.open?'plain':'primary');text('WASD pan · Wheel zoom · Q / R rotate · Esc cancel',start+405,yy+11,11,C.muted);}
 else button(s.open?'Close':'Open',W-77,yy,62,35,()=>{M.setOpen(s,!s.open);if(s.open)paused=false;save();},s.open?'plain':'primary');
}
function card(x,y,w,name,sub,price,fn,active=false,color=C.green,disabled=false){
 if(y<panelRect.y+83||y+63>panelRect.y+panelRect.h-12)return;
 rect(x,y,w,62,active?'#e2e8d6':C.white,7);draw.strokeRoundRect(x*U,y*U,w*U,62*U,7*U,active?C.green:C.line,U);
 rect(x+11,y+13,34,34,color,8);text(name.slice(0,2).toUpperCase(),x+28,y+23,11,'#fffcf0',600,'sans-serif','center');
 text(name,x+55,y+11,13,disabled?C.muted:C.ink,600);text(price,x+w-12,y+35,12,disabled?C.muted:C.green,600,'sans-serif','end');text(sub,x+55,y+34,10,C.muted);
 buttons.push({x,y,w,h:62,fn,disabled});
}
function sidebar(){
 const x=mobile?12:14,y=mobile?H-380:120,w=mobile?W-24:280,h=mobile?306:H-194;panelRect={x,y,w,h};
 rect(x,y,w,h,C.paper,10);draw.strokeRoundRect(x*U,y*U,w*U,h*U,10*U,'#d8decc',U);
 const labels=[['rooms','Rooms'],['equipment','Furnish'],['staff','Staff'],['hospital','Hospital']];
 labels.forEach(([id,t],i)=>button(t,x+8+i*(w-16)/4,y+9,(w-22)/4,31,()=>selectTab(id),tab===id?'selected':'plain'));
 const inner=x+14,iw=w-28,base=y+88;
 let count=0;
 if(tab==='rooms'){
  label(tool.kind==='room'?'DRAW YOUR '+M.ROOM_TYPES[tool.type].name.toUpperCase():tool.kind==='prefab'?'STAMP SAVED PREFAB':'CONSTRUCTION CATALOGUE',inner,y+57);
  for(const[type,r]of Object.entries(M.ROOM_TYPES)){
   const locked=s.cured<(r.unlock||0);card(inner,base+count*70-scroll,iw,r.name,locked?'Unlock at '+r.unlock+' cures':r.min+' × '+r.min+' minimum',locked?'LOCKED':'from '+M.money(M.roomCost(type,r.min,r.min)),()=>chooseRoom(type),tool.kind==='room'&&tool.type===type,r.wall,locked);count++;
  }
  const noteY=base+count*70+12-scroll;
  if(noteY>=base&&noteY+66<y+h){label('BUILD YOUR WAY',inner,noteY);wrap('Draw a rectangle on the floor. Doors face a corridor automatically; you can move them later.',inner,noteY+19,iw,11);}
  count+=1.2;
  if(s.prefabs.length){
   const pfY=base+count*70+6-scroll;
   if(pfY>=base&&pfY+20<y+h)label('SAVED PREFABS',inner,pfY);
   count+=.45;
   for(const pf of s.prefabs){
    card(inner,base+count*70-scroll,iw,pf.name,pf.w+' × '+pf.h+' · '+pf.items.length+' items',M.money(M.prefabCost(pf)),()=>choosePrefab(pf.id),tool.kind==='prefab'&&tool.id===pf.id,M.ROOM_TYPES[pf.type].wall);count++;
   }
  }
 }else if(tab==='equipment'){
  const filter=roomFilter?M.ROOM_TYPES[roomFilter].name:'All furnishings';label(filter.toUpperCase(),inner,y+57);
  if(roomFilter)button('All',x+w-52,y+49,36,24,()=>{roomFilter=null;scroll=0;});
  for(const[type,e]of Object.entries(M.EQUIPMENT)){
   if(roomFilter&&!e.rooms?.includes(roomFilter)&&!e.any)continue;
   const r=selectedRoom(),placed=r&&M.roomItems(s,r).some(i=>i.type===type);
   card(inner,base+count*70-scroll,iw,e.name,(placed?'✓ Fitted · ':'')+e.w+' × '+e.h+' tiles',M.money(e.cost),()=>equip(type),tool.kind==='item'&&tool.type===type,placed?'#718a6a':C.orange);count++;
  }
 }else if(tab==='staff'){
  label('GOOD PEOPLE. BETTER HOSPITAL.',inner,y+57);
  for(const[type,a]of Object.entries(M.STAFF_TYPES)){
   const n=s.staff.filter(v=>v.type===type).length;card(inner,base+count*70-scroll,iw,'Hire '+a.name,n+' employed · '+M.money(a.wage)+'/day',M.money(a.cost),()=>{result(M.hire(s,type),a.name+' hired. Assignments are automatic.');},false,a.color==='#f6f2de'?'#87977f':a.color);count++;
  }
  let yy=base+count*70+12-scroll;
  if(yy>=base&&yy+70<y+h){label('ON THE ROSTER',inner,yy);wrap('Staff choose a matching room automatically. Build a furnished staff room before they need a break.',inner,yy+19,iw,11);}
  count+=1.2;
 }else if(tab==='inspect'){
  label('HOSPITAL INSPECTOR',inner,y+57);inspectPanel(inner,base,iw,y+h-14);count=0;
 }else{
  label('THE BIG PICTURE',inner,y+57);hospitalPanel(inner,base-scroll,iw,y+h-14,base);count=14;
 }
 maxScroll=Math.max(0,count*70-(h-99));scroll=Math.min(scroll,maxScroll);
 if(maxScroll>0){const track=h-105,thumb=Math.max(24,track*(h-99)/(count*70));rect(x+w-6,y+85,2,track,'#e1e5d8',1);rect(x+w-6,y+85+(track-thumb)*scroll/maxScroll,2,thumb,'#a5b49c',1);}
}
function inspectPanel(x,y,w,bottom){
 const r=selectedRoom();
 if(r){
  const t=M.ROOM_TYPES[r.type],status=M.roomStatus(s,r);text(t.name+(r.floor===1?' (2F)':''),x,y,23,C.ink,500,'serif');text(r.w+' × '+r.h+' tiles · '+r.completed+' treated',x,y+32,11,C.muted);
  let yy=y+57;yy+=wrap(status.label,x,yy,w,12,status.ready?C.green:C.orange)+12;
  if(yy+36<bottom){button('Manage room · level '+(r.level+1),x,yy,w,31,()=>manage('rooms'));yy+=38;}
  for(const type of t.required){
   if(yy+34>bottom)break;const fitted=M.roomItems(s,r).some(i=>i.type===type);button((fitted?'✓ ':'+ ')+M.EQUIPMENT[type].name,x,yy,w,31,()=>{equip(type);roomFilter=r.type;},fitted?'selected':'plain');yy+=37;
  }
  if(yy+56<bottom){label('MACHINE CONDITION',x,yy+9);bar(x,yy+29,w,r.condition/100,r.condition<30?C.orange:C.green);yy+=49;}
  if(yy+40<bottom){button('Furnish room',x,yy,w,33,()=>{tab='equipment';roomFilter=r.type;scroll=0;});yy+=40;}
  if(yy+40<bottom){button('Save prefab',x,yy,w,33,()=>result(M.saveRoomPrefab(s,r.id),'Prefab saved to Rooms catalogue.'));yy+=40;}
  if(yy+40<bottom){button('Move door',x,yy,w,33,()=>{tool={kind:'door'};notice('Choose a wall tile next to the corridor.');});yy+=40;}
  if(yy+40<bottom)button('Demolish room',x,yy,w,33,()=>{modal='demolish';});
 }else if(selected?.kind==='patient'){
  const p=s.patients.find(p=>p.id===selected.id);if(!p){selected=null;return;}text(__keepDisplayText(p.name),x,y,21,C.ink,500,'serif');text(p.diagnosed?M.CONDITIONS[p.condition].name:'Awaiting diagnosis',x,y+29,12,C.orange);
  const amenityLabel=p.amenity?(p.amenity.kind==='drink'?'Getting a drink':p.amenity.kind==='cafe'?'Visiting the café':p.amenity.kind==='gift'?'Visiting the gift counter':'Visiting the toilets'):null;
  text(amenityLabel||(p.state==='service'?'Receiving treatment':'Next: '+(M.ROOM_TYPES[p.stage]?.name||'Reception')),x,y+51,11,C.ink);
  text((p.hardCase?'HARD CASE · ':p.urgency>=4?'URGENT · ':'')+'Diagnosis '+Math.round(p.confidence*100)+'% · '+Math.floor(s.time-p.arrived)+'s on site',x,y+72,10,p.urgency>=4||p.hardCase?C.red:C.muted);
  label('VITALITY '+Math.round(p.health)+'%',x,y+84);bar(x,y+101,w,p.health/100);label('PATIENCE '+Math.round(p.patience)+'%',x,y+116);bar(x,y+132,w,p.patience/100,p.patience<30?C.orange:C.green);
  text('Thirst '+Math.round(p.thirst)+'% · Toilet '+Math.round(p.bladder)+'% · Bored '+Math.round(p.boredom||0)+'%',x,y+143,10,p.thirst>80||p.bladder>80||(p.boredom||0)>70?C.orange:C.muted);
  let yy=y+158;
  if(yy+16<bottom){text(p.diagnosed?'Care: '+M.carePlan(p).map((t,i)=>(i<(p.careStep||0)?'✓ ':'')+M.ROOM_TYPES[t].short).join(' → '):'A diagnosis will reveal the treatment plan.',x,yy,10,C.green);yy+=17;}
  const reqMachine=p.diagnosed&&M.CONDITIONS[p.condition]?.machine;
  if(reqMachine&&yy+16<bottom){text('Requires '+M.EQUIPMENT[reqMachine].name,x,yy,10,C.orange,600);yy+=17;}
  if(p.insurer&&yy+16<bottom){text(M.INSURERS[p.insurer].name,x,yy,11,C.green,600);yy+=18;}
  if(p.hardCase&&yy+98<bottom){
   label('STEER EXAMINATIONS',x,yy+2,C.red);yy+=16;
   for(const [eid,ex] of Object.entries(M.EXAM_OPTIONS)){
    const done=p.examHistory?.includes(eid);
    button((done?'✓ ':'')+ex.name,x,yy,w,26,()=>result(M.orderPatientExam(s,p.id,eid),ex.name+' ordered.'),done?'selected':'plain',done);
    yy+=30;
   }
  }else if(!p.labTested&&p.diagnosed&&s.rooms.some(lr=>lr.type==='pathology'&&!lr.closed)&&yy+32<bottom){
   button('Send lab sample',x,yy,w,27,()=>result(M.submitLabSample(s,p.id),'Sample queued at Pathology lab.'));yy+=33;
  }
  if(yy+29<bottom)button('Send home · −3 reputation',x,yy,w,28,()=>{result(M.sendHome(s,p.id),'Patient sent home.');selected=null;});
 }else if(selected?.kind==='staff'){
  const a=s.staff.find(a=>a.id===selected.id);if(!a){selected=null;return;}text(__keepDisplayText(a.name),x,y,22,C.ink,500,'serif');text(M.STAFF_TYPES[a.type].name+' · '+M.money(M.wage(a))+'/day',x,y+34,12,C.muted);label('ENERGY',x,y+65);bar(x,y+83,w,a.energy/100);label('MORALE '+Math.round(a.morale)+'% · '+M.TRAITS[a.trait].name,x,y+102);const r=s.rooms.find(r=>r.id===(a.room||a.covering));wrap(a.outreach?'On outreach mission':a.training?'In training · '+Math.ceil(a.training.remaining)+'s':a.resting?'Taking a well-earned break':r?'Assigned to '+M.ROOM_TYPES[r.type].name:'Waiting for a matching room',x,y+126,w,12);if(y+204<bottom)button('Training, pay & assignments',x,y+169,w,31,()=>manage('people'));
 }else if(selected?.kind==='item'){
  const i=s.items.find(i=>i.id===selected.id);if(!i){selected=null;return;}const e=M.EQUIPMENT[i.type];text(e.name,x,y,21,C.ink,500,'serif');wrap(e.description,x,y+37,w,13);button('Move furnishing',x,y+76,w,29,()=>pickUp(i));button('Sell for '+M.money(e.cost*.5),x,y+112,w,34,()=>{result(M.removeItem(s,i.id),'Object sold.');selected=null;});
 }else{
  text('Every detail counts.',x,y,22,C.ink,500,'serif');wrap('Click a room, a patient, a member of staff, or a corridor furnishing to inspect it.',x,y+43,w,13);button('Build a room',x,y+131,w,36,()=>selectTab('rooms'),'primary');
 }
}
function hospitalPanel(x,y,w,bottom,minY){
 const show=(yy,height)=>yy>=minY&&yy+height<bottom;
 if(show(y,78)){text('A healthy balance.',x,y,22,C.ink,500,'serif');text('Revenue '+M.money(s.earned),x,y+36,13,C.green);text('Daily costs '+M.money(M.dailyCost(s)),x,y+58,12,C.muted);}
 if(show(y+93,38))button(s.loan?'Repay '+M.money(s.loan):'Take $20,000 loan',x,y+93,w,34,()=>result(s.loan?M.repayLoan(s):M.takeLoan(s),'Bank balance updated.'));
 if(show(y+137,38))button(s.open?'Close admissions':'Open hospital',x,y+137,w,34,()=>{M.setOpen(s,!s.open);if(s.open)paused=false;save();},s.open?'plain':'primary');
 let yy=y+197;
 if(show(yy,25))label(s.site==='st_margin'?'YOUR FIRST HOSPITAL':'SITE OBJECTIVES',x,yy);yy+=26;
 for(const o of M.objectives(s)){if(show(yy,50)){text(o.done?'✓':'○',x,yy+1,16,o.done?C.green:C.muted);wrap(o.text,x+25,yy,w-25,12,o.done?C.green:C.ink,16);if(o.progress)text(o.progress,x+25,yy+32,10,C.muted);}yy+=61;}
 if(show(yy+5,20))label('LATEST CORRESPONDENCE',x,yy+5);yy+=33;
 for(const entry of s.log.slice(0,3)){if(show(yy,72)){text(entry.title,x,yy,12,entry.kind==='bad'?C.red:C.green,600);wrap(entry.text,x,yy+22,w,11,C.muted,16);}yy+=86;}
 if(show(yy,40))button('Campaign sites',x,yy,w,34,()=>manage('campaign'));yy+=44;
 if(show(yy,40))button('Start a new hospital',x,yy,w,34,()=>{modal='reset';});
}
function constructionHUD(){
 let b=null,check=null;
 if(['room','expand'].includes(tool.kind)){
  if(pending)b=pending;else if(anchor&&hoverTile)b=bounds(anchor,hoverTile);else if(hoverTile){const t=M.ROOM_TYPES[tool.type];b={x:hoverTile.x,z:hoverTile.z,w:t.min,h:t.min};}
  if(b)check=tool.kind==='expand'?M.canExpandRoom(s,tool.id,b.x,b.z,b.w,b.h):M.canBuild(s,tool.type,b.x,b.z,b.w,b.h,activeFloor);
 }else if(tool.kind==='prefab'&&hoverTile){
  const pf=s.prefabs.find(p=>p.id===tool.id);
  if(pf){b={x:hoverTile.x,z:hoverTile.z,w:pf.w,h:pf.h};check=M.canStampPrefab(s,pf.id,b.x,b.z,activeFloor);}
 }else if(['item','move'].includes(tool.kind)&&hoverTile){const f=M.footprint(tool.type,rotation);b={x:hoverTile.x,z:hoverTile.z,...f};check=tool.kind==='move'?M.canMoveItem(s,tool.id,b.x,b.z,rotation,activeFloor):M.canPlace(s,tool.type,b.x,b.z,rotation,activeFloor);}
 view.preview(b?{...b,floor:activeFloor,ok:check.ok}:null);
 const viewX=mobile?20:318,viewW=W-viewX-20;
 if(pending){
  const yy=mobile?panelRect.y-88:H-142;rect(viewX,yy,viewW,70,C.paper,9);text(pending.w+' × '+pending.h+' '+M.ROOM_TYPES[tool.type].name,viewX+15,yy+12,16,C.ink,500,'serif');
  if(check.ok){text(tool.kind==='expand'?'Equipment and staff retained.':'Door and walls included.',viewX+15,yy+40,11,C.muted);button((tool.kind==='expand'?'Expand ':'Build room ')+M.money(check.cost),viewX+viewW-236,yy+17,175,37,commitRoom,'primary');}
  else wrap(check.error,viewX+15,yy+37,viewW-80,11,C.red);
  button('×',viewX+viewW-48,yy+17,33,37,()=>{pending=null;anchor=null;});
 }else{
  const titles={room:'DRAW YOUR HOSPITAL',prefab:'STAMP SAVED PREFAB',item:'A PLACE FOR EVERYTHING',door:'RELOCATE THE DOOR',sell:'MAKE ROOM FOR SOMETHING BETTER',select:'YOUR HOSPITAL, IN THE MAKING'};
  const pf=tool.kind==='prefab'?s.prefabs.find(p=>p.id===tool.id):null;
  const detail=tool.kind==='expand'?'Draw a larger rectangle around the existing room':tool.kind==='arrange'?'Choose a furnishing to move':tool.kind==='move'?'Place furnishing · R to rotate · Cancel keeps original':tool.kind==='prefab'&&pf?pf.name+' · '+M.money(M.prefabCost(pf))+' · Click floor to stamp':tool.kind==='room'?M.ROOM_TYPES[tool.type].name+' · Drag to build, or tap two corners':tool.kind==='item'?M.EQUIPMENT[tool.type].name+' · '+M.money(M.EQUIPMENT[tool.type].cost)+' · R to rotate':tool.kind==='door'?'Click a wall tile beside a corridor':tool.kind==='sell'?'Click to sell. Rooms require confirmation.':s.rooms.length?'Click a room or a person to inspect them.':'Begin with a GP office. Leave the green central corridor clear.';
  if(!mobile){label(titles[tool.kind]||titles.select,viewX+5,127);text(detail,viewX+5,148,12,C.ink);}
  if(b&&check&&!check.ok&&!mobile){const yy=H-99;rect(viewX,yy,Math.min(viewW,600),27,'#f9f0df',5);text(check.error,viewX+10,yy+7,11,C.orange);}
 }
 // These controls are always reachable without a keyboard.
 const cx=W-(mobile?194:225),cy=mobile?143:121;
 button('−',cx,cy,30,30,()=>view.setCamera({zoom:view.cameraState().zoom/1.15}));button('+',cx+35,cy,30,30,()=>view.setCamera({zoom:view.cameraState().zoom*1.15}));
 button('↻',cx+70,cy,34,30,()=>{if(['item','move'].includes(tool.kind))rotation=(rotation+1)%4;else view.setCamera({rotation:view.cameraState().rotation+1});});
 button(['Walls off','Cutaway','Full walls'][wallMode],cx+109,cy,mobile?73:98,30,()=>{wallMode=(wallMode+1)%3;view.setWalls(wallMode);});
 if(mobile&&s.surge?.active&&!showFlow)pill('SURGE '+Math.ceil(s.surge.remaining)+'s · '+s.surge.treated+' isolated',20,143,W-226,'#ebc7b6');
 else if(mobile&&s.contract&&!showFlow)pill('CONTRACT '+M.contractProgress(s)+'/'+s.contract.target+' · '+Math.max(0,Math.ceil(s.contract.deadline-s.time))+'s',20,143,W-226,C.yellow);
 else if(mobile&&s.research.active&&!showFlow)pill('RESEARCH '+Math.floor(s.research.active.progress/M.RESEARCH[s.research.active.id].work*100)+'%',20,143,W-226,C.sage);
 if(!mobile){button('Select',viewX+5,H-101,65,29,()=>{cancel();tab='inspect';});button('Sell',viewX+77,H-101,55,29,()=>{tool={kind:'sell'};pending=null;anchor=null;});button('Arrange',viewX+139,H-101,82,29,()=>{cancel();tool={kind:'arrange'};});}
 button(showFlow?'Flow on':'Flow',mobile?20:cx-77,mobile?182:cy,70,30,()=>{showFlow=!showFlow;},showFlow?'selected':'plain');
 button(activeFloor===1?'2F':'1F',mobile?96:cx-125,mobile?182:cy,42,30,()=>switchFloor(activeFloor===1?0:1),activeFloor===1?'selected':'plain');
 if(tool.kind!=='select'&&!pending)button('Cancel',W-87,mobile?182:H-101,67,29,cancel);
 if(mobile&&selectedRoom()&&!pending){const yy=panelRect.y-77;button('Furnish room',20,yy,139,31,()=>{tab='equipment';roomFilter=selectedRoom().type;scroll=0;});button('Move door',167,yy,108,31,()=>{tool={kind:'door'};notice('Choose a wall tile beside the corridor.');});button('Demolish',283,yy,104,31,()=>{modal='demolish';});}
}
function worldLabels(){
 for(const r of s.rooms){
  if((r.floor||0)!==activeFloor)continue;
  const corners=[[r.x,r.z],[r.x+r.w,r.z],[r.x,r.z+r.h],[r.x+r.w,r.z+r.h]].map(([x,z])=>view.project(x,.1,z,activeFloor));
  const p=corners.sort((a,b)=>b.y-a.y)[0];p.x/=U;p.y=p.y/U+24;if(p.x<(mobile?0:310)||p.x>W-25||p.y<(mobile?180:175)||p.y>(mobile?panelRect?.y-25:H-114))continue;
  const status=M.roomStatus(s,r),q=s.patients.filter(a=>a.room===r.id&&a.state==='queue').length,t=M.ROOM_TYPES[r.type],w=mobile?70:104;
  const extra=r.type==='pathology'&&s.labQueue.length?' · '+s.labQueue.length+' lab':r.type==='ambulance_bay'&&s.open?' · '+Math.max(0,Math.ceil(s.ambulanceTimer))+'s':q?' · '+q+' waiting':'';
  rect(p.x-w/2,p.y-17,w,showFlow?46:31,status.ready?'#fbfcf0ed':'#f8eddaed',6);text(t.short+(r.level?' '+('I'.repeat(r.level+1)):'')+extra,p.x,p.y-10,11,status.ready?C.green:C.orange,700,'sans-serif','center');text(r.upgrading>0?'REFITTING':r.closed?'INTAKE PAUSED':status.ready&&!status.intake?'AWAITING STOCK':status.ready?'OPEN':status.label.includes('training')?'TRAINING':status.label.includes('outreach')?'OUTREACH':'FITTING OUT',p.x,p.y+4,7,C.muted,600,'sans-serif','center');
  if(showFlow&&t.time){const m=M.roomMetrics(s,r);text(Math.round(m.utilisation)+'% busy · ~'+m.estimatedWait+'s wait',p.x,p.y+16,8,C.green,500,'sans-serif','center');}
 }
 if(activeFloor===0){const p=view.project(14.6,1.35,18.5,0);if(p.x/U>(mobile?0:310)&&p.y/U<(mobile?H-390:H-120)){pill('RECEPTION',p.x/U-46,p.y/U-25,92,'#faf7e9df');}}
 if(selected?.kind==='patient'){const a=s.patients.find(a=>a.id===selected.id);if(a&&(a.floor||0)===activeFloor){const p=view.project(a.x,1.35,a.z,activeFloor);pill(a.name,p.x/U-60,p.y/U-27,120,C.white);}}
 for(const a of s.patients.filter(a=>a.state!=='exit'&&(a.floor||0)===activeFloor&&(a.amenity||a.urgency>=4||a.health<30||a.hardCase||a.surge)).slice(0,8)){
  const p=view.project(a.x,1.3,a.z,activeFloor),xx=p.x/U,yy=p.y/U;if(xx<(mobile?10:310)||xx>W-24||yy<175||yy>(mobile?panelRect.y-25:H-112))continue;
  const caption=a.amenity?(a.amenity.kind==='drink'?'DRINK':a.amenity.kind==='cafe'?'CAFE':a.amenity.kind==='gift'?'GIFT':'WC'):a.ambulance?'AMB':a.surge?'SURGE':a.hardCase?'CASE':a.urgency>=4?'URGENT':'!';
  pill(caption,xx-25,yy-22,50,a.amenity?C.yellow:a.hardCase?C.sage:'#ebc7b6');
 }
}
function modalUI(){
 if(!modal&&!s.ended)return;rect(0,0,W,H,'#203b32a0');buttons=[];
 if(modal==='manage'){
  const w=Math.min(W-24,900),h=Math.min(H-48,760),x=(W-w)/2,y=(H-h)/2;
  const layout=drawManagement({s,x,y,w,h,section:managementTab,scroll:managementScroll,selected,result,ui:{rect,text,label,wrap,button,bar,C},onTab:t=>{managementTab=t;managementScroll=0;},onClose:()=>{modal=null;},onBuild:(type='research')=>{modal=null;chooseRoom(type);},onExpand:expand,onArrange:arrange,onInspect:id=>{modal=null;selected={kind:'room',id};const r=s.rooms.find(x=>x.id===id);if(r&&(r.floor||0)!==activeFloor)switchFloor(r.floor||0);tab='inspect';scroll=0;},onOpenSite:openSite});
  managementMax=layout.max;managementBody=layout.body;managementScroll=Math.min(managementScroll,managementMax);
  if(toastTimer>0){rect(x+17,y+h-88,w-34,27,C.dark,5);text(toast,x+28,y+h-80,mobile?10:11,'#fff8e6');}
  return;
 }
 const w=Math.min(W-32,650),x=(W-w)/2,h=modal==='help'?Math.min(H-60,610):260,y=(H-h)/2;rect(x,y,w,h,C.paper,13);
 if(modal==='help'){
  label('WELCOME TO PERPETUAL CARE',x+26,y+26);text('Build a hospital. Make it work.',x+26,y+57,mobile?24:32,C.ink,500,'serif');
  const instructions=[['1. Draw a room','Choose Rooms, then drag a rectangle on the floor. You can also tap two opposite corners. Confirm the cost.'],['2. Make room for care','Place the required equipment inside. Doors need a clear path. R rotates furniture; the curved arrow works on touch.'],['3. Hire the right people','Doctors diagnose. Nurses run pharmacies, wards and isolation bays. Specialists run advanced rooms. Assignments are automatic.'],['4. Open your doors','Patients check in, queue for a GP, then seek the treatment their condition needs. Build a pharmacy AND a ward for the first arrivals.'],['5. Expand and excel','Add stairs or a lift for a second storey, Pathology labs, cafés, themed wards, prefabs, outreach teams and campaign hospitals.']];
  let yy=y+112;for(const[a,b]of instructions){text(a,x+26,yy,14,C.green,600);yy+=23;yy+=wrap(b,x+26,yy,w-52,mobile?11:12,C.muted,mobile?16:18)+16;}
  if(!mobile)text('M management · Space pause · B rooms · E equipment · H hire · WASD pan · Q / R rotate',x+26,y+h-83,10,C.muted);
  button('Let’s build something good',x+26,y+h-57,w-52,36,()=>{modal=null;},'primary');
 }else if(modal==='reset'){
  text('A fresh start?',x+26,y+30,29,C.ink,500,'serif');wrap('Your current hospital will be replaced. This resets the building, staff, patients and finances.',x+26,y+83,w-52,14);button('Keep this hospital',x+26,y+h-65,(w-64)/2,38,()=>{modal=null;});button('Start again',x+38+(w-64)/2,y+h-65,(w-64)/2,38,()=>reset(),'orange');
 }else if(modal==='demolish'){
  text('Demolish this room?',x+26,y+30,28,C.ink,500,'serif');wrap('The room and its equipment will be sold for half their construction cost. Patients will seek another room.',x+26,y+83,w-52,14);button('Keep room',x+26,y+h-65,(w-64)/2,38,()=>{modal=null;});button('Demolish',x+38+(w-64)/2,y+h-65,(w-64)/2,38,()=>{if(result(M.demolish(s,selected.id),'Room demolished.')){modal=null;selected=null;}},'orange');
 }else if(s.ended){
  text('The board has concerns.',x+26,y+30,28,C.ink,500,'serif');wrap(s.ended,x+26,y+82,w-52,14);button('Campaign sites',x+26,y+h-65,(w-64)/2,38,()=>manage('campaign'));button('Start a new hospital',x+38+(w-64)/2,y+h-65,(w-64)/2,38,()=>reset(),'primary');
 }
}
onUpdate(__l10nRender(dt=>{
 const f=frame();if(f.width<=0||f.height<=0)return;
 clock+=dt;toastTimer=Math.max(0,toastTimer-dt);saveTimer+=dt;
 if(!paused&&!modal&&f.focused&&!f.overlayOpen){let left=Math.min(dt,.15)*speed;while(left>0){const step=Math.min(.1,left);M.tick(s,step);left-=step;}}
 if(s.cured>lastCured){sound.cue('cure');lastCured=s.cured;}
 if(s.research.completed.length>knownResearch){notice('Research complete: '+M.RESEARCH[s.research.completed[s.research.completed.length-1]].name+'.');sound.cue('cure');}
 if(s.contractsWon>knownContracts){notice('Contract completed. The development funds have arrived.');sound.cue('cure');}
 if(s.contractsFailed>knownFailures)notice('Contract missed. Review capacity before accepting the next offer.');
 if(s.rating>knownRating){notice('Your hospital has earned '+s.rating+' star'+(s.rating>1?'s':'')+'! Development grant awarded.');sound.cue('cure');}
 if((s.awardsWon||0)>knownAwards){notice('Annual happiness award won! $4,000 prize awarded.');sound.cue('cure');}
 knownResearch=s.research.completed.length;knownContracts=s.contractsWon;knownFailures=s.contractsFailed;knownRating=s.rating;knownAwards=s.awardsWon||0;
 if(saveTimer>8){saveTimer=0;save();}
 const logicalWidth=f.width/f.scale;
 U=f.scale*Math.max(.8,Math.min(1.1,logicalWidth/1440));W=f.width/U;H=f.height/U;mobile=W<780;
 let px=(isDown('pan_right')?1:0)-(isDown('pan_left')?1:0),pz=(isDown('pan_down')?1:0)-(isDown('pan_up')?1:0);if(px||pz)view.pan(px*dt*8,pz*dt*8);
 view.updateCamera(f.width,f.height,mobile?0:310*U,(mobile?132:106)*U,(mobile?389:64)*U);view.update(s,s.time,selected,showFlow);
 const p=pointer();hoverTile=p&&!hitUI(p.x/U,p.y/U)?view.pick(p.x,p.y):null;
 buttons=[];
 if(!modal&&!s.ended){header();sidebar();footer();worldLabels();constructionHUD();
  if(toastTimer>0){const w=Math.min(mobile?W-28:620,W-40),x=mobile?14:(W+310-w)/2,y=mobile?panelRect.y-43:H-194;rect(x,y,w,34,C.dark,7);text(toast,x+w/2,y+11,mobile?10:12,'#fff8e6',500,'sans-serif','center');}
 }else view.disposePreview();
 modalUI();sound.update(f.focused&&!f.overlayOpen);
 const hot=buttons.some(b=>!b.disabled&&p&&p.x/U>=b.x&&p.x/U<=b.x+b.w&&p.y/U>=b.y&&p.y/U<=b.y+b.h);if(hot)setCursor('pointer');else if(hoverTile&&tool.kind!=='select')setCursor('crosshair');else showCursor();
}));

// localization-runtime:menu
import { installLanguageMenu as __installLanguageMenu } from "./l10n/menu.js";
__installLanguageMenu(false);
