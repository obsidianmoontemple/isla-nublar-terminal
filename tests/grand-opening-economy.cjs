'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const c=vm.createContext({console});
for(const k of ['canopy-plan','park-development','business'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',k+'.js'),'utf8'),c);
const C=vm.runInContext('CanopyPlan',c),W=vm.runInContext('CanopyWorks',c),P=vm.runInContext('ParkDevelopment',c),B=vm.runInContext('Business',c);
const copy=x=>JSON.parse(JSON.stringify(x)),security={humanInjuries:0,humanLosses:0,nextId:1,incident:null};
const starter={animals:[{speciesId:1,health:100,stress:0}],paddocks:8,boosts:0,breach:false,development:P.stats(P.create())};
const growth=()=>{const s=B.create();s.settings.revenueModel='development';return s;};
const test=(name,fn)=>{fn();console.log('PASS '+name);};
function district(){
 const s=P.create();for(const i of [6,9,10])assert.ok(P.acquire(s,0,i));assert.ok(C.add(s,'visitor',27,26,0,false));assert.ok(C.add(s,'cafe',49,26,0,false));return s;
}
const route=[{x:27,z:32.5},{x:38,z:37},{x:49,z:32.5}];
test('existing economy remains default; optional starter economy yields a meaningful construction incentive',()=>{
 const a=B.create(),b=growth(),fa=B.forecast(a,1,starter),fb=B.forecast(b,1,starter);
 assert.equal(a.settings.revenueModel,'classic');assert.equal(fb.visitors.admitted,36);assert.equal(fb.report.concessions,0);assert.equal(fb.connectedCapacity,0);
 assert.ok(fa.report.net>fb.report.net);assert.ok(fb.report.net<0);assert.equal(fb.report.admissions,36*35);assert.ok(fb.report.contracts);
});
test('actual path network unlocks cafe sales; disconnected buildings do not create capacity, and removing the path removes the benefit',()=>{
 const s=district(),b=growth(),before=B.forecast(b,1,{...starter,development:P.stats(s)});
 assert.equal(before.connectedCapacity,0);assert.equal(before.visitors.revenue,0);
 const p=W.addPath(s,route);assert.ok(p);
 const after=B.forecast(b,1,{...starter,development:P.stats(s)});
 assert.equal(after.connectedCapacity,48);assert.ok(after.report.concessions>0);assert.equal(after.report.concessions,after.visitors.revenue);
 assert.ok(after.visitors.admitted>before.visitors.admitted);assert.ok(after.report.net>before.report.net);
 assert.ok(W.removePath(s,p.id));assert.equal(B.forecast(b,1,{...starter,development:P.stats(s)}).connectedCapacity,0);
});
test('venue condition, maintenance preference, staffing, admission limits and real breach affect forecast',()=>{
 const s=district();W.addPath(s,route);const world={...starter,development:P.stats(s)},b=growth();b.staff.maintenance=0;
 B.closeDay(b,1,world);const cafe=b.facilities.find(v=>v.key==='cafe');cafe.condition=20;
 const broken=B.forecast(b,2,world);assert.equal(broken.connectedCapacity,0);assert.equal(broken.visitors.revenue,0);
 b.settings.facilityWear=false;const functional=B.forecast(b,2,world);assert.equal(functional.connectedCapacity,48);assert.ok(functional.visitors.revenue>0);
 b.visitorPolicy.limit=15;assert.ok(B.forecast(b,2,world).visitors.admitted<=15);
 b.staff.guest=0;assert.equal(B.forecast(b,2,world).visitors.admitted,0);
 b.staff.guest=3;b.visitorPolicy.limit=900;assert.equal(B.forecast(b,2,{...world,breach:true}).visitors.admitted,0);
 b.open=false;assert.equal(B.forecast(b,2,world).report.concessions,0);
});
test('forecast uses the exact settlement engine with no mutations or extra payouts',()=>{
 const s=district();W.addPath(s,route);const world={...starter,development:P.stats(s)},b=growth(),before=JSON.stringify(b),worldBefore=JSON.stringify(world);
 const f=B.forecast(b,1,world);assert.deepEqual(copy(f),copy(B.forecast(b,1,world)));assert.equal(JSON.stringify(b),before);assert.equal(JSON.stringify(world),worldBefore);
 assert.ok(B.closeDay(b,1,world));assert.deepEqual(copy(f.report),copy(b.lastReport));assert.deepEqual(copy(f.visitors),copy(b.visitorReport));assert.equal(f.cash,b.cash);assert.equal(f.arrears,b.arrears);
 assert.equal(B.forecast(b,1,world),null);
});
test('historical accounts survive mode switches; legacy archives stay classic and invalid arithmetic is rejected',()=>{
 const s=district();W.addPath(s,route);const world={...starter,development:P.stats(s)},b=growth();B.closeDay(b,1,world);b.settings.revenueModel='classic';
 let re=B.restore(copy(b),30,security);assert.equal(re.settings.revenueModel,'classic');assert.equal(re.lastReport.revenueModel,'development');assert.equal(re.lastReport.concessions,re.visitorReport.revenue);
 B.closeDay(re,2,world);const old=copy(re);delete old.settings.revenueModel;delete old.lastReport.revenueModel;re=B.restore(old,60,security);assert.equal(re.settings.revenueModel,'classic');assert.equal(re.lastReport.concessions,re.visitorReport.admitted*7+re.visitorReport.revenue);
 const invalid=copy(b);invalid.lastReport.concessions++;invalid.lastReport.net++;assert.throws(()=>B.restore(invalid,30,security),/Invalid business archive/);
 invalid.lastReport.revenueModel='foreign';assert.throws(()=>B.restore(invalid,30,security),/Invalid business archive/);
});
const source=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8'),fixture=new Function('require','__dirname',source.slice(0,source.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
test('real HUD changes only selected mode, forecast is read-only, reload retains settings and settlement',()=>{
 const f=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true}),r=f.run;
 r("switchTab('business');businessSection('overview');businessSetting('revenueModel','development');businessSection('finance')");
 assert.equal(f.ids.businessRevenueModel.value,'development');const before=r('JSON.stringify(snapshotGame())');
 assert.ok(r('businessForecast()'));assert.equal(r('JSON.stringify(snapshotGame())'),before);assert.ok(f.ids.businessForecastRows.children.length>=10);
 assert.match(f.ids.businessForecastNote.textContent,/does not spend funds/);
 assert.ok(r('Business.forecast(businessState,1,businessWorld()).visitors.revenue>0'));
 r('for(let i=0;i<30;i++)tickBiosphere();saveGame()');assert.equal(r('businessState.lastReport.concessions'),r('businessState.visitorReport.revenue'));
 const resumed=fixture(f.storage);assert.equal(resumed.run('businessState.settings.revenueModel'),'development');assert.equal(resumed.run('businessState.lastReport.revenueModel'),'development');
});
test('checkpoint download verifies original bytes and never overwrites the current park',()=>{
 let downloaded=null;
 const f=fixture(new Map(),{Blob,URL:{createObjectURL(blob){downloaded=blob;return 'blob:checkpoint';},revokeObjectURL(){}}}),r=f.run;
 assert.ok(r('saveGame()'));const key='isla-terminal-v118-save',checkpoint=key+'-checkpoint',saved=f.storage.get(checkpoint);
 r('dna+=5;saveGame()');const current=f.storage.get(key);
 assert.ok(r('exportCheckpoint()'));assert.ok(downloaded);assert.equal(downloaded.size,Buffer.byteLength(saved));
 assert.equal(f.storage.get(key),current);assert.equal(f.storage.get(checkpoint),saved);
 f.storage.set(checkpoint,'invalid');downloaded=null;assert.equal(r('exportCheckpoint()'),false);assert.equal(downloaded,null);assert.equal(f.storage.get(key),current);
 f.storage.delete(checkpoint);assert.equal(r('exportCheckpoint()'),false);
});
console.log('7 Grand Opening economy and checkpoint groups passed.');
