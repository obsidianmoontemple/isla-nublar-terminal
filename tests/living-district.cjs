'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),T=require('../vendor/three.min.js');
const c=vm.createContext({console});for(const k of ['canopy-plan','park-development','business'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',k+'.js'),'utf8'),c);
const C=vm.runInContext('CanopyPlan',c),W=vm.runInContext('CanopyWorks',c),G=vm.runInContext('CanopyGuests',c),P=vm.runInContext('ParkDevelopment',c),B=vm.runInContext('Business',c);
const test=(name,fn)=>{fn();console.log('PASS '+name);};const pts=(...values)=>values.map(([x,z])=>({x,z}));
const district=()=>{const s=P.create();for(const i of [6,9,10])assert.ok(P.acquire(s,0,i));assert.ok(C.add(s,'visitor',27,26,0,false));assert.ok(C.add(s,'cafe',49,26,0,false));return s;};
const route=pts([27,32.5],[38,37],[49,32.5]);
test('owned land, curve length, collision clearance, duplicate and removal',()=>{
 const s=district();assert.ok(!W.checkPath(s,pts([4,4],[15,15],[30,30])).ok);assert.ok(!W.checkPath(s,pts([27,26],[38,26],[49,26])).ok);assert.ok(!W.checkPath(s,pts([24,35],[24,35],[24,35])).ok);
 const v=W.checkPath(s,route);assert.ok(v.ok);assert.ok(v.length>22&&v.cost>=264);const p=W.addPath(s,route);assert.ok(p);assert.ok(!W.addPath(s,route));assert.ok(!C.check(s,'fountain',38,35,0).ok);assert.ok(W.removePath(s,p.id));assert.ok(C.check(s,'fountain',38,35,0).ok);
});
test('landscape patches are paid, bounded, contiguous and reject occupied footprints',()=>{
 const s=district(),a=W.cell(25,45),b=W.cell(29,45);assert.ok(W.paint(s,a,'water'));assert.ok(W.paint(s,b,'water'));assert.equal(W.elevation(s,28,45),-1.45);assert.ok(!C.check(s,'bench',25,45,0).ok);assert.ok(!W.paint(s,W.cell(27,26),'hill'));assert.ok(!W.paint(s,W.cell(2,2),'water'));assert.ok(!W.checkPath(s,pts([23,45],[28,45],[34,45])).ok);assert.ok(W.paint(s,a,'grass'));assert.equal(W.elevation(s,25,45),0);assert.ok(W.paint(s,b,'hill'));assert.equal(W.elevation(s,29,45),1.45);
});
test('a connected entrance unlocks routes and business benefits; disconnected or closed venues do not',()=>{
 const s=district();assert.equal(G.analyse(s).capacity,0);const before=P.stats(s);const p=W.addPath(s,route);assert.ok(p);const a=G.analyse(s);assert.equal(a.capacity,20);assert.equal(a.connected,2);assert.equal(a.concessions,35);assert.ok(a.routes.some(r=>r.key==='cafe'));const after=P.stats(s);assert.equal(after.capacity,before.capacity+20);assert.equal(after.upkeep,before.upkeep+1);
 const world={animals:[{speciesId:1,health:100,stress:0}],paddocks:8,boosts:0,breach:false};const base=B.create(),live=B.create();B.closeDay(base,1,{...world,development:before});B.closeDay(live,1,{...world,development:after});assert.ok(live.lastReport.concessions>base.lastReport.concessions);assert.ok(G.attendance(a,live)>0);live.open=false;assert.equal(G.attendance(a,live),0);B.closeDay(live,2,{...world,development:after});assert.equal(live.lastReport.concessions,0);
 W.removePath(s,p.id);assert.equal(G.analyse(s).capacity,0);
});
test('walking routes use safe owned cells, orthogonal connected steps, and change position over time',()=>{
 const s=C.sample(),a=G.analyse(s);assert.ok(a.connected>=10);assert.ok(a.routes.some(r=>r.key==='cafe'));assert.ok(a.routes.some(r=>r.key==='hotel'));assert.ok(a.walkCells>300);for(const r of a.routes){for(let i=0;i<r.route.length;i++){const p=r.route[i];assert.equal(a.walk[p.i],1);assert.equal(a.reach[p.i],1);assert.equal(a.safe[p.i],1);assert.ok(Number.isFinite(p.y));if(i){const q=r.route[i-1];assert.equal(Math.abs(p.x-q.x)+Math.abs(p.z-q.z),1);}}}
 const p=G.poses(a,32,10),q=G.poses(a,32,11);assert.equal(p.length,32);assert.ok(p.some((v,i)=>Math.hypot(q[i].x-v.x,q[i].z-v.z)>.2));for(let t=0;t<90;t+=.8)for(const v of G.poses(a,32,t)){const i=G.cell(v.x,v.z);assert.ok(a.reach[i]);assert.ok(Number.isFinite(v.heading));assert.ok(!['water','hill'].includes(W.terrain(s,v.x,v.z)));}
});
test('civil works save roundtrip, version-four migration, malformed archive rejected',()=>{
 const s=district();W.addPath(s,route);W.paint(s,W.cell(25,45),'water');const raw=JSON.parse(JSON.stringify(s)),restored=P.restore(raw);assert.equal(JSON.stringify(restored.canopy),JSON.stringify(s.canopy));const bad=JSON.parse(JSON.stringify(raw));bad.canopy.paths[0].points[0].x=NaN;assert.throws(()=>P.restore(bad),/Invalid Canopy civil works/);const old=JSON.parse(JSON.stringify(raw));delete old.canopy.paths;delete old.canopy.terrain;delete old.canopy.nextPath;assert.equal(P.restore(old).canopy.paths.length,0);
});
const source=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8'),fixture=new Function('require','__dirname',source.slice(0,source.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
test('demo includes a functioning connected district; standard start remains unchanged',()=>{
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true});assert.equal(f.run('businessState.guests'),18);assert.equal(f.run('CanopyGuests.analyse(parkDevelopment).capacity'),87);assert.equal(f.run('ParkDevelopment.owned(parkDevelopment,0)'),52);assert.ok(f.run('parkDevelopment.canopy.paths.length')>0);f.run("switchTab('parkMap')");assert.equal(f.ids.canopyGuests.textContent,'18');f.run("switchTab('business');saveGame()");assert.equal(f.frames.size,0);const g=fixture(f.storage,{DEMO_RESEARCH_SCENARIO:true});assert.equal(g.run('parkDevelopment.canopy.paths.length'),10);assert.equal(g.run('businessState.guests'),18);const normal=fixture();assert.equal(normal.run('ParkDevelopment.owned(parkDevelopment,0)'),1);assert.equal(normal.run('parkDevelopment.canopy.paths.length'),0);
});
test('tool UI charges cash once, prevents invalid edits and sample purchases, persists landscape',()=>{
 const f=fixture(),r=f.run;r("switchTab('parkMap');CanopyStudio.startTool('path');CanopyStudio.selectPoint(25,25);CanopyStudio.selectPoint(30,28);CanopyStudio.selectPoint(35,25)");const before=r('businessState.cash');assert.ok(r('CanopyStudio.commitCivil()'));assert.ok(r('businessState.cash')<before);const paid=r('businessState.cash');assert.equal(r('CanopyStudio.commitCivil()'),false);assert.equal(r('businessState.cash'),paid);
 r("CanopyStudio.startTool('land');CanopyStudio.selectPoint(30,35)");f.ids.canopyTerrainType.value='water';assert.ok(r('CanopyStudio.commitCivil()'));assert.equal(r('businessState.cash'),paid-150);assert.equal(r('CanopyWorks.terrain(parkDevelopment,30,35)'),'water');r("CanopyStudio.preview()");assert.equal(r('CanopyStudio.commitCivil()'),false);r("CanopyStudio.preview();saveGame()");const re=fixture(f.storage);assert.equal(re.run('CanopyWorks.terrain(parkDevelopment,30,35)'),'water');
});
test('guest animation, ground-level camera, pause and navigation use actual instanced Three.js geometry',()=>{
 let n=0,draws=0,released=0,scene,cam;const queue=new Map();class Renderer{constructor(){this.shadowMap={};}setPixelRatio(){}setSize(){}render(s,c){draws++;scene=s;cam=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true);}dispose(){released++;}}
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true,THREE:{...T,WebGLRenderer:Renderer},requestAnimationFrame:fn=>{queue.set(++n,fn);return n;},cancelAnimationFrame:id=>queue.delete(id)});
 const flush=t=>{for(const [i,fn] of [...queue]){queue.delete(i);fn(t);}};
 f.run("switchTab('parkMap')");flush(100);assert.equal(draws,1);assert.equal(queue.size,1);f.run('CanopyStudio.toggleTour()');flush(170);assert.equal(cam.fov,65);assert.ok(cam.position.y<3);const at=cam.position.clone();flush(250);assert.ok(cam.position.distanceTo(at)>0);let animated=0;scene.traverse(o=>{if(o.isInstancedMesh&&o.count===18)animated++;});assert.ok(animated>=3);
 f.run('CanopyStudio.toggleGuests()');flush(350);assert.equal(queue.size,1);f.run("switchTab('business')");assert.equal(queue.size,0);assert.equal(released,1);
});
console.log('8 Living District groups passed.');
