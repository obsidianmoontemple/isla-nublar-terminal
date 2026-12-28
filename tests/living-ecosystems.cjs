'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8');
const fixture=new Function('require','__dirname',src.slice(0,src.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
const test=(name,fn)=>{fn();console.log('PASS '+name);},demo=()=>fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true});
const plain=x=>JSON.parse(JSON.stringify(x));
test('demo pair is selectable, fees and space are reserved only once; live courtship and inherited offspring',()=>{
 const f=demo(),r=f.run;r("viewDemoBreeding()");assert.equal(f.ids.breedMother.value,'3');assert.equal(f.ids.breedFather.value,'9');
 const cash=r('businessState.cash'),amber=r('amber'),dna=r('dna');assert.ok(r('startBreeding()'));assert.equal(r('businessState.cash'),cash-250);assert.equal(r('amber'),amber);assert.equal(r('dna'),dna);assert.equal(r('occupancy(sectorList[0],"Paddock 6")'),3);assert.equal(r('startBreeding()'),false);
 const progress=r(`(()=>{let courts=0,clear=true;for(let t=0;t<200&&eggs.length;t++){tickBiosphere();const a=animals.find(a=>a.id===3),b=animals.find(a=>a.id===9),x=ecologyEngine.items.get(3),y=ecologyEngine.items.get(9);if(x.mode==='courtship'&&y.mode==='courtship')courts++;if(Ecology.sweptDistance({x:x.px,z:x.pz},x,{x:y.px,z:y.pz},y)+1e-5<Ecology.footprint(ecologyRecord(a))+Ecology.footprint(ecologyRecord(b)))clear=false;}return {courts,clear,eggs:eggs.length,count:animals.length,child:animals.at(-1),time:parkSeconds};})()`);
 console.log('  Courtship result:',JSON.stringify(progress));
 assert.ok(progress.clear);assert.ok(progress.courts>=8);assert.equal(progress.eggs,0);assert.equal(progress.count,11);assert.equal(progress.child.trait,'Cuttlefish Camouflage');assert.ok(progress.child.ageDays<3);assert.deepEqual(plain(progress.child.pedigree.parents),[3,9]);assert.equal(progress.child.pedigree.generation,1);
 r('saveGame()');const g=fixture(f.storage);assert.deepEqual(plain(g.run('animals.at(-1).pedigree')),plain(progress.child.pedigree));assert.equal(g.run('animals.at(-1).trait'),'Cuttlefish Camouflage');
});
test('health, ancestry, space, cancellation, transfer and malformed saves',()=>{
 const f=demo(),r=f.run;r('let mom=animals[2],dad=animals[8];mom.health=74');assert.match(r('Breeding.quote(mom,dad)'),/health/);
 r('mom.health=100;dad.pedigree={generation:1,parents:[1,3],grandparents:[],greatGrandparents:[]}');assert.match(r('Breeding.quote(mom,dad)'),/ancestry/);
 r('dad.pedigree=Breeding.initial(dad.id).pedigree');assert.ok(r('Breeding.begin(mom,dad)'));
 const saved=plain(r('snapshotGame()'));assert.ok(r('validateGame('+JSON.stringify(saved)+')'));
 const bad=plain(saved);bad.eggs[0].pedigree.parents=[3,3];assert.throws(()=>r('validateGame('+JSON.stringify(bad)+')'),/ancestry/);
 const bad2=plain(saved);bad2.animals[0].breedReadyAt=100000;assert.throws(()=>r('validateGame('+JSON.stringify(bad2)+')'),/breeding profile/);
 assert.ok(r('moveAnimal(dad,sectorList[0],"Paddock Alpha")'));assert.equal(r('eggs.length'),0);assert.equal(r('occupancy(sectorList[0],"Paddock 6")'),1);
 assert.match(r('Breeding.quote(mom,dad)'),/share/);
 r('moveAnimal(dad,sectorList[0],"Paddock 6");mom.breedReadyAt=dad.breedReadyAt=0');assert.ok(r('Breeding.begin(mom,dad)'));r('cancelBreeding(eggs[0].id)');assert.equal(r('eggs.length'),0);assert.match(r('Breeding.quote(mom,dad)'),/recovering/);
});
test('active courtship survives reload, v11 saves migrate without replacing the old slot',()=>{
 const f=demo(),r=f.run;r('Breeding.begin(animals[2],animals[8]);for(let i=0;i<5;i++)tickBiosphere();saveGame()');
 const g=fixture(f.storage);assert.equal(g.run('eggs.length'),1);assert.equal(g.run('eggs[0].courtship'),r('eggs[0].courtship'));assert.equal(g.run('animals[2].breedReadyAt'),240);
 const old=plain(r('snapshotGame()'));old.version=11;old.eggs=[];old.animals=old.animals.filter(a=>a.id<=9);old.ecology.state.items=old.ecology.state.items.filter(a=>a.id<=9);old.parkDevelopment.canopy.reserves=old.parkDevelopment.canopy.reserves.filter(r=>r.site!=='south');old.parkDevelopment.canopy.paths=old.parkDevelopment.canopy.paths.filter(p=>p.id<=7);old.paddockCounts[4]=4;for(const a of old.animals){delete a.sex;delete a.pedigree;delete a.breedReadyAt;}for(const s of old.ecology.state.items)if(s.mode==='courtship')s.mode='roam';
 const raw=JSON.stringify(old),store=new Map([['isla-terminal-v109-save',raw]]),h=fixture(store);assert.equal(h.run('snapshotGame().version'),14);assert.equal(h.run('animals.length'),9);assert.equal(h.run('animals[2].sex'),'Female');assert.equal(h.run('animals[2].pedigree.generation'),0);assert.equal(store.get('isla-terminal-v109-save'),raw);assert.ok(store.has('isla-terminal-v1012-save'));
});
test('enrichment charges once per tier, reduces stress, changes upkeep and persists for custom reserve',()=>{
 const f=demo(),r=f.run;r("switchTab('parkMap');CanopyStudio.openResident(3)");const cash=r('businessState.cash'),upkeep=r('ParkDevelopment.stats(parkDevelopment).upkeep');
 assert.ok(r('CanopyStudio.enrichReserve()'));assert.equal(r('businessState.cash'),cash-900);assert.ok(r('CanopyStudio.enrichReserve()'));assert.equal(r('businessState.cash'),cash-2700);assert.equal(r('CanopyStudio.enrichReserve()'),false);assert.equal(r('ParkDevelopment.stats(parkDevelopment).upkeep'),upkeep+8);
 const comparison=r(`(()=>{const a=animals[2],reserve=CanopyReserves.find(parkDevelopment,0,a.paddock);const copy={...a,stress:50};reserve.enrichment=0;updateNeeds(copy);const control=copy.stress;reserve.enrichment=2;updateNeeds({...a,stress:50});const exp={...a,stress:50};updateNeeds(exp);return control-exp.stress;})()`);assert.equal(comparison,4);
 r('saveGame()');const g=fixture(f.storage);assert.equal(g.run('CanopyReserves.find(parkDevelopment,0,"Paddock 6").enrichment'),2);
 const bad=plain(g.run('snapshotGame()'));bad.parkDevelopment.canopy.reserves.find(x=>x.pad==='Paddock 6'&&x.zone===0).enrichment=3;assert.throws(()=>g.run('validateGame('+JSON.stringify(bad)+')'),/Invalid wildlife reserve/);
});
test('natural marine and aviary pairs use collision-checked three-dimensional courtship before hatching',()=>{
 for(const [index,type] of [[3,'marine'],[5,'aviary']]){
  const f=demo(),r=f.run,result=r(`(()=>{const a=animals[${index}],s=speciesFor(a.speciesId),b=makeAnimal(s,a.zone,a.paddock,12,a.trait);a.sex='Female';b.sex='Male';animals.push(b);ecologySync();if(!Breeding.begin(a,b))throw Error(Breeding.quote(a,b));let close=0,segments=0;for(let i=0;i<220&&eggs.length;i++){tickBiosphere();const mode='${type}',ra=ecologyRecord(a),rb=ecologyRecord(b),x=ecologyEngine.items.get(a.id),y=ecologyEngine.items.get(b.id),rad=mode==='marine'?Ecology.marineRadius:Ecology.flightRadius;
   if(x.mode==='courtship'&&y.mode==='courtship')close++;
   if(Ecology.marineSweep({x:x.px,y:x.py,z:x.pz},x,{x:y.px,y:y.py,z:y.pz},y)+1e-5<rad(ra)+rad(rb))throw Error('overlapping 3D pair');
   segments++;
  }return {close,segments,eggs:eggs.length,count:animals.length,child:animals.at(-1).pedigree.generation};})()`);
  console.log('  '+type+': '+JSON.stringify(result));assert.ok(result.close>=8);assert.equal(result.eggs,0);assert.equal(result.count,12);assert.equal(result.child,1);
 }
});
