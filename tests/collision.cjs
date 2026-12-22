const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),T=require('../vendor/three.min.js');
const context=vm.createContext({console,THREE:T});
for(const n of ['behavior','pbr-environment','habitat-3d','rig-catalog'])vm.runInContext(fs.readFileSync(path.join(root,'js',n+'.js'),'utf8'),context);
const E=vm.runInContext('Ecology',context),H=vm.runInContext('Habitat3D',context),C=vm.runInContext('RigCatalog.profiles',context);
let tests=0,ticks=0,pairs=0;function test(name,fn){fn();tests++;console.log('PASS '+name);}
const a=(id,speciesId=3,maturity=1,zone=4,paddock='Collision test',extra={})=>({id,speciesId,baseId:speciesId,maturity,zone,paddock,size:(C[speciesId]?.size||1)*maturity,diet:speciesId===4?'Carnivore':'Herbivore',herd:speciesId!==4,health:100,hunger:speciesId===4?85:30,stress:0,...extra});
function seed(records,positions){const e=E.sync(E.create(),records,0);for(const [i,r] of records.entries()){const s=e.items.get(r.id);if(positions){const [x,z]=positions[i];Object.assign(s,{x,z,px:x,pz:z});}s.energy=90;s.thirst=15;}E.sync(e,records,0);return e;}
function validate(e,rs){
 for(const r of rs){const s=e.items.get(r.id);assert.ok(s);const p={x:s.px,z:s.pz},n={x:s.x,z:s.z};assert.ok(Math.hypot(n.x,n.z)+E.footprint(r)<=E.radius(r.zone)+1e-6,'within boundary');
  for(const o of E.obstacles(r.zone,r.paddock))assert.ok(E.sweptDistance(p,n,o,o)>=E.footprint(r)+o.radius+.11999,'fixed obstacle '+r.id);
  assert.ok(Math.hypot(n.x-p.x,n.z-p.z)<=2.650001,'no teleport after normal spawn');
  for(const q of rs){if(q.id<=r.id||q.zone!==r.zone||q.paddock!==r.paddock)continue;const v=e.items.get(q.id),sum=E.footprint(r)+E.footprint(q)+.11999;assert.ok(E.sweptDistance(p,n,{x:v.px,z:v.pz},v)>=sum,'swept body collision '+r.id+'/'+q.id);
   for(const frac of [0,.17,.33,.5,.75,.99,1]){const u=E.pose(e,r,e.time+frac,H.groundHeight),w=E.pose(e,q,e.time+frac,H.groundHeight);assert.ok(Math.hypot(u.x-w.x,u.z-w.z)>=sum,'interpolated frame collision');}
   pairs++;
  }
 }ticks++;
}
test('all 68 adult envelopes exist; growth and hybrids use correct measured body sizes',()=>{
 assert.equal(Object.keys(E.adultRadii).length,68);
 assert.ok(E.footprint(a(1,4))>E.footprint(a(1,10))*3);
 assert.equal(E.footprint(a(1,4,.47)),E.footprint(a(1,4))*.47);
 assert.equal(E.footprint({...a(1,4),speciesId:51}),E.footprint(a(1,4)));
});
test('continuous collision check rejects head-on swapping and perpendicular path crossing',()=>{
 assert.equal(E.sweptDistance({x:-10,z:0},{x:10,z:0},{x:10,z:0},{x:-10,z:0}),0);
 assert.equal(E.sweptDistance({x:-5,z:0},{x:5,z:0},{x:0,z:-5},{x:0,z:5}),0);
 const r=a(1,10),o={start:{x:5,z:0},end:{x:-5,z:0},radius:E.footprint(r)};
 assert.equal(E.clearPath(r,{x:-5,z:0},{x:5,z:0},[o],[]),false);
});
test('stationary adult is solid; moving juvenile takes a legal detour and reaches goal',()=>{
 const r=a(1,2,.47),other=a(2,4),block={start:{x:0,z:0},end:{x:0,z:0},radius:E.footprint(other)};
 let p={x:-14,z:0};const goal={x:14,z:0};let sidestep=false;
 for(let t=0;t<80&&Math.hypot(p.x-goal.x,p.z-goal.z)>.15;t++){const next=E.safeMove(r,p,goal,1.45,[block],[]);assert.ok(E.clearPath(r,p,next,[block],[]));sidestep||=Math.abs(next.z)>1;p=next;}
 assert.ok(sidestep);assert.ok(Math.hypot(p.x-goal.x,p.z-goal.z)<.5,'detour did not reach goal '+JSON.stringify(p));
});
test('fixed tree/rock detour uses the same swept geometry and reaches destination',()=>{
 const r=a(1,3,.73),obs=E.obstacles(4,r.paddock)[0],pad=E.footprint(r)+obs.radius+4;
 let p={x:obs.x-pad,z:obs.z},goal={x:obs.x+pad,z:obs.z};assert.ok(E.clearPath(r,p,p,[],[obs]));let detour=false;
 for(let t=0;t<90&&Math.hypot(p.x-goal.x,p.z-goal.z)>.2;t++){const next=E.safeMove(r,p,goal,1.45,[],[obs]);assert.ok(E.clearPath(r,p,next,[],[obs]));detour||=Math.abs(next.z-obs.z)>1;p=next;}
 assert.ok(detour);assert.ok(Math.hypot(p.x-goal.x,p.z-goal.z)<.5);
});
test('full-sized mixed stress scenario stays separated during 300 ticks, including pursuit and rest',()=>{
 const r=[a(1,4),a(2,3),a(3,3),a(4,7),a(5,1),a(6,10,.47)],e=seed(r);
 const modes=new Set();for(let t=1;t<=300;t++){E.step(e,r,t,E.defaults);validate(e,r);for(const s of e.items.values())modes.add(s.mode);}
 assert.ok(modes.has('pursuit')||modes.has('stalk'));assert.ok(modes.has('drink'));assert.ok(modes.has('rest'));
});
test('capacity herds are collision-safe in every land reserve at all difficulty settings',()=>{
 for(const [zone,count] of [[0,6],[1,4],[2,8],[3,4],[4,6],[7,5]]){
  const r=Array.from({length:count},(_,i)=>a(i+1,zone===7?1001:21,1,zone)),e=seed(r);
  for(let t=1;t<=120;t++){E.step(e,r,t,t<60?E.presets.sanctuary:{...E.defaults,enabled:false});validate(e,r);}
 }
});
test('overlapping older saves and growth are safely re-seated without changing resident/needs identities',()=>{
 const r=[a(1,4,.47),a(2,3,.47),a(3,1,.47)],e=seed(r,[[0,0],[0,0],[0,0]]);
 let old=E.exportState(e);old.items.forEach(s=>{s.x=s.z=s.px=s.pz=0;});
 const repaired=E.restore(JSON.parse(JSON.stringify(old)),r,0);validate(repaired,r);
 for(const p of r)p.maturity=1;E.sync(repaired,r,0);validate(repaired,r);assert.equal(repaired.items.size,3);assert.equal(repaired.items.get(1).thirst,15);
 const x=E.exportState(repaired);assert.equal(JSON.stringify(E.exportState(E.restore(JSON.parse(JSON.stringify(x)),r,0))),JSON.stringify(x));
});
test('two different paddocks may have identical local coordinates, but do not collide',()=>{
 const r=[a(1,4,1,4,'A'),a(2,3,1,4,'B')],e=seed(r,[[0,0],[0,0]]);assert.equal(e.items.get(1).x,e.items.get(2).x);for(let t=1;t<=15;t++){const out=E.step(e,r,t,E.defaults);assert.ok(!out.events.some(x=>x.kind==='contact'||x.kind==='pursuit'));validate(e,r);}
});
test('quality-independent meadow obstacle coordinates are included in scene collision proxies',()=>{
 const pad='Review';for(const quality of ['low','high']){const w=H.createScene(T,4,pad,quality);for(const o of E.obstacles(4,pad)){assert.ok(w.obstacles.some(b=>b.min.x<=o.x&&b.max.x>=o.x&&b.min.z<=o.z&&b.max.z>=o.z),o.id);}
 H.disposeScene(w.scene);}
});
console.log(tests+' collision groups passed; '+ticks+' simulation ticks and '+pairs+' analytic and interpolated pair-path checks.');
