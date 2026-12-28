'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8'),fixture=new Function('require','__dirname',src.slice(0,src.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
let count=0;function test(name,fn){fn();console.log('PASS '+name);count++;}
test('new normal park has twenty-two goals in four tracks and no free payout or fabricated achievement',()=>{
 const g=fixture(),q=g.run;assert.equal(q('Prestige.missions.length'),22);assert.equal(q('Object.keys(Prestige.tracks).length'),4);assert.equal(q('Prestige.points(prestigeState)'),0);assert.equal(q('prestigeState.claimed.length'),0);assert.equal(q('businessState.cash'),25000);assert.equal(q('prestigeState.best.land'),1);assert.equal(q('prestigeState.best.genomes'),1);assert.equal(q('claimPrestige("first-land")'),false);
 q('businessSection("prestige")');assert.equal(g.ids.business_prestige.hidden,false);assert.equal(g.ids.business_overview.hidden,true);assert.equal(g.ids.prestigeMissions.children.length,6);g.ids.prestigeTrack.value='wildlife';q('refreshPrestige()');assert.equal(g.ids.prestigeMissions.children.length,5);
});
test('actual land acquisition qualifies; reward is paid once, recorded to business ledger and durable after reload',()=>{
 const g=fixture(),q=g.run;q('for(let i=0;i<3;i++){const d=parkDevelopment.districts[0],n=d.findIndex((v,i)=>ParkDevelopment.canBuy(parkDevelopment,0,i));if(!operationalCharge(ParkDevelopment.landCost(parkDevelopment,0),"Land")||!ParkDevelopment.acquire(parkDevelopment,0,n))throw Error("land");}saveGame()');
 const cash=q('businessState.cash');assert.equal(q('prestigeState.best.land'),4);assert.ok(q('claimPrestige("first-land")'));assert.equal(q('businessState.cash'),cash+450);assert.equal(q('Prestige.points(prestigeState)'),30);assert.equal(q('claimPrestige("first-land")'),false);assert.match(q('businessState.ledger[0].label'),/Prestige/);
 const h=fixture(g.storage),z=h.run;assert.equal(z('businessState.cash'),cash+450);assert.equal(z('claimPrestige("first-land")'),false);assert.equal(z('Prestige.points(prestigeState)'),30);
});
test('actual six-site artifact expedition unlocks first discovery objective, album and decor reward; no duplicate payment',()=>{
 const g=fixture(),q=g.run;q('switchTab("miningScreen");launchExpedition();setFieldTool("excavate")');
 q('for(let i=0;i<30&&expeditionState.active;i++){while(expeditionState.active&&fieldTile(i)){} }');
 assert.ok(q('expeditionState.finds')>=3);assert.equal(q('prestigeState.best.finds'),q('expeditionState.finds'));
 const amber=q('amber');assert.ok(q('claimPrestige("fieldwork")'));assert.equal(q('amber'),amber+80);assert.equal(q('claimPrestige("fieldwork")'),false);
});
test('demo actual simulation records daily visitors/services and wildlife but claims still required',()=>{
 const g=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true}),q=g.run;q('for(let i=0;i<30;i++)tickBiosphere()');
 assert.equal(q('prestigeState.best.visitors'),q('businessState.visitorReport.districtGuests'));assert.equal(q('prestigeState.best.services'),q('["meal","lodging","exhibit"].reduce((n,k)=>n+businessState.visitorReport.services[k].served,0)'));
 assert.ok(q('Prestige.ready(prestigeState,Prestige.find("visitors"))'));assert.ok(q('Prestige.ready(prestigeState,Prestige.find("herd"))'));assert.equal(q('Prestige.points(prestigeState)'),0);
 const cash=q('businessState.cash');assert.ok(q('claimPrestige("visitors")'));assert.equal(q('businessState.cash'),cash+400);
});
test('full inventory defers entire reward, immutable claims and historical progress survive changed parks',()=>{
 const g=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true}),q=g.run;q('capturePrestige();parkDevelopment.inventory.bench=128');
 assert.ok(q('Prestige.ready(prestigeState,Prestige.find("first-build"))'));assert.equal(q('claimPrestige("first-build")'),false);assert.equal(q('prestigeState.claimed.length'),0);q('parkDevelopment.inventory.bench=127');
 assert.ok(q('claimPrestige("first-build")'));assert.equal(q('parkDevelopment.inventory.bench'),128);assert.equal(q('claimPrestige("first-build")'),false);
 const high=q('prestigeState.best.built');q('Prestige.observe(prestigeState,{built:0})');assert.equal(q('prestigeState.best.built'),high);
});
test('all archive claims validate objective thresholds, rank from claimed IDs, reject malformed saves, only one fixed Diamond for full collection',()=>{
 const g=fixture(),q=g.run;
 for(const change of ['delete a.prestige','a.prestige.best.land=-1','a.prestige.best.extra=7','a.prestige.claimed=["first-land"]','a.prestige.claimed=["bad"]','a.prestige.best.land=4;a.prestige.claimed=["first-land","first-land"]'])assert.throws(()=>q('(()=>{const a=snapshotGame();'+change+';return validateGame(a)})()'),/prestige archive/i);
 assert.equal(q('Prestige.missions.filter(m=>m.reward.diamonds).length'),1);
 assert.equal(q('Prestige.find("curator").target'),12);
 const rank=q('(()=>{const a=Prestige.create();for(const m of Prestige.missions){a.best[m.metric]=Math.max(a.best[m.metric],m.target);a.claimed.push(m.id);}return Prestige.rank(Prestige.restore(a)).current.name;})()');assert.equal(rank,'Legacy curator');
});
test('v16 migration records qualifying existing progress but never grants automatically or erases an active field permit',()=>{
 const g=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true}),q=g.run;q('switchTab("miningScreen");launchExpedition();fieldTile(7);setFieldTool("excavate");fieldTile(0)');
 const a=JSON.parse(q('JSON.stringify(snapshotGame())'));a.version=16;delete a.prestige;
 const raw=JSON.stringify(a),store=new Map([['isla-terminal-v116-save',raw]]),h=fixture(store),z=h.run;
 assert.equal(z('snapshotGame().version'),18);assert.equal(z('businessState.cash'),a.business.cash);assert.equal(z('amber'),a.amber);assert.equal(z('dna'),a.dna);assert.equal(z('businessState.diamonds'),a.business.diamonds);assert.equal(z('prestigeState.claimed.length'),0);assert.equal(z('expeditionState.active.steps[0]'),1);assert.equal(store.get('isla-terminal-v116-save'),raw);assert.ok(store.has('isla-terminal-v118-save'));
});
console.log(count+' Park Prestige groups passed.');
