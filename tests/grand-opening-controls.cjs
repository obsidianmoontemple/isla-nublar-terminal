'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8'),fixture=new Function('require','__dirname',src.slice(0,src.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
const f=fixture(),q=f.run,test=(name,fn)=>{fn();console.log('PASS '+name);},focus=[];
for(const [id,el] of Object.entries(f.ids)){el.focus=()=>{focus.push(id);q('document.activeElement=byId('+JSON.stringify(id)+')');};}
test('named screen destinations; invalid ID does not deactivate active screen',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 for(const m of html.matchAll(/<[^>]+id="([^"]+)"[^>]*class="view-panel"[^>]*>/g)){assert.match(m[0],/tabindex="-1"/);assert.match(m[0],/aria-label="[^"]+"/);}
 for(const m of html.matchAll(/<button data-tab="([^"]+)"[^>]*>/g))assert.ok(m[0].includes('aria-controls="'+m[1]+'"'));
 assert.equal(q('switchTab("businessCash")'),false);assert.equal(f.ids.business.classList.contains('active'),true);
 assert.equal(q('switchTab("missing")'),false);
});
test('genetics and telemetry selectors have accessible labels',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 for(const id of ['wuTargetSelect','wuTraitSelect','hybridBase','hybridDonor1','hybridDonor2'])assert.ok(html.includes('<label for="'+id+'"'));
 for(const id of ['telemetrySectorSelect','telemetryPaddockSelect'])assert.match(html,new RegExp('<select aria-label="[^"]+" id="'+id+'"'));
});
test('keyboard navigation and in-panel links focus the destination, ordinary programmatic refresh does not steal focus',()=>{
 focus.length=0;assert.equal(q('switchTab("ops",{currentTarget:byId("guideToggle"),detail:0})'),true);assert.equal(focus.at(-1),'ops');
 f.ids.ops.contains=el=>el===f.ids.saveRecoveryExport;q('document.activeElement=byId("saveRecoveryExport")');q('switchTab("business")');assert.equal(focus.at(-1),'business');
 focus.length=0;q('document.activeElement=byId("guideToggle");switchTab("sectors")');assert.equal(focus.length,0);
});
test('Activity keyboard Escape returns focus; hidden critical opener falls back to header',()=>{
 q('document.activeElement=byId("guideToggle");toggleNotifications(true)');assert.equal(focus.at(-1),'noticeClose');
 q('noticeDrawerKey({key:"Escape",preventDefault(){},stopPropagation(){}})');assert.equal(f.ids.noticeDrawer.hidden,true);assert.equal(focus.at(-1),'guideToggle');
 q('byId("noticeCritical").hidden=false;document.activeElement=byId("noticeCritical");openContainmentNotice()');assert.equal(f.ids.noticeCritical.hidden,true);assert.equal(focus.at(-1),'noticeClose');
 q('toggleNotifications(false)');assert.equal(focus.at(-1),'noticeToggle');
 f.ids.businessOpen.closest=()=>f.ids.business;q('document.activeElement=byId("businessOpen");toggleNotifications(true);switchTab("sectors");toggleNotifications(false)');assert.equal(focus.at(-1),'noticeToggle');
});
test('opening and hiding the park guide restore predictable focus',()=>{
 q('ParkGuide.open()');assert.equal(focus.at(-1),'guideTitle');
 f.ids.parkGuide.contains=el=>el===f.ids.guideTitle;q('ParkGuide.hide()');assert.equal(focus.at(-1),'guideToggle');
});
test('routine refresh does not interrupt ticket typing; valid and invalid edits settle safely',()=>{
 q('switchTab("business");document.activeElement=byId("businessTicket");byId("businessTicket").value="4";refreshBusiness()');assert.equal(f.ids.businessTicket.value,'4');assert.equal(q('businessState.ticket'),35);
 q('businessSetting("ticket","4")');assert.equal(f.ids.businessTicket.value,'35');assert.equal(q('businessState.ticket'),35);
 q('byId("businessTicket").value="52";businessSetting("ticket","52");refreshBusiness()');assert.equal(q('businessState.ticket'),52);assert.equal(f.ids.businessTicket.value,'52');
});
test('restoring a different park clears previous forecast rather than displaying stale finances',()=>{
 q('document.activeElement=null;businessSection("finance");businessForecast()');assert.ok(f.ids.businessForecastRows.children.length>0);
 q('applyValidatedGame(validateGame(snapshotGame()))');assert.equal(f.ids.businessForecastRows.children.length,0);assert.match(f.ids.businessForecastNote.textContent,/Preview expected revenue/);
});
console.log('7 Grand Opening keyboard and control groups passed.');
