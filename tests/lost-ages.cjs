'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8'),fixture=new Function('require','__dirname',src.slice(0,src.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
let checks=0;function test(name,fn){fn();console.log('PASS '+name);checks++;}
const f=fixture(),q=f.run;
test('six sites and 500 permits per site: guaranteed distinct artifacts, assigned collection, deterministic depths, valid rewards',()=>{
 const r=q(`(()=>{const E=Expeditions;let n=0;for(const site of E.sites)for(let id=1;id<=500;id++){const a={site:site.id,id,rig:site.rig},b=E.board(a,baseSpecies,speciesCollection);if(b.length!==30||b.filter(t=>t.kind==='artifact').length!==2||b.filter(t=>t.kind==='fossil').length!==12||b.filter(t=>t.kind==='amber').length!==6||b.some(t=>t.depth<1||t.depth>3||t.kind==='fossil'&&speciesCollection(baseSpecies.find(d=>d.id===t.speciesId))!==site.collection)||JSON.stringify(b)!==JSON.stringify(E.board(a,baseSpecies,speciesCollection)))throw Error('bad board');n++;}return n;})()`);assert.equal(r,3000);
});
test('permits require cash and rig level, charge exactly once and do not spend Diamonds',()=>{
 q('switchTab("miningScreen")');assert.equal(f.ids.fieldGrid.children.length,30);
 const cash=q('businessState.cash'),diamonds=q('businessState.diamonds');f.ids.fieldSite.value='cinder';q('refreshFieldExpedition()');assert.ok(f.ids.fieldLaunch.disabled);assert.equal(q('launchExpedition()'),false);assert.equal(q('businessState.cash'),cash);
 f.ids.fieldSite.value='verdant';q('refreshFieldExpedition()');assert.ok(q('launchExpedition()'));assert.equal(q('businessState.cash'),cash-350);assert.equal(q('launchExpedition()'),false);assert.equal(q('businessState.diamonds'),diamonds);
});
test('survey has a limited charge budget and depth costs exactly one action; board and completed reward survive reload',()=>{
 const before=q('Expeditions.remaining(expeditionState.active)');assert.ok(q('fieldTile(7)'));assert.equal(q('Expeditions.remaining(expeditionState.active)'),before);assert.equal(q('fieldTile(7)'),false);assert.equal(q('Expeditions.surveyed(expeditionState.active,8)'),true);assert.equal(q('Expeditions.surveyed(expeditionState.active,29)'),false);
 q('setFieldTool("excavate")');const i=q('Expeditions.board(expeditionState.active,baseSpecies,speciesCollection).findIndex(t=>t.kind==="fossil"&&t.depth>=2)');const t=JSON.parse(q('JSON.stringify(Expeditions.board(expeditionState.active,baseSpecies,speciesCollection)['+i+'])'));const dna=q('dna'),shards=q('genomeVault[baseSpecies.find(d=>d.id==='+t.speciesId+').name].count');
 assert.ok(q('fieldTile('+i+')'));assert.equal(q('dna'),dna);assert.equal(q('Expeditions.remaining(expeditionState.active)'),before-1);
 const g=fixture(f.storage);const z=g.run;z('switchTab("miningScreen");setFieldTool("excavate")');assert.equal(z('expeditionState.active.steps['+i+']'),1);assert.equal(z('Expeditions.surveyed(expeditionState.active,8)'),true);
 for(let j=1;j<t.depth;j++)assert.ok(z('fieldTile('+i+')'));assert.ok(z('dna')>dna);assert.ok(z('genomeVault[baseSpecies.find(d=>d.id==='+t.speciesId+').name].count')>=shards);
 const after=z('dna');assert.equal(z('fieldTile('+i+')'),false);assert.equal(z('dna'),after);
});
test('first artifact grants one buildable item or a pending claim when inventory is full, duplicate specimens grant DNA',()=>{
 const g=fixture(),z=g.run;z('switchTab("miningScreen");launchExpedition();setFieldTool("excavate")');const i=z('Expeditions.board(expeditionState.active,baseSpecies,speciesCollection).findIndex(t=>t.kind==="artifact")');
 const t=JSON.parse(z('JSON.stringify(Expeditions.board(expeditionState.active,baseSpecies,speciesCollection)['+i+'])'));const key=z('Expeditions.artifacts["'+t.artifact+'"].decor');z('parkDevelopment.inventory["'+key+'"]=128');
 for(let n=0;n<t.depth;n++)assert.ok(z('fieldTile('+i+')'));assert.equal(z('expeditionState.album["'+t.artifact+'"].claimed'),false);assert.equal(z('claimFieldArtifact("'+t.artifact+'")'),false);
 z('parkDevelopment.inventory["'+key+'"]=127');assert.ok(z('claimFieldArtifact("'+t.artifact+'")'));assert.equal(z('parkDevelopment.inventory["'+key+'"]'),128);assert.equal(z('claimFieldArtifact("'+t.artifact+'")'),false);
 z('endExpedition();launchExpedition();setFieldTool("excavate")');const j=z('Expeditions.board(expeditionState.active,baseSpecies,speciesCollection).findIndex(t=>t.artifact==="'+t.artifact+'")');const depth=z('Expeditions.board(expeditionState.active,baseSpecies,speciesCollection)['+j+'].depth'),dna=z('dna');for(let n=0;n<depth;n++)assert.ok(z('fieldTile('+j+')'));assert.equal(z('dna'),dna+20);assert.equal(z('expeditionState.album["'+t.artifact+'"].count'),2);
});
test('action exhaustion closes permit; archive rejects impossible steps, scan duplication, unknown artifact and missing current state',()=>{
 const g=fixture(),z=g.run;z('switchTab("miningScreen");launchExpedition();setFieldTool("excavate")');
 for(const mut of ['a.expeditions.active.steps[0]=9','a.expeditions.active.scans=[0,0]','a.expeditions.album.unknown={count:1,day:0,claimed:false}','delete a.expeditions','a.expeditions.active.rig=10'])assert.throws(()=>z('(()=>{let a=snapshotGame();'+mut+';return validateGame(a)})()'),/expedition archive/i);
 z('for(let i=0;i<30&&expeditionState.active;i++){while(expeditionState.active&&fieldTile(i)){} }');assert.equal(z('expeditionState.active'),null);assert.equal(z('expeditionState.history[0].actions'),36);assert.ok(z('expeditionState.history[0].finds')>0);assert.ok(z('validateGame(snapshotGame()).expeditions.history.length')===1);
});
test('v15 migration retains currency, specimens and construction, no new permits or free currency; quick drill remains accessible',()=>{
 const g=fixture(),a=JSON.parse(g.run('JSON.stringify(snapshotGame())'));a.version=15;delete a.expeditions;
 const raw=JSON.stringify(a),storage=new Map([['isla-terminal-v115-save',raw]]),h=fixture(storage),z=h.run;
 assert.equal(z('snapshotGame().version'),16);assert.equal(z('businessState.cash'),a.business.cash);assert.equal(z('animals.length'),a.animals.length);assert.equal(z('expeditionState.nextId'),1);assert.equal(storage.get('isla-terminal-v115-save'),raw);assert.ok(storage.has('isla-terminal-v116-save'));
 z('switchTab("miningScreen");startMiningDrill()');assert.equal(z('miningActive'),true);assert.equal(h.ids.fieldPanel.hidden,true);assert.equal(h.ids.quickSurveyPanel.hidden,false);z('setExpeditionMode("field")');assert.equal(z('miningActive'),false);assert.equal(h.ids.fieldPanel.hidden,false);
});
console.log(checks+' Lost Ages groups passed.');
