'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),T=require('../vendor/three.min.js');
const source=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8');
const fixture=new Function('require','__dirname',source.slice(0,source.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
const test=(name,fn)=>{fn();console.log('PASS '+name);};
test('reserve deeds require contiguous owned gallery land and charge once; expansions preserve pad identity',()=>{
 const f=fixture(),r=f.run;r("switchTab('parkMap')");assert.equal(r('CanopyStudio.constructReserve()'),false);
 r("for(const i of [6,7,11,20,21,22,23,24,25,26,27])ParkDevelopment.acquire(parkDevelopment,0,i);");f.ids.reserveZone.value='0';f.ids.reserveSize.value='104';
 const cash=r('businessState.cash');assert.ok(r('CanopyStudio.constructReserve()'));assert.equal(r('businessState.cash'),cash-8800);assert.equal(r('CanopyStudio.constructReserve()'),false);
 assert.equal(r('paddocksBySector[sectorList[0]].length'),5);assert.equal(r('parkDevelopment.canopy.reserves[0].pad'),'Paddock 5');
 assert.ok(!r("CanopyPlan.check(parkDevelopment,'bench',158,40,0).ok"));assert.ok(!r("CanopyWorks.checkPatch(parkDevelopment,CanopyWorks.cell(158,38),'water').ok"));
 assert.ok(r('CanopyStudio.expandReserve()'));assert.equal(r('businessState.cash'),cash-13200);assert.equal(r('parkDevelopment.canopy.reserves[0].size'),132);assert.equal(r('paddocksBySector[sectorList[0]].length'),5);
 r('saveGame()');const g=fixture(f.storage);assert.equal(g.run('parkDevelopment.canopy.reserves[0].size'),132);assert.equal(g.run('paddocksBySector[sectorList[0]].length'),5);
});
test('real resident assignment, actual feed expenses, no duplicate animal, and save validation',()=>{
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true}),r=f.run;
 assert.equal(r('animals[0].paddock'),'Paddock 5');assert.equal(r('CanopyReserves.occupied(parkDevelopment,parkDevelopment.canopy.reserves[0]).length'),1);
 assert.ok(r('CanopyGuests.analyse(parkDevelopment).reserveAccess.has("east")'));assert.ok(r('ParkDevelopment.stats(parkDevelopment).appeal')>0);
 const a=r('snapshotGame()');assert.equal(a.version,17);a.parkDevelopment.canopy.reserves[0].pad='Paddock 24';
 assert.throws(()=>r('validateGame('+JSON.stringify(a)+')'),/Reserve paddock missing/);
 r("let first=animals[0];moveAnimal(first,sectorList[0],paddocksBySector[sectorList[0]][0]);switchTab('parkMap')");f.ids.reserveTransfer.value='1';assert.ok(r('CanopyStudio.assignReserve()'));assert.equal(r('animals.length'),10);assert.equal(r('animals[0].paddock'),'Paddock 5');
 f.ids.reserveResident.value='1';r('animals[0].hunger=80');r("CanopyStudio.reserveCare('feed')");assert.equal(r('animals[0].hunger'),35);
 r("Containment.start(containmentState,ecologyRecord(animals[0]),paddocksBySector[sectorList[0]],parkSeconds,false);businessTick()");assert.equal(r('businessState.open'),false);assert.equal(r('CanopyReserves.occupied(parkDevelopment,parkDevelopment.canopy.reserves[0]).length'),0);assert.equal(r('CanopyStudio.reserveRepair()'),false);
});
test('v5 archive migration and malformed or duplicated reserve rejection',()=>{
 const f=fixture(),r=f.run,a=JSON.parse(JSON.stringify(r('snapshotGame()')));a.version=5;delete a.parkDevelopment.canopy.reserves;const migrated=r('validateGame('+JSON.stringify(a)+')');assert.equal(migrated.development.canopy.reserves.length,0);
 const demo=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true}),raw=JSON.parse(JSON.stringify(demo.run('snapshotGame()')));raw.parkDevelopment.canopy.reserves.push({...raw.parkDevelopment.canopy.reserves[0]});assert.throws(()=>demo.run('validateGame('+JSON.stringify(raw)+')'),/Invalid wildlife reserve/);
});
test('actual skeletal rig in purchased enclosure, safe swept mapping and no renderer leak',()=>{
 let seq=0,scene,cam,disposed=0;const queue=new Map();class R{constructor(){this.shadowMap={};}setPixelRatio(){}setSize(){}render(s,c){scene=s;cam=c;s.updateMatrixWorld(true);}dispose(){disposed++;}}
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true,THREE:{...T,WebGLRenderer:R},requestAnimationFrame:fn=>{queue.set(++seq,fn);return seq;},cancelAnimationFrame:id=>queue.delete(id)}),r=f.run;
 const flush=t=>{for(const [i,fn] of [...queue]){queue.delete(i);fn(t);}};
 r("switchTab('parkMap');CanopyStudio.focusReserve()");flush(100);const rig=scene.getObjectByName('Resident 1 · Brachiosaurus');assert.ok(rig);assert.ok(rig.visible);const before=rig.position.clone();let skin=0;rig.traverse(o=>{if(o.isSkinnedMesh)skin++});assert.ok(skin>0);
 for(let i=1;i<=8;i++){r('tickBiosphere()');flush(100+i*1000);}
 assert.ok(rig.position.distanceTo(before)>.1);assert.ok(rig.position.x>162&&rig.position.x<266);assert.ok(rig.position.z>-12&&rig.position.z<92);assert.ok(cam.position.x>0);
 assert.ok(r("CanopyReserves.worldPoint(parkDevelopment.canopy.reserves[0],{x:0,z:0}).scale>=1"));
 r("switchTab('business')");assert.equal(queue.size,0);assert.equal(disposed,1);
});
console.log('4 Living Reserves groups passed.');
