// Exact game integration, including original weighted Three.js rigs.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'regression.cjs'),'utf8');
const fixture=new Function('require','__dirname',source.slice(0,source.indexOf('const {run,ids,storage,frames,intervals}=fixture();'))+'\nreturn fixture;')(require,__dirname);
const THREE=require('../vendor/three.min.js');
let passed=0;const test=(name,fn)=>{fn();passed++;console.log('PASS '+name);};
function research(f){f.run("labLevel=3;amber=10000;dna=10000;for(const s of baseSpecies)genomeVault[s.name].count=s.requiredShards;switchTab('genetics')");}
function cross(f,host,a,b='none'){
    f.ids.geneHost.value=String(host);f.run('geneLabRefresh()');f.ids.geneDonorA.value=a;f.run('geneLabRefresh()');f.ids.geneDonorB.value=b;f.run('genePreview()');return f.run('synthesizeLineage()');
}
test('all 68 discovered genomes and 24 modern donor samples participate; generation and weights are deterministic',()=>{
    const f=fixture();research(f);
    const result=f.run(`(()=>{let count=0;for(const host of baseSpecies)for(const donor of Object.keys(GeneticEnterprise.modern)){
        const q=GeneticEnterprise.quote(host,[donor],geneUnlocked);if(!q||q.genome.generation!==1||!q.genome.color||!q.genome.pattern)throw Error(host.id+' '+donor);
        if(Math.abs(q.genome.genes.reduce((n,x)=>n+x.weight,0)-1)>1e-8||Object.values(q.genome.stats).some(v=>v<0||v>1))throw Error('weights');
        count++;}return count;})()`);
    assert.equal(result,1632);
    assert.equal(f.run("baseSpecies.reduce((n,host)=>n+baseSpecies.filter(d=>d.id!==host.id&&GeneticEnterprise.quote(host,['g:'+d.id],geneUnlocked)).length,0)"),4556);
    assert.equal(f.run("GeneticEnterprise.quote(speciesFor(4),['g:1006'],geneUnlocked).genome.genes.length"),2);
    assert.equal(f.run("JSON.stringify(GeneticEnterprise.quote(speciesFor(4),['g:1006','m:5'],geneUnlocked).genome)===JSON.stringify(GeneticEnterprise.quote(speciesFor(4),['m:5','g:1006'],geneUnlocked).genome)"),true);
});
test('three generations synthesize with exact costs; no duplicate, self, locked, G4 or out-of-order donor',()=>{
    const f=fixture();research(f);
    const oldCash=f.run('businessState.cash'),A=f.run('amber'),D=f.run('dna');
    assert.equal(cross(f,4,'m:2','g:1001'),true);assert.equal(f.run('speciesFor(51).genome.generation'),1);
    assert.equal(f.run('amber'),A-130);assert.equal(f.run('dna'),D-180);assert.equal(f.run('businessState.cash'),oldCash-500);
    assert.equal(cross(f,4,'g:1001','m:2'),false);
    assert.equal(cross(f,51,'g:1006','m:5'),true);assert.equal(f.run('speciesFor(52).genome.generation'),2);
    assert.equal(cross(f,52,'g:51','m:6'),true);assert.equal(f.run('speciesFor(53).genome.generation'),3);
    assert.equal(f.run('speciesFor(53).baseId'),4);
    assert.equal(f.run('GeneticEnterprise.quote(speciesFor(53),["m:1"],geneUnlocked)'),null);
    assert.equal(f.run('GeneticEnterprise.quote(speciesFor(4),["g:53"],geneUnlocked)'),null);
    assert.equal(f.run('GeneticEnterprise.quote(speciesFor(4),["g:4"],geneUnlocked)'),null);
    assert.equal(f.run('GeneticEnterprise.quote(speciesFor(4),["g:9999"],geneUnlocked)'),null);
    assert.equal(f.run('speciesFor(53).genome.genes.length'),6);
    const signature=f.run('JSON.stringify(speciesFor(53).genome)');f.run('saveGame()');
    const g=fixture(f.storage);assert.equal(g.run('JSON.stringify(speciesFor(53).genome)'),signature);assert.equal(g.run('nextHybridId'),54);
    assert.throws(()=>g.run('validateGame({...snapshotGame(),specimens:snapshotGame().specimens.map(s=>s.id===53?{...s,lineage:{host:53,donors:["m:1"]}}:s)})'),/Invalid hybrid lineage/);
    assert.throws(()=>g.run('validateGame({...snapshotGame(),specimens:snapshotGame().specimens.map(s=>s.id===53?{...s,baseId:1}:s)})'),/Invalid hybrid lineage/);
});
test('locked parent resources and missing lab level cannot create free assets',()=>{
    const f=fixture();
    assert.equal(f.run('GeneticEnterprise.quote(speciesFor(1),["g:4"],geneUnlocked)'),null);
    assert.equal(cross(f,1,'m:1'),false);research(f);f.run('amber=0;genePreview()');
    assert.equal(cross(f,1,'m:1'),false);assert.equal(f.run('hybridTotal'),0);
});
test('weighted rig pigments change without moving any vertex; base species and individual trait reset remain independent',()=>{
    const f=fixture();research(f);assert.equal(cross(f,4,'m:2','m:6'),true);assert.equal(cross(f,4,'m:9','m:14'),true);
    const R=f.run('CreatureRigs'),base=R.create(THREE,f.run('speciesFor(4)')),hybrid=R.create(THREE,f.run('speciesFor(51)')),other=R.create(THREE,f.run('speciesFor(52)'));
    try{
        assert.deepEqual(hybrid.mesh.geometry.attributes.position.array,base.mesh.geometry.attributes.position.array);
        assert.deepEqual(other.mesh.geometry.attributes.skinWeight.array,base.mesh.geometry.attributes.skinWeight.array);
        const original=base.mesh.geometry.attributes.color.array.slice();
        assert.notDeepEqual(hybrid.mesh.geometry.attributes.color.array,original);
        assert.notDeepEqual(hybrid.mesh.geometry.attributes.color.array,other.mesh.geometry.attributes.color.array);
        const before=hybrid.mesh.geometry.attributes.color.array.slice();
        hybrid.setTrait('Viper Toxic Gland');assert.notDeepEqual(hybrid.mesh.geometry.attributes.color.array,before);
        hybrid.setTrait('Standard DNA');assert.deepEqual(hybrid.mesh.geometry.attributes.color.array,before);
        base.setTrait('Cuttlefish Camouflage');assert.notDeepEqual(base.mesh.geometry.attributes.color.array,original);
        base.setTrait('Standard DNA');assert.deepEqual(base.mesh.geometry.attributes.color.array,original);
        assert.deepEqual(hybrid.mesh.geometry.attributes.position.array,base.mesh.geometry.attributes.position.array);
    }finally{base.dispose();hybrid.dispose();other.dispose();}
});
test('hybrid incubation produces a real animal with inherited needs modifiers; legacy recipes also express',()=>{
    const f=fixture();research(f);assert.equal(cross(f,1,'m:8','m:14'),true);
    f.run("startIncubation();eggs[0].remaining=1;tickBiosphere()");
    assert.equal(f.run('animals.at(-1).speciesId'),51);
    assert.equal(f.run('ecologyRecord(animals.at(-1)).genetic.recovery>0'),true);
    const delta=f.run(`(()=>{const a=animals.at(-1),s=speciesFor(51);a.health=65; a.hunger=20;a.stress=10;updateNeeds(a);return a.health-65;})()`);
    assert.ok(delta>2);
    assert.equal(f.run('makeHybrid(baseSpecies[0],PRIMARY_DONORS[0],SECONDARY_DONORS[0],99).genome.generation'),1);
});
test('sponsors pay on three eligible days only, block exports, persist and feed the finance report',()=>{
    const f=fixture();research(f);assert.equal(cross(f,4,'m:2','m:6'),true);
    f.run("const h=speciesFor(51);animals.push(makeAnimal(h,h.zone,h.paddock,10));ecologySync();geneLabRefresh()");
    f.ids.geneAsset.value='2';f.ids.geneSponsor.value='exhibit';
    assert.equal(f.run('geneSponsorSign()'),true);
    assert.equal(f.run('geneSponsorSign()'),false);assert.equal(f.run('geneSellAnimal()'),false);
    const rate=f.run('geneticsMarket.contracts[0].rate');
    f.run("for(let i=0;i<30;i++)tickBiosphere();saveGame()");
    assert.equal(f.run('businessState.lastReport.sponsorships'),rate);
    assert.equal(f.run('geneticsMarket.sponsorRevenue'),rate);
    const g=fixture(f.storage);assert.equal(g.run('geneticsMarket.contracts.length'),1);
    g.run('businessState.open=false;for(let i=0;i<30;i++)tickBiosphere()');
    assert.equal(g.run('businessState.lastReport.sponsorships'),0);
    g.run('businessState.open=true;animals.at(-1).health=100;animals.at(-1).hunger=20;animals.at(-1).stress=10;for(let i=0;i<30;i++)tickBiosphere()');
    assert.equal(g.run('geneticsMarket.sponsorRevenue'),rate*2);assert.equal(g.run('geneticsMarket.contracts.length'),0);
    g.run("animals.at(-1).health=100;animals.at(-1).hunger=20;animals.at(-1).stress=10;geneLabRefresh()");g.ids.geneAsset.value='2';
    const value=g.run('GeneticEnterprise.salePrice(animals.at(-1),speciesFor(51))'),cash=g.run('businessState.cash');
    assert.equal(g.run('geneSellAnimal()'),true);assert.equal(g.run('animals.length'),1);assert.equal(g.run('businessState.cash'),cash+value);assert.equal(g.run('geneticsMarket.sales'),1);
    assert.equal(g.run('geneSellAnimal()'),false);g.run('saveGame()');const restored=fixture(g.storage);assert.equal(restored.run('geneticsMarket.saleRevenue'),value);assert.equal(restored.run('animals.length'),1);assert.ok(restored.run('speciesFor(51).hybrid'));
});
test('activity center preserves full messages, filters and marks read; extraction receipts include exact rewards',()=>{
    const f=fixture();f.run('toggleNotifications(false);switchTab("miningScreen");startMiningDrill();miningNodes=[{dinoName:"Velociraptor",x:10,y:10,radius:10,isRare:true}];mineAt(10,10)');
    assert.match(f.ids.extractionReward.textContent,/\+1 shards.*\+20 Amber.*\+15 DNA/);
    assert.match(f.ids.extractionTotals.textContent,/1 finds.*\+20 Amber.*\+15 DNA/);
    assert.match(f.ids.noticeLatest.textContent,/Velociraptor/);assert.equal(f.ids.noticeCategory.textContent,'Extraction');
    assert.ok(Number(f.ids.noticeCount.textContent)>0);f.run('toggleNotifications(true)');assert.equal(f.ids.noticeCount.textContent,'0');
    f.ids.noticeFilter.value='Extraction';f.run('renderNotifications()');assert.ok(f.ids.noticeList.children.length>=1);
    assert.ok(f.ids.noticeList.children.some(el=>el.children[1]?.textContent.includes('+20 Amber')));
    f.run('logMessage("CONTAINMENT · PERIMETER FAILURE","Containment");toggleNotifications(false)');
    assert.equal(f.ids.noticeCategory.textContent,'Containment');assert.match(f.ids.noticeLatest.textContent,/PERIMETER FAILURE/);
});
test('park map displays live district counts and the natural watering areas stay shallow within navigation',()=>{
    const f=fixture();f.run("switchTab('parkMap');developmentMode('masterplan')");
    assert.equal(f.ids.parkMapArt.src,'assets/park-masterplan.webp');
    assert.match(f.ids.mapCount0.textContent,/1 living · 4 paddocks/);
    f.run('toggleMapLabels(false)');assert.equal(f.ids.parkMapPins.hidden,true);
    f.run('toggleMapLabels(true);openSectorDetail(sectorList[0])');assert.ok(f.ids.sectorDetailView.classList.contains('active'));
    for(const z of [0,1,2,3,4,7]){
        const layout=f.run('CreatureBehavior.reserve('+z+')'),H=f.run('Habitat3D'),E=f.run('Ecology'),deep=layout.pools[0],shallow=layout.pools[1];
        assert.ok(deep[4]>=2.8&&Math.abs(deep[1])-deep[3]>E.radius(z));assert.ok(H.groundHeight(z,deep[0],deep[1])< -2.7);
        assert.equal(shallow[4],.48);assert.ok(shallow[2]>7&&shallow[3]>5);
        assert.ok(Math.abs(H.groundHeight(z,shallow[0],shallow[1])-shallow[5]+shallow[4])<1e-9);
        const site=E.sites(z).water;assert.equal(site.x,shallow[0]);assert.equal(site.z,shallow[1]);
    }
});
test('development starts small, enforces adjacent expansion, spends actual cash, places and restores decor',()=>{
    const f=fixture();f.run("switchTab('parkMap');developmentMode('districts')");
    assert.equal(f.run('ParkDevelopment.stats(parkDevelopment).land'),1);assert.equal(f.ids.developmentTiles.children.length,64);
    const cash=f.run('businessState.cash');
    f.run('developmentSelectTile(15)');assert.equal(f.run("developmentAction('land')"),false);
    f.run('developmentSelectTile(5)');assert.equal(f.run("developmentAction('land')"),true);
    assert.equal(f.run('businessState.cash'),cash-1890);
    f.ids.developmentItem.value='garden';assert.equal(f.run("developmentAction('place')"),true);assert.equal(f.run('parkDevelopment.districts[1][5]'),'garden');
    assert.equal(f.run("developmentAction('remove')"),true);assert.equal(f.run('parkDevelopment.inventory.garden'),1);
    f.ids.developmentItem.value='lodge';assert.equal(f.run("developmentAction('item')"),true);assert.equal(f.run("developmentAction('place')"),true);
    assert.equal(f.run('ParkDevelopment.stats(parkDevelopment).capacity'),6);
    assert.equal(f.run('ParkDevelopment.stats(parkDevelopment).appeal'),8);
    f.run('saveGame()');const g=fixture(f.storage);assert.equal(g.run('parkDevelopment.districts[1][5]'),'lodge');assert.equal(g.run('ParkDevelopment.stats(parkDevelopment).land'),2);
    assert.throws(()=>g.run('(()=>{const s=snapshotGame();s.parkDevelopment.districts[1][15]="fossil";return validateGame(s)})()'),/Invalid park development archive/);
    assert.equal(g.run("ParkDevelopment.discover(parkDevelopment,true,()=>0)"),true);assert.equal(g.run('parkDevelopment.inventory.fossil'),1);
    assert.equal(g.run(`(()=>{const b=Business.create(0);b.staff.guest=30;b.ticket=5;b.reputation=100;Business.closeDay(b,1,{animals:Array.from({length:168},(_,i)=>({speciesId:i+1,health:100,stress:0})),paddocks:32,boosts:0,breach:false,development:{appeal:120,capacity:120,upkeep:0}});return Business.restore(b,30,{nextId:1}).guests})()`),900);
});
test('both example islands have unique local art, inspectable landmarks and no effect on player state',()=>{
    const f=fixture();const before=f.run('JSON.stringify(snapshotGame())');
    f.run("switchTab('islandVisits')");assert.equal(f.ids.visitArt.src,'assets/island-emerald.webp');assert.equal(f.ids.visitPins.children.length,6);
    f.run("visitFeature(2)");assert.equal(f.ids.visitFeature.textContent,'Canopy bridges');
    f.run("visitIsland('amber');visitFeature(1)");assert.equal(f.ids.visitArt.src,'assets/island-amber.webp');assert.equal(f.ids.visitFeature.textContent,'Fossil exhibition plaza');
    assert.equal(f.run('JSON.stringify(snapshotGame())'),before);
});
test('demo scenario grants starter resources, one live hybrid and normal progression; standard start remains unchanged',()=>{
    const demo=fixture(new Map(),{DEMO_RESEARCH_SCENARIO:true});assert.equal(demo.run('amber'),600);assert.equal(demo.run('dna'),850);assert.equal(demo.run('labLevel'),1);assert.equal(demo.run('animals.length'),10);assert.equal(demo.run('getUnlockedDinos().length'),12);assert.equal(demo.run('speciesFor(51).genome.generation'),1);
    const normal=fixture();assert.equal(normal.run('amber'),250);assert.equal(normal.run('animals.length'),1);assert.equal(normal.run('getUnlockedDinos().length'),1);
    demo.run('saveGame()');const restored=fixture(demo.storage,{DEMO_RESEARCH_SCENARIO:true});assert.equal(restored.run('animals.length'),10);assert.equal(restored.run('hybridTotal'),1);
});
console.log(passed+' genetic enterprise groups passed.');
