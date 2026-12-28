// Isolated script-level regression tests using a small DOM/canvas fixture.
// Run with node tests/regression.cjs (no dependencies or network).
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
function fixture(storage = new Map(), extras = {}) {
    const noop = () => {};
    const canvasCtx = new Proxy(extras.canvasContext??{}, {get:(o,k)=>o[k]??noop});
    function element(tag='div', attrs='') {
        let content='', value='', classes = new Set((attrs.match(/class="([^"]*)"/)?.[1] || '').split(' '));
        let children=[];
        const e={tagName:tag.toUpperCase(),style:{},hidden:/\bhidden\b/.test(attrs),dataset:{tab:attrs.match(/data-tab="([^"]+)"/)?.[1]},disabled:false,
            setAttribute:noop,get children(){return children},get options(){return children},
            get textContent(){return content},set textContent(v){content=String(v)},get innerText(){return content},set innerText(v){content=String(v)},
            get innerHTML(){return content},set innerHTML(v){content=String(v);children=[];value=''},
            get value(){return value},set value(v){value=String(v)}, appendChild(c){children.push(c);if(tag==='select'&&children.length===1)value=c.value;},
            classList:{contains:x=>classes.has(x),add:x=>classes.add(x),remove:x=>classes.delete(x),toggle:(x,on)=>on?classes.add(x):classes.delete(x)},
            getContext:()=>canvasCtx,addEventListener(type,fn){this.events??={};this.events[type]=fn;},setPointerCapture:noop,clientWidth:720,getBoundingClientRect:()=>({left:10,top:20,width:325,height:150}),click:noop,
            width:650,height:300};
        return e;
    }
    const ids = {};
    for(const m of html.matchAll(/<([\w-]+)([^>]*?\bid="([^"]+)"[^>]*)>/g)){
        if(ids[m[3]]) throw Error('Duplicate ID: '+m[3]);
        const el=element(m[1],m[2]); ids[m[3]]=el;
        const tail=html.slice(m.index+m[0].length);
        el.textContent=tail.match(/^([^<]*)/)?.[1]??'';
        if(m[1]==='select'){
            el.innerHTML='';
            const body=tail.split('</select>')[0];
            for(const option of body.matchAll(/<option value="([^"]+)"[^>]*>([^<]*)</g)){
                const opt=element('option'); opt.value=option[1]; opt.textContent=option[2]; el.appendChild(opt);
            }
        }
    }
    const nav=[...html.matchAll(/<button([^>]*data-tab="[^"]+"[^>]*)>/g)].map(m=>element('button',m[1]));
    const panels=Object.values(ids).filter(e=>e.classList.contains('view-panel'));
    const frames=new Set(), intervals=new Set(); let timer=0;
    const document={getElementById:id=>ids[id]??null,querySelectorAll:sel=>sel==='nav button'?nav:sel==='.view-panel'?panels:[],createElement:tag=>element(tag),addEventListener:noop};
    const context=vm.createContext({console,document,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},performance:{now:()=>0},setTimeout:noop,
        setInterval:()=>{intervals.add(++timer);return timer;},clearInterval:id=>intervals.delete(id),requestAnimationFrame:()=>{frames.add(++timer);return timer;},cancelAnimationFrame:id=>frames.delete(id),confirm:()=>true,...extras});
    context.window=context;
    for (const p of ['js/business.js','js/genetic-enterprise.js','js/canopy-plan.js','js/park-development.js','js/park-state.js','js/biosphere.js','js/specimen-art.js','js/pbr-environment.js','js/behavior.js','js/containment.js','js/rig-catalog.js','js/refined-brachiosaurus.js','js/creature-rigs.js','js/habitat-3d.js','js/island-world.js','js/canopy-models.js','js/canopy-studio.js','js/field-expedition.js','js/core.js']) vm.runInContext(read(p),context,{filename:p});
    const run=code=>vm.runInContext(code,context);
    ids.opticRenderMode.value='artwork';ids.habitatCreatureMode.value='artwork';
    run('initApp()');
    return {run,ids,storage,frames,intervals};
}
const {run,ids,storage,frames,intervals}=fixture();
let checks=0;const test=(label,fn)=>{fn();checks++;console.log('PASS '+label)};
test('release assets share the HTML version and resolve to local files',()=>{
    const version=html.match(/<title>[^<]*? v([0-9.]+) - /)?.[1];
    assert.ok(version);
    const refs=[...html.matchAll(/(?:<script src|<link rel="stylesheet" href)="([^"]+)"/g)].map(m=>new URL(m[1],'https://local.test/'));
    assert.equal(refs.length,22);
    for(const ref of refs){
        assert.equal(ref.origin,'https://local.test');
        assert.equal(ref.searchParams.get('v'),version);
        assert.ok(fs.existsSync(path.join(root,ref.pathname.slice(1))));
    }
    assert.deepEqual(refs.filter(r=>r.pathname.endsWith('.js')).map(r=>r.pathname),[
        '/js/business.js','/js/genetic-enterprise.js','/js/canopy-plan.js','/js/park-development.js','/js/park-state.js','/js/biosphere.js','/vendor/three.min.js','/js/specimen-art.js','/js/pbr-environment.js','/js/behavior.js','/js/containment.js','/js/rig-catalog.js','/js/refined-brachiosaurus.js','/js/creature-rigs.js','/js/habitat-3d.js','/js/island-world.js','/js/canopy-models.js','/js/canopy-studio.js','/js/field-expedition.js','/js/core.js'
    ]);
});
test('initial balances and full 68-specimen catalog',()=>{
    assert.equal(run('BASE_SPECIES_COUNT'),68); assert.equal(run('getUnlockedDinos().length'),1);assert.equal(run('animals.length'),1);assert.equal(run('stage(animals[0])'),'Adult');
    assert.equal(ids.amberCount.textContent,'250'); assert.equal(ids.miningDnaCount.textContent,'500');
    assert.equal(frames.size,0);
});
test('every HTML event handler parses; referenced function exists',()=>{
    for(const m of html.matchAll(/\b(?:onclick|onchange|onkeydown)="([^"]+)"/g)){
        new Function('event',m[1]);
        const name=m[1].match(/^\s*(\w+)\(/)?.[1];
        if(name && name!=='if') assert.equal(run('typeof '+name),'function',name);
    }
});
test('executive HUD sections, balances, staffing, procurement and reports persist',()=>{
    const f=fixture();
    assert.ok(f.ids.business.classList.contains('active'));
    assert.equal(f.ids.walletCash.textContent,'$25,000');
    assert.equal(f.ids.walletDiamonds.textContent,'0');
    f.run("businessSection('staff')");assert.equal(f.ids.business_staff.hidden,false);assert.equal(f.ids.business_finance.hidden,true);
    f.ids.businessDepartment.value='ranger';f.run("businessAction('hire')");
    assert.equal(f.run('businessState.staff.ranger'),4);assert.equal(f.ids.walletCash.textContent,'$24,400');
    f.run("businessSection('acquisitions')");f.ids.businessSupply.value='ration';f.run("businessAction('purchase')");
    assert.equal(f.run('businessState.rations'),12);
    const before=f.run('businessState.cash');f.run("careForAnimal(animals[0],'feed')");
    assert.equal(f.run('businessState.rations'),11);assert.equal(f.run('businessState.cash'),before);
    f.run("businessSetting('ticket',40);businessSetting('expenses',false);for(let i=0;i<30;i++)tickBiosphere();saveGame()");
    assert.equal(f.run('businessState.lastDay'),1);assert.ok(f.run('businessState.cash')>before);
    assert.equal(f.run('businessState.lastReport.payroll'),0);
    const g=fixture(f.storage);assert.equal(g.run('businessState.ticket'),40);assert.equal(g.run('businessState.staff.ranger'),4);assert.equal(g.run('businessState.rations'),11);assert.equal(g.run('businessState.cash'),f.run('businessState.cash'));
    assert.equal(g.run("(()=>{const s=snapshotGame();delete s.business;return validateGame(s).business.cash})()"),25000);
    assert.throws(()=>g.run("validateGame({...snapshotGame(),business:{...businessState,cash:-1}})"),/Invalid business archive/);
});
test('real incident closes admissions; drill and offline clock do not create emergency charges',()=>{
    const f=fixture();f.run("businessSetting('expenses',false);startContainmentDrill();tickBiosphere()");
    assert.equal(f.run('businessState.open'),true);assert.equal(f.run('businessState.cash'),25000);
    const g=fixture();g.run("Containment.start(containmentState,ecologyRecord(animals[0]),securityPads()[0],parkSeconds,false);tickBiosphere()");
    assert.equal(g.run('businessState.open'),false);assert.equal(g.run('businessState.cash'),24100);
    g.run("businessAction('open')");assert.equal(g.run('businessState.open'),false);
    g.run("businessState.staff.ranger=0;dispatchContainment('manual')");assert.equal(g.run('containmentState.incident.team'),null);
    g.run("dispatchContainment('auto')");assert.ok(g.run('containmentState.incident.team'));
    g.run("document.hidden=true;const previousParkTime=parkSeconds;tickBiosphere();if(parkSeconds!==previousParkTime)throw Error('hidden tick')");
});
test('slow camera frames interpolate from logical tick, never accumulate drift',()=>{
    let now=0;const f=fixture(new Map(),{performance:{now:()=>now}});
    assert.equal(f.run('visualParkTime(0)'),0);assert.equal(f.run('visualParkTime(400)'),.4);
    now=1000;f.run('tickBiosphere()');assert.equal(f.run('visualParkTime(1500)'),1.5);
    assert.equal(f.run('visualParkTime(4300)'),2); // paused/capped until next simulation tick
    now=4500;f.run('tickBiosphere()');assert.equal(f.run('visualParkTime(4750)'),2.25);
    assert.equal(f.run('parkSeconds'),2);assert.equal(f.run('visualParkTime(4400)'),2);
});
test('buffered camera presentation stays continuous across irregular one-second ticks',()=>{
    let now=0;const f=fixture(new Map(),{performance:{now:()=>now}});
    f.run('const presentation={};applyEcologyPreset("sanctuary")');
    const schedule=[1030,1980,3050,4025,4990,6060,7010,7990,9000];
    let next=0,previous=0,buffered=0;
    for(let frame=0;frame<=480;frame++){
        now=frame*1000/60;
        if(now>=schedule[next]){f.run('tickBiosphere()');next++;}
        const current=f.run('cameraPresentationTime(presentation)');
        const tick=f.run('parkSeconds');
        assert.ok(current<=tick+1&&current>=Math.max(0,tick-1));
        if(frame>150){assert.ok(current-previous>=.0152&&current-previous<=.0181, 'camera delta '+(current-previous));}
        if(current<tick)buffered++;
        previous=current;
    }
    assert.ok(buffered>0);
    assert.equal(f.run('Object.hasOwn(snapshotGame().ecology.state,"previous")'),false);
    f.run('ecologySync()');assert.equal(f.run('ecologyEngine.previous'),null);
});
test('movement and stride cross previous/current segment boundary without stop-start easing',()=>{
    const f=fixture();f.run('applyEcologyPreset("sanctuary");tickBiosphere();tickBiosphere()');
    f.run(`const rec=ecologyRecord(animals[0]),oldSegment=ecologyEngine.previous.items.get(rec.id),newSegment=ecologyEngine.items.get(rec.id);
        Object.assign(oldSegment,{px:0,x:2,pz:0,z:0,pstride:0,stride:2});
        Object.assign(newSegment,{px:2,x:4,pz:0,z:0,pstride:2,stride:4});
        const sample=t=>Ecology.pose(ecologyEngine,rec,t,()=>0,true)`);
    for(let n=0;n<=8;n++){
        const t=1+n/4;
        assert.equal(f.run('sample('+t+').x'),n/2);
        assert.equal(f.run('sample('+t+').stride'),n/2);
    }
});
test('routine camera saves coalesce at idle; immediate saves cancel queued work',()=>{
    const pending=new Map();let seq=0;
    const f=fixture(new Map(),{requestIdleCallback:(fn,opts)=>{assert.equal(opts.timeout,800);pending.set(++seq,fn);return seq;},cancelIdleCallback:id=>pending.delete(id)});
    f.run('jumpToFeed(0);saveGame();for(let i=0;i<5;i++)tickBiosphere()');
    const key=f.run('SAVE_KEY');assert.equal(pending.size,1);assert.equal(JSON.parse(f.storage.get(key)).parkSeconds,0);
    f.run('queueRoutineSave()');assert.equal(pending.size,1);
    const stale=[...pending.values()][0];
    f.run('saveGame()');assert.equal(pending.size,0);assert.equal(JSON.parse(f.storage.get(key)).parkSeconds,5);
    f.run('for(let i=0;i<5;i++)tickBiosphere()');assert.equal(pending.size,1);stale();
    assert.equal(JSON.parse(f.storage.get(key)).parkSeconds,5);
    const [id,fn]=[...pending.entries()][0];pending.delete(id);fn();
    assert.equal(JSON.parse(f.storage.get(key)).parkSeconds,10);
    assert.equal(f.run('routineSaveHandle'),null);
});
test('adaptive render scale responds to sustained slow frames without changing quality or state',()=>{
    const f=fixture();const saved=f.run('JSON.stringify(snapshotGame())');
    f.run("Habitat3D.setQuality('high');Habitat3D.resetFramePacing(true);for(let i=0;i<150;i++)Habitat3D.observeFrame(i*50)");
    assert.ok(f.run('Habitat3D.renderScale()')<=.76);assert.ok(f.run('Habitat3D.renderScale()')>=.60);
    assert.equal(f.run('Habitat3D.getQuality()'),'high');assert.equal(f.run('JSON.stringify(snapshotGame())'),saved);
    f.run("Habitat3D.resetFramePacing();for(let i=0;i<900;i++)Habitat3D.observeFrame(i*16)");
    assert.ok(f.run('Habitat3D.renderScale()')>.60);assert.ok(f.run('Habitat3D.renderScale()')<=1);
    f.run("Habitat3D.setQuality('low')");assert.equal(f.run('Habitat3D.renderScale()'),1);
});
test('live camera ticks leave hidden roster/census/finance DOM untouched and refresh on entry',()=>{
    const f=fixture();const grid=f.ids.masterRosterGrid.children[0],pad=f.ids.paddocksContainer.children[0],row=f.ids.businessStaffRows.children[0];
    f.run("jumpToFeed(0);for(let i=0;i<30;i++)tickBiosphere()");
    assert.equal(f.ids.masterRosterGrid.children[0],grid);assert.equal(f.ids.paddocksContainer.children[0],pad);
    assert.equal(f.ids.businessStaffRows.children[0],row);assert.equal(f.frames.size,1);
    f.run("switchTab('biosphere')");assert.notEqual(f.ids.masterRosterGrid.children[0],grid);assert.equal(f.frames.size,0);
    f.run("switchTab('business')");assert.match(f.ids.businessCash.textContent,/^\$/);
});
test('ecology options and state persist; legacy saves default safely and invalid settings are rejected',()=>{
    const f=fixture();f.run("applyEcologyPreset('sanctuary');tickBiosphere();tickBiosphere();saveGame()");
    assert.equal(f.run('ecologySettings.pursuit'),false);assert.equal(f.ids.ecologyPreset.value,'sanctuary');
    const restored=fixture(f.storage);assert.equal(restored.run('ecologyEngine.time'),2);assert.equal(restored.run('ecologySettings.pursuit'),false);
    assert.equal(restored.run('ecologyEngine.items.size'),1);assert.equal(restored.run('parkSeconds'),2);
    assert.throws(()=>restored.run('validateGame({...snapshotGame(),ecology:{settings:{enabled:true}}})'),/Invalid ecology settings/);
    assert.equal(restored.run("(()=>{const s=snapshotGame();delete s.ecology;return validateGame(s).options.pursuit})()"),true);
    restored.run("setEcologyOption('pursuit',true)");
    assert.equal(restored.ids.ecologyPreset.value,'custom');
});
test('containment desk starts a genuine drill, preserves actual location and recovers after reload',()=>{
    const f=fixture();f.run("applyEcologyPreset('sanctuary');startContainmentDrill()");
    assert.match(f.ids.securityIncident.textContent,/DRILL/);assert.equal(f.run("containmentState.incident.home"),f.run("animals[0].paddock"));
    assert.equal(f.run("moveAnimal(animals[0],animals[0].zone,animals[0].paddock)"),false);
    f.run("for(let i=0;i<220&&containmentState.incident.phase!=='loose';i++)tickBiosphere();saveGame()");
    assert.equal(f.run("containmentState.incident.phase"),'loose');assert.notEqual(f.run("actualPaddock(animals[0])"),f.run("animals[0].paddock"));assert.match(f.ids.securityLocation.textContent,/Actual:/);
    const g=fixture(f.storage);assert.equal(g.run('containmentState.incident.phase'),'loose');assert.equal(g.ids.securityDispatch.disabled,false);
    g.run("dispatchContainment();for(let i=0;i<500&&containmentState.incident;i++)tickBiosphere();saveGame()");
    assert.equal(g.run('containmentState.recovered'),1);assert.equal(g.run('containmentState.incident'),null);
    assert.equal(g.run("actualPaddock(animals[0])"),g.run("animals[0].paddock"));
    const h=fixture(g.storage);assert.equal(h.run('containmentState.recovered'),1);assert.equal(h.run('containmentState.options.mortality'),false);
    assert.throws(()=>h.run("validateGame({...snapshotGame(),containment:{...snapshotGame().containment,options:{frequency:'extreme',mortality:true}}})"),/Invalid containment settings/);
});
test('manual ranger controls are disabled until deployed; waypoint, steer, scan and hold persist across load',()=>{
    const f=fixture();f.run("applyEcologyPreset('sanctuary');startContainmentDrill();dispatchContainment('manual')");
    assert.ok(f.ids.securityFieldScan.disabled);f.run("for(let i=0;i<250&&containmentState.incident.team.staged;i++)tickBiosphere()");
    assert.equal(f.run('containmentState.incident.search.mode'),'manual');assert.equal(f.ids.securityFieldCell4.disabled,false);
    f.run("securityWaypoint(4);securitySteer(1,0);securityScan();saveGame()");assert.equal(f.run('containmentState.incident.search.command'),'steer');
    const g=fixture(f.storage);assert.equal(g.run('containmentState.incident.search.command'),'steer');assert.ok(g.run('containmentState.incident.search.scanRequest'));
    g.run("securityHold();setRangerSafety('humanInjuries',true);setRangerSafety('humanMortality',true);saveGame()");
    assert.equal(g.run('containmentState.incident.search.command'),'hold');assert.ok(g.run('containmentState.options.humanMortality'));
    g.run("applyEcologyPreset('sanctuary')");assert.equal(g.run('containmentState.options.humanInjuries'),false);assert.equal(g.run('containmentState.options.humanMortality'),false);
});
test('an empty saved park is not reseeded after an optional encounter loss',()=>{
    const f=fixture();f.run("Containment.recordDeath(containmentState,ecologyRecord(animals[0]),parkSeconds,'contact');animals=[];ecologySync();saveGame()");
    const g=fixture(f.storage);assert.equal(g.run('animals.length'),0);assert.equal(g.run('containmentState.losses'),1);
});
test('real predator encounter damage is nonfatal unless mortality is explicitly enabled',()=>{
    for(const lethal of [false,true]){
        const f=fixture();
        f.run(`const wet=sectorList[4];const pred=makeAnimal(speciesFor(4),wet,'Paddock Alpha',12),prey=makeAnimal(speciesFor(3),wet,'Paddock Beta',12);pred.hunger=90;prey.health=18;animals.push(pred,prey);ecologySync();
        Containment.start(containmentState,ecologyRecord(pred),securityPads()[4],parkSeconds,false);
        containmentState.incident.phase='loose';containmentState.incident.pad='Paddock Beta';ecologySync();
        Object.assign(ecologyEngine.items.get(pred.id),{x:-9.5,z:0,px:-9.5,pz:0,thirst:10,energy:95,mode:'roam',cooldown:0});
        Object.assign(ecologyEngine.items.get(prey.id),{x:1,z:0,px:1,pz:0,thirst:10,energy:95,mode:'roam',cooldown:0});
        setEcologyOption('injuries',true);setContainmentMortality(${lethal});for(let i=0;i<25;i++)tickBiosphere();`);
        assert.equal(f.run('animals.some(a=>a.id===prey.id)'),!lethal);
        assert.equal(f.run('containmentState.losses'),lethal?1:0);
        if(!lethal)assert.equal(f.run('prey.health'),5);
    }
});
test('land assignments separate predator and prey and collision remains active with needs disabled',()=>{
    const f=fixture();
    f.run("const wet=sectorList[4];animals.push(makeAnimal(speciesFor(4),wet,'Paddock Alpha',12));animals.push(makeAnimal(speciesFor(3),wet,'Paddock Beta',12));ecologySync()");
    assert.equal(f.run("safeAssignment(speciesFor(3),wet,'Paddock Alpha')"),false);
    assert.equal(f.run("safeAssignment(speciesFor(4),wet,'Paddock Alpha')"),true);
    assert.equal(f.run("safeAssignment(speciesFor(6),wet,'Paddock Alpha')"),false);
    assert.equal(f.run("moveAnimal(animals.at(-1),wet,'Paddock Alpha')"),false);
    assert.equal(f.run("moveAnimal(animals.at(-1),wet,'Paddock Gamma')"),true);
    f.run("setEcologyOption('enabled',false);tickBiosphere();tickBiosphere()");
    assert.ok(f.run("ecologyPose(animals[0],speciesFor(1),parkSeconds+.7).collisionRadius>0"));
    assert.equal(f.run('ecologyEngine.time'),2);
});
test('rig upgrade synchronizes both resource balances and all metrics',()=>{
    run('upgradeDrillRig()'); assert.equal(run('drillLevel'),2);assert.equal(run('amber'),150);
    assert.equal(ids.miningAmberCount.textContent,'150');assert.equal(ids.drillTier.textContent,'Level 2');
    assert.equal(ids.tierTime.textContent,'35s');assert.equal(ids.tierPayload.textContent,'2.0x');
});
test('scaled mining click awards shards; correct rare class; not overfilled',()=>{
    run('switchTab("miningScreen"); startMiningDrill()');
    assert.equal(run('miningActive'),true);
    assert.ok(run('miningNodes.every(n=>n.isRare === ["Epic","Apex"].includes(baseSpecies.find(d=>d.name===n.dinoName).rarity))'));
    run('miningNodes=[{x:600,y:250,radius:10,isRare:false,dinoName:"Stegosaurus"}]; genomeVault.Stegosaurus.count=14');
    ids.miningCanvas.onclick({clientX:310,clientY:145});
    assert.equal(run('genomeVault.Stegosaurus.count'),15);assert.equal(run('getUnlockedDinos().length'),2);
    assert.equal(run('amber'),160);assert.equal(run('dna'),510);
});
test('miss penalty, cooldown, session ends on any navigation',()=>{
    run('miningNodes=[{x:500,y:200,radius:10,isRare:false,dinoName:"Triceratops"}];mineAt(0,0)');
    assert.equal(run('drillStability'),83);
    run('coolDownDrill();mineAt(0,0);coolDownDrill()');assert.equal(run('drillStability'),83);
    run('switchTab("genomeVault")');assert.equal(run('miningActive'),false);
    assert.equal(intervals.size,1);assert.equal(frames.size,0);
});
test('create paddock and synchronize sector, title and dropdown',()=>{
    run('openSectorDetail(sectorList[0]);createPaddock();jumpToFeed(0);reassignPaddockFromTelemetry("Paddock 5")');
    assert.equal(ids.telemetryPaddockSelect.value,'Paddock 5');
    run('reassignSectorFromTelemetry(sectorList[2])');assert.equal(ids.telemetryPaddockSelect.value,'Paddock Alpha');
    assert.match(ids.activeFeedTitle.textContent,/Plains \/ Savannah.*Paddock Alpha/);
    run('reassignPaddockFromTelemetry("Paddock Delta")');assert.equal(ids.telemetryPaddockSelect.value,'Paddock Delta');
    run('switchTab("genetics")');assert.equal(frames.size,0);
});
test('splicing deducts correct cost and rejects duplicate trait',()=>{
    ids.wuTargetSelect.value='1';ids.wuTraitSelect.value='Cuttlefish Camouflage';
    const before=run('dna');run('executeGeneSplice()');assert.equal(run('dna'),before-30);
    assert.equal(run('animals[0].trait'),'Cuttlefish Camouflage');
    run('executeGeneSplice()');assert.equal(run('dna'),before-30);
});
test('lab requires sufficient resources and level 3 gates hybrids',()=>{
    run('breedNamedHybrid()');assert.equal(run('hybridTotal'),0);
    run('amber=1000;dna=1000;upgradeLabLevel();upgradeLabLevel()');
    assert.equal(run('labLevel'),3);assert.equal(run('amber'),700);assert.equal(run('dna'),600);
    assert.equal(ids.hybridButton.disabled,false);
    const before=run('dinoDatabase.length');run('breedNamedHybrid()');
    assert.equal(run('dinoDatabase.length'),before+1);assert.equal(run('hybridTotal'),1);
    assert.equal(run('amber'),500);assert.equal(run('dna'),300);
    assert.equal(run('getUnlockedDinos().length'),3);
    assert.equal(ids.vaultCount.textContent,'2');
});
test('fence boost and balancing update balance and power',()=>{
    const cashBefore=run('businessState.cash'),amberBefore=run('amber');run('boostClimateVoltage(1)');assert.equal(run('zoneVoltages[0]'),20000);assert.equal(run('amber'),amberBefore);assert.equal(run('businessState.cash'),cashBefore-120);
    assert.match(ids.zone1Voltage.textContent,/20,000/);run('balanceGrid()');assert.equal(run('zoneVoltages[0]'),10000);
});
test('hatchery unlocks genomes separately; reserves capacity and hatches individual eggs',()=>{
    const before=run('animals.length');
    run('switchTab("hatchery")');
    ids.hatchSpecies.value='1';run('updateHatcheryDestination(true)');
    const cost=run('hatchCost(speciesFor(1))');const funds=run('amber'), genes=run('dna');
    run('startIncubation()');assert.equal(run('animals.length'),before);
    assert.equal(run('eggs.length'),1);assert.equal(run('amber'),funds-cost.amber);assert.equal(run('dna'),genes-cost.dna);
    const egg=run('eggs[0]');assert.ok(run('occupancy(eggs[0].zone,eggs[0].paddock)')>=1);
    run('eggs[0].remaining=1;tickBiosphere()');assert.equal(run('eggs.length'),0);assert.equal(run('animals.length'),before+1);
    assert.notEqual(run('animals[0].id'),run('animals[1].id'));assert.equal(run('stage(animals[1])'),'Juvenile');
});
test('care and growth affect only the selected individual, incompatible transfer rejected',()=>{
    run('jumpToFeed(1); animals[1].hunger=70; animals[0].hunger=20;triggerDinoMood("feed")');
    assert.equal(run('animals[1].hunger'),25);assert.equal(run('animals[0].hunger'),20);
    const originalZone=run('animals[1].zone');run('reassignSectorFromTelemetry(sectorList[6])');assert.equal(run('animals[1].zone'),originalZone);
    run('animals[1].ageDays=2;updateNeeds(animals[1])');assert.equal(run('stage(animals[1])'),'Adolescent');
    run('animals[1].ageDays=7;updateNeeds(animals[1])');assert.equal(run('stage(animals[1])'),'Adult');
});
test('legacy v8.8 save migrates each unlocked species as an adult, not all locked entries',()=>{
    const legacy=run('snapshotGame()');legacy.version=1;legacy.shards=legacy.shards.slice(0,50);legacy.specimens=legacy.specimens.filter(x=>x.id<1001);delete legacy.animals;delete legacy.eggs;
    const map=new Map([['isla-terminal-v88-save',JSON.stringify(legacy)]]);
    const migrated=fixture(map);
    assert.equal(migrated.run('animals.length'),migrated.run('getUnlockedDinos().length'));
    assert.equal(migrated.run('animals.every(a=>stage(a)==="Adult")'),true);
    assert.equal(map.get('isla-terminal-v88-save'),JSON.stringify(legacy));
    assert.ok(map.has('isla-terminal-v118-save'));
});
test('incubation reservation and progress survive a reload',()=>{
    run('amber=500;dna=500;switchTab("hatchery")');ids.hatchSpecies.value='1';run('updateHatcheryDestination(true);startIncubation();tickBiosphere();saveGame()');
    assert.equal(run('eggs.length'),1);
    const reload=fixture(storage);
    assert.equal(reload.run('eggs.length'),1);assert.equal(reload.run('eggs[0].remaining'),run('eggs[0].remaining'));
    assert.equal(reload.run('animals.length'),run('animals.length'));
    assert.equal(reload.run('occupancy(eggs[0].zone,eggs[0].paddock)'),run('occupancy(eggs[0].zone,eggs[0].paddock)'));
});
test('capacity limits include egg reservations and prevent overcrowded transfers',()=>{
    run('const roomZone=sectorList[0],roomPad="Paddock Gamma";while(occupancy(roomZone,roomPad)<capacity(roomZone))animals.push(makeAnimal(speciesFor(1),roomZone,roomPad));');
    const before=run('animals[0].paddock');assert.equal(run('moveAnimal(animals[0],roomZone,roomPad)'),false);
    assert.equal(run('animals[0].paddock'),before);
});
test('save and reload restores mutable state and hybrids',()=>{
    run('saveGame()');
    const reload=fixture(storage);
    for(const expr of ['amber','dna','drillLevel','labLevel','hybridTotal','splicedTotal','animals[0].zone','animals[0].paddock','animals[0].trait','speciesFor(51).name','paddocksBySector[sectorList[0]].length','genomeVault.Stegosaurus.count'])
        assert.equal(reload.run(expr),run(expr),expr);
    assert.equal(reload.ids.vaultCount.textContent,'2');
});
test('invalid import is rejected without changing current progress',()=>{
    const before=run('amber');
    assert.throws(()=>run('validateGame({...snapshotGame(), amber:-1})'),/Invalid/);
    assert.throws(()=>run('validateGame({...snapshotGame(), animals:snapshotGame().animals.map((d,i)=>i===0?{...d,paddock:"<img>"}:d)})'),/Invalid/);
    assert.equal(run('amber'),before);
});
test('illustrated feed remains usable when WebGL is unavailable',()=>{
    const fail=fixture(new Map(),{console:{warn:()=>{}}});
    fail.ids.opticRenderMode.value='3d';fail.run('jumpToFeed(0)');
    assert.equal(fail.ids.opticRenderMode.value,'artwork');
    assert.equal(fail.ids.habitatCanvas.hidden,true);
    assert.equal(fail.ids.uniqueOpticCanvas.hidden,false);
    assert.equal(fail.ids.habitatCameraControls.disabled,true);
    assert.match(fail.ids.habitatRendererStatus.textContent,/3D unavailable/);
    assert.equal(fail.frames.size,1);
    fail.run('switchTab("sectors")');assert.equal(fail.frames.size,0);
});
const THREE=require('../vendor/three.min.js');
test('all eight habitats contain finite, bounded, seeded Three.js geometry',()=>{
    const H=run('Habitat3D');
    function signature(world){
        return world.scene.children.filter(o=>o.isInstancedMesh).map(o=>Array.from(o.instanceMatrix.array.slice(0,80)).join(',')).join('|');
    }
    for(let i=0;i<8;i++){
        const a=H.createScene(THREE,i,'Paddock Alpha'), b=H.createScene(THREE,i,'Paddock Alpha'), c=H.createScene(THREE,i,'Paddock Beta');
        assert.equal(a.profile,i);assert.ok(a.scene.isScene);
        assert.ok(a.scene.fog.isFogExp2);
        const instanced=a.scene.children.filter(o=>o.isInstancedMesh);
        assert.ok(instanced.length>=3);
        const count=instanced.reduce((n,o)=>n+o.count,0);
        assert.ok(count>200&&count<35000);
        for(const obj of instanced)assert.ok(obj.instanceMatrix.array.every(Number.isFinite));
        assert.equal(signature(a),signature(b));assert.notEqual(signature(a),signature(c));
        const terrain=a.scene.children.find(o=>o.geometry?.type==='PlaneGeometry');
        assert.ok(terrain.geometry.attributes.position.array.every(Number.isFinite));
        assert.ok(a.ripples.length>0);
        [a,b,c].forEach(world=>H.disposeScene(world.scene));
    }
});
test('specimen routes are deterministic, respect stages of flight or swimming, and stay within the enclosure',()=>{
    const H=run('Habitat3D'), animal={id:29,health:100,stress:0};
    const start=H.specimenPose(animal,'longneck',0,0);
    assert.deepEqual(start,H.specimenPose(animal,'longneck',0,0));
    assert.notEqual(start.x,H.specimenPose(animal,'longneck',0,20).x);
    for(const t of [0,10,100,1000,10000000]){
        const land=H.specimenPose(animal,'longneck',0,t),water=H.specimenPose(animal,'aquatic',6,t),air=H.specimenPose(animal,'pterosaur',5,t);
        assert.ok(Math.max(Math.abs(land.x),Math.abs(land.z))<78);
        assert.ok(Math.abs(land.y-H.groundHeight(0,land.x,land.z)-.08)<.0001);
        assert.equal(water.aquatic,true);assert.ok(water.y>-5&&water.y<7.5);
        assert.equal(air.airborne,true);assert.ok(air.y>18&&air.y<28);
    }
});
test('3D camera modes, zoom, paddock transfers, cohabitants and cleanup work with real Three.js scene objects',()=>{
    let last, renders=0, disposals=0;const ratios=[];
    class MockRenderer {
        constructor(){this.renderLists={dispose(){disposals++}};}
        setPixelRatio(v){ratios.push(v);} setSize(){} render(scene,camera){last={scene,camera,position:camera.position.clone(),quaternion:camera.quaternion.clone()};renders++;}
    }
    function MockImage(){this.complete=true;this.naturalWidth=1448;this.naturalHeight=1086;}
    const f=fixture(new Map(),{THREE:{...THREE,WebGLRenderer:MockRenderer},Image:MockImage});
    f.ids.opticRenderMode.value='3d';f.run('jumpToFeed(0)');
    assert.ok(renders>0);assert.equal(f.ids.habitatCanvas.hidden,false);assert.equal(f.ids.uniqueOpticCanvas.hidden,true);
    assert.equal(last.scene.children.filter(o=>o.isSprite).length,1);
    const first=last.scene;const pos=last.position;
    const initialRatio=ratios.at(-1);f.run('for(let i=0;i<150;i++)Habitat3D.observeFrame(i*50);Habitat3D.draw(activeAnimal(),2)');
    assert.equal(last.scene,first);assert.ok(ratios.at(-1)<initialRatio);assert.match(f.ids.habitatRendererStatus.textContent,/AUTO RES/);
    f.run('Habitat3D.setCamera("fixed");Habitat3D.draw(activeAnimal(),10)');
    assert.notDeepEqual(last.position,pos);
    const fixed=last.position;
    f.run('Habitat3D.setCamera("action");Habitat3D.draw(activeAnimal(),12)');
    assert.match(f.ids.habitatRendererStatus.textContent,/DIRECTOR:/);
    assert.notDeepEqual(last.position,fixed);
    f.run('Habitat3D.setCamera("tracking");Habitat3D.draw(activeAnimal(),13)');
    assert.doesNotMatch(f.ids.habitatRendererStatus.textContent,/DIRECTOR:/);
    f.run('Habitat3D.rotate(.35);Habitat3D.setZoom(1.5);Habitat3D.draw(activeAnimal(),10)');
    assert.notDeepEqual(last.position,fixed);assert.equal(f.ids.habitatCameraMode.value,'orbit');
    f.run('Habitat3D.setCamera("overview");Habitat3D.setNight(true);Habitat3D.draw(activeAnimal(),10)');
    assert.ok(f.ids.habitatCanvas.classList.contains('night-optics'));
    assert.equal(f.ids.habitatTargetMarker.hidden,false);assert.match(f.ids.habitatTargetMarker.style.width,/%$/);
    f.run('animals.push(makeAnimal(speciesFor(1),animals[0].zone,animals[0].paddock));Habitat3D.draw(activeAnimal(),10)');
    const sprites=last.scene.children.filter(o=>o.isSprite);
    assert.equal(sprites.length,2);assert.ok(sprites[0].visible&&sprites[1].visible);
    assert.ok(sprites[0].scale.x>sprites[1].scale.x);
    f.run('moveAnimal(animals[1],animals[1].zone,"Paddock Beta");Habitat3D.draw(activeAnimal(),10)');
    assert.equal(last.scene.children.filter(o=>o.isSprite).length,1);
    f.run('moveAnimal(animals[0],animals[0].zone,"Paddock Beta");Habitat3D.draw(activeAnimal(),10)');
    assert.notEqual(last.scene,first);assert.ok(disposals>0);
    assert.equal(last.scene.children.filter(o=>o.isSprite).length,2);
    f.ids.habitatCanvas.events.webglcontextlost({preventDefault(){}});
    assert.equal(f.ids.opticRenderMode.value,'artwork');
    assert.match(f.ids.habitatRendererStatus.textContent,/context lost/);assert.equal(f.ids.habitatTargetMarker.hidden,true);
    f.run('switchTab("sectors")');assert.equal(f.frames.size,0);
});
test('tight atlas framing preserves anatomy, stage scale and anchor for every artwork cell',()=>{
    const H=run('Habitat3D'),types=['longneck','raptor','ceratopsian','trex','stegosaur','hadrosaur','ankylosaur','flocky','aquatic','pterosaur','baryonyx','spinosaurus'];
    types.forEach((type,cell)=>{
        const pose={airborne:type==='pterosaur',aquatic:type==='aquatic'};
        const adult=H.specimenFrame(type,cell,'Adult',pose),juvenile=H.specimenFrame(type,cell,'Juvenile',pose);
        assert.ok(adult.u0>=0&&adult.u1<=1&&adult.u0<adult.u1);
        assert.ok(adult.v0>=0&&adult.v1<=1&&adult.v0<adult.v1);
        assert.ok(Math.abs(adult.width/adult.height-(adult.u1-adult.u0)/(adult.v1-adult.v0))<1e-9);
        assert.ok(Math.abs(juvenile.width/adult.width-.47)<1e-9);
        assert.equal(adult.anchor,pose.airborne||pose.aquatic?.5:.015);
    });
});
test('camera detects a direct obstruction and rejects a camera inside a solid object',()=>{
    const H=run('Habitat3D'),T=THREE;
    const world={profile:0,obstacles:[new T.Box3(new T.Vector3(-1.5,-1,2),new T.Vector3(1.5,10,20))]};
    const focus={pose:{x:0,y:.2,z:0},width:4,height:4,anchor:.015};
    const aim=H.cameraAim(T,focus);
    assert.equal(H.rayClear(world,new T.Vector3(0,3,8),aim),false);
    assert.equal(H.visibility(T,world,focus,new T.Vector3(0,3,3),aim),0);
    const result=H.resolveSpecimenCamera(T,world,focus,0,1,'tracking',16/9);
    assert.equal(result.score,5);assert.ok(result.adjusted);
    assert.equal(H.visibility(T,world,focus,result.position,result.aim),5);
    assert.ok(Math.abs(result.position.x)>1.5);
});
test('cached camera framing uses one validated candidate and abandons newly blocked positions',()=>{
    const H=run('Habitat3D'),T=THREE,world={profile:0,obstacles:[]};
    const focus={pose:{x:0,y:.2,z:0},width:4,height:4,anchor:.015};
    const first=H.resolveSpecimenCamera(T,world,focus,0,1,'tracking',16/9);
    assert.equal(first.score,5);
    const repeat=H.resolveSpecimenCamera(T,world,focus,0,1,'tracking',16/9,first.angle,first.hint);
    assert.equal(repeat.probes,1);assert.equal(repeat.score,5);
    const p=repeat.position;
    world.obstacles.push(new T.Box3(p.clone().addScalar(-1),p.clone().addScalar(1)));
    const adjusted=H.resolveSpecimenCamera(T,world,focus,0,1,'tracking',16/9,repeat.angle,repeat.hint);
    assert.equal(adjusted.score,5);assert.ok(adjusted.probes>1);
    assert.equal(H.visibility(T,world,focus,adjusted.position,adjusted.aim),5);
});
test('6,144 seeded tracking/orbit combinations keep all five sight rays clear and the sprite framed',()=>{
    const H=run('Habitat3D'),T=THREE;
    const types=[['longneck',0],['trex',3],['ceratopsian',2],['trex',3],['baryonyx',10],['pterosaur',9],['aquatic',8],['tundra',1]];
    let scenarios=0,adjusted=0;
    for(let zone=0;zone<8;zone++)for(const paddock of ['Paddock Alpha','Paddock Beta','Paddock Gamma','Paddock Delta']){
        const world=H.createScene(T,zone,paddock);
        try{
            assert.ok(world.obstacles.length>0);
            const [type,cell]=types[zone];
            for(const id of [1,2,19,41])for(const lifeStage of ['Adult','Juvenile'])for(const seconds of [0,12,36,65])for(const mode of ['tracking','orbit'])for(const zoom of [.7,1,1.65]){
                const pose=H.specimenPose({id},type,zone,seconds);
                const focus={pose,...H.specimenFrame(type,cell,lifeStage,pose)};
                const label=`${zone}/${paddock}/${id}/${lifeStage}/${seconds}/${mode}/${zoom}`;
                const result=H.resolveSpecimenCamera(T,world,focus,.72+id/12,zoom,mode,16/9);
                assert.equal(result.score,5,label);
                assert.ok(!world.obstacles.some(box=>box.containsPoint(result.position)),label);
                const bounds=H.screenFrame(T,focus,result.position,result.aim,16/9);
                assert.ok(bounds.left>=-.95&&bounds.right<=.95&&bounds.bottom>=-.90&&bounds.top<=.90,label);
                assert.ok(Math.max(Math.abs(result.position.x),Math.abs(result.position.z))<world.extent,label);
                if(zone===6)assert.ok(result.position.y<=6.5,label);
                if(zone===5)assert.ok(result.position.y<=39.25,label);
                scenarios++;if(result.adjusted)adjusted++;
                // At the default zoom both wide camera modes fit the specimen.
                if(mode==='tracking'&&zoom===1){
                    for(const wide of ['fixed','overview']){
                        const cam=H.wideCamera(T,world,wide,1),b=H.screenFrame(T,focus,cam.position,cam.aim,16/9,cam.fov);
                        assert.ok(b.left>-1&&b.right<1&&b.bottom>-1&&b.top<1,label+' '+wide);
                    }
                }
            }
        }finally{H.disposeScene(world.scene);}
    }
    assert.equal(scenarios,6144);assert.ok(adjusted>0);
    console.log(`  ${scenarios} frame checks; ${adjusted} adjusted camera angles/distances.`);
});
test('PBR presets keep all eight habitat layouts and collision proxies invariant while scaling geometry and shadows',()=>{
    const H=run('Habitat3D'),P=run('EnvironmentPBR'),T=THREE;
    for(let zone=0;zone<8;zone++){
        const worlds=['low','medium','high','ultra'].map(q=>H.createScene(T,zone,'Paddock Alpha',q));
        try{
            const signature=w=>w.obstacles.map(b=>[...b.min.toArray(),...b.max.toArray()]);
            const count=w=>w.scene.children.filter(o=>o.isInstancedMesh&&o.name.startsWith('PBR foliage:')).reduce((sum,o)=>sum+o.count,0);
            const terrain=w=>w.scene.getObjectByName('PBR terrain');
            for(const [i,w] of worlds.entries()){
                const q=P.presets[w.quality],mesh=terrain(w);
                assert.deepEqual(signature(w),signature(worlds[0]));
                assert.equal(mesh.geometry.attributes.position.count,(w.groundSegments+1)**2);
                assert.ok(mesh.material.isMeshStandardMaterial&&mesh.material.map.isTexture);
                assert.equal(mesh.material.map.colorSpace,T.SRGBColorSpace);
                assert.equal(Boolean(mesh.material.normalMap),q.normal);
                assert.equal(Boolean(mesh.material.roughnessMap),q.normal);
                if(q.normal)assert.equal(mesh.material.normalMap.colorSpace,T.NoColorSpace);
                assert.equal(w.sun.castShadow,Boolean(q.shadow)&&zone!==6);
                if(w.sun.castShadow)assert.equal(w.sun.shadow.mapSize.x,q.shadow);
                assert.equal(mesh.receiveShadow,Boolean(q.shadow));
                assert.equal(Boolean(w.scene.environment),q.sky);
                const water=w.scene.getObjectByName('PBR water');
                assert.ok(water?.material.isMeshPhysicalMaterial&&water.material.normalMap.isTexture);
                assert.equal(water.material.ior,1.333);
                const cards=w.scene.children.filter(o=>o.name.startsWith('PBR foliage:'));
                assert.ok(cards.length>0&&cards.every(o=>o.geometry.type==='PlaneGeometry'&&o.material.alphaTest>0&&!o.material.transparent));
                assert.ok(count(w)>0);
                if(i)assert.ok(count(w)>=count(worlds[i-1]));
                const type=zone===5?'pterosaur':zone===6?'aquatic':'longneck',cell=zone===5?9:zone===6?8:0;
                const pose=H.specimenPose({id:19},type,zone,12),focus={pose,...H.specimenFrame(type,cell,'Adult',pose)};
                const cam=H.resolveSpecimenCamera(T,w,focus,1,1.65,'tracking',16/9);
                assert.equal(cam.score,5);
            }
            assert.ok(count(worlds[3])>count(worlds[0]));
            const medium=worlds[1],day=medium.sun.intensity,env=terrain(medium).material.envMapIntensity;
            P.animate(medium,100,true);
            assert.ok(medium.sun.intensity<day&&medium.scene.backgroundIntensity<1);
            assert.ok(terrain(medium).material.envMapIntensity<env);
            assert.equal(medium.windMaterials[0].userData.wind.value,100);
            assert.notEqual(medium.waterMap.offset.x,0);
            P.animate(medium,101,false);assert.equal(medium.sun.intensity,day);
            assert.equal(terrain(medium).material.envMapIntensity,env);
            let disposed=0;medium.scene.environment.addEventListener('dispose',()=>disposed++);
            H.disposeScene(medium.scene);assert.equal(disposed,1);
        }finally{worlds.forEach(w=>H.disposeScene(w.scene));}
    }
});
test('original atlases load locally; image-derived color, normal, roughness and alpha cutouts are created',()=>{
    const imgs=[];
    function MockImage(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;imgs.push(this);}
    const canvasContext={drawImage(){},getImageData(x,y,w,h){
        const data=new Uint8ClampedArray(w*h*4);
        for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
            const i=(yy*w+xx)*4;data[i]=xx%256;data[i+1]=yy%256;data[i+2]=100;data[i+3]=xx>5&&xx<w-5&&yy>5&&yy<h-5?255:0;
        }return {data};
    }};
    const f=fixture(new Map(),{Image:MockImage,canvasContext}),P=f.run('EnvironmentPBR');
    assert.equal(P.state().key,'--');
    const s=imgs.find(i=>i.src==='assets/pbr-surface-atlas.webp'),v=imgs.find(i=>i.src==='assets/pbr-foliage-atlas.webp');
    assert.ok(s&&v);
    Object.assign(s,{complete:true,naturalWidth:1254,naturalHeight:1254});
    assert.equal(P.state().key,'s-');
    Object.assign(v,{complete:true,naturalWidth:1536,naturalHeight:1024});
    assert.equal(P.state().label,'PBR TEXTURES');
    const q=P.presets.medium,surface=P.surfaceMaterial(THREE,0,q),leaf=P.foliageMaterial(THREE,0,q);
    assert.ok(surface.map.isCanvasTexture&&leaf.map.isCanvasTexture);
    assert.equal(surface.normalMap.flipY,true);
    assert.equal(surface.roughnessMap.colorSpace,THREE.NoColorSpace);
    assert.ok(leaf.map.image.width<384&&leaf.map.image.height<384);
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>'};leaf.onBeforeCompile(shader);
    assert.equal(shader.uniforms.habitatWindTime,leaf.userData.wind);
    assert.match(shader.vertexShader,/USE_INSTANCING/);
    for(const mat of [surface,leaf]){for(const val of Object.values(mat))if(val?.isTexture)val.dispose();mat.dispose();}
    for(const asset of ['pbr-surface-atlas.webp','pbr-foliage-atlas.webp']){
        const bytes=fs.readFileSync(path.join(root,'assets',asset));
        assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
        assert.equal(bytes.readUInt32LE(4)+8,bytes.length);
        if(asset.includes('foliage')){assert.equal(bytes.toString('ascii',12,16),'VP8X');assert.ok(bytes[20]&16);}
    }
});
test('changing and reloading graphics preferences rebuilds optics without changing the park save',()=>{
    let last,renderer,cleanup=0;
    class MockRenderer {
        constructor(){renderer=this;this.shadowMap={enabled:false};this.renderLists={dispose(){cleanup++}};}
        setPixelRatio(value){this.ratio=value;}setSize(w,h){this.size=[w,h];}render(scene){last=scene;}
    }
    const stored=new Map(),f=fixture(stored,{THREE:{...THREE,WebGLRenderer:MockRenderer},devicePixelRatio:2});
    f.ids.opticRenderMode.value='3d';f.run('jumpToFeed(0);saveGame()');
    const gameKey=f.run('SAVE_KEY'),game=stored.get(gameKey);
    assert.equal(f.run('Habitat3D.getQuality()'),'medium');
    assert.equal(f.ids.habitatGraphicsQuality.value,'medium');
    const first=last;let disposed=0;first.getObjectByName('PBR terrain').material.map.addEventListener('dispose',()=>disposed++);
    for(const name of ['low','high','ultra','medium']){
        f.run('Habitat3D.setQuality("'+name+'"); Habitat3D.draw(activeAnimal(),12)');
        assert.equal(f.ids.habitatGraphicsQuality.value,name);
        assert.equal(stored.get('isla-optics-quality-v92'),name);assert.equal(stored.get(gameKey),game);
        const q=f.run('EnvironmentPBR.presets.'+name);
        assert.equal(renderer.ratio,q.dpr);assert.equal(renderer.shadowMap.enabled,Boolean(q.shadow));
        assert.match(f.ids.habitatRendererStatus.textContent,new RegExp(name.toUpperCase()));
    }
    assert.notEqual(last,first);assert.equal(disposed,1);assert.ok(cleanup>=4);
    f.run('Habitat3D.setQuality("ultra")');
    assert.equal(fixture(stored).run('Habitat3D.getQuality()'),'ultra');
    f.run('Habitat3D.setQuality("invalid")');assert.equal(f.run('Habitat3D.getQuality()'),'medium');
    f.run('switchTab("sectors")');assert.equal(f.frames.size,0);
});
test('all 68 immutable genome IDs have distinct padded alpha cells in nine original WebP atlases',()=>{
    const art=run('SpecimenArt'),species=run('baseSpecies');
    const seen=new Set();
    for(const s of species){
        const a=art.lookup(s),uv=art.coordinates(a);
        assert.equal(a.id,s.id);assert.ok(a.unique);
        const expected=s.id>=1001?{sheet:6+Math.floor((s.id-1001)/6),cell:(s.id-1001)%6}:{sheet:Math.floor((s.id-1)/9),cell:(s.id-1)%9};
        assert.equal(a.sheet,expected.sheet);assert.equal(a.cell,expected.cell);
        assert.ok(!seen.has(a.file+'|'+a.cell));seen.add(a.file+'|'+a.cell);
        assert.ok(a.bounds[0]>=10&&a.bounds[1]>=10&&a.bounds[2]<=374&&a.bounds[3]<=374);
        assert.ok(uv.u0>=0&&uv.v0>=0&&uv.u1<=1&&uv.v1<=1&&uv.width>0&&uv.height>0);
        assert.ok(uv.left>=0&&uv.top>=0&&uv.left+uv.width<=1+1e-10&&uv.top+uv.height<=1+1e-10);
        const hybrid=art.lookup({id:1000,hybrid:true,baseId:s.id,type:s.type});
        assert.equal(hybrid.key,a.key);assert.equal(hybrid.unique,false);
    }
    assert.equal(seen.size,68);
    assert.equal(art.lookup({id:51,type:'raptor'}),null);
    for(const sheet of art.sheets){
        const bytes=fs.readFileSync(path.join(root,sheet.file));
        assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,16),'WEBPVP8X');
        assert.equal(bytes.readUInt32LE(4)+8,bytes.length);assert.ok(bytes[20]&16);
        assert.equal(bytes.readUIntLE(24,3)+1,384*sheet.cols);
        assert.equal(bytes.readUIntLE(27,3)+1,384*sheet.rows);
    }
});
test('registry and hatchery switch from family fallback to species artwork, with honest hybrid labels',()=>{
    const imgs=[];
    function MockImage(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;imgs.push(this);}
    const f=fixture(new Map(),{Image:MockImage}),A=f.run('SpecimenArt');
    const s=f.run('baseSpecies[0]'),fallback=A.resolve(s);
    assert.equal(fallback.key,'family:0');assert.match(f.ids.hatchPortrait.style.backgroundImage,/prehistoric-atlas/);
    const sheet=imgs.find(x=>x.src==='assets/specimens-1.webp');
    assert.ok(sheet);Object.assign(sheet,{complete:true,naturalWidth:100,naturalHeight:100});
    assert.equal(A.resolve(s).key,'family:0'); // malformed sheet
    for(let i=1;i<=9;i++){
        const img=imgs.find(x=>x.src==='assets/specimens-'+i+'.webp');assert.ok(img);
        Object.assign(img,{complete:true,naturalWidth:1152,naturalHeight:i>=6?768:1152});img.onload();
    }
    f.run('updateHatcheryDestination();renderGenomeVault()');
    assert.equal(A.resolve(s).key,'species:1');
    assert.match(f.ids.hatchPortrait.style.backgroundImage,/specimens-1/);
    assert.equal(f.ids.genomeVaultGrid.children.length,68);
    assert.match(f.ids.genomeVaultGrid.children[49].innerHTML,/specimens-6\.webp/);
    assert.match(f.ids.genomeVaultGrid.children[49].innerHTML,/Concavenator — original species illustration/);
    const hybrid=f.run('makeHybrid(baseSpecies[3],PRIMARY_DONORS[0],SECONDARY_DONORS[0],51)');
    assert.equal(A.resolve(hybrid).key,'species:4');
    assert.match(A.portraitLabel(hybrid),/base-species illustration/);
    assert.equal(f.run('getUnlockedDinos().length'),1);
    assert.equal(f.run('animals.length'),1);
});
test('live 3D replaces fallback maps when a real species sheet loads and keeps separate per-species UVs',()=>{
    const imgs=[];let rendered;
    function MockImage(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;imgs.push(this);}
    class MockRenderer{constructor(){this.renderLists={dispose(){}};}setPixelRatio(){}setSize(){}render(scene){rendered=scene;}}
    const f=fixture(new Map(),{Image:MockImage,THREE:{...THREE,WebGLRenderer:MockRenderer}});
    const old=imgs.find(x=>x.src==='assets/prehistoric-atlas.png');
    Object.assign(old,{complete:true,naturalWidth:1448,naturalHeight:1086});
    f.ids.opticRenderMode.value='3d';f.run('jumpToFeed(0)');
    const sprite=rendered.children.find(o=>o.isSprite),oldMap=sprite.material.map;
    assert.equal(oldMap.image,old);let disposed=0;oldMap.addEventListener('dispose',()=>disposed++);
    const sheet=imgs.find(x=>x.src==='assets/specimens-1.webp');
    Object.assign(sheet,{complete:true,naturalWidth:1152,naturalHeight:1152});
    f.run('Habitat3D.draw(activeAnimal(),10)');
    assert.equal(sprite.material.map.image,sheet);assert.equal(disposed,1);
    assert.match(f.ids.habitatRendererStatus.textContent,/SPECIES ART/);
    f.run('animals.push(makeAnimal(speciesFor(3),animals[0].zone,animals[0].paddock));Habitat3D.draw(activeAnimal(),10)');
    const sprites=rendered.children.filter(o=>o.isSprite);
    assert.equal(sprites.length,2);assert.notEqual(sprites[0].material.map,sprites[1].material.map);
    assert.equal(sprites[0].material.map.source,sprites[1].material.map.source);
    assert.notDeepEqual(sprites[0].material.map.offset.toArray(),sprites[1].material.map.offset.toArray());
    f.run('switchTab("sectors")');assert.equal(f.frames.size,0);
});
test('illustrated camera uses exact source crop and preserves species proportions',()=>{
    const imgs=[],draws=[];
    function MockImage(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;imgs.push(this);}
    const f=fixture(new Map(),{Image:MockImage,canvasContext:{drawImage(...args){draws.push(args);}}});
    const A=f.run('SpecimenArt'),art=A.lookup(f.run('baseSpecies[0]')),c=A.coordinates(art);
    const sheet=imgs.find(x=>x.src===art.file);
    Object.assign(sheet,{complete:true,naturalWidth:1152,naturalHeight:1152});
    f.ids.opticRenderMode.value='artwork';ids.habitatCreatureMode.value='artwork';f.run('jumpToFeed(0)');
    const args=draws.find(a=>a[0]===sheet);assert.ok(args);
    assert.ok(Math.abs(args[1]-c.left*1152)<1e-9&&Math.abs(args[2]-c.top*1152)<1e-9);
    assert.ok(Math.abs(args[3]-c.width*1152)<1e-9&&Math.abs(args[4]-c.height*1152)<1e-9);
    assert.ok(Math.abs(args[7]/args[8]-c.aspect)<1e-9);
    f.run('switchTab("sectors")');assert.equal(f.frames.size,0);
});
test('3,264 species-art camera cases retain stage proportions and clear framing',()=>{
    const H=run('Habitat3D'),A=run('SpecimenArt'),T=THREE,species=run('baseSpecies'),zones=run('sectorList');
    const worlds=zones.map((z,i)=>H.createScene(T,i,'Paddock Alpha'));
    let checked=0;
    try{
        for(const s of species){
            const zone=zones.indexOf(s.zone),world=worlds[zone],art=A.lookup(s);
            for(const lifeStage of ['Adult','Juvenile'])for(const seconds of [0,12,36,65])for(const mode of ['tracking','orbit'])for(const zoom of [.7,1,1.65]){
                const pose=H.specimenPose({id:s.id,health:100,hunger:75,stress:10},s.type,zone,seconds,s.diet);
                const focus={pose,...H.frameForArt(s.type,art,lifeStage,pose)};
                assert.ok(Math.abs(focus.width/focus.height-A.crop(art).aspect)<1e-9);
                const result=H.resolveSpecimenCamera(T,world,focus,.72+s.id/12,zoom,mode,16/9);
                assert.equal(result.score,5,s.name+'/'+lifeStage+'/'+seconds+'/'+mode+'/'+zoom);
                const b=H.screenFrame(T,focus,result.position,result.aim,16/9);
                assert.ok(b.left>=-.95&&b.right<=.95&&b.bottom>=-.9&&b.top<=.9,s.name);
                checked++;
            }
        }
    }finally{worlds.forEach(w=>H.disposeScene(w.scene));}
    assert.equal(checked,3264);
});

