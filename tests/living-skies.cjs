'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),T=require('../vendor/three.min.js');
const src=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8');
const fixture=new Function('require','__dirname',src.slice(0,src.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
const test=(name,fn)=>{fn();console.log('PASS '+name);},demo=()=>fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true});
test('northern plot acquisition, construction payment, compatible species and expansion without duplicates',()=>{
 const f=fixture(),r=f.run;r("switchTab('parkMap')");f.ids.reserveSite.value='north';r('CanopyStudio.reserveSelection()');assert.equal(f.ids.reserveZone.value,'5');assert.equal(r('CanopyStudio.constructReserve()'),false);
 assert.ok(r("!CanopyReserves.check(parkDevelopment,'west',5,104).ok&&!CanopyReserves.check(parkDevelopment,'north',0,104).ok&&!CanopyReserves.checkCustom(parkDevelopment,5,[]).ok"));
 r('for(const q of [[30,10],[50,10],[70,10],[90,10]])ParkDevelopment.acquire(parkDevelopment,0,CanopyPlan.cell(...q))');r('CanopyStudio.refreshReserve()');
 r('businessState.cash=50000');const cost=r('CanopyReserves.cost(5,104)'),cash=r('businessState.cash');assert.ok(r('CanopyStudio.constructReserve()'));assert.equal(r('businessState.cash'),cash-cost);assert.equal(r('CanopyStudio.constructReserve()'),false);
 assert.equal(r('CanopyReserves.aviary(parkDevelopment.canopy.reserves[0]).height'),30);
 assert.equal(r('safeAssignment(speciesFor(1),sectorList[5],"Paddock 5")'),false);assert.equal(r('safeAssignment(speciesFor(1015),sectorList[5],"Paddock 5")'),true);
 const more=r('CanopyReserves.cost(5,132)-CanopyReserves.cost(5,104)');assert.ok(r('CanopyStudio.expandReserve()'));assert.equal(r('businessState.cash'),cash-cost-more);assert.equal(r('CanopyReserves.aviary(parkDevelopment.canopy.reserves[0]).height'),40);
 r('saveGame()');const g=fixture(f.storage);assert.equal(g.run('CanopyReserves.aviary(parkDevelopment.canopy.reserves[0]).height'),40);
});
test('demo connects all habitats, simulator proves three-axis clearance over 3,000 ticks with five fliers, nest use and resting wings',()=>{
 const f=demo(),r=f.run;assert.equal(r('animals.length'),10);assert.ok(r('CanopyGuests.analyse(parkDevelopment).reserveAccess.has("north")'));
 const v=r(`(()=>{const records=animals.slice(5,8).map(a=>ecologyRecord(a));for(const [i,id] of [13,1014].entries()){const a=speciesFor(id);records.push({...records[0],id:9+i,speciesId:id,baseId:id,type:a.type,size:RigCatalog.resolve(a).size});}const e=Ecology.create();Ecology.sync(e,records,0);let min=100,max=0,rests=0,folds=0,climbs=0,glides=0;
 for(let t=1;t<=3000;t++){Ecology.step(e,records,t);for(const q of records){const s=e.items.get(q.id),ns=records.filter(b=>b.id!==q.id).map(b=>{const n=e.items.get(b.id);return {start:{x:n.px,y:n.py,z:n.pz},end:n,radius:Ecology.flightRadius(b)}});if(!Ecology.flightClear(q,{x:s.px,y:s.py,z:s.pz},s,ns))throw Error('Unsafe flight segment '+t);
  const p=Ecology.pose(e,q,t+.5,()=>0);if(!Ecology.flightInside(q,p))throw Error('Interpolated pose outside enclosure');min=Math.min(min,p.y);max=Math.max(max,p.y);if(!p.airborne&&p.action==='rest'){rests++;if(p.wingFold>.99)folds++;}if(p.pitch>.1)climbs++;if(p.glide&&p.airborne)glides++;
 }}return {min,max,rests,folds,climbs,glides};})()`);
 assert.ok(v.max-v.min>20&&v.rests>500&&v.folds===v.rests&&v.climbs>100&&v.glides>100,JSON.stringify(v));console.log('  Altitude range:',v.min.toFixed(2),v.max.toFixed(2),'rest intervals:',v.rests);
});
test('feeding returns to actual nest, restores energy without extra food, saves altitude and validates legacy marine progress',()=>{
 const f=demo(),r=f.run;r("animals[5].hunger=80;careForAnimal(animals[5],'feed')");
 assert.equal(r('animals[5].hunger'),35);
 const v=r(`(()=>{let n=0;for(;n<150;n++){parkSeconds++;Ecology.step(ecologyEngine,ecologyRecords(),parkSeconds,ecologySettings);if(ecologyEngine.items.get(6).mode==='feed')break;}const a=animals[5],s=ecologyEngine.items.get(6),rec=ecologyRecord(a),p=Ecology.pose(ecologyEngine,rec,parkSeconds+1,()=>0);return {n,mode:s.mode,altitude:s.y,land:Ecology.landingHeight(rec),action:p.action,hunger:a.hunger};})()`);
 assert.equal(v.mode,'feed');assert.ok(v.n<150&&Math.abs(v.altitude-v.land)<.13);assert.equal(v.action,'feed');assert.equal(v.hunger,35);
 r('saveGame()');const g=fixture(f.storage);assert.equal(g.run('ecologyEngine.items.get(6).y'),v.altitude);
 const bad=JSON.parse(JSON.stringify(g.run('snapshotGame()')));bad.ecology.state.items.find(x=>x.id===6).y=99;assert.throws(()=>g.run('validateGame('+JSON.stringify(bad)+')'),/Invalid ecology position/);
 const old=JSON.parse(JSON.stringify(r('snapshotGame()')));old.version=10;old.parkDevelopment.canopy.reserves=old.parkDevelopment.canopy.reserves.filter(a=>!['north','south'].includes(a.site));old.parkDevelopment.canopy.paths=old.parkDevelopment.canopy.paths.filter(a=>a.id<7);old.animals=old.animals.filter(a=>a.id<=5);old.paddockCounts[4]=4;old.paddockCounts[5]=4;old.ecology.state.items=old.ecology.state.items.filter(a=>a.id<=5);
 const migrated=fixture(new Map([['isla-terminal-v108-save',JSON.stringify(old)]]));assert.equal(migrated.run('snapshotGame().version'),18);assert.equal(migrated.run('animals.length'),5);assert.ok(migrated.storage.has('isla-terminal-v108-save'));assert.equal(migrated.run('ecologyEngine.items.get(4).y'),old.ecology.state.items.find(a=>a.id===4).y);
 assert.ok(g.run('moveAnimal(animals[5],sectorList[5],paddocksBySector[sectorList[5]][0])'));assert.ok(!g.run('ecologyEngine.items.has(6)'));
});
test('all eight existing flyers have conservative real posed-mesh envelopes and folded ground clearance',()=>{
 const r=fixture(new Map(),{THREE:T}).run;let lowest=Infinity,largest=0;
 for(const id of [12,13,47,1011,1012,1013,1014,1015]){
  const rig=r('CreatureRigs.create(THREE,speciesFor('+id+'))'),rec=r('({id:1,baseId:'+id+',size:RigCatalog.resolve(speciesFor('+id+')).size,type:speciesFor('+id+').type})'),R=r('Ecology.flightRadius('+JSON.stringify(rec)+')'),land=r('Ecology.landingHeight('+JSON.stringify(rec)+')');
  for(const y of [land,1,2,3,5,9,16].filter(y=>y>=land))for(const time of [0,.375,.75,1.125,1.5,1.875,2.25,2.625]){
   const fold=Math.max(0,Math.min(1,(R+1.3-y)/(R+1.3-land)));
   rig.animate({x:0,y,z:0,aviary:true,airborne:fold<1,wingFold:fold,glide:0,yaw:.65,pitch:-.34*(1-fold),moving:1,action:fold===1?'rest':'fly'},'Adult',time);rig.group.updateMatrixWorld(true);
   rig.group.traverse(m=>{if(!m.isSkinnedMesh)return;m.skeleton.update();const p=new T.Vector3();for(let i=0;i<m.geometry.attributes.position.count;i+=3){m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld);lowest=Math.min(lowest,p.y);largest=Math.max(largest,Math.hypot(p.x,p.y-y,p.z)/R);assert.ok(p.y>-.03,'mesh below floor '+id+' '+p.y);assert.ok(Math.hypot(p.x,p.y-y,p.z)<=R,'mesh exceeds envelope '+id);}});
  }rig.dispose();
 } console.log('  Minimum flight-floor clearance:',lowest.toFixed(3),'maximum radius utilization:',largest.toFixed(3));
});
test('north aviary real geometry, observation deck and live camera follow actual height; renderer teardown',()=>{
 let scene,camera,seq=0,disposed=0;const queue=new Map();class Renderer{constructor(){this.shadowMap={};}setPixelRatio(){}setSize(){}render(s,c){scene=s;camera=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true);}dispose(){disposed++;}}
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true,THREE:{...T,WebGLRenderer:Renderer},requestAnimationFrame:cb=>{queue.set(++seq,cb);return seq;},cancelAnimationFrame:i=>queue.delete(i)}),r=f.run,flush=t=>{for(const [i,fn] of [...queue]){queue.delete(i);fn(t);}};
 r('jumpToFeed(5)');assert.equal(f.ids.opticActualReserve.hidden,false);assert.ok(r('actualReserveCamera()'));flush(100);
 const g=scene.getObjectByName('North aviary · Paddock 5'),rig=scene.getObjectByName('Resident 6 · Pteranodon');assert.ok(g&&rig?.visible);assert.ok(g.getObjectByName('Continuous aviary containment net'));assert.ok(g.getObjectByName('Nest clearing 5'));assert.ok(scene.getObjectByName('West marine lagoon · Paddock 5'));assert.ok(rig.position.y>0&&camera.position.y>0&&camera.position.y<30);assert.ok(camera.position.z<-2);
 const p0=rig.position.clone();for(let i=1;i<10;i++){r('tickBiosphere()');flush(100+i*1000);}assert.ok(rig.position.distanceTo(p0)>1);
 r('CanopyStudio.reserveGallery()');flush(13000);assert.equal(camera.position.y,1.8);assert.ok(f.ids.canopyViewStatus.textContent.includes('Aviary observation'));
 r("switchTab('business')");assert.equal(queue.size,0);assert.equal(disposed,1);
});
console.log('5 Living Skies groups passed.');
