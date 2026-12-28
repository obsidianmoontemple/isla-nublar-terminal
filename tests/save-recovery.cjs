'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8'),fixture=new Function('require','__dirname',src.slice(0,src.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
const key='isla-terminal-v118-save',checkpoint=key+'-checkpoint',damaged=key+'-damaged',test=(name,fn)=>{fn();console.log('PASS '+name);};
const f=fixture();assert.ok(f.run('saveGame()'));const valid=f.storage.get(key);
test('first save writes a valid checkpoint; routine writes preserve it for less than 60 seconds',()=>{
 assert.equal(f.storage.get(checkpoint),valid);const old=f.storage.get(checkpoint);f.run('dna+=5;saveGame()');assert.equal(f.storage.get(checkpoint),old);assert.equal(JSON.parse(f.storage.get(key)).dna,JSON.parse(valid).dna+5);
});
test('recover known-good checkpoint, quarantine exact damaged bytes, and repair main slot',()=>{
 const store=new Map([[key,'{invalid'],[checkpoint,valid]]),g=fixture(store);assert.equal(g.run('dna'),JSON.parse(valid).dna);assert.equal(store.get(damaged),'{invalid');assert.ok(g.run('validateGame(JSON.parse(localStorage.getItem(SAVE_KEY)))'));assert.equal(g.ids.saveRecovery.hidden,false);assert.match(g.ids.saveRecoveryMessage.textContent,/checkpoint/);assert.ok(g.run('saveGame()'));
});
test('no compatible checkpoint: keep damaged bytes untouched across autosave, manual save and reload',()=>{
 const store=new Map([[key,'{unreadable']]),g=fixture(store);g.run('for(let i=0;i<30;i++)tickBiosphere()');assert.equal(g.run('saveGame()'),false);assert.equal(store.get(key),'{unreadable');assert.equal(g.ids.saveRecovery.hidden,false);assert.equal(g.ids.saveRecoveryResume.hidden,false);assert.match(g.ids.saveStatus.textContent,/paused/);const h=fixture(store);assert.equal(h.run('saveGame()'),false);assert.equal(store.get(key),'{unreadable');
});
test('recover from prior valid version when current and checkpoint are invalid, preserve all originals',()=>{
 const older=JSON.parse(valid);older.version=17;const raw=JSON.stringify(older),store=new Map([[key,'broken'],[checkpoint,'broken checkpoint'],['isla-terminal-v117-save',raw]]),g=fixture(store);assert.equal(g.run('dna'),older.dna);assert.equal(store.get(damaged),'broken');assert.equal(store.get('isla-terminal-v117-save'),raw);assert.equal(g.run('snapshotGame().version'),18);assert.equal(g.ids.saveRecovery.hidden,false);
});
test('a different existing quarantine prevents silent overwrite; explicit confirmed resume allows replacing current data',()=>{
 const store=new Map([[key,'new corruption'],[checkpoint,valid],[damaged,'old corruption']]),g=fixture(store);assert.equal(g.run('saveGame()'),false);assert.equal(store.get(damaged),'old corruption');assert.equal(store.get(key),'new corruption');assert.ok(g.run('resumeLocalSaves()'));assert.notEqual(store.get(key),'new corruption');assert.equal(store.get(damaged),'old corruption');
});
test('denied resume preserves damaged save; blocked browser storage still permits temporary gameplay',()=>{
 const store=new Map([[key,'broken']]),g=fixture(store,{confirm:()=>false});assert.equal(g.run('resumeLocalSaves()'),false);assert.equal(store.get(key),'broken');
 const h=fixture(new Map(),{localStorage:{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}}});assert.equal(h.run('saveGame()'),false);assert.equal(h.ids.saveRecovery.hidden,false);assert.match(h.ids.saveRecoveryMessage.textContent,/storage cannot be read/i);
});
async function importChecks(){
 const original=JSON.parse(valid),changed={...original,dna:original.dna+100},raw=JSON.stringify(changed);
 const store=new Map([[key,'bad data'],[checkpoint,'unreadable checkpoint']]),g=fixture(store);assert.equal(g.run('saveGame()'),false);
 await g.run('importGame({size:'+raw.length+',text:async()=>'+JSON.stringify(raw)+'})');
 assert.equal(g.run('dna'),changed.dna);assert.equal(JSON.parse(store.get(key)).dna,changed.dna);assert.equal(JSON.parse(store.get(checkpoint)).dna,changed.dna);assert.ok(g.run('saveGame()'));
 const quota=new Map(),h=fixture(quota,{localStorage:{getItem:k=>quota.get(k)??null,setItem:(k,v)=>{if(k===checkpoint)throw Error('quota');quota.set(k,v);}}});assert.ok(h.run('saveGame()'));assert.ok(quota.has(key));assert.equal(quota.has(checkpoint),false);
 console.log('PASS confirmed import repairs checkpoint and primary; checkpoint quota errors do not block primary save');
}
importChecks().then(()=>console.log('7 Grand Opening save recovery groups passed.')).catch(e=>{console.error(e);process.exitCode=1;});