test('expansion migration keeps v9.3 hybrid, individuals, in-progress incubation, balances and original save',()=>{
    const before=JSON.parse(JSON.stringify(run('snapshotGame()')));before.version=2;before.shards=before.shards.slice(0,50);before.specimens=before.specimens.filter(s=>s.id<1001);
    // Explicitly include an existing hybrid resident and pending hybrid egg.
    const hybrid=before.specimens.find(s=>s.id===51);
    assert.ok(hybrid);
    const base=run('speciesFor(51)');
    before.animals.push({...JSON.parse(JSON.stringify(run('Breeding.initial('+before.nextAnimalId+')'))),id:before.nextAnimalId++,speciesId:51,zone:base.zone,paddock:'Paddock Delta',ageDays:9,health:88,hunger:42,stress:17,trait:'Standard DNA',temperament:'Calm'});
    before.eggs.push({id:before.nextEggId++,speciesId:51,zone:base.zone,paddock:'Paddock Delta',remaining:8,duration:run('hatchDuration(speciesFor(51))')});
    const backup=JSON.stringify(before),old=new Map([['isla-terminal-v90-save',backup]]),f=fixture(old);
    const after=f.run('snapshotGame()');
    assert.equal(after.version,18);assert.equal(after.shards.length,68);
    assert.deepEqual(JSON.parse(JSON.stringify(after.shards.slice(0,50))),before.shards);
    assert.ok(after.shards.slice(50).every(v=>v===0));
    assert.equal(f.run('nextHybridId'),52);assert.equal(f.run('speciesFor(51).baseId'),hybrid.baseId);
    for(const key of ['amber','dna','animals','eggs','zoneVoltages','paddockCounts','parkSeconds'])assert.deepEqual(JSON.parse(JSON.stringify(after[key])),before[key],key);
    assert.equal(old.get('isla-terminal-v90-save'),backup);
    assert.ok(old.has('isla-terminal-v118-save'));
    assert.equal(fixture(old).run('speciesFor(51).id'),51);
    const corrupted=JSON.parse(backup);corrupted.specimens[50].id=1001;
    assert.throws(()=>f.run('validateGame('+JSON.stringify(corrupted)+')'),/Invalid specimen/);
});
test('all 18 additions are discoverable in filtered digs, incubate in correct habitats and restore from v3 saves',()=>{
    const f=fixture();
    for(const group of ['Terrestrial','Glacial','Marine','Aerial','Invertebrate']){
        f.ids.vaultCollection.value=group;f.run('renderGenomeVault()');
        const count=f.run('baseSpecies.filter(s=>speciesCollection(s)==='+JSON.stringify(group)+').length');
        assert.equal(f.ids.genomeVaultGrid.children.length,count);assert.equal(f.ids.vaultCount.textContent,'1');assert.equal(f.ids.vaultTotal.textContent,'68');
        f.ids.miningCollection.value=group;f.run('switchTab("miningScreen");startMiningDrill()');
        assert.equal(f.ids.miningCollection.disabled,true);
        assert.ok(f.run('miningNodes.every(n=>speciesCollection(baseSpecies.find(s=>s.name===n.dinoName))==='+JSON.stringify(group)+')'));
        f.run('stopMiningSession()');assert.equal(f.ids.miningCollection.disabled,false);
    }
    f.run('amber=10000;dna=10000;switchTab("miningScreen");startMiningDrill()');
    for(let id=1001;id<=1018;id++){
        f.run(`{const s=speciesFor(${id});genomeVault[s.name].count=s.requiredShards-1;miningNodes=[{x:200,y:150,radius:10,isRare:false,dinoName:s.name}];mineAt(200,150);}`);
        assert.ok(f.run('getUnlockedDinos().some(s=>s.id==='+id+')'));
    }
    f.run('switchTab("hatchery")');
    for(let id=1001;id<=1018;id++){
        const s=f.run('speciesFor('+id+')');
        f.ids.hatchSpecies.value=String(id);f.run('updateHatcheryDestination(true)');
        assert.equal(f.ids.hatchZone.value,s.zone);
        assert.equal(f.ids.hatchZone.options.length,1);
        const compatible=f.run('sectorList.filter(z=>suitable(speciesFor('+id+'),z))');
        assert.equal(compatible.length,1);
        f.run('startIncubation()');assert.equal(f.run('eggs.length'),1);
        f.run('eggs[0].remaining=1;tickBiosphere()');assert.equal(f.run('eggs.length'),0);
        assert.equal(f.run('animals.at(-1).speciesId'),id);
        assert.equal(f.run('animals.at(-1).zone'),s.zone);
        // New species are never accepted in a wrong habitat by the reassignment logic.
        assert.equal(f.run('moveAnimal(animals.at(-1),sectorList.find(z=>!suitable(speciesFor('+id+'),z)),"Paddock Alpha")'),false);
    }
    f.run('labLevel=3;updateLabUI()');f.ids.hybridBase.value='Woolly Mammoth';f.run('breedNamedHybrid();saveGame()');
    assert.equal(f.run('speciesFor(51).baseId'),1001);
    const g=fixture(f.storage);
    assert.equal(g.run('animals.length'),19);
    assert.equal(g.run('speciesFor(51).baseId'),1001);
    assert.equal(g.run('getUnlockedDinos().filter(s=>!s.hybrid).length'),19);
    assert.equal(g.run('nextHybridId'),52);
    assert.equal(g.run('SpecimenArt.lookup(speciesFor(51)).key'),'species:1001');
    assert.throws(()=>g.run('validateGame({...snapshotGame(),specimens:snapshotGame().specimens.map(s=>s.id===51?{...s,baseId:1002,id:1001}:s)})'),/Invalid specimen/);
});

