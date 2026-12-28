'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/business.js'),'utf8'),context);
const B=vm.runInContext('Business',context),V=vm.runInContext('VisitorOperations',context),copy=x=>JSON.parse(JSON.stringify(x));
const security={humanInjuries:0,humanLosses:0,nextId:1,incident:null};
const venues=[{id:1,key:'cafe',distance:25},{id:2,key:'hotel',distance:40},{id:3,key:'museum',distance:65},{id:4,key:'bench',distance:15},{id:5,key:'pergola',distance:42},{id:-1,key:'reserve-east',distance:120},{id:-2,key:'reserve-west',distance:50}];
const world={animals:[{speciesId:1,health:100,stress:0},{speciesId:2,health:90,stress:8}],paddocks:8,boosts:0,breach:false,development:{appeal:120,capacity:120,upkeep:140,guestCapacity:180,guestService:6,visitorVenues:venues}};
const paid=r=>['meal','lodging','exhibit'].reduce((n,k)=>n+r.services[k].served,0);
let count=0;function test(name,fn){fn();console.log('PASS '+name);count++;}
function settle(s,day=1,w=world){assert.ok(B.closeDay(s,day,w));return s.visitorReport;}
function invariant(r){
 assert.equal(r.cohorts.reduce((n,v)=>n+v,0),r.districtGuests);
 assert.equal(r.turnedAway+r.admitted,r.demand);
 assert.ok(r.districtGuests<=r.admitted);
 assert.ok(paid(r)<=r.guestStaff*12);
 for(const k of V.kinds){const x=r.services[k],vs=r.venues.filter(v=>v.kind===k);assert.ok(x.requested+x.pricedOut<=r.districtGuests);assert.ok(x.served<=x.requested);assert.ok(x.wait<=170*x.served);assert.equal(vs.reduce((n,v)=>n+v.served,0),x.served);assert.equal(vs.reduce((n,v)=>n+v.revenue,0),x.revenue);assert.equal(vs.reduce((n,v)=>n+v.wait,0),x.wait);}
 for(const v of r.venues)assert.ok(v.served<=v.capacity&&v.served<=v.requested);
 assert.equal(r.revenue,V.kinds.reduce((n,k)=>n+r.services[k].revenue,0));
 assert.deepEqual(copy(V.restoreReport(copy(r),r.day)),copy(r));
}
test('daily report is reproducible, bounded, and reconciles venue revenue and supply expense against the ledger',()=>{
 const s=B.create(),t=B.create();const a=settle(s),b=settle(t);assert.deepEqual(copy(a),copy(b));invariant(a);
 assert.ok(a.revenue>0);assert.ok(a.supplyCost>0);assert.equal(s.lastReport.concessions,s.guests*7+a.revenue);assert.equal(s.lastReport.guestSupplies,a.supplyCost);
 assert.equal(s.cash,25000+s.lastReport.net);assert.equal(s.ledger.filter(e=>e.label==='District venue sales').length,1);
 assert.equal(s.ledger.find(e=>e.label==='District service supplies').amount,-a.supplyCost);
 const cash=s.cash;assert.equal(B.closeDay(s,1,world),false);assert.equal(s.cash,cash);
});
test('staffing, admission cap, varied budgets and pricing have measurable effects without changing settled history',()=>{
 const a=B.create(),b=B.create(),c=B.create(),d=B.create();
 for(const s of [a,b,c,d])assert.ok(V.configure(s,'limit',100));
 b.staff.guest=12;c.staff.guest=12;d.staff.guest=12;
 for(const [k,v] of [['meal',35],['lodging',150],['exhibit',30]])assert.ok(V.configure(c,k,v));
 assert.ok(V.configure(d,'limit',35));
 const ra=settle(a),rb=settle(b),rc=settle(c),rd=settle(d);
 assert.equal(ra.admitted,100);assert.equal(rb.admitted,100);assert.equal(rd.admitted,35);assert.ok(paid(rb)>paid(ra));
 assert.ok(rc.services.meal.pricedOut>rb.services.meal.pricedOut);assert.ok(rc.services.exhibit.pricedOut>rb.services.exhibit.pricedOut);assert.ok(paid(rc)<paid(rb));
 const historical=copy(rb);assert.ok(V.configure(b,'meal',4));assert.deepEqual(copy(b.visitorReport),historical);assert.equal(V.configure(b,'meal',999),false);assert.equal(V.configure(b,'__proto__',1),false);
 for(const r of [ra,rb,rc,rd])invariant(r);
});
test('missing facilities and repeated overload create targeted, settleable complaints; relaxed and closed modes respect controls',()=>{
 const w={...world,development:{...world.development,visitorVenues:[]}};const a=B.create(),b=B.create(),c=B.create();b.settings.complaints=false;c.open=false;
 const r=settle(a,3,w),q=settle(b,3,w),z=settle(c,3,w);assert.ok(r.services.meal.requested>0);assert.equal(r.revenue,0);assert.equal(r.services.meal.served,0);
 assert.ok(Object.values(V.caseKinds).includes(a.cases[0].kind));assert.equal(b.cases.length,0);assert.equal(z.admitted,0);assert.equal(z.revenue,0);assert.equal(c.lastReport.guestSupplies,0);
 const cs=a.cases[0],before=a.cash;assert.ok(B.settle(a,cs.id,3));assert.equal(a.cash,before-cs.cost);assert.equal(B.settle(a,cs.id,3),false);
 const d=B.create();d.settings.expenses=false;const p=settle(d);assert.ok(p.supplyCost>0);assert.equal(d.lastReport.guestSupplies,0);assert.equal(d.cash,25000+d.lastReport.net);
 invariant(r);invariant(q);invariant(z);
});
test('200 varied simulated days and a mature 180-venue park respect exact transactional limits',()=>{
 let total=0;
 for(let day=1;day<=200;day++){
   const s=B.create();s.staff.guest=1+day%30;V.configure(s,'meal',4+day%32);V.configure(s,'lodging',25+day%126);V.configure(s,'exhibit',day%31);const g=1+day*43%900;
   const r=V.report(s,day,g+20,g,{guestCapacity:g,visitorVenues:venues});invariant(r);total+=r.districtGuests;
 }
 const s=B.create();s.staff.guest=30;const large=Array.from({length:180},(_,i)=>({id:i+1,key:['cafe','hotel','museum','bench','tower','pergola'][i%6],distance:i*2}));const r=V.report(s,201,1000,900,{guestCapacity:900,visitorVenues:large});invariant(r);assert.equal(r.venues.length,180);assert.ok(r.services.view.served>0);console.log('  '+total+' simulated district visits plus 900 mature-park admissions.');
});
test('archive validation rejects tampered aggregate totals, duplicate venues, invalid prices and checkout overbooking',()=>{
 const s=B.create();settle(s);const data=copy(s);assert.deepEqual(copy(B.restore(data,30,security).visitorReport),data.visitorReport);
 for(const mutate of [
   r=>r.revenue++,r=>r.cohorts[0]++,r=>r.services.meal.served=901,r=>r.services.meal.wait=999999,r=>r.venues.push({...r.venues[0]}),
   r=>r.venues[0].id=-7,r=>r.guestStaff=0,r=>r.policy.meal=-1,r=>r.ticket=100,r=>r.venues[0].key=['cafe']
 ]){const bad=copy(data);mutate(bad.visitorReport);assert.throws(()=>B.restore(bad,30,security),/Invalid (visitor|business)/);}
 const bad=copy(data);bad.visitorPolicy.limit=0;assert.throws(()=>B.restore(bad,30,security),/Invalid visitor policy/);
});
const src=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8'),fixture=new Function('require','__dirname',src.slice(0,src.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
const demo=()=>fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true});
test('actual demo navigation gates food, hotel, museum and occupied gallery operations, with next-day removal',()=>{
 const f=demo(),q=f.run,initial=JSON.parse(q('JSON.stringify(ParkDevelopment.stats(parkDevelopment).visitorVenues)'));
 assert.ok(initial.some(v=>v.key==='cafe')&&initial.some(v=>v.key==='hotel')&&initial.some(v=>v.key==='museum')&&initial.some(v=>v.key==='reserve-south'));
 q('for(let i=0;i<30;i++)tickBiosphere()');assert.ok(q('businessState.visitorReport.revenue')>0);assert.equal(q('businessState.visitorReport.venues.some(v=>v.key==="cafe")'),true);
 q("CanopyPlan.store(parkDevelopment,2)");assert.ok(q('!ParkDevelopment.stats(parkDevelopment).visitorVenues.some(v=>v.key==="cafe")'));assert.ok(q('businessState.visitorReport.venues.some(v=>v.key==="cafe")'));
 q('for(let i=0;i<30;i++)tickBiosphere()');assert.equal(q('businessState.visitorReport.services.meal.served'),0);assert.ok(q('!businessState.visitorReport.venues.some(v=>v.key==="cafe")'));
 q('saveGame()');const g=fixture(f.storage,{DEMO_RESEARCH_SCENARIO:true});assert.equal(g.run('businessState.visitorReport.day'),2);assert.equal(g.run('businessState.visitorReport.services.meal.served'),0);
});
test('drills do not remove economic viewing availability, but a real breach closes admissions and prevents venue sales',()=>{
 const f=demo(),q=f.run,pre=q('ParkDevelopment.stats(parkDevelopment).visitorVenues.length');
 q('Containment.start(containmentState,ecologyRecord(animals[0]),securityPads()[0],parkSeconds,true)');
 assert.equal(q('ParkDevelopment.stats(parkDevelopment).visitorVenues.length'),pre);q('businessTick()');assert.ok(q('businessState.open'));
 const g=demo(),r=g.run;r('Containment.start(containmentState,ecologyRecord(animals[0]),securityPads()[0],parkSeconds,false);businessTick()');assert.equal(r('businessState.open'),false);
 r('for(let i=0;i<30;i++)tickBiosphere()');assert.equal(r('businessState.visitorReport.admitted'),0);assert.equal(r('businessState.visitorReport.revenue'),0);assert.equal(r('businessState.lastReport.guestSupplies'),0);
});
test('guest operations HUD, editable policy, venue selection and map inspection agree with saved report',()=>{
 const f=demo(),q=f.run;q("businessSection('relations');visitorSetting('limit','55');visitorSetting('meal','16');visitorSetting('exhibit','0');visitorSetting('meal','');visitorSetting('meal','1000')");
 assert.equal(q('businessState.visitorPolicy.meal'),16);assert.equal(q('businessState.visitorPolicy.exhibit'),0);assert.equal(q('businessState.visitorPolicy.limit'),55);
 assert.equal(f.ids.business_relations.hidden,false);assert.equal(f.ids.business_finance.hidden,true);q('for(let i=0;i<30;i++)tickBiosphere()');assert.equal(q('businessState.visitorReport.admitted'),55);
 assert.equal(f.ids.guestDistrict.textContent,'55');assert.equal(f.ids.guestRevenue.textContent,q('Business.money(businessState.visitorReport.revenue)'));assert.equal(f.ids.guestServiceRows.children.length,5);
 f.ids.guestVenue.value='2';q('refreshVisitorOperations()');assert.equal(f.ids.guestVenueRows.children.length,5);
 q("switchTab('parkMap');CanopyStudio.selectPoint(49,26)");assert.match(f.ids.canopyConcessions.textContent,/venue sales/);assert.match(f.ids.canopyVenueReport.textContent,/Last day:/);
 q("switchTab('business');saveGame()");const g=fixture(f.storage,{DEMO_RESEARCH_SCENARIO:true});assert.equal(g.run('businessState.visitorPolicy.meal'),16);assert.equal(g.run('businessState.visitorReport.admitted'),55);
});
test('v13 migration retains park and finance data, preserves the original backup and makes a clean v14 report',()=>{
 const f=demo(),old=JSON.parse(f.run('JSON.stringify(snapshotGame())'));old.version=13;old.parkDevelopment.canopy.items=old.parkDevelopment.canopy.items.filter(p=>p.id<=8);old.parkDevelopment.canopy.nextId=9;delete old.business.visitorPolicy;delete old.business.visitorReport;old.business.cash=19231;
 const raw=JSON.stringify(old),store=new Map([['isla-terminal-v1011-save',raw]]),g=fixture(store,{DEMO_RESEARCH_SCENARIO:true});assert.equal(g.run('snapshotGame().version'),14);assert.equal(g.run('businessState.cash'),19231);assert.equal(g.run('animals.length'),10);assert.equal(g.run('CanopyGuests.analyse(parkDevelopment).capacity'),50);assert.equal(g.run('businessState.visitorReport'),null);
 assert.equal(store.get('isla-terminal-v1011-save'),raw);assert.ok(store.has('isla-terminal-v1012-save'));g.run('for(let i=0;i<30;i++)tickBiosphere()');assert.ok(g.run('businessState.visitorReport.revenue')>0);
});
console.log(count+' Visitor Enterprise groups passed.');
