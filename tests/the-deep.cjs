'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),T=require('../vendor/three.min.js');
const source=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8');
const fixture=new Function('require','__dirname',source.slice(0,source.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
const demo=()=>fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true});
const test=(name,fn)=>{fn();console.log('PASS '+name);};
test('marine deed, compatible assignments, connected viewing gallery and expansion',()=>{
 const f=demo(),r=f.run;
 assert.equal(r('animals.length'),10);assert.equal(r('CanopyGuests.analyse(parkDevelopment).reserveAccess.has("west")'),true);
 assert.ok(r('CanopyReserves.occupied(parkDevelopment,parkDevelopment.canopy.reserves[2]).length===2'));
 assert.equal(r('CanopyReserves.marine(parkDevelopment.canopy.reserves[2]).depth'),24);
 assert.equal(r('safeAssignment(speciesFor(1),sectorList[6],"Paddock 5")'),false);
 assert.equal(r('safeAssignment(speciesFor(14),sectorList[6],"Paddock 5")'),true);
 assert.equal(r('CanopyReserves.checkCustom(parkDevelopment,6,[]).ok'),false);
 r("switchTab('parkMap')");f.ids.reserveSite.value='west';r('CanopyStudio.reserveSelection()');assert.equal(f.ids.reserveGalleryButton.textContent,'Underwater gallery');
 const cost=r('CanopyReserves.cost(6,132)-CanopyReserves.cost(6,104)'),cash=r('businessState.cash');
 assert.ok(r('CanopyStudio.expandReserve()'));assert.equal(r('businessState.cash'),cash-cost);assert.equal(r('CanopyReserves.marine(parkDevelopment.canopy.reserves[2]).depth'),32);
});
test('2,000 seconds of three-dimensional swept collision checks, actual dives and window passes',()=>{
 const r=demo().run;
 const v=r(`(()=>{const records=animals.slice(3,5).map(a=>ecologyRecord(a)),engine=Ecology.create(0);Ecology.sync(engine,records,0);let min=0,max=-100,near=0,motion=0;
 for(let t=1;t<=2000;t++){Ecology.step(engine,records,t);const [a,b]=records.map(q=>engine.items.get(q.id)),prev=s=>({x:s.px,y:s.py,z:s.pz});if(!Ecology.marineClear(records[0],prev(a),a,[{start:prev(b),end:b,radius:Ecology.marineRadius(records[1])}])||!Ecology.marineClear(records[1],prev(b),b,[{start:prev(a),end:a,radius:Ecology.marineRadius(records[0])}]))throw Error('unsafe at '+t);min=Math.min(min,a.y,b.y);max=Math.max(max,a.y,b.y);if(a.x>25||b.x>25)near++;if(Math.abs(a.y-a.py)>.02)motion++;const p=Ecology.pose(engine,records[0],t+.5,()=>0);if(!p.aquatic||p.y>=0||!Ecology.marineInside(records[0],p))throw Error('invalid pose');}
 return {min,max,near,motion};})()`);
 assert.ok(v.max-v.min>5,JSON.stringify(v));assert.ok(v.near>20&&v.motion>100,JSON.stringify(v));console.log('  Depth range',v.min.toFixed(2),v.max.toFixed(2),'window-side ticks',v.near);
});
test('save and reload genuine depth; invalid records rejected; v9 migration preserves park',()=>{
 const f=demo(),r=f.run;r('for(let i=0;i<35;i++)tickBiosphere();saveGame()');const y=r('ecologyEngine.items.get(4).y'),g=fixture(f.storage);assert.equal(g.run('ecologyEngine.items.get(4).y'),y);
 const bad=JSON.parse(JSON.stringify(g.run('snapshotGame()')));bad.ecology.state.items.find(s=>s.id===4).y=2;assert.throws(()=>g.run('validateGame('+JSON.stringify(bad)+')'),/Invalid ecology position/);
 const old=JSON.parse(JSON.stringify(fixture().run('snapshotGame()')));old.version=9;const migrated=fixture(new Map([['isla-terminal-v107-save',JSON.stringify(old)]]));assert.equal(migrated.run('snapshotGame().version'),13);assert.equal(migrated.run('animals.length'),1);assert.ok(migrated.storage.has('isla-terminal-v107-save'));
 g.run("animals[3].hunger=80;careForAnimal(animals[3],'feed');tickBiosphere()");assert.equal(g.run('ecologyEngine.items.get(4).mode'),'feed');assert.equal(g.run('animals[3].hunger'),35);
 assert.ok(g.run('moveAnimal(animals[3],sectorList[6],paddocksBySector[sectorList[6]][0])'));assert.ok(!g.run('ecologyEngine.items.has(4)'));
});
test('real geometry has deep seabed, terrain excavation, underwater window and submerged rig/camera',()=>{
 let scene,camera,seq=0,disposed=0;const queue=new Map();class Renderer{constructor(){this.shadowMap={};}setPixelRatio(){}setSize(){}render(s,c){scene=s;camera=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true);}dispose(){disposed++;}}
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true,THREE:{...T,WebGLRenderer:Renderer},requestAnimationFrame:fn=>{queue.set(++seq,fn);return seq;},cancelAnimationFrame:i=>queue.delete(i)}),r=f.run,flush=t=>{for(const [i,fn] of [...queue]){queue.delete(i);fn(t);}};
 r('jumpToFeed(3)');assert.equal(f.ids.opticActualReserve.hidden,false);assert.ok(r('actualReserveCamera()'));flush(100);
 const group=scene.getObjectByName('West marine lagoon · Paddock 5');assert.ok(group);assert.equal(group.getObjectByName('Lagoon seabed').position.y,-24.25);assert.ok(group.getObjectByName('Panoramic underwater glass'));
 const terrain=scene.getObjectByName('Island terrain and ocean');assert.ok(terrain);
 for(const mesh of terrain.children){const g=mesh.geometry,p=g.attributes.position,idx=g.index;for(let i=0;i<idx.count;i+=3){let x=0,z=0;for(let j=0;j<3;j++){const a=idx.getX(i+j);x+=p.getX(a)/3;z+=p.getZ(a)/3;}assert.ok(!(x>-106&&x<-2&&z>-12&&z<92),'terrain crosses water');}}
 const rig=scene.getObjectByName('Resident 4 · Mosasaurus');assert.ok(rig?.visible&&rig.position.y<0);assert.ok(camera.position.y<0&&camera.position.y>-24);
 for(let i=1;i<=12;i++){r('tickBiosphere()');flush(100+i*1000);}assert.ok(rig.position.y<0);
 r('CanopyStudio.reserveGallery()');flush(13500);assert.ok(camera.position.y<-5&&camera.position.x>-2);assert.ok(f.ids.canopyViewStatus.textContent.includes('Underwater observation'));
 r("switchTab('business')");assert.equal(queue.size,0);assert.equal(disposed,1);
});
console.log('4 Deep groups passed.');