test('all 68 species have deterministic bounded autonomous behaviors, without modifying their vitals',()=>{
    const H=run('Habitat3D'),species=run('baseSpecies'),zones=run('sectorList');
    const actions=new Set();
    for(const s of species){
        const zone=zones.indexOf(s.zone),a={id:s.id,health:100,hunger:80,stress:10};
        const before=JSON.stringify(a);
        for(let t=0;t<180;t+=3){
            const p=H.specimenPose(a,s.type,zone,t,s.diet);
            assert.deepEqual(p,H.specimenPose(a,s.type,zone,t,s.diet));
            assert.ok([p.x,p.y,p.z,p.yaw,p.moving,p.stride].every(Number.isFinite));
            assert.ok(Math.max(Math.abs(p.x),Math.abs(p.z))<run("CreatureBehavior").reserve(zone).extent);
            assert.ok(p.moving>=0&&p.moving<=1);
            actions.add(p.action);
            if(!p.airborne&&!p.aquatic&&!p.amphibious)assert.ok(Math.abs(p.y-H.groundHeight(zone,p.x,p.z)-.08)<1e-6);
        }
        assert.equal(JSON.stringify(a),before);
    }
    for(const action of ['walk','graze','alert','swim','fly'])assert.ok(actions.has(action));
    const a={id:1,health:20,hunger:20,stress:0};
    let paused=false;
    for(let t=0;t<180;t+=.25){const p=H.specimenPose(a,'longneck',0,t,'Herbivore');
        if(p.action==='rest'&&p.restBlend>.9){paused=true;assert.equal(p.moving,0);const q=H.specimenPose(a,'longneck',0,t+.01,'Herbivore');assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<1e-7);}}
    assert.ok(paused);
    assert.ok(Array.from({length:120},(_,t)=>H.specimenPose({...a,stress:90},'longneck',0,t,'Herbivore').activity).includes('KEEPING WATCH'));
});
test('all 68 exact base species have distinct profiles, independent weighted skins, and genuinely deforming vertices',()=>{
    const R=run('CreatureRigs'),H=run('Habitat3D'),species=run('baseSpecies'),zones=run('sectorList');
    assert.equal(Object.keys(R.catalog).length,68);assert.equal(R.supports(51),false);
    assert.ok(R.supports({id:51,hybrid:true,baseId:1001}));
    const signatures=new Set(),families=new Set();let vertexCount=0,boneCount=0;
    for(const s of species){
        const zone=zones.indexOf(s.zone),r=R.create(THREE,s),m=r.mesh,g=m.geometry,weights=g.attributes.skinWeight,indices=g.attributes.skinIndex,points=g.attributes.position;
        assert.ok(m.isSkinnedMesh&&m.skeleton.bones.length>=10,s.name);assert.equal(r.bones[0].isBone,true);
        assert.ok(points.count>1500,s.name);assert.ok(points.array.every(Number.isFinite),s.name);
        assert.ok(g.attributes.normal.array.every(Number.isFinite),s.name);assert.ok(g.attributes.color.array.every(Number.isFinite),s.name);
        for(let k=0;k<weights.count;k++){
            assert.ok(Math.abs(weights.getX(k)+weights.getY(k)+weights.getZ(k)+weights.getW(k)-1)<1e-5,s.name);
            assert.ok(indices.getX(k)<r.bones.length&&indices.getY(k)<r.bones.length,s.name);
        }
        const a={id:s.id,health:90,hunger:75,stress:10},p=H.specimenPose(a,s.type,zone,12,s.diet);
        const pose={...p,moving:.9,stride:2.4,restBlend:0,action:p.airborne?'fly':p.aquatic?'swim':'walk'};
        r.animate(pose,'Adult',12);m.skeleton.update();const adultScale=r.group.scale.x;
        const ids=Array.from({length:Math.ceil(points.count/13)},(_,i)=>i*13);
        const before=ids.map(i=>m.getVertexPosition(i,new THREE.Vector3()));
        r.animate({...pose,stride:5.2},'Adult',13.5);m.skeleton.update();
        assert.ok(ids.some((i,k)=>before[k].distanceTo(m.getVertexPosition(i,new THREE.Vector3()))>.008),s.name+' must deform');
        assert.ok(ids.every(i=>m.getVertexPosition(i,new THREE.Vector3()).toArray().every(Number.isFinite)),s.name);
        r.animate(pose,'Juvenile',12);assert.ok(Math.abs(r.group.scale.x/adultScale-.47)<1e-8);
        const f=r.frame('Adult',pose),j=r.frame('Juvenile',pose);
        assert.ok(f.height>j.height&&f.width>j.width&&f.depth>j.depth&&[f.width,f.height,f.depth,f.anchor].every(Number.isFinite),s.name);
        signatures.add([r.profile.variant,points.count,adultScale,Array.from(g.attributes.color.array.slice(0,12)).map(x=>x.toFixed(4)).join(',')].join('|'));
        families.add(r.profile.family);boneCount+=r.bones.length;vertexCount+=points.count;r.dispose();
    }
    assert.equal(signatures.size,68);assert.equal(families.size,10);
    const x=R.create(THREE,1),y=R.create(THREE,1);assert.notEqual(x.mesh.skeleton,y.mesh.skeleton);assert.notEqual(x.bones[0],y.bones[0]);x.dispose();y.dispose();
    const hybrid=R.create(THREE,{id:51,hybrid:true,baseId:1001});assert.equal(hybrid.profile.name,'Woolly Mammoth');hybrid.dispose();
    console.log(`  68 independent profiles / ${families.size} body families / ${boneCount} total bones / ${vertexCount} weighted vertices.`);
});
test('refined art-detail synthesis is deterministic, opaque-only, periodic and isolated from other specimens',()=>{
    const R=run('CreatureRigs'),w=96,h=96,p=new Uint8Array(w*h*4);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*4,v=Math.floor(126+24*Math.sin(x*1.71)+17*Math.cos(y*2.2));
        p[i]=v;p[i+1]=v+4;p[i+2]=v-8;p[i+3]=(x>7&&x<88&&y>7&&y<88)?255:0;
    }
    const a=R.artDetail(p,w,h,4,64),b=R.artDetail(p,w,h,4,64),c=R.artDetail(p,w,h,5,64);
    assert.ok(a&&a.length===4096&&a.every(Number.isFinite));assert.deepEqual(a,b);assert.notDeepEqual(a,c);
    assert.ok(a.some(v=>Math.abs(v)>.01));
    for(let i=3;i<p.length;i+=4)p[i]=0;
    assert.equal(R.artDetail(p,w,h,4,64),null);
});
test('dorsal plates, spikes and continuous sails stay attached to their deforming body rings',()=>{
    const R=run('CreatureRigs'),H=run('Habitat3D'),species=run('baseSpecies'),zones=run('sectorList');let count=0,maxGap=0;
    for(const id of [5,17,26,27,34,38,41,44,50]){
        const s=species.find(x=>x.id===id),r=R.create(THREE,s);assert.ok(r.attachments.length>=5,s.name);
        const zone=zones.indexOf(s.zone);
        for(const t of [0,7,19,33,57]){
            const pose=H.specimenPose({id,health:100,hunger:80,stress:75},s.type,zone,t,s.diet);
            r.animate(pose,'Adult',t);r.mesh.skeleton.update();
            for(const a of r.attachments)for(let k=0;k<a.surface.length;k++){
                const base=r.mesh.getVertexPosition(a.vertices[k],new THREE.Vector3()),surface=r.mesh.getVertexPosition(a.surface[k],new THREE.Vector3());
                const gap=base.distanceTo(surface);maxGap=Math.max(maxGap,gap);assert.ok(gap<.40,s.name+' detached '+a.kind+' '+gap);count++;
            }
        }
        r.dispose();
    }
    console.log('  '+count+' animated dorsal anchors; maximum bind-space separation '+maxGap.toFixed(3)+' units (embedded attachment thickness).');
});
test('land gait solver plants stance feet, lifts swing feet and preserves bounded autonomous running',()=>{
    const R=run('CreatureRigs'),H=run('Habitat3D'),species=run('baseSpecies'),zones=run('sectorList');let contacts=0,runSeen=false,maxError=0;
    for(const s of species){
        if(s.id===1)continue;
        const r=R.create(THREE,s),zone=zones.indexOf(s.zone);
        if(r.contactFeet?.length){
            for(const wave of [0,.5,1.5,2.6,3.4,4.4,5.5]){
                const ground=(z,x,p)=>.08*Math.sin(x*.3)+.07*Math.cos(p*.25);
                const pose={x:3,z:3,y:ground(zone,3,3)+.08,yaw:.7,phase:0,moving:.78,restBlend:0,stride:wave,action:'walk',groundHeight:ground,terrainZone:zone};
                r.animate(pose,'Adult',wave);
                for(const foot of r.contactFeet){
                    if(Math.sin(wave+foot.phase)>.001)continue;
                    const v=r.bones[foot.bone].getWorldPosition(new THREE.Vector3()),target=ground(zone,v.x,v.z)+.08+.14*r.group.scale.x;
                    const error=Math.abs(v.y-target);maxError=Math.max(maxError,error);
                    assert.ok(error<.24*r.group.scale.x,s.name+' stance error '+error);contacts++;
                }
            }
        }
        for(let t=0;t<80;t+=2){const q=H.specimenPose({id:s.id,health:100,hunger:45,stress:80},s.type,zone,t,s.diet);if(q.action==='run'){runSeen=true;assert.ok(q.runBlend>.64);}assert.ok(Math.max(Math.abs(q.x),Math.abs(q.z))<run("CreatureBehavior").reserve(zone).extent);}
        r.dispose();
    }
    assert.ok(contacts>350&&runSeen);
    console.log('  '+contacts+' sampled stance contacts; max world-height error '+maxError.toFixed(3)+' units.');
});
test('anatomical redesign: individual biped profiles, localized feathers, sculpted faces and back-only Spinosaurus sail',()=>{
    const R=run('CreatureRigs'),species=run('baseSpecies'),skulls=new Set(),bodies=new Set();let revised=0,bipeds=0;
    for(const s of species){
        const p=R.catalog[s.id],r=R.create(THREE,s);
        if(r.features?.skull){
            const skull=r.features.skull;
            assert.ok(skull.to>skull.from&&r.features.headEnd>=skull.to,s.name);
            assert.ok(skull.rings.length>=5,s.name);revised++;
        }
        if(p.family==='biped'){
            bipeds++;skulls.add(JSON.stringify(p.cranial));bodies.add(JSON.stringify(p.bodyDesign));
            assert.ok(r.features.skull,s.name);
            const coat=p.bodyDesign.at(-1);
            if(coat==='bare')assert.equal(r.features.feathers.length,0,s.name);
            else assert.ok(r.features.feathers.length>0,s.name);
            assert.ok(r.features.feathers.every(f=>['forelimb','tail'].includes(f.region)),s.name);
        }
        if([10,31].includes(s.id)){assert.equal(p.surface,'scale');assert.equal(r.features.feathers.length,0);}
        if(s.id===17){
            assert.equal(r.features.sail.length,1);
            const sail=r.features.sail[0];assert.equal(sail.kind,'spinosaur');assert.equal(sail.closed,true);
            const tail=r.bones.find(b=>b.name==='tail 1');assert.ok(tail);
            r.group.updateMatrixWorld(true);
            const tailX=tail.getWorldPosition(new THREE.Vector3()).x;
            assert.ok(sail.x0>tailX,'sail must stop before the free tail');
            const a=r.mesh.geometry.attributes.position;
            for(let i=sail.from;i<sail.to;i++)assert.ok(a.getX(i)>sail.x0-.4,'a sail vertex crossed the rear boundary');
        }
        r.dispose();
    }
    assert.equal(bipeds,25);assert.equal(skulls.size,25);assert.equal(bodies.size,25);
    assert.equal(revised,63);
});
test('all 68 specimens have weight-derived head inspection; rex forelimbs and parasaur swept crest are visible',()=>{
    const R=run('CreatureRigs'),species=run('baseSpecies');let sculpted=0,headViews=0;
    for(const s of species){
        const r=R.create(THREE,s),a=r.mesh.geometry.attributes.position,head=r.features.headVertices;
        assert.ok(Array.isArray(head)&&head.length>30&&head.every(i=>i>=0&&i<a.count),s.name);
        headViews++;if(r.features.skull)sculpted++;
        if(s.id===4){
            assert.equal(r.features.forelimbs.length,2);
            for(const arm of r.features.forelimbs){
                assert.equal(arm.digits,2);
                const wrist=r.bones[arm.bones[2]].getWorldPosition(new THREE.Vector3());
                const shoulder=r.bones[arm.bones[0]].getWorldPosition(new THREE.Vector3());
                assert.ok(Math.abs(wrist.z)>Math.abs(shoulder.z)+.20,'wrist must extend past shoulder');
                assert.ok(arm.to-arm.from>150,'forelimb must have a weighted skin and claws');
            }
        }
        if(s.id===7){
            const crest=r.features.crest;assert.equal(crest.kind,'swept tubular cranial crest');
            let minx=Infinity,maxx=-Infinity,miny=Infinity,maxy=-Infinity;
            for(let i=crest.from;i<crest.to;i++){minx=Math.min(minx,a.getX(i));maxx=Math.max(maxx,a.getX(i));miny=Math.min(miny,a.getY(i));maxy=Math.max(maxy,a.getY(i));}
            assert.ok(maxx-minx>1.5*(maxy-miny),'crest should sweep backwards, not form a vertical horn');
        }
        if(s.id===4){
            const lid=r.bones.find(b=>b.name==='upper eyelid 1');
            assert.ok(lid);
            const p={x:0,y:0,z:0,yaw:0,phase:0,stride:0,moving:0,restBlend:0,action:'alert'};
            let max=0;for(let t=0;t<8;t+=.025){r.animate(p,'Adult',t);max=Math.max(max,lid.scale.y);}
            assert.ok(max>2.5,'eyelids never visibly blink');
        }
        r.dispose();
    }
    assert.equal(sculpted,63);assert.equal(headViews,68);
});
test('Spinosaurus traverses a continuous dry-bank / shallow / swim loop with skin clearance, planted/water gait, surface wake and clear cameras',()=>{
    const R=run('CreatureRigs'),H=run('Habitat3D'),B=run('CreatureBehavior'),a={id:17,health:100,hunger:70,stress:0},r=R.create(THREE,17),world=H.createScene(THREE,6,'Paddock Beta','medium');
    const wake=H.createCoastalWake(THREE,world.scene),seen=new Set();let frames=0,water=0,land=0;
    try{
        const terrain=world.scene.getObjectByName('PBR terrain'),surface=world.scene.getObjectByName('PBR water');
        assert.equal(surface.position.y,B.waterline);assert.ok(H.groundHeight(6,-70,10.5)>B.waterline);assert.ok(H.groundHeight(6,3,3)<-4);
        assert.ok(terrain.geometry.attributes.position.array.every(Number.isFinite));
        // Measure the physical transition at a fixed, subsecond interval even
        // though the expanded circuit takes much longer to complete.
        let prev=null;
        for(let t=0;t<308;t+=.25){
            const p=H.specimenPose(a,'spinosaurus',6,t,'Carnivore');
            if(prev){assert.ok(Math.hypot(p.x-prev.x,p.z-prev.z)<.3);assert.ok(Math.abs(p.y-prev.y)<.4);assert.ok(Math.abs(p.swimBlend-prev.swimBlend)<.18);}
            prev=p;seen.add(p.action);
        }
        for(const stage of ['Adult','Juvenile']){
            for(let t=0;t<308;t+=7){
                const p=H.specimenPose(a,'spinosaurus',6,t,'Carnivore');
                assert.equal(p.amphibious,true);assert.ok(p.swimBlend>=0&&p.swimBlend<=1&&p.waterDepth>=0);
                seen.add(p.action);
                r.animate(p,stage,t);r.mesh.skeleton.update();H.updateCoastalWake(wake,p,t,r.group.scale.x);
                if(p.swimBlend>.99){
                    water++;assert.equal(p.action,'swim');assert.ok(wake.visible);assert.ok(r.contactFeet.every(f=>r.bones[f.bone].getWorldPosition(new THREE.Vector3()).y>H.groundHeight(6,p.x,p.z)-.1));
                    const hip=r.bones.find(b=>b.name==='hind 1 upper');assert.ok(hip.rotation.z<-.36,'swim must use folded hind-leg stroke');
                }else if(p.swimBlend===0&&p.waterDepth===0){
                    land++;assert.equal(p.action,'walk');assert.equal(wake.visible,false);
                }
                const focus={pose:p,...r.frame(stage,p),rigged:true},camera=H.resolveSpecimenCamera(THREE,world,focus,p.yaw+.57,1,'tracking');
                assert.equal(camera.score,5,stage+' coastal view '+t);
                const cam=new THREE.PerspectiveCamera(48,16/9,.1,150);cam.position.copy(camera.position);cam.lookAt(camera.aim);cam.updateMatrixWorld();
                for(let i=0;i<r.mesh.geometry.attributes.position.count;i+=17){
                    const v=r.mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(r.mesh.matrixWorld);
                    assert.ok(v.y>=H.groundHeight(6,v.x,v.z)-.25,stage+' bank penetration '+t);
                    v.project(cam);assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1,stage+' coastal clip '+t);
                }
                frames++;
            }
        }
        assert.deepEqual([...seen].sort(),['swim','wade','walk']);assert.ok(water>20&&land>10);
        console.log('  '+frames+' amphibious adult/juvenile animated bank and water camera frames.');
    }finally{H.disposeCoastalWake(world.scene,wake);r.dispose();H.disposeScene(world.scene);}
});
test('all 68 articulated species: actual skinned geometry camera checks across stages, activities, and orbit',()=>{
    const R=run('CreatureRigs'),H=run('Habitat3D'),species=run('baseSpecies'),zones=run('sectorList');let checks=0,limited=0;
    const worlds=zones.map((z,i)=>H.createScene(THREE,i,'Paddock Alpha','low'));
    const clipped=[],limitedNames=[];
    try{
        for(const s of species){
            const zone=zones.indexOf(s.zone),w=worlds[zone],r=R.create(THREE,s);
            for(const stage of ['Adult','Juvenile'])for(const t of [0,23,47,91])for(const mode of ['tracking','orbit']){
                const pose=H.specimenPose({id:s.id,health:100,hunger:80,stress:10},s.type,zone,t,s.diet);
                r.animate(pose,stage,t);r.mesh.skeleton.update();
                const focus={pose,...r.frame(stage,pose),rigged:true},preferred=mode==='tracking'?pose.yaw+(focus.flyer?.91:.57):.72+s.id*.17;
                const result=H.resolveSpecimenCamera(THREE,w,focus,preferred,1,mode);
                if(result.score<5){limited++;limitedNames.push(s.name+'/'+stage+'/'+t+'/'+mode);}
                const camera=new THREE.PerspectiveCamera(48,16/9,.1,150);camera.position.copy(result.position);camera.lookAt(result.aim);camera.updateMatrixWorld();
                let max=0;
                for(let i=0;i<r.mesh.geometry.attributes.position.count;i+=13){
                    const p=r.mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(r.mesh.matrixWorld).project(camera);
                    assert.ok([p.x,p.y,p.z].every(Number.isFinite));max=Math.max(max,Math.abs(p.x),Math.abs(p.y));
                }
                if(max>=1.0)clipped.push(s.name+'/'+stage+'/'+t+'/'+mode+' '+max.toFixed(2));checks++;
            }
            r.dispose();
        }
    }finally{worlds.forEach(w=>H.disposeScene(w.scene));}
    assert.equal(checks,1088);
    console.log(`  ${checks} deformed-mesh views; ${limited} limited views; ${clipped.length} clipping cases.`);
    if(limited)console.log('  Limited: '+limitedNames.slice(0,12).join(', '));
    assert.equal(clipped.length,0,clipped.slice(0,15).join(', '));assert.equal(limited,0,limitedNames.slice(0,15).join(', '));
});
test('live skeletal feed, skeleton overlay, artwork toggle, all collection families, hybrid inheritance and resource disposal',()=>{
    let scene;
    class Renderer{constructor(){this.shadowMap={};this.renderLists={dispose(){}};}setPixelRatio(){}setSize(){}render(s){scene=s;}}
    const f=fixture(new Map(),{THREE:{...THREE,WebGLRenderer:Renderer}});
    f.ids.opticRenderMode.value='3d';f.ids.habitatCreatureMode.value='rigged';f.ids.habitatShowSkeleton.checked=true;
    f.run('Habitat3D.draw(activeAnimal(),10)');assert.match(f.ids.habitatRendererStatus.textContent,/SKELETAL 3D/);
    let mesh,helper;scene.traverse(o=>{if(o.isSkinnedMesh)mesh=o;if(o.isSkeletonHelper)helper=o;});assert.ok(mesh&&mesh.parent.visible&&helper.visible);
    let disposed=0;mesh.geometry.addEventListener('dispose',()=>disposed++);
    f.ids.habitatCreatureMode.value='artwork';f.run('Habitat3D.draw(activeAnimal(),20)');assert.equal(mesh.parent.visible,false);assert.equal(helper.visible,false);
    assert.doesNotMatch(f.ids.habitatRendererStatus.textContent,/SKELETAL 3D/);
    f.ids.habitatCreatureMode.value='rigged';f.run('Habitat3D.draw(activeAnimal(),25)');assert.equal(mesh.parent.visible,true);
    for(const id of [4,5,12,14,1001,1015,1016,1018]){
        f.run(`{const s=speciesFor(${id});const a=makeAnimal(s,s.zone,s.paddock,12);animals.push(a);Habitat3D.draw(a,30);}`);
        assert.match(f.ids.habitatRendererStatus.textContent,/SKELETAL 3D/);
        let count=0;scene.traverse(o=>{if(o.isSkinnedMesh&&o.parent.visible)count++;});assert.ok(count>=1);
    }
    assert.equal(disposed,1);f.run('Habitat3D.unloadHabitat()');
});
test('Wild Reserves dimensions, sustained travel, pools and action director are deterministic',()=>{
    const B=run('CreatureBehavior'),H=run('Habitat3D'),T=THREE;
    const widths=[156,130,208,156,182,182,182,208];
    for(let zone=0;zone<8;zone++){
        const layout=B.reserve(zone),w=H.createScene(T,zone,'Paddock Alpha','low');
        assert.equal(layout.width,widths[zone]);assert.equal(w.extent,widths[zone]/2);
        assert.ok(w.scene.getObjectByName('PBR terrain').geometry.parameters.width>layout.width);
        const water=w.scene.children.filter(o=>o.name==='PBR water');
        assert.equal(water.length,zone===6?1:layout.pools.length);
        for(const pool of layout.pools)assert.ok(H.groundHeight(zone,pool[0],pool[1])<-.26);
        const type=zone===5?'pterosaur':zone===6?'aquatic':'raptor';
        const samples=Array.from({length:2400},(_,t)=>H.specimenPose({id:19,health:100},type,zone,t));
        const range=axis=>Math.max(...samples.map(p=>p[axis]))-Math.min(...samples.map(p=>p[axis]));
        assert.ok(range('x')>layout.extent*.38&&range('z')>layout.extent*.54,'route coverage '+zone);
        for(let i=1;i<samples.length;i++){
            const p=samples[i],prev=samples[i-1];
            assert.ok(Math.hypot(p.x-prev.x,p.z-prev.z)<2.4,'travel speed '+zone);
            assert.ok(Math.max(Math.abs(p.x),Math.abs(p.z))<layout.extent*.85);
        }
        const overview=H.wideCamera(T,w,'overview',1),camera=new T.PerspectiveCamera(overview.fov,16/9,.1,650);
        camera.position.copy(overview.position);camera.lookAt(overview.aim);camera.updateMatrixWorld();
        for(const x of [-layout.extent,layout.extent])for(const z of [-layout.extent,layout.extent]){
            const v=new T.Vector3(x,zone===5?layout.roof:H.groundHeight(zone,x,z),z).project(camera);
            assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1,'overview '+zone);
        }
        H.disposeScene(w.scene);
    }
    const subjects=[{id:1,pose:{action:'rest'}},{id:2,pose:{action:'run',runBlend:1}},{id:3,pose:{action:'swim'}}];
    assert.equal(B.actionTarget(subjects,null,0,-Infinity).id,2);
    assert.equal(B.actionTarget(subjects,1,7,0).id,1);
    assert.equal(B.actionTarget(subjects,1,12,0).id,2);
    assert.equal(B.actionTarget(subjects.slice(1),1,7,0).id,2);
    assert.equal(B.actionTarget([],1,7,0),null);
});
test('Visible Instincts: grounded rest lowers the torso, folds actual joints, holds feet near terrain and separates threat and feeding poses',()=>{
    const R=run('CreatureRigs'),H=run('Habitat3D'),T=THREE,all=run('baseSpecies'),zones=run('sectorList');
    let tested=0;
    for(const sp of all){
        const zone=zones.indexOf(sp.zone);if(zone===5||zone===6)continue;
        const r=R.create(T,sp),world=[4,2,3,1,1001].includes(sp.id)?H.createScene(T,zone,sp.paddock,'low'):null;
        const ground=()=>0,base={x:0,y:.08,z:0,yaw:0,moving:0,runBlend:0,restBlend:1,stride:0,phase:0,groundHeight:ground,terrainZone:zone};
        const torso=r.bones.find(b=>b.name==='pelvis'||b.name==='thorax'),head=r.bones.find(b=>b.name==='head'),jaw=r.bones.find(b=>b.name==='jaw'||b.name==='mouth parts');
        const point=b=>b.getWorldPosition(new T.Vector3());
        for(const stage of ['Adult','Juvenile']){
            r.animate({...base,action:'alert'},stage,1);
            const standY=point(torso).y,standHead=point(head).y,standJoints=r.bones.map(b=>[b.rotation.x,b.rotation.y,b.rotation.z]),size=r.group.scale.x;
            const rest={...base,action:'rest'};r.animate(rest,stage,1);r.mesh.skeleton.update();
            assert.ok(point(torso).y<standY-.08*size,sp.name+' torso did not descend');
            assert.ok(r.bones.some((b,i)=>Math.max(...[b.rotation.x,b.rotation.y,b.rotation.z].map((v,k)=>Math.abs(v-standJoints[i][k])))>.20),sp.name+' no folded joints');
            if(r.profile.family!=='arthropod')assert.ok(point(head).y<standHead-.12*size,sp.name+' head did not lower');
            let min=Infinity;
            for(let i=0;i<r.mesh.geometry.attributes.position.count;i+=7){const p=r.mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(r.mesh.matrixWorld);min=Math.min(min,p.y);}
            assert.ok(min>-.16*size,sp.name+' rest skin penetration '+min);
            if(sp.id===4||sp.id===2||sp.id===3||sp.id===1||sp.id===1001){
                const focus={pose:rest,...r.frame(stage,rest),rigged:true},c=H.resolveSpecimenCamera(T,world,focus,.72,1,'tracking');
                assert.equal(c.score,5,sp.name+' rest camera');
                const camera=new T.PerspectiveCamera(48,16/9,.1,650);camera.position.copy(c.position);camera.lookAt(c.aim);camera.updateMatrixWorld();
                for(let i=0;i<r.mesh.geometry.attributes.position.count;i+=17){const p=r.mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(r.mesh.matrixWorld).project(camera);assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1,sp.name+' rest clipping');}
            }
            r.animate({...base,action:'graze'},stage,1);const grazeY=point(head).y,bite=jaw.rotation.z;
            r.animate({...base,action:'graze'},stage,1.4);assert.ok(Math.abs(jaw.rotation.z-bite)>.002,sp.name+' no chewing');
            if(r.profile.family!=='arthropod')assert.ok(grazeY<standHead-.08*size,sp.name+' browsing head position');
            r.animate({...base,action:'display'},stage,1);assert.ok(jaw.rotation.z<-.12,sp.name+' display jaw not open');
            r.animate({...base,action:'alert'},stage,1);assert.ok(Math.abs(point(torso).y-standY)<.02*size,sp.name+' failed to stand back up');
            tested++;
        }
        r.dispose();if(world)H.disposeScene(world.scene);
    }
    console.log('  '+tested+' adult/juvenile grounded posture checks.');
});
console.log(`${checks} regression groups passed.`);

