'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),T=require('../vendor/three.min.js');
const source=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8');
const fixture=new Function('require','__dirname',source.slice(0,source.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
const test=(name,fn)=>{fn();console.log('PASS '+name);};
const poly=[{x:28,z:64},{x:108,z:64},{x:116,z:76},{x:116,z:138},{x:102,z:152},{x:34,z:152},{x:24,z:140},{x:24,z:78}],json=JSON.stringify(poly);
test('simple polygon validation, ownership, insufficient habitat, and self intersection',()=>{
 const f=fixture(),r=f.run;
 assert.match(r('CanopyReserves.checkCustom(parkDevelopment,0,'+json+').reason'),/Acquire/);
 r("parkDevelopment.districts[0].fill('')");
 assert.ok(r('CanopyReserves.checkCustom(parkDevelopment,0,'+json+',0).ok'));
 assert.ok(!r('CanopyReserves.checkCustom(parkDevelopment,0,[{x:20,z:20},{x:80,z:80},{x:20,z:80},{x:80,z:20}]).ok'));
 assert.match(r('CanopyReserves.checkCustom(parkDevelopment,0,[{x:20,z:20},{x:40,z:20},{x:40,z:40},{x:20,z:40}]).reason'),/wider/);
 assert.ok(!r('ReservePolygons.valid([{x:10,z:10},{x:40,z:10},{x:20,z:10},{x:40,z:80},{x:10,z:80}])'));
 assert.ok(!r('CanopyReserves.checkCustom(parkDevelopment,2,'+json+').ok'));
});
test('editor charges once, creates real paddock, prevents public improvements and crossing paths, loads archive',()=>{
 const f=fixture(),r=f.run;r("parkDevelopment.districts[0].fill('');switchTab('parkMap');CanopyStudio.startCustom()");
 for(const p of poly)r('CanopyStudio.selectPoint('+p.x+','+p.z+')');
 f.ids.reserveName.value='Test Basin';f.ids.reserveEdge.value='0';r('CanopyStudio.refreshReserve()');
 assert.equal(f.ids.reserveConstruct.disabled,false);const before=r('businessState.cash'),quote=r('CanopyReserves.checkCustom(parkDevelopment,0,'+json+',0).cost');
 assert.ok(r('CanopyStudio.constructReserve()'));assert.equal(r('businessState.cash'),before-quote);assert.equal(r('CanopyStudio.constructReserve()'),false);
 assert.equal(r('paddocksBySector[sectorList[0]].length'),5);assert.equal(r('parkDevelopment.canopy.reserves[0].name'),'Test Basin');
 assert.ok(!r("CanopyPlan.check(parkDevelopment,'bench',60,100,0).ok"));
 assert.match(r("CanopyWorks.checkPath(parkDevelopment,[{x:65,z:52},{x:65,z:70},{x:65,z:88}]).reason"),/wildlife/);
 assert.ok(!r("CanopyWorks.checkPatch(parkDevelopment,CanopyWorks.cell(64,100),'hill').ok"));
 assert.ok(!r('CanopyReserves.checkCustom(parkDevelopment,0,'+json+').ok'));
 f.ids.reserveTransfer.value='1';assert.ok(r('CanopyStudio.assignReserve()'));assert.equal(r('animals[0].paddock'),'Paddock 5');
 r('saveGame()');const g=fixture(f.storage);assert.equal(g.run('parkDevelopment.canopy.reserves[0].name'),'Test Basin');assert.equal(g.run('animals[0].paddock'),'Paddock 5');
 const bad=JSON.parse(JSON.stringify(g.run('snapshotGame()')));bad.parkDevelopment.canopy.reserves[0].points[0].x=900;assert.throws(()=>g.run('validateGame('+JSON.stringify(bad)+')'),/Invalid wildlife reserve/);
});
test('demo gallery is connected and routes stay outside every wildlife polygon; all ecology poses fit',()=>{
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true}),r=f.run;assert.equal(r('parkDevelopment.canopy.reserves.length'),4);
 assert.ok(r('CanopyGuests.analyse(parkDevelopment).reserveAccess.has("custom-1")'));
 assert.ok(r('CanopyGuests.analyse(parkDevelopment).routes.every(v=>v.route.every(p=>!CanopyReserves.blocksVisitorPoint(parkDevelopment,p.x,p.z,.25)))'));
 assert.ok(r('(()=>{const a=parkDevelopment.canopy.reserves[1];for(let i=0;i<360;i++){const t=i*Math.PI/180,p=CanopyReserves.worldPoint(a,{x:Math.cos(t)*Ecology.radius(a.zone),z:Math.sin(t)*Ecology.radius(a.zone)});if(p.scale<1||!CanopyReserves.contains(a,p.x,p.z,3.99))return false;}return true;})()'));
});
test('real Three.js custom floor, ten fence sides, animated skeletal resident and gallery',()=>{
 let scene,seq=0;const queue=new Map();class R{constructor(){this.shadowMap={};}setPixelRatio(){}setSize(){}render(s){scene=s;s.updateMatrixWorld(true);}dispose(){}}
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true,THREE:{...T,WebGLRenderer:R},requestAnimationFrame:fn=>{queue.set(++seq,fn);return seq;},cancelAnimationFrame:i=>queue.delete(i)}),r=f.run;
 r("switchTab('parkMap')");for(const [i,fn] of [...queue]){queue.delete(i);fn(100);}
 const group=scene.getObjectByName('Jade Basin · Paddock 6');assert.ok(group);assert.equal(group.getObjectByName('Containment fence cables').count,100);assert.ok(group.children.some(m=>m.geometry?.type==='ShapeGeometry'));
 const rig=scene.getObjectByName('Resident 3 · Brachiosaurus');assert.ok(rig?.visible);let skin=0;rig.traverse(m=>{if(m.isSkinnedMesh)skin++});assert.ok(skin>0);
 r("switchTab('business')");assert.equal(queue.size,0);
});
test('v7 saves migrate without adding demo features or discarding old storage',()=>{
 const f=fixture(),raw=JSON.parse(JSON.stringify(f.run('snapshotGame()')));raw.version=7;
 const g=fixture(new Map([['isla-terminal-v105-save',JSON.stringify(raw)]]));assert.equal(g.run('snapshotGame().version'),12);assert.equal(g.run('animals.length'),1);assert.ok(g.storage.has('isla-terminal-v105-save'));assert.ok(g.storage.has('isla-terminal-v1010-save'));
});
console.log('5 Custom Sanctuaries groups passed.');
