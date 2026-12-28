'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/business.js'),'utf8'),context);
const B=vm.runInContext('Business',context),V=vm.runInContext('VisitorOperations',context),copy=x=>JSON.parse(JSON.stringify(x));
const secure=()=>({humanInjuries:0,humanLosses:0,nextId:1,incident:null});
const facilities=[{id:1,key:'cafe',distance:25},{id:2,key:'hotel',distance:50},{id:3,key:'museum',distance:65},{id:4,key:'bench',distance:12},{id:-1,key:'reserve-east',distance:80}];
const world={animals:[{speciesId:1,health:100,stress:0}],paddocks:8,boosts:0,breach:false,development:{appeal:120,capacity:120,upkeep:100,guestCapacity:130,guestService:4,visitorVenues:facilities,facilityInventory:facilities.filter(v=>v.id>0)}};
let count=0;function test(name,fn){fn();console.log('PASS '+name);count++;}
test('actual individual outcomes reconcile to all transaction and queue totals, including strict archive validation',()=>{
  const s=B.create();B.closeDay(s,1,world);const r=s.visitorReport;assert.equal(r.journeys.length,r.districtGuests);assert.equal(r.journeys.reduce((n,g)=>n+g.events.filter(e=>e&&e[0]===4).length,0),V.kinds.reduce((n,k)=>n+r.services[k].served,0));assert.deepEqual(copy(B.restore(copy(s),30,secure()).visitorReport),copy(r));
  for(const mut of [a=>a.journeys.pop(),a=>a.journeys[0].profile=99,a=>{const g=a.journeys.find(g=>g.events.some(e=>e&&e[0]===4));g.events.find(e=>e&&e[0]===4)[3]=171;},a=>{const g=a.journeys.find(g=>g.events.some(e=>e&&e[0]===3));g.events.find(e=>e&&e[0]===3)[2]=-10;}]){const bad=copy(s);mut(bad.visitorReport);assert.throws(()=>B.restore(bad,30,secure()),/Invalid visitor operations/);}
});
test('three shifts redistribute the same payroll and daily checkout cap; actual windows obey allocations',()=>{
 let different=false;const reports=[];
 for(const shift of ['balanced','peak','morning']){const s=B.create();s.guestShift=shift;B.closeDay(s,1,world);const r=s.visitorReport;assert.equal(r.shift,shift);let windows=Array(6).fill(0);for(const g of r.journeys)for(let j=0;j<3;j++){const e=g.events[j];if(e?.[0]===4)windows[e[1]+(e[3]>=90?1:0)]++;}
 assert.ok(windows.every((n,i)=>n<=s.staff.guest*V.shifts[shift][i]));assert.equal(V.shifts[shift].reduce((n,k)=>n+k,0),12);assert.equal(s.lastReport.payroll,1500);reports.push(windows);}
 different=JSON.stringify(reports[0])!==JSON.stringify(reports[1]);assert.ok(different);
});
test('deterioration, shutdown, engineering coverage, contractor repair and relaxed wear controls',()=>{
 const a=B.create(),b=B.create();a.staff.maintenance=0;b.staff.maintenance=30;
 for(let day=1;day<=25;day++){a.reputation=100;b.reputation=100;B.closeDay(a,day,world);B.closeDay(b,day,world);}
 const cafe=a.facilities.find(v=>v.key==='cafe');assert.ok(cafe.condition<50);assert.equal(b.facilities.find(v=>v.key==='cafe').condition,100);
 cafe.condition=20;B.closeDay(a,26,world);assert.equal(a.visitorReport.venues.find(v=>v.key==='cafe').capacity,0);assert.equal(a.visitorReport.services.meal.served,0);
 const before=a.cash;const cost=(100-cafe.condition)*12;assert.equal(B.repairVenue(a,1,26,{id:999,key:'cafe'}),false);
 const current=a.facilities.find(v=>v.key==='cafe'),actualCost=(100-current.condition)*12;a.cash=Math.max(a.cash,actualCost);
 const cash=a.cash;assert.ok(B.repairVenue(a,1,26,{id:1,key:'cafe'}));assert.equal(a.cash,cash-actualCost);assert.equal(current.condition,100);assert.equal(B.repairVenue(a,1,26,{id:1,key:'cafe'}),false);
 current.condition=15;a.settings.facilityWear=false;B.closeDay(a,27,world);assert.equal(a.visitorReport.venues.find(v=>v.key==='cafe').capacity,48);assert.equal(a.facilities.find(v=>v.key==='cafe').condition,15);
 B.closeDay(a,28,{...world,development:{...world.development,visitorVenues:[],facilityInventory:[]}});assert.equal(a.facilities.length,0);
 const bad=copy(b);bad.facilities[0].condition=-1;assert.throws(()=>B.restore(bad,25*30,secure()),/Invalid business archive/);
});
test('genuine filled-park breaches refund admission and generate a single guest claim; drills and disabled liability do not',()=>{
 const s=B.create();B.closeDay(s,1,world);const cash=s.cash,guests=s.guests,ticket=s.ticket;const sec=secure();sec.incident={id:1,drill:true};sec.nextId=2;assert.equal(B.observe(s,sec,1),false);assert.equal(s.cash,cash);
 sec.incident={id:2,drill:false};sec.nextId=3;assert.ok(B.observe(s,sec,1));assert.equal(s.cash,cash-900-Math.round(guests*ticket*.25));assert.ok(s.cases.some(c=>c.kind==='Guest evacuation claim'));assert.equal(s.guests,0);assert.equal(B.observe(s,sec,1),false);assert.equal(B.restore(copy(s),30,sec).cash,s.cash);
 const no=B.create();no.settings.liability=false;B.closeDay(no,1,world);const prior=no.cash;B.observe(no,sec,1);assert.equal(no.cash,prior);assert.equal(no.cases.length,0);
});
const src=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8'),fixture=new Function('require','__dirname',src.slice(0,src.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
const demo=()=>fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true});
test('every actual demo itinerary returns to the entrance on safe continuous connected path cells, with no repeat revenue',()=>{
 const f=demo(),q=f.run;q('for(let i=0;i<30;i++)tickBiosphere()');
 const checks=q(`(()=>{const a=CanopyGuests.analyse(parkDevelopment),r=businessState.visitorReport;let plans=0,poses=0,edges=0;for(let i=0;i<r.journeys.length;i++){const p=GuestJourney.build(a,r,i);if(!p)continue;plans++;for(const s of p.segments){if(s.path)for(let j=1;j<s.path.length;j++){const x=s.path[j-1],y=s.path[j];if(Math.abs(x.x-y.x)+Math.abs(x.z-y.z)!==1||!a.reach[y.i]||!a.safe[y.i])throw Error('illegal route');edges++;}}let last;for(let t=0;t<=p.duration;t+=.2){const x=GuestJourney.pose(p,t),cell=CanopyGuests.cell(x.x,x.z);if(!a.reach[cell]||!a.safe[cell])throw Error('illegal pose');if(last&&Math.hypot(x.x-last.x,x.z-last.z)>.271)throw Error('teleport');last=x;poses++;}const first=GuestJourney.pose(p,0),end=GuestJourney.pose(p,p.duration);if(Math.hypot(first.x-end.x,first.z-end.z)>.01)throw Error('did not return');}return JSON.stringify({plans,poses,edges});})()`);
 const result=JSON.parse(checks);assert.ok(result.plans>75&&result.poses>20000&&result.edges>1000);console.log('  '+JSON.stringify(result));
 const cash=q('businessState.cash');q('businessSection("relations");selectGuestJourney("1")');assert.ok(q('replayGuestJourney()'));assert.ok(q('CanopyStudio.journeyActive()'));q('CanopyStudio.stopJourney()');assert.equal(q('CanopyStudio.journeyActive()'),false);assert.equal(q('businessState.cash'),cash);
});
test('3D historical tour tracks a real moving guest, then releases the camera and renderer',()=>{
 const T=require('../vendor/three.min.js');let n=0,cam,scene,released=0;const queue=new Map();class Renderer{constructor(){this.shadowMap={};}setPixelRatio(){}setSize(){}render(s,c){scene=s;cam=c;s.updateMatrixWorld(true);}dispose(){released++;}}
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true,THREE:{...T,WebGLRenderer:Renderer},requestAnimationFrame:fn=>{queue.set(++n,fn);return n;},cancelAnimationFrame:i=>queue.delete(i)});
 const q=f.run,flush=t=>{for(const [id,fn] of [...queue]){queue.delete(id);fn(t);}};
 q('for(let i=0;i<30;i++)tickBiosphere();businessSection("relations");selectGuestJourney("1")');assert.ok(q('replayGuestJourney()'));flush(100);assert.equal(cam.fov,65);const p=cam.position.clone();flush(160);flush(240);assert.ok(cam.position.distanceTo(p)>0);assert.match(f.ids.canopyJourneyStatus.textContent,/Day 1 · Guest 1/);
 q('switchTab("business")');assert.equal(q('CanopyStudio.journeyActive()'),false);assert.equal(queue.size,0);assert.ok(released>=1);
});
test('facility and shift HUD actions persist; v14 historical report stays valid without inventing individual journeys',()=>{
 const f=demo(),q=f.run;q('for(let i=0;i<30;i++)tickBiosphere();businessSection("staff");setGuestShift("peak");businessState.facilities[0].condition=45;refreshFacilityOperations()');
 f.ids.facilitySelect.value=String(q('businessState.facilities[0].id'));q('refreshFacilityOperations()');assert.equal(f.ids.facilityRepair.disabled,false);const cash=q('businessState.cash');q('businessAction("repairVenue")');assert.equal(q('businessState.cash'),cash-55*12);assert.equal(q('businessState.facilities[0].condition'),100);
 q('saveGame()');const g=fixture(f.storage,{DEMO_RESEARCH_SCENARIO:true});assert.equal(g.run('businessState.guestShift'),'peak');assert.equal(g.run('businessState.visitorReport.journeys.length'),q('businessState.visitorReport.journeys.length'));
 const old=JSON.parse(q('JSON.stringify(snapshotGame())'));old.version=14;delete old.business.guestShift;delete old.business.facilities;delete old.business.settings.facilityWear;delete old.business.visitorReport.journeys;delete old.business.visitorReport.shift;old.business.visitorReport.venues.forEach(v=>{delete v.condition;});
 const raw=JSON.stringify(old),store=new Map([['isla-terminal-v1012-save',raw]]),h=fixture(store,{DEMO_RESEARCH_SCENARIO:true});assert.equal(h.run('snapshotGame().version'),17);assert.equal(h.run('businessState.cash'),old.business.cash);assert.equal(h.run('businessState.visitorReport.journeys'),null);assert.equal(store.get('isla-terminal-v1012-save'),raw);assert.ok(store.has('isla-terminal-v117-save'));h.run('for(let i=0;i<30;i++)tickBiosphere()');assert.ok(h.run('businessState.visitorReport.journeys.length')>0);
});
console.log(count+' Corporation groups passed.');
