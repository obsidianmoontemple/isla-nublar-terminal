// Verify the actual portable build: real Blob URLs, exact atlas bytes, two CSS
// bindings and all eight sprite coordinates, plus a boot/navigation/save smoke test.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'park-offline-')),file=path.join(tmp,'review.html'),demo=process.argv.includes('--demo');
async function main(){
    execFileSync(process.execPath,[path.join(root,'tools/build-offline.cjs'),file,...(demo?['--demo']:[]),...(process.argv.includes('--economy-preview')?['--economy-preview']:[])]);
    const html=fs.readFileSync(file,'utf8'),scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
    const cssNodes=[],doc={createElement:()=>({}),head:{appendChild:n=>cssNodes.push(n)}};
    const context=vm.createContext({URL,Blob,atob,document:doc});
    vm.runInContext(scripts[0],context);
    const refs=vm.runInContext('OFFLINE_ASSETS',context),names=Object.keys(refs);
    assert.equal(names.length,17);assert.equal(cssNodes.length,1);
    for(const name of names){
        const url=refs[name];const map=['assets/park-masterplan.webp','assets/island-emerald.webp','assets/island-amber.webp'].includes(name);
        if(map)assert.match(url,/^data:image\/webp;base64,/);else {assert.match(url,/^blob:/);assert.ok(url.length<150);}
        const bytes=Buffer.from(await (await fetch(url)).arrayBuffer());assert.deepEqual(bytes,fs.readFileSync(path.join(root,name)),name);
    }
    assert.ok(cssNodes[0].textContent.includes('.biome-preview{background-image:url("'+refs['assets/biome-atlas.png']+'")}'));
    assert.ok(cssNodes[0].textContent.includes('.animal-portrait{background-image:url("'+refs['assets/prehistoric-atlas.png']+'")}'));
    assert.ok(cssNodes[0].textContent.length<400);assert.doesNotMatch(html,/--offline-biome-atlas/);
    const positions=[...html.matchAll(/class="sector-preview-screen biome-preview" style="background-position:([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(positions,['0% 0.0000%','100% 0.0000%','0% 33.3333%','100% 33.3333%','0% 66.6667%','100% 66.6667%','0% 100.0000%','100% 100.0000%']);
    assert.match(html,/\.biome-preview\{[^}]*background-size:200% 400%/);
    // Execute the exact portable HTML with the regression suite's DOM fixture.
    let source=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8');
    source=source.slice(0,source.indexOf('const {run,ids,storage,frames,intervals}=fixture();'));
    source=source.replace("const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');","const html = offlineHTML;");
    source=source.replace('const document={getElementById:',"const document={head:{appendChild:noop},getElementById:");
    const start=source.indexOf("    for (const p of ['js/business.js'");
    const end=source.indexOf('    const run=',start);
    assert.ok(start>=0&&end>start);
    source=source.slice(0,start)+"    for(const script of inlineScripts)vm.runInContext(script,context);\n"+source.slice(end);
    const fixture=new Function('require','__dirname','offlineHTML','inlineScripts',source+'\nreturn fixture;')(require,__dirname,html,scripts);
    const f=fixture(new Map(),{URL,Blob,atob});
    assert.equal(f.ids.walletCash.textContent,'$25,000');assert.equal(f.ids.executiveIslandArt.src,refs['assets/park-masterplan.webp']);
    assert.equal(f.run('animals.length'),demo?10:1);assert.equal(f.run('labLevel'),1);assert.equal(f.ids.demoWelcome.hidden,!demo);assert.equal(f.run('parkDevelopment.districts[0][5]'),'');
    f.run("switchTab('sectors');jumpToFeed(0);for(let i=0;i<30;i++)tickBiosphere();switchTab('business');saveGame()");
    assert.equal(f.run('parkSeconds'),30);
    f.run("businessSection('relations')");assert.equal(f.ids.business_relations.hidden,false);
    assert.equal(f.run('businessState.visitorReport.day'),1);assert.equal(f.run('Array.isArray(businessState.visitorReport.journeys)'),true);assert.equal(f.run('businessState.visitorReport.journeys.length'),demo?87:0);assert.equal(f.run('businessState.visitorReport.revenue>0'),demo);
    assert.equal(f.run('businessState.visitorReport.venues.some(v=>v.key==="hotel")'),demo);
    assert.equal(f.ids.guestRevenue.textContent,f.run('Business.money(businessState.visitorReport.revenue)'));
    assert.equal(f.run('validateGame(snapshotGame()).business.visitorReport.revenue'),f.run('businessState.visitorReport.revenue'));
    f.run("switchTab('miningScreen')");assert.equal(f.ids.fieldGrid.children.length,30);assert.equal(f.ids.quickSurveyPanel.hidden,true);
    const permitCash=f.run('businessState.cash');assert.ok(f.run('launchExpedition()'));assert.equal(f.run('businessState.cash'),permitCash-350);assert.ok(f.run('fieldTile(7)'));f.run("setFieldTool('excavate');fieldTile(0);saveGame()");
    assert.equal(f.run('expeditionState.active.steps[0]'),1);assert.equal(f.run('validateGame(snapshotGame()).expeditions.active.scans[0]'),7);
    const resumed=fixture(f.storage,{URL,Blob,atob});assert.equal(resumed.run('expeditionState.active.steps[0]'),1);assert.equal(resumed.run('expeditionState.active.site'),'verdant');assert.equal(resumed.run('businessState.cash'),permitCash-350);
    f.run('endExpedition()');
    f.run("switchTab('business');businessSection('prestige')");assert.equal(f.ids.prestigeMissions.children.length,6);
    if(demo){const cash=f.run('businessState.cash');assert.ok(f.run('claimPrestige("first-land")'));assert.equal(f.run('businessState.cash'),cash+450);assert.equal(f.run('claimPrestige("first-land")'),false);const resumed=fixture(f.storage,{URL,Blob,atob});assert.ok(resumed.run('prestigeState.claimed.includes("first-land")'));}
    else assert.equal(f.run('claimPrestige("first-land")'),false);
    assert.equal(f.frames.size,0);
    const namespace=(demo?'park-control-offline-demo':'park-control-offline-review')+(process.argv.includes('--economy-preview')?'-v119-economy':'');
    assert.ok([...f.storage.keys()].every(k=>k.startsWith(namespace)));
    if(process.argv.includes('--economy-preview')){
        f.run("switchTab('business');businessSection('overview');businessSetting('revenueModel','development');businessSection('finance')");
        const before=f.run('JSON.stringify(snapshotGame())');assert.ok(f.run('businessForecast()'));assert.equal(f.run('JSON.stringify(snapshotGame())'),before);
        assert.match(f.ids.businessForecastNote.textContent,/does not spend funds/);
    }
    assert.match(f.run("OFFLINE_ASSETS['assets/biome-atlas.png']"),/^blob:/);
    assert.match(f.run('SpecimenArt.sheets[0].file'),/^blob:/);
    f.run("switchTab('parkMap')");assert.equal(f.ids.canopyStudio.hidden,false);assert.equal(f.run('IslandWorld.allParcels.length'),128);f.run("developmentMode('masterplan')");assert.equal(f.ids.parkMapArt.src,refs['assets/park-masterplan.webp']);assert.match(f.ids.mapCount0.textContent,demo?/3 living/:/1 living/);
    f.run("switchTab('islandVisits')");assert.equal(f.ids.visitArt.src,refs['assets/island-emerald.webp']);assert.equal(f.ids.visitTitle.textContent,'Emerald Canopy');
    f.run("toggleVisitLabels(false);visitIsland('amber')");assert.equal(f.ids.visitArt.src,refs['assets/island-amber.webp']);assert.equal(f.ids.visitTitle.textContent,'Amber Canyon');assert.equal(f.ids.visitPins.hidden,true);
    f.run("switchTab('business');switchTab('islandVisits');toggleVisitLabels(true)");assert.equal(f.ids.visitArt.src,refs['assets/island-amber.webp']);assert.equal(f.ids.visitPins.hidden,false);
    assert.match(html,/\.park-map-stage\{flex:0 0 auto;/);assert.match(html,/\.park-map-stage img\{width:100%;height:auto;aspect-ratio:1672\/941;/);
    assert.match(html,/#islandVisits > \*\{flex-shrink:0\}/);
    assert.match(html,/<img id="visitArt" width="1672" height="941"/);
    for(const url of Object.values(refs))URL.revokeObjectURL(url);
    for(const url of Object.values(f.run('OFFLINE_ASSETS')))URL.revokeObjectURL(url);
    console.log('PASS all 17 embedded assets byte-identical; 8 climate cells; short CSS/object URLs; exact portable game boot, camera and save.');
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>fs.rmSync(tmp,{recursive:true,force:true}));
