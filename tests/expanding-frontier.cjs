'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),T=require('../vendor/three.min.js');
const source=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8');
const fixture=new Function('require','__dirname',source.slice(0,source.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
const test=(name,fn)=>{fn();console.log('PASS '+name);};
test('all 64 parcels and 1600 terrain patches round-trip; original indices and positions remain stable',()=>{
 const f=fixture(),r=f.run;assert.equal(r('CanopyPlan.SIZE'),160);assert.equal(r('CanopyPlan.TILES'),64);
 assert.ok(r('CanopyPlan.ordered.every(i=>{const p=CanopyPlan.center(i);return CanopyPlan.cell(p.x,p.z)===i;})'));
 assert.equal(r('new Set(CanopyPlan.ordered.map(CanopyPlan.label)).size'),64);assert.equal(r('CanopyPlan.label(CanopyPlan.cell(159,159))'),'H8');
 assert.ok(r('Array.from({length:16},(_,i)=>i).every(i=>{const p=CanopyPlan.center(i);return p.x===20*(i%4+.5)&&p.z===20*(Math.floor(i/4)+.5);})'));
 assert.ok(r('Array.from({length:1600},(_,i)=>i).every(i=>{const p=CanopyWorks.center(i);return CanopyWorks.cell(p.x,p.z)===i;})'));
 assert.ok(r('Array.from({length:400},(_,i)=>i).every(i=>{const p=CanopyWorks.center(i);return p.x===4*(i%20+.5)&&p.z===4*(Math.floor(i/20)+.5);})'));
 assert.equal(r('CanopyPlan.cell(160,40)'),-1);assert.equal(r('ParkDevelopment.stats(parkDevelopment).land'),1);assert.ok(r('parkDevelopment.districts.every(d=>d.length===64)'));
});
test('actual cash acquisition across the original boundary, placement, terrain and save roundtrip',()=>{
 const f=fixture(),r=f.run;r("switchTab('parkMap');CanopyStudio.selectLand(6)");assert.ok(r('CanopyStudio.buyLand()'));r('CanopyStudio.selectLand(7)');assert.ok(r('CanopyStudio.buyLand()'));
 const i=r('CanopyPlan.cell(90,30)');r('CanopyStudio.selectLand('+i+')');const cash=r('businessState.cash'),price=r('ParkDevelopment.landCost(parkDevelopment,0)');
 assert.ok(r('CanopyStudio.buyLand()'));assert.equal(r('businessState.cash'),cash-price);
 r("CanopyStudio.choose('garden');CanopyStudio.selectPoint(90,30)");assert.ok(r('CanopyStudio.commit()'));
 assert.ok(!r("CanopyPlan.check(parkDevelopment,'lodge',105,30,0).ok"));r("CanopyStudio.startTool('land');CanopyStudio.selectPoint(94,34)");f.ids.canopyTerrainType.value='water';
 // choose patch clear of the 7.8m garden and within the new parcel
 r('CanopyStudio.selectPoint(98,38)');assert.ok(r('CanopyStudio.commitCivil()'));assert.equal(r('CanopyWorks.terrain(parkDevelopment,98,38)'),'water');
 r('saveGame()');const g=fixture(f.storage);assert.equal(g.run('parkDevelopment.districts[0].length'),64);assert.equal(g.run('parkDevelopment.canopy.items[0].x'),90);assert.equal(g.run('CanopyWorks.terrain(parkDevelopment,98,38)'),'water');
});
test('navigation extends beyond 80 m, guests only use legal owned routes; expanded paddock is connected',()=>{
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true}),r=f.run;
 assert.equal(r('CanopyGuests.analyse(parkDevelopment).reach.length'),25600);
 assert.ok(r('CanopyGuests.analyse(parkDevelopment).reserveAccess.has("east")'));assert.ok(r('CanopyGuests.analyse(parkDevelopment).routes.find(p=>p.key==="reserve-east").route.some(p=>p.x>150)'));
 assert.ok(r('CanopyGuests.analyse(parkDevelopment).routes.every(v=>v.route.every(p=>parkDevelopment.districts[0][CanopyPlan.cell(p.x,p.z)]!==null&&CanopyGuests.analyse(parkDevelopment).safe[p.i]))'));
 assert.ok(r("CanopyReserves.bounds(parkDevelopment.canopy.reserves[0]).x-52>=162"));
});
test('v10.4 east reserve migration restores the purchased deed, free connector, guest access and immutable original structures',()=>{
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true}),r=f.run;
 r("parkDevelopment.canopy.paths=parkDevelopment.canopy.paths.filter(p=>p.id<5);parkDevelopment.canopy.reserves=parkDevelopment.canopy.reserves.filter(r=>r.site==='east')");
 assert.ok(r("CanopyWorks.paint(parkDevelopment,CanopyWorks.cell(70,50),'water')"));
 const old=JSON.parse(JSON.stringify(r('snapshotGame()')));old.version=6;old.parkDevelopment.canopy.items=old.parkDevelopment.canopy.items.filter(p=>p.id<=8);old.parkDevelopment.canopy.nextId=9;old.parkDevelopment.canopy.reserves=old.parkDevelopment.canopy.reserves.filter(r=>r.site==='east');old.parkDevelopment.districts[0]=old.parkDevelopment.districts[0].map((k,i)=>i<16&&![5,6,7,9,10,11].includes(i)?null:k);old.animals=old.animals.filter(a=>a.id<=2);old.paddockCounts[4]=4;old.paddockCounts[0]=5;old.paddockCounts[6]=4;old.paddockCounts[5]=4;delete old.ecology.state;delete old.containment;old.parkDevelopment.districts=old.parkDevelopment.districts.map(d=>d.slice(0,16));old.parkDevelopment.canopy.paths=old.parkDevelopment.canopy.paths.filter(p=>p.id<5&&p.points.every(p=>p.x<=80));old.parkDevelopment.canopy.nextPath=5;
 const g=fixture(new Map([['isla-terminal-v104-save',JSON.stringify(old)]])),q=g.run;
 assert.equal(q('parkDevelopment.districts[0].length'),64);assert.equal(q('ParkDevelopment.owned(parkDevelopment,0)'),14);
 assert.equal(q('animals[0].paddock'),'Paddock 5');assert.equal(q('businessState.cash'),old.business.cash);
 assert.equal(JSON.stringify(q('parkDevelopment.canopy.items')),JSON.stringify(old.parkDevelopment.canopy.items));
 assert.equal(q('CanopyWorks.terrain(parkDevelopment,70,50)'),'water');assert.ok(q('parkDevelopment.canopy.reserves[0].legacyGallery'));
 assert.ok(q('CanopyGuests.analyse(parkDevelopment).reserveAccess.has("east")'));assert.ok(g.storage.has('isla-terminal-v104-save'));assert.ok(g.storage.has('isla-terminal-v1012-save'));
 const again=fixture(g.storage);assert.equal(again.run('parkDevelopment.canopy.paths.length'),4);assert.equal(again.run('ParkDevelopment.owned(parkDevelopment,0)'),14);
 const bad=JSON.parse(JSON.stringify(again.run('snapshotGame()')));bad.parkDevelopment.districts[0]=bad.parkDevelopment.districts[0].slice(0,16);assert.throws(()=>again.run('validateGame('+JSON.stringify(bad)+')'),/Invalid expanded parcel/);
});
test('whole-park plan shows A1–H8, zoom and nearest available land work without WebGL',()=>{
 let seq=0;const queue=new Map(),labels=new Map();const f=fixture(new Map(),{canvasContext:{fillText:(v,x,y)=>labels.set(v,[x,y])},requestAnimationFrame:fn=>{queue.set(++seq,fn);return seq;},cancelAnimationFrame:i=>queue.delete(i)}),r=f.run;
 const flush=t=>{for(const [i,fn] of [...queue]){queue.delete(i);fn(t);}};
 r("switchTab('parkMap')");flush(100);assert.ok(labels.has('A1')&&labels.has('H8'));assert.equal(f.ids.canopyPlotPicker.options.length,64);
 const before=labels.get('H8');r('CanopyStudio.zoom(.75)');flush(200);assert.notDeepEqual(labels.get('H8'),before);r('CanopyStudio.overview()');flush(300);assert.deepEqual(labels.get('H8'),before);
 r('CanopyStudio.nextLand()');assert.equal(f.ids.canopyBuyLand.disabled,false);assert.ok(r('CanopyStudio.buyLand()'));r("switchTab('business')");assert.equal(queue.size,0);
});
test('actual Three.js reserve scene has variable terrain, irregular water and instanced edible-looking but non-blocking ground cover',()=>{
 let seq=0,scene,cam;const queue=new Map();class R{constructor(){this.shadowMap={};}setPixelRatio(){}setSize(){}render(s,c){scene=s;cam=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true);}dispose(){}}
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true,THREE:{...T,WebGLRenderer:R},requestAnimationFrame:fn=>{queue.set(++seq,fn);return seq;},cancelAnimationFrame:i=>queue.delete(i)}),r=f.run;
 const flush=t=>{for(const [i,fn] of [...queue]){queue.delete(i);fn(t);}};
 r("switchTab('parkMap')");flush(100);
 const grass=scene.getObjectByName('Soft meadow ground cover'),reeds=scene.getObjectByName('Shoreline reeds');assert.ok(grass?.isInstancedMesh&&grass.count>300&&grass.count<1151);assert.ok(reeds?.isInstancedMesh&&reeds.count>20);assert.ok(grass.material.map&&grass.material.alphaTest>0);
 assert.ok(scene.getObjectByName('Resident 1 · Brachiosaurus'));assert.ok(cam.far>=1000);
 let lines=0;scene.traverse(o=>{if(o.isLineSegments)lines++;});assert.ok(lines<=4,'plot outlines batched by status');
 r("switchTab('business')");assert.equal(queue.size,0);
});
console.log('6 Expanding Frontier groups passed.');
