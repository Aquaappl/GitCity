// ───────── More types of roads ─────────
// mall: a street for people on foot: only those who live, work or deliver there may drive in, at walking pace
// kerb: a street with cars standing on both sides, treed: a street between two rows of trees, shared: a paved street where people come first, busway: an avenue with a lane for buses at each kerb, boule: a boulevard with trees in the middle
Object.assign(ROADS,{
  kerb:  {hw:2.4,lanes:1,v:.37,r:5,  cost:18,care:.25,side:.75,noise:1, kind:14,grade:.13,rank:60,bays:1},
  treed: {hw:1.65,lanes:1,v:.38,r:4.5,cost:21,care:.32,side:1.35,noise:.7,kind:1,grade:.13,rank:60,trees:1},
  shared:{hw:1.65,lanes:1,v:.13,r:3,  cost:20,care:.3, side:.75,noise:.25,kind:15,grade:.12,rank:0,calm:1},
  mall:  {hw:1.9,lanes:1,v:.1,r:3,   cost:30,care:.42,side:.9,noise:.08,kind:15,grade:.1,rank:0,calm:1,foot:1},
  busway:{hw:3.15,lanes:2,v:.55,r:9,  cost:40,care:.58,side:.95,noise:1.8,kind:17,grade:.11,big:1,bus:1,at:[.85,2.28]},
  boule: {hw:4.1,lanes:2,v:.55,r:11, cost:52,care:.86,side:1.1,noise:1.6,kind:16,grade:.1,big:1,trees:1,median:1,at:[1.62,3.12]}
});
