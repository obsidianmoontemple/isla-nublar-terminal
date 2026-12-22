const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),T=require('../vendor/three.min.js');
const c=vm.createContext({console,THREE:T});
for(const name of ['behavior','pbr-environment','habitat-3d'])vm.runInContext(fs.readFileSync(path.join(root,'js',name+'.js'),'utf8'),c);
const E=vm.runInContext('Ecology',c),H=vm.runInContext('Habitat3D',c),B=vm.runInContext('CreatureBehavior',c);
let tests=0;const test=(name,fn)=>{fn();console.log('PASS '+name);tests++};
const animal=(id,diet='Herbivore',paddock='A',over={})=>({id,zone:4,paddock,speciesId:diet==='Carnivore'?4:3,diet,type:diet==='Carnivore'?'trex':'ceratopsian',size:1,herd:diet!=='Carnivore',health:100,hunger:diet==='Carnivore'?85:20,stress:10,...over});
const seed=(records,positions)=>{const e=E.sync(E.create(),records,0);records.forEach((r,i)=>{const s=e.items.get(r.id),[x,z]=positions[i];Object.assign(s,{x,z,px:x,pz:z,thirst:15,energy:90});});return e;};
const apply=(records,effects)=>{for(const effect of effects){const r=records.find(a=>a.id===effect.id);for(const k of ['health','hunger','stress'])if(effect[k])r[k]=Math.max(k==='health'?5:0,Math.min(100,r[k]+effect[k]));}};
test('predator and prey share the same positions, move, pursue and escape; default nonfatal and injury opt-in',()=>{
 for(const injuries of [false,true]){
  const records=[animal(1,'Carnivore'),animal(2)],e=seed(records,[[-14,0],[-2,0]]),seen=new Set();let contact=0;
  for(let t=1;t<65;t++){const result=E.step(e,records,t,{...E.defaults,injuries});apply(records,result.effects);for(const v of result.events)if(v.kind==='contact')contact++;
   for(const s of e.items.values()){seen.add(s.mode);assert.ok(Math.hypot(s.x-s.px,s.z-s.pz)<=2.66);assert.ok(Math.hypot(s.x,s.z)<E.radius(4));}
  }
  assert.ok(seen.has('pursuit')&&seen.has('flee'));assert.ok(contact>0);assert.equal(records[1].health,injuries?Math.max(5,100-contact*8):100);
 }
});
test('separate paddocks cannot interact and sanctuary prevents pursuits',()=>{
 for(const [p,options] of [['B',E.defaults],['A',E.presets.sanctuary]]){
  const r=[animal(1,'Carnivore'),animal(2,'Herbivore',p)],e=seed(r,[[0,0],[5,0]]);
  for(let t=1;t<=15;t++){const result=E.step(e,r,t,options);assert.ok(!result.events.some(v=>['pursuit','stalk','contact'].includes(v.kind)));assert.ok(![...e.items.values()].some(s=>s.mode==='flee'));}
 }
});
test('herd follows actual leader; deterministic replay and order-invariant movement',()=>{
 const r=[animal(1),animal(2),animal(3)],a=seed(r,[[-20,0],[20,0],[0,20]]),b=seed(r,[[-20,0],[20,0],[0,20]]);
 for(let t=1;t<=36;t++){E.step(a,r,t,E.defaults);E.step(b,[...r].reverse(),t,E.defaults);}
 assert.equal(JSON.stringify(E.exportState(a)),JSON.stringify(E.exportState(b)));
 assert.equal(a.items.get(2).mode,'herd');assert.ok(Math.hypot(a.items.get(1).x-a.items.get(2).x,a.items.get(1).z-a.items.get(2).z)<32);
});
test('water, forage, supplied ration and lowered rest complete on distinct ticks with no duplicate effects',()=>{
 const modes=[['drink','water','drink'],['graze','food','forage'],['feed','ration','ration'],['rest','shelter',null]];
 for(const [mode,site,effect] of modes){
  const r=[animal(1,'Herbivore','A',{hunger:mode==='graze'?80:20})],p=E.sites(4)[site],e=seed(r,[[p.x,p.z]]),s=e.items.get(1);
  if(mode==='drink')s.thirst=75;if(mode==='rest')s.energy=20;if(mode==='feed')E.requestRation(e,1);
  let seen=false,awarded=0,resting=false;
  for(let t=1;t<55;t++){const out=E.step(e,r,t,E.defaults);apply(r,out.effects);if(s.mode===mode){seen=true;resting||=s.rest>=.9;}awarded+=effect?out.effects.filter(v=>v.kind===effect).length:0;assert.equal(E.step(e,r,t,E.defaults).effects.length,0);}
  assert.ok(seen&&resting,mode);if(effect)assert.ok(awarded>=1,mode);if(mode==='rest')assert.ok(s.energy>60);if(mode==='drink')assert.ok(s.thirst<40);if(mode==='graze')assert.ok(r[0].hunger<80);if(mode==='feed')assert.equal(r[0].hunger,20);
 }
});
test('state save restores motion and settings; corrupt coordinates rejected, transfer removes former state',()=>{
 const r=[animal(1),animal(2)],e=seed(r,[[-5,0],[12,3]]);E.step(e,r,1,E.defaults);const state=E.exportState(e);
 assert.equal(JSON.stringify(E.exportState(E.restore(JSON.parse(JSON.stringify(state)),r,1))),JSON.stringify(state));
 state.items[0].x=10000;assert.throws(()=>E.restore(state,r,1));assert.throws(()=>E.settings({enabled:true}));
 r[0].paddock='B';E.sync(e,r,2);assert.ok(e.items.get(1).key.endsWith('|B'));
 const p=E.pose(e,r[0],2,H.groundHeight);assert.ok(Number.isFinite(p.y));assert.equal(E.pose(e,{...r[0],zone:6},2,H.groundHeight),null);
});
test('action director instantly prioritizes real pursuit and pair framing shows both animals',()=>{
 const a={id:1,width:9,height:5,depth:3,rigged:true,anchor:0,pose:{x:-6,y:0,z:0,yaw:0,interaction:'pursuit',relatedId:2,action:'run',runBlend:1}};
 const b={id:2,width:7,height:3,depth:3,rigged:true,anchor:0,pose:{x:6,y:0,z:1,yaw:0,interaction:'flee',relatedId:1,action:'run',runBlend:1}};
 const rest={id:3,pose:{action:'rest',interaction:'rest'}};
 assert.equal(B.actionTarget([rest,a,b],3,1,0).id,1);
 const world=H.createScene(T,4,'test','low'),cam=H.encounterCamera(T,world,a,b,1,16/9);
 assert.ok(cam?.encounter);for(const subject of [a,b]){const f=H.screenFrame(T,subject,cam.position,cam.aim,16/9);assert.ok(f.left>-.95&&f.right<.95&&f.bottom>-.91&&f.top<.91);assert.equal(H.visibility(T,world,subject,cam.position,cam.aim),5);}
 H.disposeScene(world.scene);
});
console.log(tests+' ecology groups passed.');
