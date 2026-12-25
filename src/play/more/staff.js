// ───────── Who works in public buildings ─────────
// Not by the size of the ground: a water tower needs nobody, a hospital many. What is not named here goes by its size (jobsIn)
Object.assign(HANDS_OF,{"Gas power station":20,"Wind turbine":0,"Battery hall":2,"Water works":9,"Well house":0,"Sewage works":9,"Small treatment plant":3,"Town water tower":0,"Advanced sewage works":14,"Transformer station":0,"Pumping station":1,
  "Clinic":12,"Health centre":16,"hospital":85,"Ward block":36,"Ambulance garage":6,"fire station":16,"Engine bay":6,"Drill yard":3,"police station":18,"Patrol garage":6,"Detective office":14,"recycling yard":16,"Lorry shed":7,"Sorting hall":14,
  "kindergarten":9,"school with a yard":24,"schoolhouse":8,"Classroom wing":10,"Sports hall":4,"Upper school":26,"Trade school":22,"Workshop hall":7,"University":90,"Lecture hall":12,"University library":10,
  "Town station":10,"Main station":36,"Bus depot":18,"Tram depot":20,"Metro station":5,"Ferry pier":3,"Taxi office":7,"Parking lot":0,"Parking garage":2,"Underground parking":2,"Goods yard":16,"Cargo harbour":34,"Road depot":14,"Airfield":55,"Passenger quay":9,
  "Guest house":4,"Station hotel":24,"Grand hotel":60,"Town museum":12,"Viewing tower":4,"Exhibition hall":22,"Festival ground":2,"Town hall":45,"Central library":22,"Botanic house":14,"Concert hall":28,"Market hall":40});
// Where there are more people than work, in a town that was saved earlier or after a building has changed, some look for something else
function tooMany(){ const M = new Map(); for(const l of S.lots.values()) if(l.b&&HANDS_OF[l.b.k]!==undefined&&up(l)&&l.b.n>jobs(l)) M.set(l.id,l.b.n-jobs(l)); if(!M.size) return; for(const h of S.lots.values()) if(h.b) for(let i=h.b.to.length;i--;){ const n = M.get(h.b.to[i][0]); if(!n) continue; const k = min(n,h.b.to[i][1]); M.set(h.b.to[i][0],n-k); quit(h,i,k); } }
system({k:"staff",fresh:() => ({v:1}),hour:tooMany,mend(d){ delete d.x.staff; }});
