// Room, equipment, staff and ailment catalogue.
export const ROOM_TYPES={
 gp:{name:'GP office',short:'GP',color:'#bed2bb',wall:'#6f967c',base:900,tile:90,min:3,staff:'doctor',required:['desk','exam'],time:10,fee:380,description:'Every cure begins with a diagnosis.'},
 pharmacy:{name:'Pharmacy',short:'RX',color:'#d8d9b6',wall:'#a2ad73',base:1200,tile:95,min:3,staff:'nurse',required:['pharmacy'],time:12,fee:1350,description:'A prescription for modern life.'},
 ward:{name:'Ward',short:'WD',color:'#b9d2d0',wall:'#6a9d9b',base:1600,tile:95,min:4,staff:'nurse',required:['bed'],time:21,fee:1900,description:'A little rest. A very itemized bill.'},
 scanner:{name:'Diagnostics',short:'DX',color:'#c9c4dc',wall:'#9184b1',base:2200,tile:110,min:4,staff:'specialist',required:['scanner'],time:16,fee:2400,unlock:6,description:'Look deeper. Invoice accordingly.'},
 surgery:{name:'Surgery',short:'OR',color:'#dbbec3',wall:'#ae7d86',base:3200,tile:125,min:4,staff:'specialist',required:['operating'],time:23,fee:3400,unlock:16,description:'Precision care for improbable ailments.'},
 research:{name:'Research lab',short:'LAB',color:'#c8d5df',wall:'#7a97ab',base:1600,tile:90,min:3,staff:'researcher',required:['console'],description:'Turn good ideas into better care.'},
 staff:{name:'Staff room',short:'TEA',color:'#e5cfaf',wall:'#b69a70',base:650,tile:65,min:3,staff:null,required:['sofa'],description:'Because doctors are people, allegedly.'},
 toilets:{name:'Toilets',short:'WC',color:'#d4d9dc',wall:'#8d9da5',base:600,tile:65,min:3,staff:null,required:['toilet','sink'],description:'The foundation of civilized medicine.'},
 psychiatry:{name:'Psychiatry',short:'PSY',color:'#dcc8d6',wall:'#aa87a0',base:1900,tile:95,min:3,staff:'doctor',required:['therapy_couch','bookcase'],time:18,fee:2100,unlock:10,description:'Make a little room for a quieter mind.'},
 physio:{name:'Physiotherapy',short:'PT',color:'#d8d5ad',wall:'#a3a06c',base:2300,tile:105,min:4,staff:'specialist',required:['treadmill'],time:22,fee:2600,unlock:22,description:'One small step toward a healthier discharge.'},
 store:{name:'Store room',short:'STOCK',color:'#d7ccbb',wall:'#a49075',base:800,tile:65,min:3,staff:null,required:['shelves'],description:'Keep supplies close and make bulk orders worthwhile.'},
 pathology:{name:'Pathology lab',short:'PATH',color:'#c6d8cf',wall:'#629483',base:1500,tile:90,min:3,staff:'researcher',required:['lab_bench'],fee:420,description:'Analyses queued patient samples to raise diagnostic confidence.'},
 ambulance_bay:{name:'Ambulance bay',short:'AMB',color:'#d9c5be',wall:'#ad685b',base:2200,tile:95,min:3,staff:null,required:['stretcher_dock'],groundOnly:true,description:'Receives timed ambulance arrivals. Keep its corridor path clear.'},
 isolation:{name:'Isolation bay',short:'ISO',color:'#c9d6de',wall:'#5d8aa8',base:1800,tile:95,min:3,staff:'nurse',required:['iso_screen'],time:11,fee:1100,description:'Separates surge-day arrivals so they do not crowd regular clinics.'},
 cafe:{name:'Hospital café',short:'CAFE',color:'#e6d7bd',wall:'#b88b5a',base:1100,tile:75,min:3,staff:'attendant',required:['cafe_counter','cafe_table'],description:'Staffed refreshments where waiting visitors can sit and eat.'},
 gift_shop:{name:'Gift counter',short:'GIFT',color:'#e2cdd6',wall:'#ad758c',base:950,tile:75,min:3,staff:'attendant',required:['gift_counter'],description:'Staffed counter selling cards and flowers to lift visitor spirits.'},
};
export const EQUIPMENT={
 desk:{name:'Doctor desk',cost:1100,w:1,h:1,rooms:['gp'],model:'desk',description:'Required in a GP office.'},
 exam:{name:'Examination couch',cost:850,w:1,h:2,rooms:['gp'],model:'bed',description:'Required in a GP office.'},
 pharmacy:{name:'Medicine cabinet',cost:1600,w:1,h:1,rooms:['pharmacy'],model:'pharmacy',description:'Required in a pharmacy.'},
 bed:{name:'Hospital bed',cost:950,w:1,h:2,rooms:['ward'],model:'bed',description:'Each bed accommodates another inpatient.'},
 scanner:{name:'Diagnostic scanner',cost:4200,w:2,h:2,rooms:['scanner'],model:'scanner',description:'Required in Diagnostics.'},
 operating:{name:'Operating table',cost:5200,w:1,h:2,rooms:['surgery'],model:'bed',description:'Required in Surgery.'},
 console:{name:'Research workstation',cost:1800,w:1,h:1,rooms:['research'],model:'desk',description:'A researcher needs one to develop improvements.'},
 sofa:{name:'Comfortable sofa',cost:450,w:2,h:1,rooms:['staff'],model:'sofa',description:'Restores staff energy.'},
 toilet:{name:'Toilet cubicle',cost:350,w:1,h:1,rooms:['toilets'],description:'An essential public service.'},
 sink:{name:'Wash basin',cost:200,w:1,h:1,rooms:['toilets'],description:'Required for working toilets.'},
 bench:{name:'Waiting bench',cost:220,w:2,h:1,corridor:true,model:'sofa',description:'Nearby patients wait more patiently.'},
 plant:{name:'Potted plant',cost:100,w:1,h:1,any:true,model:'plant',description:'Makes the hospital feel cared for.'},
 vending:{name:'Drinks machine',cost:650,w:1,h:1,corridor:true,description:'Refreshments improve patient comfort.'},
 bin:{name:'Litter bin',cost:80,w:1,h:1,corridor:true,description:'A cleaner hospital is a happier hospital.'},
 radiator:{name:'Radiator',cost:180,w:1,h:1,any:true,description:'Comfort, without a prescription.'},
 therapy_couch:{name:'Therapy couch',cost:1000,w:2,h:1,rooms:['psychiatry'],model:'sofa',description:'A comfortable place to talk things through.'},
 bookcase:{name:'Clinical bookcase',cost:650,w:1,h:1,rooms:['psychiatry'],description:'Required reference material for psychiatry.'},
 treadmill:{name:'Rehabilitation treadmill',cost:2400,w:2,h:1,rooms:['physio'],description:'Supervised exercise for fictional repetitive-strain ailments.'},
 shelves:{name:'Supply shelving',cost:500,w:2,h:1,rooms:['store'],description:'Adds medicine, linen and sterile-kit storage capacity.'},
 stairs:{name:'Staircase',cost:1800,w:2,h:1,corridor:true,connector:true,speed:1,description:'Connects the ground floor to the upper storey.'},
 lift:{name:'Patient lift',cost:3600,w:2,h:1,corridor:true,connector:true,speed:1.8,description:'Fast vertical access between the ground floor and upper storey.'},
 lab_bench:{name:'Lab bench',cost:1600,w:2,h:1,rooms:['pathology'],description:'Processes queued patient samples in a Pathology lab.'},
 stretcher_dock:{name:'Stretcher dock',cost:1200,w:2,h:1,rooms:['ambulance_bay'],description:'Receives timed emergency arrivals in an Ambulance bay.'},
 calm_pod:{name:'Decompression pod',cost:1500,w:1,h:1,rooms:['psychiatry'],description:'Dedicated machine required in Psychiatry to treat Bureaucratic blues.'},
 iso_screen:{name:'Isolation screen',cost:950,w:1,h:1,rooms:['isolation'],description:'Required in an Isolation bay to separate surge-day arrivals.'},
 cafe_counter:{name:'Café counter',cost:900,w:2,h:1,rooms:['cafe'],description:'Required in a hospital café.'},
 cafe_table:{name:'Café table',cost:320,w:1,h:1,rooms:['cafe'],description:'Seating for visitors eating in the café.'},
 gift_counter:{name:'Gift counter',cost:750,w:2,h:1,rooms:['gift_shop'],description:'Required in a gift counter.'},
};
export const STAFF_TYPES={
 doctor:{name:'Doctor',cost:1200,wage:480,color:'#f6f2de',description:'Diagnoses patients in GP offices.'},
 nurse:{name:'Nurse',cost:900,wage:350,color:'#75aaa6',description:'Works in pharmacies, wards and isolation bays.'},
 specialist:{name:'Specialist',cost:1900,wage:700,color:'#ad99c0',description:'Runs scanners, surgery and physiotherapy.'},
 janitor:{name:'Caretaker',cost:650,wage:240,color:'#cc9563',description:'Repairs machines and keeps things clean.'},
 researcher:{name:'Researcher',cost:1500,wage:550,color:'#8ca6bf',description:'Runs research and pathology labs.'},
 attendant:{name:'Hospitality staff',cost:700,wage:260,color:'#d9a773',description:'Staffs cafés and gift counters for waiting visitors.'},
};
export const CONDITIONS=[
 {name:'Chronic Mondays',treatment:'pharmacy',color:'#d59b5c'},
 {name:'Inbox inflammation',treatment:'pharmacy',color:'#a4b2cb'},
 {name:'Executive exhaustion',treatment:'ward',color:'#b38eae'},
 {name:'Acute overthinking',treatment:'ward',color:'#99b49c'},
 {name:'Imaginary hiccups',treatment:'scanner',color:'#cab875',unlock:6},
 {name:'Spontaneous paperwork',treatment:'surgery',color:'#b68476',unlock:16},
 {name:'Bureaucratic blues',treatment:'psychiatry',color:'#b28bb4',unlock:10,machine:'calm_pod'},
 {name:'Phantom overtime',treatment:'psychiatry',journey:['psychiatry','pharmacy'],color:'#a89dc6',unlock:10},
 {name:'Keyboard elbow',treatment:'physio',color:'#b7ae70',unlock:22},
 {name:'Paperwork cramps',treatment:'physio',journey:['physio','ward'],color:'#c89d6d',unlock:22},
];
export const WARD_THEMES={
 standard:{name:'Standard',floor:'#b9d2d0',wall:'#6a9d9b',cost:0,matches:[],description:'Clean hospital linen and calm sage trim.'},
 botanical:{name:'Botanical',floor:'#b9d4bc',wall:'#5e9168',cost:450,matches:[2,9],description:'Leafy paint and moss carpet. Matches exhaustion and cramps.'},
 calm:{name:'Calm coastal',floor:'#b6cde0',wall:'#5e86a8',cost:450,matches:[3,6],description:'Soft sea blue paint and carpet. Matches overthinking and blues.'},
 vintage:{name:'Heritage cream',floor:'#ddd0b8',wall:'#a68860',cost:500,matches:[0,1,8],description:'Warm cream walls and woven rug. Matches Mondays and strain.'},
};
export const EXAM_OPTIONS={
 interview:{name:'GP follow-up',boost:.1,description:'Focused clinician consultation (+10% confidence).'},
 lab:{name:'Lab sample',boost:.14,description:'Queue a sample at the Pathology lab (+14% confidence).'},
 scan:{name:'Diagnostic scan',boost:.18,description:'Send patient to Diagnostics (+18% confidence).'},
};
export const OUTREACH_MISSIONS={
 supplies:{name:'Supply run',cost:150,duration:60,roles:['janitor'],description:'Send a caretaker out to bring back medicines, linen and sterile kits.'},
 field_case:{name:'Community difficult case',cost:400,duration:75,roles:['doctor','nurse'],reward:2800,reputation:3,description:'Send a doctor and nurse to resolve a tough off-site case for a grant and reputation.'},
};
export const CAMPAIGN_SITES={
 st_margin:{id:'st_margin',name:'St. Margin Hospital',subtitle:'Your recovery is our recurring revenue.',cash:65000,deadline:null,challenge:false,next:'harbor_clinic',goalSummary:'Earn 1 star: 30 cures · 65 reputation · 5 rooms'},
 harbor_clinic:{id:'harbor_clinic',name:'Harbor Challenge Clinic',subtitle:'Tight budget. Tighter clock. Twelve cures before Day 4.',cash:48000,deadline:540,challenge:true,next:'summit_general',goalSummary:'Short challenge: 12 cures · 60 reputation · at most 2 losses before Day 4'},
 summit_general:{id:'summit_general',name:'Summit General',subtitle:'Two storeys, busy wards, and the region’s highest expectations.',cash:85000,deadline:null,challenge:false,next:null,goalSummary:'45 cures · 75 reputation · upper-storey room · 1 year-end award'},
};
