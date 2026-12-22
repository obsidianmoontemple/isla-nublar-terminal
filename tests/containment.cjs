const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),T=require('../vendor/three.min.js');
const c=vm.createContext({console,THREE:T});
for(const n of ['behavior','containment','pbr-environment','habitat-3d'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+n+'.js','utf8'),c);
const E=vm.runInContext('Ecology',c),C=vm.runInContext('Containment',c),B=vm.runInContext('CreatureBehavior',c),H=vm.runInContext('Habitat3D',c);
const pads=Array.from({length:8},()=>['Alpha','Beta','Gamma','Delta']),opts={...E.presets.sanctuary};
const rec=(id,speciesId,paddock,extra={})=>({id,speciesId,baseId:speciesId,zone:4,paddock,maturity:1,size:1,diet:speciesId===4?'Carnivore':'Herbivore',herd:speciesId!==4,health:100,hunger:speciesId===4?90:30,stress:10,...extra});
const fixture=(rs=[rec(1,4,'Alpha'),rec(2,3,'Beta')])=>({rs,state:C.create(),engine:E.sync(E.create(),rs,0)});
function step(f,t,prefs=opts){return C.tick(f.state,f.engine,f.rs,pads,t,prefs);}
const serialize=s=>JSON.parse(JSON.stringify(s));
let n=0;function test(name,fn){fn();console.log('PASS '+name);n++;}
test('drill crosses a physical gate, waits for dispatch, and recovers only after real interception',()=>{
 const f=fixture(),{rs,state,engine}=f;assert.ok(C.start(state,rs[0],pads[4],0,true));assert.equal(C.gates(state,4,'Alpha').east,true);assert.equal(C.gates(state,4,'Beta').west,true);
 const phases=new Set(),events=new Set();let tick=0,teamMoves=0,teamLast=null,contact=0,crossings=0,prevPad='Alpha';
 for(tick=1;tick<=500;tick++){
    const result=step(f,tick);for(const e of result.securityEvents){events.add(e.kind);if(['crossed','home-gate'].includes(e.kind))crossings++;}
    const i=state.incident,actual=C.actual(state,rs[0]),pose=engine.items.get(1),records=C.records(state,rs);
    assert.equal(rs[0].paddock,'Alpha');
    if(actual!==prevPad){assert.ok(Math.abs(pose.x)>=B.reserve(4).extent-.25);prevPad=actual;}
    for(const r of records){const s=engine.items.get(r.id);assert.ok(E.inBounds(r,s),r.id+' outside allowed movement');assert.ok(Math.hypot(s.x-s.px,s.z-s.pz)<=2.650001,'motion jump at '+tick);}
    if(records[0].paddock===records[1].paddock){const a=engine.items.get(1),b=engine.items.get(2);assert.ok(E.sweptDistance({x:a.px,z:a.pz},a,{x:b.px,z:b.pz},b)>=E.footprint(rs[0])+E.footprint(rs[1])+.1199);}
    assert.ok(!result.effects.some(e=>e.kind==='contact'||e.kind==='counter'));
    const saved=C.restore(C.exportState(state),rs,pads,tick,()=>true,3);E.restore(E.exportState(engine),C.records(saved,rs),tick);
    if(!i)break;phases.add(i.phase);
    if(i.phase==='loose'&&!i.team){contact++;if(contact===30)assert.ok(C.dispatch(state));}
    if(i.team&&!i.team.staged){if(teamLast&&Math.hypot(i.team.x-teamLast.x,i.team.z-teamLast.z)>.05)teamMoves++;teamLast={...i.team};}
    if(i.phase==='secured'){assert.equal(i.team.progress,3);assert.ok(Math.hypot(pose.x-i.team.x,pose.z-i.team.z)<=E.footprint(rs[0])+.99+3.5001);}
 }
 assert.ok(tick<500,'mission stalled: '+serialize(state.incident)?.phase+' '+JSON.stringify(state.incident));assert.equal(crossings,2);assert.equal(state.recovered,1);assert.ok(teamMoves>0);assert.equal(contact,30);assert.equal(state.history[0].outcome,'recovered');assert.equal(C.gates(state,4,'Alpha').east,false);assert.ok(phases.has('loose')&&phases.has('secured')&&phases.has('return-inbound'));
 console.log('  complete at tick '+tick+'; team movement ticks '+teamMoves);
});
test('without dispatch, a drill stays loose indefinitely; default automatic incidents are off',()=>{
 const f=fixture();for(let t=1;t<=100;t++)step(f,t);assert.equal(f.state.incident,null);
 assert.ok(C.start(f.state,f.rs[0],pads[4],100,true));for(let t=101;t<=300;t++)step(f,t);assert.equal(f.state.incident?.phase,'loose');assert.equal(f.state.recovered,0);
});
test('high incident setting creates land escape and affects perimeter integrity, repair is blocked during mission',()=>{
 const f=fixture([rec(1,4,'Alpha',{stress:95}),rec(2,3,'Beta')]);f.state.options.frequency='high';f.state.condition['4|Alpha']=50;
 for(let t=1;t<=30;t++)step(f,t);assert.equal(f.state.incident?.drill,false);assert.ok(C.integrity(f.state,4,'Alpha')<=45);assert.equal(C.repair(f.state,4,'Alpha'),false);assert.ok(C.repair(f.state,4,'Delta'));
});
test('real incident contact damage and safe drills remain distinct',()=>{
 for(const drill of [false,true]){
  const f=fixture();assert.ok(C.start(f.state,f.rs[0],pads[4],0,drill));let t=1;
  for(;t<=150&&f.state.incident.phase!=='loose';t++)step(f,t);assert.equal(f.state.incident.phase,'loose');
  const a=f.engine.items.get(1),b=f.engine.items.get(2);Object.assign(a,{x:-11,z:0,px:-11,pz:0,thirst:10,energy:95,mode:'roam',cooldown:0});Object.assign(b,{x:1,z:0,px:1,pz:0,thirst:10,energy:95,mode:'roam',cooldown:0});
  let impact=0;
  for(;t<220;t++)for(const e of step(f,t,{...E.defaults,injuries:true}).effects)if(e.kind==='contact')impact+=-e.health;
  assert.equal(drill,impact===0);if(!drill)assert.ok(impact>=18);
 }
});
test('save rejects illegal actual locations and malformed options; loss is archived',()=>{
 const f=fixture();C.start(f.state,f.rs[0],pads[4],0,false);const save=C.exportState(f.state);save.incident.pad='Gamma';assert.throws(()=>C.restore(save,f.rs,pads,0,()=>true,3),/Invalid containment/);
 assert.throws(()=>C.settings({frequency:'extreme',mortality:true}),/Invalid containment settings/);
 C.recordDeath(f.state,f.rs[0],0,'counter');assert.equal(f.state.losses,1);assert.equal(f.state.history[0].outcome,'lost');assert.equal(f.state.incident,null);
});
test('open gate has clear physical corridor in scene geometry',()=>{
 const world=H.createScene(T,4,'Alpha','low',{east:true,west:false}),e=B.reserve(4).extent;
 for(const o of world.obstacles)assert.ok(!(o.min.x<e&&o.max.x>E.radius(4)-5&&o.min.z<5&&o.max.z>-5),'gate corridor contains solid geometry');
 H.disposeScene(world.scene);
});
console.log(n+' containment checks passed');
