// Isolated script-level regression tests using a small DOM/canvas fixture.
// Run with node tests/regression.cjs (no dependencies or network).
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
function fixture(storage = new Map()) {
    const noop = () => {};
    const canvasCtx = new Proxy({}, {get:(o,k)=>o[k]??noop});
    function element(tag='div', attrs='') {
        let content='', value='', classes = new Set((attrs.match(/class="([^"]*)"/)?.[1] || '').split(' '));
        let children=[];
        const e={tagName:tag.toUpperCase(),style:{},dataset:{tab:attrs.match(/data-tab="([^"]+)"/)?.[1]},disabled:false,
            setAttribute:noop,get children(){return children},get options(){return children},
            get textContent(){return content},set textContent(v){content=String(v)},get innerText(){return content},set innerText(v){content=String(v)},
            get innerHTML(){return content},set innerHTML(v){content=String(v);children=[];value=''},
            get value(){return value},set value(v){value=String(v)}, appendChild(c){children.push(c);if(tag==='select'&&children.length===1)value=c.value;},
            classList:{contains:x=>classes.has(x),add:x=>classes.add(x),remove:x=>classes.delete(x),toggle:(x,on)=>on?classes.add(x):classes.delete(x)},
            getContext:()=>canvasCtx,getBoundingClientRect:()=>({left:10,top:20,width:325,height:150}),click:noop,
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
        setInterval:()=>{intervals.add(++timer);return timer;},clearInterval:id=>intervals.delete(id),requestAnimationFrame:()=>{frames.add(++timer);return timer;},cancelAnimationFrame:id=>frames.delete(id),confirm:()=>true});
    context.window=context;
    for (const p of ['js/park-state.js','js/biosphere.js','js/core.js']) vm.runInContext(read(p),context,{filename:p});
    const run=code=>vm.runInContext(code,context);
    run('initApp()');
    return {run,ids,storage,frames,intervals};
}
const {run,ids,storage,frames,intervals}=fixture();
let checks=0;const test=(label,fn)=>{fn();checks++;console.log('PASS '+label)};
test('initial balances and full 50-species catalog',()=>{
    assert.equal(run('BASE_SPECIES_COUNT'),50); assert.equal(run('getUnlockedDinos().length'),1);assert.equal(run('animals.length'),1);assert.equal(run('stage(animals[0])'),'Adult');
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
    run('boostClimateVoltage(1)');assert.equal(run('zoneVoltages[0]'),20000);assert.equal(run('amber'),490);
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
    const legacy=run('snapshotGame()');legacy.version=1;delete legacy.animals;delete legacy.eggs;
    const map=new Map([['isla-terminal-v88-save',JSON.stringify(legacy)]]);
    const migrated=fixture(map);
    assert.equal(migrated.run('animals.length'),migrated.run('getUnlockedDinos().length'));
    assert.equal(migrated.run('animals.every(a=>stage(a)==="Adult")'),true);
    assert.equal(map.get('isla-terminal-v88-save'),JSON.stringify(legacy));
    assert.ok(map.has('isla-terminal-v90-save'));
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
    for(const expr of ['amber','dna','drillLevel','labLevel','hybridTotal','splicedTotal','animals[0].zone','animals[0].paddock','animals[0].trait','dinoDatabase[50].name','paddocksBySector[sectorList[0]].length','genomeVault.Stegosaurus.count'])
        assert.equal(reload.run(expr),run(expr),expr);
    assert.equal(reload.ids.vaultCount.textContent,'2');
});
test('invalid import is rejected without changing current progress',()=>{
    const before=run('amber');
    assert.throws(()=>run('validateGame({...snapshotGame(), amber:-1})'),/Invalid/);
    assert.throws(()=>run('validateGame({...snapshotGame(), animals:snapshotGame().animals.map((d,i)=>i===0?{...d,paddock:"<img>"}:d)})'),/Invalid/);
    assert.equal(run('amber'),before);
});
console.log(`${checks} regression groups passed.`);
