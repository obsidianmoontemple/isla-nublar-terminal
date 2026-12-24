'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),T=require('../vendor/three.min.js');
const ctx=vm.createContext({T,console});
for(const k of ['canopy-plan','park-development','canopy-models'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',k+'.js'),'utf8'),ctx);
const C=vm.runInContext('CanopyPlan',ctx),P=vm.runInContext('ParkDevelopment',ctx),M=vm.runInContext('CanopyModels',ctx);
const test=(name,fn)=>{fn();console.log('PASS '+name);};
test('all 24 original models have finite geometry and conservative footprint bounds',()=>{
 const mats=M.materials(T,'medium',false);for(const k of C.keys){const o=C.catalog[k],g=M.create(T,k,mats),b=new T.Box3().setFromObject(g);assert.ok(g.children.length>=2,k);assert.ok(b.max.y>.05,k);assert.ok(Math.max(Math.abs(b.min.x),Math.abs(b.max.x))<=o.w/2+.001,k);assert.ok(Math.max(Math.abs(b.min.z),Math.abs(b.max.z))<=o.d/2+.001,k);for(const m of g.children){assert.ok(m.geometry.attributes.position.array.every(Number.isFinite),k);assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite),k);m.geometry.dispose();}}
 assert.equal(C.keys.length,24);assert.ok(fs.statSync(path.join(__dirname,'../assets/canopy-catalog.webp')).size>100000);
});
test('rotation, cross-parcel placement, inventory, overlap and rollback',()=>{
 const s=P.create();assert.ok(!C.check(s,'lodge',39,30,0).ok);assert.ok(P.acquire(s,0,6));assert.ok(C.check(s,'hotel',39,30,15).ok);
 const p=C.add(s,'garden',30,30,0);assert.ok(p);assert.equal(s.inventory.garden,0);assert.ok(!C.add(s,'trail',30,30,15));assert.ok(!C.check(s,'hotel',28,29,45).ok);
 assert.ok(C.move(s,p.id,45.5,30,45));assert.equal(s.canopy.items[0].r,45);assert.ok(!C.move(s,p.id,78,78,0));assert.equal(s.canopy.items[0].x,45.5);assert.ok(C.store(s,p.id));assert.equal(s.inventory.garden,1);
 assert.ok(!C.check(s,'lamp',20,20,0).ok);assert.ok(!C.check(s,'trail',30,30,360).ok);
});
test('sample has all 24 model types, at least 50 actual improvements and no overlap',()=>{
 const s=C.sample();assert.equal(P.owned(s,0),16);assert.equal(new Set(s.canopy.items.map(p=>p.key)).size,24);assert.ok(s.canopy.items.length>=50);for(const p of s.canopy.items)assert.ok(C.check(s,p.key,p.x,p.z,p.r,p.id).ok,p.key);assert.equal(P.stats(P.restore(JSON.parse(JSON.stringify(s)))).built,s.canopy.items.length);
});
test('old six-object saves restore once; malformed v4 state rejected',()=>{
 const s=P.create(),legacy=JSON.parse(JSON.stringify(s));delete legacy.canopy;for(const k of C.keys.slice(6))delete legacy.inventory[k];legacy.districts[0][5]='lodge';const migrated=P.restore(legacy);assert.equal(migrated.canopy.items[0].key,'lodge');assert.equal(migrated.districts[0][5],'');assert.equal(migrated.inventory.hotel,0);assert.equal(P.stats(P.restore(JSON.parse(JSON.stringify(migrated)))).built,1);
 const invalid=JSON.parse(JSON.stringify(migrated));invalid.canopy.items.push({...invalid.canopy.items[0]});assert.throws(()=>P.restore(invalid),/Invalid Canopy/);invalid.canopy.items[1].id=2;invalid.canopy.nextId=3;assert.throws(()=>P.restore(invalid),/Invalid Canopy/);
});
const source=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8'),fixture=new Function('require','__dirname',source.slice(0,source.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
test('UI economy: valid purchases, free inventory, moving, storing, expanded land, and read-only sample',()=>{
 const f=fixture(),r=f.run; r("switchTab('parkMap')");assert.equal(f.ids.canopyStudio.hidden,false);assert.equal(f.ids.canopyCatalogue.children.length,24);r("CanopyStudio.filter('Buildings')");assert.equal(f.ids.canopyCatalogue.children.length,8);
 const cash=r('businessState.cash');r("CanopyStudio.choose('garden')");assert.ok(r('CanopyStudio.commit()'));assert.equal(r('businessState.cash'),cash);assert.equal(r('parkDevelopment.inventory.garden'),0);
 r("CanopyStudio.choose('lodge')");assert.equal(r('CanopyStudio.commit()'),false);assert.equal(r('businessState.cash'),cash);
 r('CanopyStudio.selectLand(6)');assert.ok(r('CanopyStudio.buyLand()'));assert.equal(r('businessState.cash'),cash-2160);r("CanopyStudio.choose('lodge')");assert.ok(r('CanopyStudio.commit()'));assert.equal(r('businessState.cash'),cash-2160-1250);assert.equal(r('parkDevelopment.canopy.items.length'),2);
 r('CanopyStudio.moveSelected();CanopyStudio.selectPoint(51,30);CanopyStudio.orient(15)');assert.ok(r('CanopyStudio.commit()'));assert.equal(r('parkDevelopment.canopy.items[1].r'),15);
 const before=JSON.stringify(r('parkDevelopment')),funds=r('businessState.cash');r('CanopyStudio.preview()');assert.equal(r('CanopyStudio.buyLand()'),false);assert.equal(r('CanopyStudio.commit()'),false);assert.equal(r('CanopyStudio.storeSelected()'),false);assert.equal(JSON.stringify(r('parkDevelopment')),before);assert.equal(r('businessState.cash'),funds);r('CanopyStudio.preview()');
 r('CanopyStudio.selectPoint(51,30)');assert.ok(r('CanopyStudio.storeSelected()'));assert.equal(r('parkDevelopment.inventory.lodge'),1);r('saveGame()');const re=fixture(f.storage);assert.equal(re.run('parkDevelopment.canopy.items.length'),1);assert.equal(re.run('parkDevelopment.inventory.lodge'),1);
});
test('actual Three.js scene builds and renders only when requested; close releases renderer',()=>{
 const queue=new Map();let n=0,draws=0,released=0,lastScene;
 class MockRenderer{constructor(){this.shadowMap={};}setPixelRatio(){}setSize(){}render(s,c){draws++;lastScene=s;s.updateMatrixWorld(true);c.updateMatrixWorld(true);}dispose(){released++;}}
 const f=fixture(new Map(),{THREE:{...T,WebGLRenderer:MockRenderer},requestAnimationFrame:cb=>{queue.set(++n,cb);return n;},cancelAnimationFrame:id=>queue.delete(id)});
 const flush=()=>{for(const [i,cb] of [...queue]){queue.delete(i);cb(0);}};
 f.run("switchTab('parkMap')");assert.equal(f.ids.canopyCanvas.hidden,false);assert.equal(queue.size,1);flush();assert.equal(draws,1);assert.equal(queue.size,0);
 let batches=0;lastScene.traverse(o=>{if(o.isInstancedMesh){batches++;assert.ok(o.count>0);}});assert.ok(batches>=6);f.run('CanopyStudio.refreshFunds()');assert.equal(queue.size,0);
 f.run("CanopyStudio.preview();CanopyStudio.toggleGuests()");flush();assert.equal(draws,2);assert.equal(queue.size,0);assert.ok(lastScene.children.length<13);
 f.run("CanopyStudio.zoom(.8)");flush();assert.equal(draws,3);f.run("switchTab('business')");assert.equal(released,1);assert.equal(queue.size,0);
});
test('no WebGL falls back to the editable overhead plan, and no frame loop survives navigation',()=>{
 const f=fixture();f.run("switchTab('parkMap')");assert.equal(f.ids.canopyCanvas.hidden,true);assert.equal(f.ids.canopyFlat.hidden,false);assert.match(f.ids.canopyViewStatus.textContent,/WebGL unavailable/);f.run("CanopyStudio.choose('trail');CanopyStudio.selectPoint(28,28)");assert.ok(f.run('CanopyStudio.commit()'));f.run("switchTab('business')");assert.equal(f.frames.size,0);
});
console.log('7 Canopy Studio groups passed.');
