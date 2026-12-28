'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),T=require('../vendor/three.min.js');
const source=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8');
const fixture=new Function('require','__dirname',source.slice(0,source.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
const test=(name,fn)=>{fn();console.log('PASS '+name);};
test('continuous swept polygon boundary rejects concave shortcuts; pathfinder turns the corner without teleporting',()=>{
 const f=fixture(),r=f.run;
 const result=r(`(()=>{
 const nav=EnclosureNavigation.make([{x:-45,z:-45},{x:45,z:-45},{x:45,z:-8},{x:82,z:-8},{x:82,z:40},{x:-45,z:40}]);
 const rec={id:1,zone:0,speciesId:2,paddock:'test',maturity:1,navigation:nav},a={x:20,z:-35},b={x:72,z:15};let p=a,steps=0,maxStep=0,minimum=1e6;
 if(Ecology.clearPath(rec,a,b,[],[]))throw Error('Corner shortcut accepted');
 for(;steps<180&&Math.hypot(p.x-b.x,p.z-b.z)>.09;steps++){const q=Ecology.safeMove(rec,p,b,1.45,[],[]);if(!Ecology.clearPath(rec,p,q,[],[]))throw Error('Unsafe segment');maxStep=Math.max(maxStep,Math.hypot(q.x-p.x,q.z-p.z));p=q;}
 return {steps,error:Math.hypot(p.x-b.x,p.z-b.z),maxStep};})()`);
 assert.ok(result.steps<180);assert.ok(result.error<.1);assert.ok(result.maxStep<=1.450001);
});
test('multiple real-size animals traverse beyond the old disk over thousands of ticks while every swept interval remains separated',()=>{
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true}),r=f.run;
 const result=r(`(()=>{
 const reserve=parkDevelopment.canopy.reserves[1],nav=CanopyReserves.navigation(reserve),records=[{...ecologyRecord(animals[2]),herd:false},{...ecologyRecord(animals[2]),id:17,baseId:2,speciesId:2,herd:false}],engine=Ecology.create(0);let max=0,outer=0,crossed=0;
 Ecology.sync(engine,records,0);
 for(let t=1;t<=4000;t++){
  Ecology.step(engine,records,t,{...Ecology.defaults,enabled:false});
  const states=records.map(q=>engine.items.get(q.id));
  records.forEach((q,i)=>{const p=states[i],prev={x:p.px,z:p.pz},other=states[1-i],n=records[1-i],radius=Ecology.footprint(q);
    if(!Ecology.clearPath(q,prev,p,[{start:{x:other.px,z:other.pz},end:other,radius:Ecology.footprint(n)}],Ecology.obstacles(q.zone,q.paddock)))throw Error('Unsafe interval '+t);
    const d=Math.hypot(p.x,p.z);max=Math.max(max,d);if(d>Ecology.radius(q.zone))outer++;if(p.x>40)crossed++;
    const w=CanopyReserves.worldPoint(reserve,p);if(!CanopyReserves.contains(reserve,w.x,w.z,radius*w.scale))throw Error('Outside real fence');
  });
 }return {max,outer,crossed};})()`);
 assert.ok(result.max>35.1,JSON.stringify(result));assert.ok(result.outer>100,JSON.stringify(result));assert.ok(result.crossed>20,JSON.stringify(result));console.log('  outer-disk specimen intervals:',result.outer,'furthest radius:',result.max.toFixed(2),'extension intervals:',result.crossed);
});
test('narrow notches reject large bodies but admit smaller bodies when their actual clearance fits',()=>{
 const f=fixture(),r=f.run;assert.ok(r(`(()=>{const n=EnclosureNavigation.make([{x:-40,z:-40},{x:40,z:-40},{x:40,z:-4},{x:60,z:-4},{x:60,z:4},{x:40,z:4},{x:40,z:40},{x:-40,z:40}]);return n.clear({x:36,z:0},{x:54,z:0},1.5)&&!n.clear({x:36,z:0},{x:54,z:0},5.6);})()`));
});
test('v8 migration, valid outlying position roundtrip, and forged outside-fence coordinate rejection',()=>{
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true}),r=f.run;
 const old=JSON.parse(JSON.stringify(r('snapshotGame()')));old.version=8;old.parkDevelopment.canopy.reserves=old.parkDevelopment.canopy.reserves.filter(r=>!['west','north','south'].includes(r.site));old.parkDevelopment.canopy.paths=old.parkDevelopment.canopy.paths.filter(p=>p.id<6);old.animals=old.animals.filter(a=>a.id<=3);old.paddockCounts[4]=4;old.paddockCounts[6]=4;old.paddockCounts[5]=4;old.ecology.state.items=old.ecology.state.items.filter(a=>a.id<=3);
 const g=fixture(new Map([['isla-terminal-v106-save',JSON.stringify(old)]])),q=g.run;
 assert.equal(q('snapshotGame().version'),14);assert.equal(q('animals.length'),3);assert.ok(g.storage.has('isla-terminal-v106-save')&&g.storage.has('isla-terminal-v1012-save'));
 q("let a=animals[2],rec=ecologyRecord(a),pose=ecologyEngine.items.get(a.id);Object.assign(pose,{x:45,z:15,px:45,pz:15});ecologySync();saveGame()");
 const h=fixture(g.storage),x=h.run;assert.equal(x('ecologyEngine.items.get(3).x'),45);assert.equal(x('ecologyEngine.items.get(3).z'),15);assert.ok(x('Ecology.inBounds(ecologyRecord(animals[2]),ecologyEngine.items.get(3))'));
 const bad=JSON.parse(JSON.stringify(x('snapshotGame()')));bad.ecology.state.items.find(s=>s.id===3).x=999;assert.throws(()=>x('validateGame('+JSON.stringify(bad)+')'),/Invalid ecology position/);
});
test('real custom recovery remains functional through gate, search, secure and return; navigation restored after recovery',()=>{
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true}),r=f.run;
 const result=r(`(()=>{
 const a=animals[2];Object.assign(ecologyEngine.items.get(a.id),{x:45,z:15,px:45,pz:15});ecologySync();
 if(!Containment.start(containmentState,ecologyRecord(a),securityPads()[0],parkSeconds,true))throw Error('Drill failed');
 ecologySync();if(Containment.effective(containmentState,ecologyRecord(a)).navigation)throw Error('Still using polygon during field recovery');if(CanopyReserves.occupied(parkDevelopment,parkDevelopment.canopy.reserves[1]).length)throw Error('Staged specimen shown in custom scene');
 Containment.dispatch(containmentState,'auto');let i=0;for(;i<2400&&containmentState.incident;i++)tickBiosphere();
 return {ticks:i,recovered:containmentState.recovered,incident:!!containmentState.incident,nav:!!Containment.effective(containmentState,ecologyRecord(a)).navigation,valid:Ecology.inBounds(ecologyRecord(a),ecologyEngine.items.get(a.id))};})()`);
 assert.equal(result.recovered,1,JSON.stringify(result));assert.ok(!result.incident&&result.nav&&result.valid);
});
test('live feed routes custom residents to their true park view, and tracking follows animation and releases on exit',()=>{
 let camera,seq=0,scene;const queue=new Map();class R{constructor(){this.shadowMap={};}setPixelRatio(){}setSize(){}render(s,c){scene=s;camera=c;s.updateMatrixWorld(true);}dispose(){}}
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true,THREE:{...T,WebGLRenderer:R},requestAnimationFrame:fn=>{queue.set(++seq,fn);return seq;},cancelAnimationFrame:i=>queue.delete(i)}),r=f.run;
 r('jumpToFeed(2)');assert.equal(f.ids.opticActualReserve.hidden,false);assert.ok(r('actualReserveCamera()'));assert.ok(f.ids.parkMap.classList.contains('active'));assert.equal(f.ids.reserveFocus.textContent,'Stop tracking');
 const flush=t=>{for(const [i,fn] of [...queue]){queue.delete(i);fn(t);}};flush(100);assert.ok(scene.getObjectByName('Jade Basin · Paddock 6'));const before=camera.position.clone();
 for(let i=1;i<15;i++){r('tickBiosphere()');flush(100+i*1000);}assert.ok(camera.position.distanceTo(before)>.15);
 r("switchTab('business')");assert.equal(queue.size,0);
});
console.log('6 Living Territories groups passed.');
