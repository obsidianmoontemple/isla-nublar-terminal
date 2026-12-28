'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),T=require('../vendor/three.min.js');
const src=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8');
const fixture=new Function('require','__dirname',src.slice(0,src.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
const test=(label,fn)=>{fn();console.log('PASS '+label);},demo=()=>fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true}),plain=x=>JSON.parse(JSON.stringify(x));
test('south deed is a paid, expandable dedicated wetland; strict species assignment and live connected demo',()=>{
 const f=fixture(),r=f.run;r("switchTab('parkMap')");f.ids.reserveSite.value='south';r('CanopyStudio.reserveSelection()');assert.equal(f.ids.reserveZone.value,'4');
 assert.equal(r('CanopyStudio.constructReserve()'),false);
 r('for(let round=0;round<8;round++)for(let i=0;i<64;i++)ParkDevelopment.acquire(parkDevelopment,0,i);businessState.cash=100000;CanopyStudio.refreshReserve()');
 assert.ok(r("!CanopyReserves.check(parkDevelopment,'south',0,104).ok"));
 const cash=r('businessState.cash'),cost=r('CanopyReserves.cost(4,104)');assert.ok(r('CanopyStudio.constructReserve()'));assert.equal(r('businessState.cash'),cash-cost);assert.equal(r('CanopyStudio.constructReserve()'),false);
 assert.equal(r('CanopyReserves.shore(parkDevelopment.canopy.reserves[0]).depth'),6);
 for(const id of [15,17,34])assert.ok(r('safeAssignment(speciesFor('+id+'),sectorList[4],"Paddock 5")'));
 for(const id of [1,14,19,27,43,1017])assert.equal(r('safeAssignment(speciesFor('+id+'),sectorList[4],"Paddock 5")'),false);
 const more=r('CanopyReserves.cost(4,132)-CanopyReserves.cost(4,104)');assert.ok(r('CanopyStudio.expandReserve()'));assert.equal(r('businessState.cash'),cash-cost-more);assert.equal(r('CanopyReserves.shore(parkDevelopment.canopy.reserves[0]).depth'),8);
 assert.ok(r('CanopyStudio.expandReserve()'));assert.equal(r('CanopyReserves.shore(parkDevelopment.canopy.reserves[0]).depth'),10);assert.equal(r('CanopyStudio.expandReserve()'),false);
 const d=demo();assert.equal(d.run('animals.length'),10);assert.ok(d.run('CanopyGuests.analyse(parkDevelopment).reserveAccess.has("south")'));assert.equal(d.run('animals[9].speciesId'),17);d.run('saveGame()');assert.equal(fixture(d.storage).run('animals[9].speciesId'),17);
});
test('custom wetland is physically bounded by an irregular fence, persists with enrichment and rejects incompatible archive',()=>{
 const f=fixture(),r=f.run;const shape=[{x:22,z:22},{x:130,z:22},{x:144,z:56},{x:137,z:136},{x:30,z:142},{x:18,z:98}];
 r('for(let round=0;round<8;round++)for(let i=0;i<64;i++)ParkDevelopment.acquire(parkDevelopment,0,i)');
 const raw=r('CanopyReserves.checkCustom(parkDevelopment,4,'+JSON.stringify(shape)+',0)');assert.ok(raw.ok,raw.reason);
 assert.ok(r('CanopyReserves.addCustom(parkDevelopment,4,'+JSON.stringify(shape)+',0,"Paddock 5","Riverbend")'));
 r('paddocksBySector[sectorList[4]].push("Paddock 5");let reserve=parkDevelopment.canopy.reserves[0];reserve.enrichment=1;genomeVault[speciesFor(17).name].count=speciesFor(17).requiredShards;animals.push(makeAnimal(speciesFor(17),sectorList[4],reserve.pad,12));ecologySync()');
 const all=r(`(()=>{const h=CanopyReserves.shore(reserve);for(let i=0;i<360;i++){const p=CanopyReserves.worldPoint(reserve,WetlandHabitat.point(h,1,i*Math.PI/180));if(!CanopyReserves.contains(reserve,p.x,p.z,1))return false;}return true;})()`);assert.ok(all);
 r('saveGame()');const g=fixture(f.storage);assert.equal(g.run('parkDevelopment.canopy.reserves[0].name'),'Riverbend');assert.equal(g.run('parkDevelopment.canopy.reserves[0].enrichment'),1);
 const bad=plain(g.run('snapshotGame()'));bad.animals[1].speciesId=1;assert.throws(()=>g.run('validateGame('+JSON.stringify(bad)+')'),/Incompatible specimen in an amphibious wetland/);
});
test('all three supported genomes use continuous dry, shallow and deep trajectories and visible completed fishing',()=>{
 const r=demo().run;
 for(const id of [15,17,34]){
   const x=r(`(()=>{const s=speciesFor(${id}),a=makeAnimal(s,sectorList[4],'Paddock 5',12),rec=ecologyRecord(a,s),b=makeAnimal(s,sectorList[4],a.paddock,12),mate=ecologyRecord(b,s),records=[rec,mate],e=Ecology.create(0);Ecology.sync(e,records,0);
     let walk=0,wade=0,swim=0,fish=0,dept=0,maxDelta=0,prevY=null,checks=0,minGap=999;for(let t=1;t<=600;t++){for(const q of records)q.hunger=Math.min(100,q.hunger+.3);const result=Ecology.step(e,records,t);
       for(const effect of result.effects){const q=records.find(q=>q.id===effect.id);if(effect.kind==='fish'){fish++;q.hunger=Math.max(0,q.hunger+effect.hunger);}}
       const x=e.items.get(rec.id),y=e.items.get(mate.id);minGap=Math.min(minGap,Ecology.sweptDistance({x:x.px,z:x.pz},x,{x:y.px,z:y.pz},y)-Ecology.footprint(rec)-Ecology.footprint(mate));
       if(!Ecology.clearPath(rec,{x:x.px,z:x.pz},x,[{start:{x:y.px,z:y.pz},end:y,radius:Ecology.footprint(mate)}],Ecology.solidsFor(rec)))throw Error('Unsafe wetland motion');
       for(const f of [0,.25,.5,.75,1]){const p=Ecology.pose(e,rec,t+f,()=>0);if(!Ecology.inBounds(rec,p))throw Error('Outside fence');depthCheck(p);if(prevY!==null)maxDelta=Math.max(maxDelta,Math.abs(p.y-prevY));prevY=p.y;checks++;}
       const p=Ecology.pose(e,rec,t+1,()=>0);if(p.action==='walk')walk++;if(p.action==='wade')wade++;if(p.action==='swim')swim++;dept=Math.max(dept,p.waterDepth);
       if(p.interaction==='fish'&&(p.waterDepth>.08||p.action!=='feed'))throw Error('Fishing without a dry strike site');
     }function depthCheck(p){if(p.y<p.bed+.04||p.waterDepth<0||p.swimBlend<0||p.swimBlend>1)throw Error('Invalid shoreline pose');}
     return {walk,wade,swim,fish,dept,maxDelta,checks,minGap};})()`);
   console.log('  '+id+': '+JSON.stringify(x));assert.ok(x.walk>10&&x.wade>5&&x.swim>5&&x.fish>=1&&x.dept>4&&x.minGap>=-1e-6&&x.maxDelta<1.15,JSON.stringify(x));
 }
});
test('actual posed mesh clears the bank and bed through dry-to-swim transitions, at three growth stages',()=>{
 const r=fixture(new Map(),{THREE:T}).run,h=r('WetlandHabitat.shape(Ecology.radius(4),8)');let minimum=Infinity,checks=0;
 for(const id of [15,17,34]){
   const rig=r('CreatureRigs.create(THREE,speciesFor('+id+'))'),size=r('RigCatalog.resolve(speciesFor('+id+')).size');
   for(const [stage,scale] of [['Juvenile',.47],['Adolescent',.73],['Adult',1]])for(const q of [1.12,1.025,.94,.87,.76,.60,.40])for(const a of [0,Math.PI]){
     const pos=r('WetlandHabitat.point('+JSON.stringify(h)+','+q+','+a+')'),raw=r('WetlandHabitat.transition('+JSON.stringify(h)+','+pos.x+','+pos.z+','+size*scale+')');
     const ground=(_,x,z)=>r('WetlandHabitat.bed('+JSON.stringify(h)+','+x+','+z+')');
     rig.animate({...raw,...pos,amphibious:true,aquatic:raw.swimBlend>.5,yaw:a,moving:.8,stride:q*5,restBlend:0,runBlend:0,terrainZone:4,groundHeight:ground},stage,q*3);rig.group.updateMatrixWorld(true);
     rig.group.traverse(m=>{if(!m.isSkinnedMesh)return;m.skeleton.update();const p=new T.Vector3();for(let i=0;i<m.geometry.attributes.position.count;i+=67){m.getVertexPosition(i,p).applyMatrix4(m.matrixWorld);const clear=p.y-ground(4,p.x,p.z);minimum=Math.min(minimum,clear);assert.ok(clear>=-.16,'bank penetration '+id+' '+stage+' '+q+': '+clear);}});
     checks++;
   }rig.dispose();
 }
 console.log('  '+checks+' mesh poses; minimum sampled clearance '+minimum.toFixed(3)+'m');
});
test('real Three geometry exposes basin depth with no intervening island/sea floor, tracking follows shore and tears down',()=>{
 let scene,camera,seq=0,disposed=0;const queue=new Map();class Renderer{constructor(){this.shadowMap={};}setPixelRatio(){}setSize(){}render(s,c){scene=s;camera=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true);}dispose(){disposed++;}}
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true,THREE:{...T,WebGLRenderer:Renderer},requestAnimationFrame:cb=>{queue.set(++seq,cb);return seq;},cancelAnimationFrame:i=>queue.delete(i)}),r=f.run,flush=t=>{for(const [i,cb] of [...queue]){queue.delete(i);cb(t);}};
 r('viewDemoWetland()');flush(100);assert.ok(scene);const g=scene.getObjectByName('South wetland · Paddock 5'),bed=g.getObjectByName('Wetland sloping basin bed'),water=g.getObjectByName('Wetland deep water surface'),fish=g.getObjectByName('Wetland ambient fish shoal'),rig=scene.getObjectByName('Resident 10 · Spinosaurus');assert.ok(g&&bed&&water&&fish&&rig);
 const v=bed.geometry.attributes.position;let min=100,max=-100;for(let i=0;i<v.count;i++){min=Math.min(min,v.getY(i));max=Math.max(max,v.getY(i));}assert.ok(min<=-5.99&&max>=-.01);assert.ok(fish.count>=10);
 const w=r('CanopyReserves.worldPoint(parkDevelopment.canopy.reserves.at(-1),CanopyReserves.shore(parkDevelopment.canopy.reserves.at(-1)))');
 const ray=new T.Raycaster(new T.Vector3(w.x,2,w.z),new T.Vector3(0,-1,0));const hits=ray.intersectObjects([g.getObjectByName('Wetland dry bank'),bed,water,...scene.getObjectByName('Island terrain and ocean').children],false);assert.ok(hits.some(h=>h.object===water));assert.ok(hits.some(h=>h.object===bed));assert.ok(hits.every(h=>h.object===water||h.object===bed),'terrain obstructed water');
 assert.ok(Number.isFinite(camera.position.x));assert.ok(f.ids.canopyViewStatus.textContent.includes('water depth'));
 r('switchTab("business")');assert.ok(disposed>=1);assert.equal(queue.size,0);
});
test('wetland recovery suspends custom lake navigation in the staged field incident; prior schema migrates natural eggs',()=>{
 const f=demo(),r=f.run;r('let a=animals[9];let rec=ecologyRecord(a);');assert.ok(r('Containment.start(containmentState,rec,securityPads()[4],parkSeconds,true)'));assert.equal(r('Containment.effective(containmentState,rec).shore'),null);assert.equal(r('CanopyReserves.occupied(parkDevelopment,parkDevelopment.canopy.reserves.at(-1)).length'),0);const recovery=r(`(()=>{ecologySync();Containment.dispatch(containmentState,'auto');let i=0;for(;i<2400&&containmentState.incident;i++)tickBiosphere();return {recovered:containmentState.recovered,active:!!containmentState.incident,wet:!!Containment.effective(containmentState,ecologyRecord(a)).shore,ticks:i};})()`);assert.equal(recovery.recovered,1,JSON.stringify(recovery));assert.ok(!recovery.active&&recovery.wet);
 const h=demo();h.run('Breeding.begin(animals[2],animals[8]);for(let i=0;i<3;i++)tickBiosphere();saveGame()');const old=plain(h.run('snapshotGame()'));old.version=12;old.animals=old.animals.filter(a=>a.id!==10);old.ecology.state.items=old.ecology.state.items.filter(a=>a.id!==10);old.parkDevelopment.canopy.reserves=old.parkDevelopment.canopy.reserves.filter(r=>r.site!=='south');old.parkDevelopment.canopy.paths=old.parkDevelopment.canopy.paths.filter(p=>p.id<=7);old.paddockCounts[4]=4;
 const raw=JSON.stringify(old),storage=new Map([['isla-terminal-v1010-save',raw]]),g=fixture(storage);assert.equal(g.run('snapshotGame().version'),13);assert.equal(g.run('animals.length'),9);assert.equal(g.run('eggs.length'),1);assert.equal(g.run('eggs[0].natural'),true);assert.equal(storage.get('isla-terminal-v1010-save'),raw);assert.ok(storage.has('isla-terminal-v1011-save'));
});
test('custom shoreline also cuts the public district ground and underlying sea so the real bed remains exposed',()=>{
 let scene,seq=0;const queue=new Map();class Renderer{constructor(){this.shadowMap={};}setPixelRatio(){}setSize(){}render(s){scene=s;s.updateMatrixWorld(true);}dispose(){}}
 const f=fixture(new Map(),{THREE:{...T,WebGLRenderer:Renderer},requestAnimationFrame:cb=>{queue.set(++seq,cb);return seq;},cancelAnimationFrame:i=>queue.delete(i)}),r=f.run;
 r(`for(let round=0;round<8;round++)for(let i=0;i<64;i++)ParkDevelopment.acquire(parkDevelopment,0,i);CanopyReserves.addCustom(parkDevelopment,4,[{x:22,z:22},{x:130,z:22},{x:144,z:56},{x:137,z:136},{x:30,z:142},{x:18,z:98}],0,'Paddock 5','Riverbend');paddocksBySector[sectorList[4]].push('Paddock 5');switchTab('parkMap')`);
 for(const [i,cb] of [...queue]){queue.delete(i);cb(100);}const g=scene.getObjectByName('Riverbend · Paddock 5');assert.ok(g);
 const bed=g.getObjectByName('Wetland sloping basin bed'),water=g.getObjectByName('Wetland deep water surface'),w=r('CanopyReserves.worldPoint(parkDevelopment.canopy.reserves[0],CanopyReserves.shore(parkDevelopment.canopy.reserves[0]))');
 const terrain=scene.getObjectByName('Island terrain and ocean'),world=terrain.parent;const civil=[];world.traverse(o=>{if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.geometry.parameters.width===160)civil.push(o);});assert.ok(civil.length);
 const ray=new T.Raycaster(new T.Vector3(w.x,2,w.z),new T.Vector3(0,-1,0));const hits=ray.intersectObjects([g.getObjectByName('Wetland dry bank'),bed,water,...terrain.children,...civil],false);assert.ok(hits.some(h=>h.object===water)&&hits.some(h=>h.object===bed));assert.ok(hits.every(h=>h.object===water||h.object===bed),'civil ground / ocean obscures custom basin');
 r('switchTab("business")');
});
console.log('7 Amphibious Frontier groups passed.');
