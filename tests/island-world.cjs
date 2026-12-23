// Test the new world using the actual Three.js library, no WebGL needed.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../vendor/three.min.js'),ctx=vm.createContext({console});
for(const file of ['park-development','pbr-environment','island-world'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8'),ctx);
const P=vm.runInContext('ParkDevelopment',ctx),I=vm.runInContext('IslandWorld',ctx);
const test=(n,f)=>{f();console.log('PASS '+n);};
test('128 distinct parcels have level dry land, one starting property and no fictitious ownership',()=>{
    assert.equal(I.allParcels.length,128);assert.equal(new Set(I.allParcels.map(p=>p.x+','+p.z)).size,128);
    const s=P.create(),counts={locked:0,owned:0,available:0,built:0};
    for(const p of I.allParcels){counts[I.tileState(s,p.district,p.tile)]++;
        for(const dx of [-4.7,0,4.7])for(const dz of [-4.7,0,4.7])assert.ok(Math.abs(I.height(p.x+dx,p.z+dz)-p.y)<.001);
        assert.ok(p.y>4);assert.equal(I.nearestParcel(p.x,p.z),p);
        assert.deepEqual(Array.from(I.fromMap(...I.toMap(p.x,p.z))).map(x=>Math.round(x*1000)/1000),[Math.round(p.x*1000)/1000,Math.round(p.z*1000)/1000]);}
    assert.equal(counts.owned,1);assert.equal(counts.built,0);assert.equal(counts.available,11);
    assert.ok(I.height(0,0)<-4);assert.ok(I.height(0,75)<0);assert.ok(I.height(37,-83)>25);assert.ok(I.height(85,-79)>20);assert.ok(I.height(-205,0)<0);
});
test('deterministic vegetation and terrain quality scale without entering visitor parcels',()=>{
    let count=0;for(const q of ['low','medium','high','ultra']){
        const a=I.vegetation(q),b=I.vegetation(q);assert.ok(a.length>count);count=a.length;assert.equal(JSON.stringify(a),JSON.stringify(b));
        for(const v of a){assert.ok(v.y>2.6);assert.equal(I.nearestParcel(v.x,v.z),null);}
    }
});
test('all graphics qualities build finite terrain, water, instance batches and 128 raycast targets',()=>{
    let last=0;for(const q of ['low','medium','high','ultra']){
        const s=P.create(),w=I.createWorld(T,s,q);assert.equal(w.quality,q);assert.equal(w.development.picks.length,128);assert.ok(w.treeCount>last);last=w.treeCount;
        const terrain=w.scene.getObjectByName('Continental terrain'),water=w.scene.getObjectByName('Coastal sea and freshwater basins');
        assert.ok(terrain.material.map);assert.ok(water.material.normalMap);assert.ok(terrain.geometry.attributes.position.array.every(Number.isFinite));
        assert.ok(water.geometry.attributes.color.array.every(Number.isFinite));assert.equal(water.position.y,.1);
        w.scene.updateMatrixWorld(true);for(const p of w.development.picks){const r=new T.Raycaster(new T.Vector3(p.position.x,p.position.y+40,p.position.z),new T.Vector3(0,-1,0));assert.equal(r.intersectObjects(w.development.picks,false)[0].object,p);}
        assert.ok(w.scene.children.length<25);I.dispose(w.scene);
    }
});
test('purchases, placement and removal redraw real built geometry without rebuilding static terrain',()=>{
    const s=P.create(),w=I.createWorld(T,s,'low'),staticTerrain=w.scene.getObjectByName('Continental terrain');let disposed=0;
    const old=w.development.group;old.traverse(o=>{if(o.geometry)o.geometry.addEventListener('dispose',()=>disposed++);});
    assert.ok(I.sync(T,w,s,0,5));assert.equal(I.sync(T,w,s,0,5),false);
    assert.ok(P.place(s,0,5,'garden'));assert.ok(I.sync(T,w,s,0,5));assert.notEqual(w.development.group,old);assert.ok(disposed>0);assert.equal(w.scene.getObjectByName('Continental terrain'),staticTerrain);
    for(const k of Object.keys(P.catalog)){
        const n=P.create();P.addItem(n,k);assert.ok(P.place(n,0,5,k));const d=I.buildDevelopment(T,n,'low');assert.ok(d.group.getObjectByName('Building masonry and paths'));assert.ok(d.picks.length===128);I.dispose(d.group);
    }
    assert.ok(P.remove(s,0,5));assert.ok(I.sync(T,w,s,0,5));assert.ok(P.acquire(s,0,6));assert.ok(I.sync(T,w,s,0,6));assert.equal(P.stats(s).land,2);I.dispose(w.scene);
});
test('entire island camera contains every district, focus and selection remain coherent',()=>{
    const camera=new T.PerspectiveCamera(47,16/9,.5,1200);
    I.cameraPose(T,camera,{yaw:.2,pitch:.96,distance:345,target:new T.Vector3(0,2,20)});
    for(const p of I.allParcels){const v=new T.Vector3(p.x,p.y,p.z).project(camera);assert.ok(Math.abs(v.x)<.91&&Math.abs(v.y)<.91&&v.z<1);}
    for(const d of I.districts){I.cameraPose(T,camera,{yaw:.2,pitch:.96,distance:105,target:new T.Vector3(d.x,d.ground,d.z)});const v=new T.Vector3(d.x,d.ground,d.z).project(camera);assert.ok(Math.abs(v.x)<1e-6&&Math.abs(v.y)<1e-6);}
});
test('all 128 built parcels use bounded draw batches, save roundtrip and no fake additional state',()=>{
    const s=P.create();for(let z=0;z<8;z++){let next;while((next=s.districts[z].findIndex((k,i)=>P.canBuy(s,z,i)))>=0)P.acquire(s,z,next);}
    const keys=Object.keys(P.catalog);for(let z=0;z<8;z++)for(let i=0;i<16;i++){const k=keys[(z*16+i)%keys.length];P.addItem(s,k);P.place(s,z,i,k);}
    const copy=P.restore(JSON.parse(JSON.stringify(s)));assert.equal(P.stats(copy).built,128);const d=I.buildDevelopment(T,copy,'high');let visibleDraws=0;d.group.traverse(o=>{if(o.isMesh&&o.material.visible!==false||o.isLine)visibleDraws++;});assert.ok(visibleDraws<12);I.dispose(d.group);
});
const source=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8');
const fixture=new Function('require','__dirname',source.slice(0,source.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
test('UI renders on demand and releases world on navigation, no looping camera or gameplay mutation',()=>{
    const queue=new Map();let n=0,draws=0,released=0;
    class Renderer{constructor(){this.shadowMap={};this.renderLists={dispose(){}};}setPixelRatio(){}setSize(){}render(){draws++;}dispose(){released++;}}
    const fake={...T,WebGLRenderer:Renderer},f=fixture(new Map(),{THREE:fake,HTMLCanvasElement:function(){},addEventListener(){},requestAnimationFrame:cb=>{queue.set(++n,cb);return n;},cancelAnimationFrame:id=>queue.delete(id)});
    function flush(){for(const [id,cb] of [...queue]){queue.delete(id);cb(0);}}
    f.ids.islandLabelToggle.checked=true;f.run("switchTab('parkMap')");assert.equal(queue.size,1);flush();assert.equal(draws,1);assert.equal(queue.size,0);
    f.run('refreshDevelopment();refreshDevelopment()');assert.equal(queue.size,0);assert.equal(draws,1);
    f.run('developmentSelectTile(6)');assert.equal(queue.size,1);flush();assert.equal(draws,2);assert.equal(queue.size,0);
    const owned=f.run('ParkDevelopment.stats(parkDevelopment).land'),cash=f.run('businessState.cash');
    f.run('IslandWorld.zoom(.8);IslandWorld.rotate(.2)');assert.equal(queue.size,1);flush();assert.equal(draws,3);
    assert.equal(f.run('ParkDevelopment.stats(parkDevelopment).land'),owned);assert.equal(f.run('businessState.cash'),cash);
    f.run("developmentMode('masterplan')");assert.equal(released,1);assert.equal(queue.size,0);
    f.run("developmentMode('build')");assert.equal(queue.size,1);f.run("switchTab('business')");assert.equal(queue.size,0);
});
test('WebGL unavailable switches to live map and preserves ordinary parcel controls',()=>{
    const queue=new Map();let n=0;
    class BrokenRenderer{constructor(){throw Error('WebGL disabled');}}
    const f=fixture(new Map(),{THREE:{...T,WebGLRenderer:BrokenRenderer},HTMLCanvasElement:function(){},addEventListener(){},requestAnimationFrame:cb=>{queue.set(++n,cb);return n;},cancelAnimationFrame:id=>queue.delete(id),
        canvasContext:{createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:()=>({width:55})}});
    f.run("switchTab('parkMap')");for(const [id,cb] of [...queue]){queue.delete(id);cb(0);}
    assert.equal(f.ids.islandCanvas.hidden,true);assert.equal(f.ids.islandFlatCanvas.hidden,false);assert.equal(f.ids.islandViewMode.value,'map');
    for(const [id,cb] of [...queue]){queue.delete(id);cb(0);}
    assert.match(f.ids.islandStatus.textContent,/live planning map/);
    f.run('developmentSelectTile(6);developmentAction("land")');assert.equal(f.run('ParkDevelopment.stats(parkDevelopment).land'),2);
    f.run("switchTab('business')");assert.equal(queue.size,0);
});
console.log('8 island-world groups passed.');
