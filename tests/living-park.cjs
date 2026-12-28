'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),T=require('../vendor/three.min.js');
const src=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8'),fixture=new Function('require','__dirname',src.slice(0,src.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
const test=(name,fn)=>{fn();console.log('PASS '+name);};
const g=fixture(),q=g.run;
test('every survey marker reachable in six regions on two seeds; paths and swept movement respect solids and shoreline',()=>{
 const n=q(`(()=>{let count=0;for(const s of Expeditions.sites)for(const id of [1,23]){
  const l=FieldTerrain.layout({id,site:s.id}),start={x:0,z:48,yaw:0};
  if(!FieldTerrain.validPosition({id,site:s.id},start))throw Error('bad camp '+s.id);
  for(const t of l.tiles){const route=FieldTerrain.route(l,start,t.i);if(route===null)throw Error('unreachable '+s.id+' '+id+' '+t.i);let last=start;for(const p of route){if(!FieldTerrain.segment(l,last,p))throw Error('unsafe path');last=p;}if(FieldTerrain.nearby(l,last)!==t.i)throw Error('not in reach');count++;}
  const hit=FieldTerrain.move(l,start,20,0);if(hit.x>3.5||!FieldTerrain.canWalk(l,hit.x,hit.z))throw Error('passed tent');
  if(!Number.isFinite(FieldTerrain.height(l,0,0)))throw Error('bad height');if(s.id==='tidal'&&FieldTerrain.canWalk(l,-54,0))throw Error('walked into sea');
 }return count})()`);assert.equal(n,360);
});
test('6000 deterministic permits: rare blueprint caches are regional and never on barren layers; earned decor stays regional',()=>{
 const n=q(`(()=>{let n=0;for(const s of Expeditions.sites){let rare=0,decor=0;for(let id=1;id<=1000;id++){const a={id,site:s.id,rig:s.rig},b=Expeditions.board(a,baseSpecies,speciesCollection),r=b.filter(t=>t.blueprint);if(r.length>1||r.some(t=>!['fossil','amber'].includes(t.kind)||CanopyPlan.blueprintSites[t.blueprint]!==s.id)||b.some(t=>t.decor&&!['fossil','amber'].includes(t.kind)))throw Error('invalid deposit');rare+=r.length;decor+=b.filter(t=>t.decor).length;if(JSON.stringify(b)!==JSON.stringify(Expeditions.board(a,baseSpecies,speciesCollection)))throw Error('rerolled');n++;}if(rare<440||rare>600||decor<1100||decor>1600)throw Error('bad probability '+s.id+' '+rare+' '+decor);}return n})()`);assert.equal(n,6000);
});
test('pay for permits, excavate actual rare blueprint, persist unlock, reject fabrication, and build it with actual cash',()=>{
 const f=fixture(),r=f.run;
 assert.equal(r('CanopyPlan.check(parkDevelopment,"bp_gallery",30,30,0).ok'),false);assert.equal(r('ParkDevelopment.addItem(parkDevelopment,"bp_gallery")'),false);
 r('switchTab("miningScreen");launchExpedition();setFieldTool("excavate")');
 const index=r(`(()=>{for(let attempt=0;attempt<10;attempt++){const i=Expeditions.board(expeditionState.active,baseSpecies,speciesCollection).findIndex(t=>t.blueprint);if(i>=0)return i;endExpedition();launchExpedition();}return -1})()`);assert.ok(index>=0);
 const k=r('Expeditions.board(expeditionState.active,baseSpecies,speciesCollection)['+index+'].blueprint'),depth=r('Expeditions.board(expeditionState.active,baseSpecies,speciesCollection)['+index+'].depth');
 for(let i=0;i<depth;i++)assert.ok(r('fieldTile('+index+')'));assert.equal(r('CanopyPlan.unlocked(parkDevelopment,"'+k+'")'),true);assert.equal(r('fieldTile('+index+')'),false);assert.equal(r('prestigeState.best.blueprints'),1);
 assert.throws(()=>r('(()=>{const a=snapshotGame();a.parkDevelopment.blueprints["'+k+'"].permit=a.expeditions.nextId;return validateGame(a)})()'),/blueprint|park development archive/i);
 assert.throws(()=>r('(()=>{const a=snapshotGame();a.expeditions.active.steps['+index+']=0;return validateGame(a)})()'),/blueprint|park development archive/i);
 const h=fixture(f.storage),s=h.run;assert.equal(s('CanopyPlan.unlocked(parkDevelopment,"'+k+'")'),true);s('switchTab("parkMap");CanopyStudio.filter("Blueprints");CanopyStudio.choose("'+k+'")');assert.equal(h.ids.canopyCatalogue.children.length,6);
 const cash=s('businessState.cash'),cost=s('CanopyPlan.catalog["'+k+'"].cost');assert.ok(s('CanopyStudio.commit()'));assert.equal(s('businessState.cash'),cash-cost);assert.equal(s('prestigeState.best.blueprintBuilt'),1);assert.equal(s('parkDevelopment.canopy.items[0].key'),k);assert.equal(s('validateGame(snapshotGame()).development.canopy.items[0].key'),k);
});
test('first person assisted walk, shared terrain/grid reward ledger, and disposal; actual Three.js camera and geometry',()=>{
 const queue=new Map();let serial=0,draws=0,released=0,scene,cam;class Renderer{constructor(){this.shadowMap={};}setPixelRatio(){}setSize(){}render(s,c){draws++;scene=s;cam=c;}dispose(){released++;}}
 const f=fixture(new Map(),{THREE:{...T,WebGLRenderer:Renderer},requestAnimationFrame:cb=>{queue.set(++serial,cb);return serial;},cancelAnimationFrame:id=>queue.delete(id)}),r=f.run;
 const flush=t=>{for(const [id,cb] of [...queue]){queue.delete(id);cb(t);}};
 r('switchTab("miningScreen");launchExpedition();FieldExplorer.setMode("explore")');assert.ok(r('FieldExplorer.isOpen()'));assert.equal(f.ids.fieldGrid.hidden,true);assert.equal(r('FieldExplorer.interact()'),false);assert.ok(r('FieldExplorer.walkTo(0)'));
 for(let t=16;t<30000;t+=80){flush(t);if(r('FieldTerrain.nearby(FieldTerrain.layout(expeditionState.active),expeditionState.active.position)')===0)break;}
 assert.ok(draws>10);assert.ok(scene.getObjectByName('Regional dig terrain'));assert.equal(r('FieldTerrain.nearby(FieldTerrain.layout(expeditionState.active),expeditionState.active.position)'),0);assert.ok(Number.isFinite(cam.position.y));assert.ok(r('FieldExplorer.interact()'));assert.equal(r('FieldExplorer.interact()'),false);
 r('setFieldTool("excavate")');const before=r('Expeditions.remaining(expeditionState.active)');assert.ok(r('FieldExplorer.interact()'));assert.equal(r('Expeditions.remaining(expeditionState.active)'),before-1);r('FieldExplorer.setMode("grid")');assert.equal(released,1);assert.equal(queue.size,0);assert.equal(f.ids.fieldGrid.hidden,false);
 const h=fixture(f.storage),s=h.run;assert.equal(s('expeditionState.active.steps[0]'),1);assert.equal(s('FieldTerrain.nearby(FieldTerrain.layout(expeditionState.active),expeditionState.active.position)'),0);assert.equal(s('Expeditions.remaining(expeditionState.active)'),before-1);
});
test('all six original 3D terrains have 30 physical markers, finite mesh geometry, and reversible weather; precipitation absent underwater',()=>{
 const f=fixture(new Map(),{THREE:T}),r=f.run;
 const n=r(`(()=>{let count=0;for(const s of Expeditions.sites){const l=FieldTerrain.layout({id:1,site:s.id}),w=FieldExplorer.createWorld(THREE,l,'medium'),cam=new THREE.PerspectiveCamera();cam.position.set(0,4,48);
 const terrain=w.scene.getObjectByName('Regional dig terrain'),rough=terrain.material.roughness,base=w.daySun;
 if(w.markers.length!==30||!terrain.geometry.attributes.position.array.every(Number.isFinite)||!terrain.geometry.attributes.normal.array.every(Number.isFinite))throw Error('bad terrain');
 EnvironmentPBR.setAtmosphere('rain');EnvironmentPBR.animate(w,1,false,{T:THREE,camera:cam,fogDensity:.006,fogColor:l.profile.sky,backgroundColor:l.profile.sky});
 const rain=w.scene.getObjectByName('Weather precipitation');if(!rain?.visible||rain.geometry.attributes.position.count!==360||!rain.geometry.attributes.position.array.every(Number.isFinite)||!rain.position.equals(cam.position)||!(w.sun.intensity<base)||!(terrain.material.roughness<rough))throw Error('rain');
 EnvironmentPBR.animate(w,2,false,{T:THREE,camera:cam,submerged:true,fogDensity:.025,fogColor:0x224455});if(rain.visible||w.scene.fog.density!==.025||w.scene.fog.color.getHex()!==0x224455)throw Error('underwater');
 EnvironmentPBR.setAtmosphere('clear');EnvironmentPBR.animate(w,3,false,{T:THREE,camera:cam,fogDensity:.006,fogColor:l.profile.sky});if(rain.visible||Math.abs(w.sun.intensity-base)>1e-7||terrain.material.roughness!==rough)throw Error('weather restore');
 Habitat3D.disposeScene(w.scene);count++;}return count})()`);assert.equal(n,6);
 assert.equal(r('EnvironmentPBR.setAtmosphere("auto");EnvironmentPBR.effectiveAtmosphere(180)'), 'rain');assert.equal(f.ids.habitatAtmosphere.value,'auto');assert.equal(f.ids.canopyAtmosphere.value,'auto');assert.equal(f.ids.fieldAtmosphere.value,'auto');
});
test('missing GPU falls back safely, v17 migration retains permit, cash, progress, and old data',()=>{
 const f=fixture(),r=f.run;r('switchTab("miningScreen");launchExpedition();FieldExplorer.setMode("explore");setFieldTool("excavate");fieldTile(0)');assert.equal(r('FieldExplorer.isOpen()'),false);assert.equal(f.ids.fieldGrid.hidden,false);
 const a=JSON.parse(r('JSON.stringify(snapshotGame())'));a.version=17;delete a.parkDevelopment.blueprints;for(const k of Object.keys(a.parkDevelopment.inventory))if(k.startsWith('bp_'))delete a.parkDevelopment.inventory[k];delete a.expeditions.active.position;delete a.prestige.best.blueprints;delete a.prestige.best.blueprintBuilt;
 const raw=JSON.stringify(a),store=new Map([['isla-terminal-v117-save',raw]]),h=fixture(store),s=h.run;assert.equal(s('snapshotGame().version'),18);assert.equal(s('businessState.cash'),a.business.cash);assert.equal(s('expeditionState.active.steps[0]'),1);assert.equal(s('expeditionState.active.position.z'),48);assert.equal(s('Object.keys(parkDevelopment.blueprints).length'),0);assert.equal(store.get('isla-terminal-v117-save'),raw);
 assert.throws(()=>s('(()=>{const a=snapshotGame();a.expeditions.active.position.x=100;return validateGame(a)})()'),/expedition archive/i);
 assert.throws(()=>s('(()=>{const a=snapshotGame();a.parkDevelopment.inventory.bp_gallery=1;return validateGame(a)})()'),/blueprint|park development archive/i);
});
console.log('6 Living Park groups passed.');
