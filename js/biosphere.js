// v9.0 living biosphere: species are genome templates; specimens and eggs are separate.
const MAX_ANIMALS = 240, MAX_EGGS = 6, DAY_SECONDS = 30;
let animals = [], eggs = [], nextAnimalId = 1, nextEggId = 1, parkSeconds = 0;
let biosphereTimer = null;
let ecologyEngine=null, ecologySettings=null;
const biomeProfiles = [
    {capacity:6, description:'Humid canopy, tall browse and shaded clearings'},
    {capacity:4, description:'Reinforced dry enclosure for terrestrial predators'},
    {capacity:8, description:'Open grassland with room for grazing herds'},
    {capacity:4, description:'Warm rocky terrain and territorial refuges'},
    {capacity:6, description:'Freshwater shallows and dense reeds'},
    {capacity:5, description:'Open coastal airspace and elevated perches'},
    {capacity:4, description:'Deep marine water with broad swimming space'},
    {capacity:5, description:'Cold, exposed tundra with seasonal shelter'}
];
const spriteCells = {longneck:0,raptor:1,ceratopsian:2,trex:3,stegosaur:4,frilled_raptor:1,hadrosaur:5,ankylosaur:6,flocky:7,swarm:1,tiny_ceratopsian:2,pterosaur:9,small_flyer:9,aquatic:8,baryonyx:10,tundra:1,spinosaurus:11,mammoth:0,ice_mammal:2,ice_predator:1,insect_flyer:9,arthropod:6,sea_arthropod:8};
const clamp = (x,min=0,max=100) => Math.max(min,Math.min(max,x));
const speciesFor = id => dinoDatabase.find(s => s.id === id);
const activeAnimal = () => animals[activeFeedIndex];
function individualLabel(a) { return `#${String(a.id).padStart(4,'0')} · ${speciesFor(a.speciesId).name}`; }
function stage(a) { return a.ageDays < 3 ? 'Juvenile' : a.ageDays < 8 ? 'Adolescent' : 'Adult'; }
function occupancy(zone,paddock,exclude=0) {
    return animals.filter(a => a.zone === zone && a.paddock === paddock && a.id !== exclude).length
        + eggs.filter(e=>e.zone === zone && e.paddock===paddock).length;
}
function capacity(zone) { return biomeProfiles[sectorList.indexOf(zone)]?.capacity ?? 0; }
function suitable(species,zone) {
    const i=sectorList.indexOf(zone);
    if(Array.isArray(species.habitatZones))return species.habitatZones.includes(i);
    if(['pterosaur','small_flyer'].includes(species.type)) return i===5;
    if(species.type==='aquatic') return i===6;
    if(['spinosaurus','baryonyx'].includes(species.type)) return [4,6].includes(i);
    if(species.type==='tundra') return i===7;
    // A terrestrial creature cannot live in deep water, an aviary or the glacial zone.
    if([5,6,7].includes(i)) return false;
    if(species.diet==='Carnivore') return [1,3,4].includes(i);
    return [0,2,4].includes(i);
}
function isHerdSpecies(s) { if(typeof s.herd==='boolean')return s.herd; return ['longneck','ceratopsian','tiny_ceratopsian','hadrosaur','stegosaur','ankylosaur','flocky'].includes(s.type); }
// Routine land assignments do not intentionally create predator/prey
// encounters. Same-species carnivores and compatible herbivores can share
// an enclosure; legacy mixed saves stay intact so players can separate them.
function safeAssignment(s,zone,pad,exclude=0){
    const index=sectorList.indexOf(zone);
    if(index===5||index===6)return true; // specialized ecosystems arrive later
    const incomingPredator=s.diet==='Carnivore';
    return [...animals.filter(a=>a.id!==exclude),...eggs].filter(a=>a.zone===zone&&a.paddock===pad)
        .every(a=>{const mate=speciesFor(a.speciesId);return mate&&(mate.diet==='Carnivore')===incomingPredator&&(!incomingPredator||mate.id===s.id);});
}
function cohabitRisk(a) {
    const s=speciesFor(a.speciesId);
    const neighbors=animals.filter(b=>b.id!==a.id && b.zone===a.zone && b.paddock===a.paddock);
    const mixed=neighbors.some(b=>(speciesFor(b.speciesId).diet==='Carnivore') !== (s.diet==='Carnivore'));
    const territorial = s.diet==='Carnivore' && neighbors.some(b=>speciesFor(b.speciesId).diet==='Carnivore' && b.speciesId!==a.speciesId);
    const alone=isHerdSpecies(s)&&!neighbors.some(b=>b.speciesId===a.speciesId);
    return {mixed,territorial,alone};
}
function makeAnimal(s,zone,paddock,ageDays=0,trait='Standard DNA') {
    return {id:nextAnimalId++,speciesId:s.id, zone,paddock,ageDays,health:100,hunger:20,stress:10,
        temperament:['Calm','Curious','Watchful'][Math.floor(Math.random()*3)],trait};
}
function seedAnimals() {
    if(animals.length===0) { const s=dinoDatabase[0]; animals.push(makeAnimal(s,s.zone,s.paddock,12)); }
}
function hatchCost(s) { return {amber:5,dna:Math.max(10,s.requiredShards*2)}; }
function hatchDuration(s) { return 15+s.requiredShards; }
function updateHatcherySelect() {
    const select=byId('hatchSpecies');
    if(!select)return;
    const previous=select.value;
    const species=getUnlockedDinos();
    setOptions('hatchSpecies',species.map(s=>String(s.id)),previous);
    Array.from(select.options).forEach(o=>{const s=speciesFor(Number(o.value));if(s)o.textContent=s.name;});
    updateHatcheryDestination(true);
}
function updateHatcheryDestination(resetZone=false) {
    const s=speciesFor(Number(byId('hatchSpecies').value));
    if(!s)return;
    const zoneSelect=byId('hatchZone'), previous=zoneSelect.value;
    const recommended=sectorList.filter(z=>suitable(s,z));
    const zone=resetZone||!recommended.includes(previous)?(recommended.includes(s.zone)?s.zone:recommended[0]):previous;
    setOptions('hatchZone',recommended,zone);
    const p=byId('hatchPaddock').value;
    const pads=paddocksBySector[zoneSelect.value]||[];
    const room=pads.filter(p=>occupancy(zoneSelect.value,p)<capacity(zoneSelect.value)&&safeAssignment(s,zoneSelect.value,p));
    setOptions('hatchPaddock',room,p);
    const c=hatchCost(s);
    SpecimenArt.decorate(byId('hatchPortrait'),s);
    text('hatchCost',`${c.amber} amber + ${c.dna} DNA · ${hatchDuration(s)} sec incubation`);
    byId('hatchStartButton').disabled=room.length===0||eggs.length>=MAX_EGGS||animals.length+eggs.length>=MAX_ANIMALS;
    text('hatchCapacity',room.length===0?'No compatible space in this zone. Create a paddock or move a specimen.':`${room.length} paddock(s) with room`);
}
function startIncubation() {
    const s=speciesFor(Number(byId('hatchSpecies').value)),zone=byId('hatchZone').value,pad=byId('hatchPaddock').value;
    if(!s||!getUnlockedDinos().includes(s)||!suitable(s,zone)||!paddocksBySector[zone]?.includes(pad)) {logMessage('Choose an unlocked genome and a compatible destination.');return;}
    if(eggs.length>=MAX_EGGS||animals.length+eggs.length>=MAX_ANIMALS||occupancy(zone,pad)>=capacity(zone)){logMessage('Incubator or destination is full.');return;}
    if(!safeAssignment(s,zone,pad)){logMessage('Destination contains incompatible wildlife. Choose a separate paddock.');return;}
    const c=hatchCost(s);
    if(amber<c.amber||dna<c.dna){logMessage('Insufficient amber or DNA to incubate this genome.');return;}
    amber-=c.amber;dna-=c.dna;
    eggs.push({id:nextEggId++,speciesId:s.id,zone,paddock:pad,remaining:hatchDuration(s),duration:hatchDuration(s)});
    updateResourceUI();renderHatchery();updateHatcheryDestination();renderSectorCensus(activeSectorFilter);saveGame();
    logMessage(`Incubation started: ${s.name}. Destination reserved: ${pad}.`);
}
function renderHatchery() {
    const grid=byId('eggQueue');if(!grid)return;grid.innerHTML='';
    text('eggCount',`${eggs.length} / ${MAX_EGGS} incubators`);
    if(!eggs.length){grid.innerHTML='<p class="empty-state">No specimens incubating. Select an unlocked genome to begin.</p>';return;}
    for(const egg of eggs){
        const s=speciesFor(egg.speciesId);
        const card=document.createElement('div');card.className='card egg-card';
        const progress=Math.round(100*(1-egg.remaining/egg.duration));
        card.innerHTML=`<div class="sector-details"><strong>${s.development==='embryo'?'EMBRYO':'EGG'} ${egg.id} · ${s.name}</strong><p>${egg.zone} · ${egg.paddock}</p><progress max="100" value="${progress}"></progress><p>${egg.remaining}s remaining · ${progress}%</p></div>`;
        grid.appendChild(card);
    }
}
// Ecology state is owned by the park clock, independent of any open camera.
function ecologyRecord(a,s=speciesFor(a.speciesId)){
    return {...a,zone:sectorList.indexOf(a.zone),diet:s.diet,type:s.type,herd:isHerdSpecies(s),
        baseId:s.hybrid?s.baseId:s.id,maturity:stage(a)==='Adult'?1:stage(a)==='Adolescent'?.73:.47,
        size:(RigCatalog.resolve(s)?.size??1)*(stage(a)==='Adult'?1:stage(a)==='Adolescent'?.73:.47)};
}
function ecologyRecords(list=animals,lookup=speciesFor){return list.map(a=>ecologyRecord(a,lookup(a.speciesId)));}
function ecologySync(){
    ecologySettings??=Ecology.settings(null);
    ecologyEngine??=Ecology.create(parkSeconds);
    Ecology.sync(ecologyEngine,ecologyRecords(),parkSeconds);
}
function ecologyPose(a,s,seconds){
    return Ecology.pose(ecologyEngine,ecologyRecord(a,s),Math.max(parkSeconds,seconds),Habitat3D.groundHeight)
        ||Habitat3D.specimenPose(a,s.type,sectorList.indexOf(a.zone),seconds,s.diet);
}
function refreshEcologyControls(){
    if(!ecologySettings)return;
    for(const [key,value] of Object.entries(ecologySettings)){const el=byId('eco_'+key);if(el)el.checked=value;}
    const choice=Object.keys(Ecology.presets).find(name=>Object.keys(Ecology.defaults).every(k=>Ecology.presets[name][k]===ecologySettings[k]));
    if(byId('ecologyPreset'))byId('ecologyPreset').value=choice||'custom';
}
function applyEcologyPreset(name){
    if(!Object.hasOwn(Ecology.presets,name))return;
    ecologySettings=Ecology.settings(Ecology.presets[name]);refreshEcologyControls();saveGame();
    logMessage('Wildlife settings: '+name.toUpperCase()+'.');
}
function setEcologyOption(key,value){
    if(!Object.hasOwn(Ecology.defaults,key)||typeof value!=='boolean')return;
    ecologySettings={...ecologySettings,[key]:value};refreshEcologyControls();saveGame();
}
function updateEcologyTelemetry(a){
    const s=ecologySettings?.enabled&&ecologyEngine?.items.get(a.id);
    text('telemetryThirst',s?Math.round(s.thirst)+'%':'—');
    text('telemetryEnergy',s?Math.round(s.energy)+'%':'—');
}
function tickEcology(){
    ecologySync();let changed=false;
    const {effects,events}=Ecology.step(ecologyEngine,ecologyRecords(),parkSeconds,ecologySettings);
    const byAnimal=new Map(animals.map(a=>[a.id,a]));
    for(const e of effects){const a=byAnimal.get(e.id);if(!a)continue;
        for(const k of ['health','hunger','stress'])if(e[k]){a[k]=clamp(a[k]+e[k],k==='health'?5:0,100);changed=true;}
    }
    if(ecologySettings.enabled&&ecologySettings.hydration&&ecologySettings.waterStress&&parkSeconds%DAY_SECONDS===0){
        for(const a of animals){const s=ecologyEngine.items.get(a.id);if(s?.thirst>=80){a.stress=clamp(a.stress+3);a.health=clamp(a.health-2,5,100);changed=true;}}
    }
    const labels={stalk:'stalking',pursuit:'pursuing',contact:'encounter / prey escapes',display:'threat display at',drink:'drinking',graze:'foraging',feed:'feeding on supplied ration',rest:'settling to rest'};
    for(const e of events.slice(0,12)){const a=byAnimal.get(e.id),b=byAnimal.get(e.target);if(a)logMessage(individualLabel(a)+' · '+labels[e.kind]+(b?' · '+individualLabel(b):'')+(e.injury?' · nonfatal injury':''));}
    if(activeAnimal())updateEcologyTelemetry(activeAnimal());
    return changed;
}
function updateNeeds(a) {
    const s=speciesFor(a.speciesId),risk=cohabitRisk(a);
    const compatible=suitable(s,a.zone),crowded=occupancy(a.zone,a.paddock)>capacity(a.zone);
    a.ageDays+=a.trait==='Avian Growth Accelerator' && a.ageDays<8?2:1;
    a.hunger=clamp(a.hunger+(s.diet==='Carnivore'?7:5));
    const opt=ecologySettings||Ecology.defaults;
    const shift=(compatible||!opt.habitatStress?-4:10)+(crowded&&opt.crowdStress?8:0)+(risk.mixed&&opt.mixedStress?12:0)+(risk.territorial&&opt.territoryStress?7:0)+(risk.alone&&opt.isolationStress?2:-1)+(a.temperament==='Watchful'?1:0)-(a.trait==='Cuttlefish Camouflage'?2:0);
    a.stress=clamp(a.stress+shift);
    const harm=(a.hunger>=80&&opt.hungerHarm?5:0)+(a.stress>=75&&opt.stressHarm?4:0)+(!compatible&&opt.habitatStress?2:0);
    // No irreversible animal death in this initial release; critical animals can be treated.
    a.health=clamp(a.health+(harm?-harm:(a.hunger<50&&a.stress<35?2:0))+(a.trait==='Amphibian Regeneration Matrix'?2:0),5,100);
}
function animalMood(a) {
    if(a.health<30)return 'CRITICAL · treatment required';
    if(a.hunger>=80)return 'HUNGRY · feeding required';
    if(a.stress>=65)return 'AGITATED · high stress';
    if(a.stress>=30)return 'WATCHFUL';
    return ['Calm','Curious','Watchful'].includes(a.temperament)?a.temperament.toUpperCase():'CALM';
}
function tickBiosphere() {
    if(document.hidden)return;
    parkSeconds++;
    let changed=false;
    for(const e of eggs)e.remaining--;
    const due=eggs.filter(e=>e.remaining<=0);
    eggs=eggs.filter(e=>e.remaining>0);
    for(const e of due){
        const s=speciesFor(e.speciesId);
        const a=makeAnimal(s,e.zone,e.paddock);animals.push(a);changed=true;
        logMessage(`HATCH COMPLETE: ${individualLabel(a)} arrived in ${e.paddock}.`);
    }
    if(parkSeconds%DAY_SECONDS===0){animals.forEach(updateNeeds);changed=true;}
    changed=tickEcology()||changed;
    text('parkDay',`Park day ${Math.floor(parkSeconds/DAY_SECONDS)+1}`);
    if(byId('hatchery').classList.contains('active')) {
        renderHatchery(); if(changed)updateHatcheryDestination();
    }
    if(changed){renderBiosphereRegistry();renderSectorCensus(activeSectorFilter);updateWuTargetSelect();updateFeedSelectors();if(activeAnimal())updateTelemetry(activeAnimal());}
    if(changed||parkSeconds%10===0)saveGame();
}
function startBiosphereClock() {
    if(biosphereTimer!==null)clearInterval(biosphereTimer);
    biosphereTimer=setInterval(tickBiosphere,1000);
    if(typeof window.addEventListener==='function')window.addEventListener('pagehide',saveGame);
}
function moveAnimal(a,zone,pad) {
    if(!a||!sectorList.includes(zone)||!paddocksBySector[zone]?.includes(pad))return false;
    if(a.zone===zone&&a.paddock===pad)return true;
    if(occupancy(zone,pad,a.id)>=capacity(zone)){logMessage('Destination paddock is full.');updateTelemetry(a);return false;}
    const s=speciesFor(a.speciesId);
    if(!suitable(s,zone)){logMessage('Transfer rejected: unsuitable habitat for this species.');updateTelemetry(a);return false;}
    if(!safeAssignment(s,zone,pad,a.id)){logMessage('Transfer rejected: incompatible wildlife. Choose a separate paddock.');updateTelemetry(a);return false;}
    a.zone=zone;a.paddock=pad;ecologySync();
    updateTelemetry(a);renderSectorCensus(activeSectorFilter);renderBiosphereRegistry();
    logMessage(`${individualLabel(a)} transferred to ${zone}, ${pad}.`);saveGame();return true;
}
function careForAnimal(a,action) {
    if(!a)return;
    if(action==='feed'){
        if(a.hunger===0){logMessage('Specimen is already fed.');return;}
        if(amber<3){logMessage('Feeding costs 3 amber.');return;}
        amber-=3;a.hunger=clamp(a.hunger-45);a.stress=clamp(a.stress-5);
        ecologySync();if(ecologySettings.enabled)Ecology.requestRation(ecologyEngine,a.id);
    }else if(action==='treat'){
        if(a.health===100&&a.stress===0){logMessage('Treatment not needed.');return;}
        if(amber<8){logMessage('Treatment costs 8 amber.');return;}
        amber-=8;a.health=clamp(a.health+25);a.stress=clamp(a.stress-25);
    }else if(action==='agitate')a.stress=clamp(a.stress+20);
    else return;
    updateResourceUI();updateTelemetry(a);renderBiosphereRegistry();renderSectorCensus(activeSectorFilter);
    logMessage(`${individualLabel(a)} · ${action==='treat'?'veterinary treatment':action==='feed'?'feeding completed':'stress increased'}.`);saveGame();
}
function spriteStyle(s) { return SpecimenArt.portraitStyle(s); }
function animalCard(a) {
    const s=speciesFor(a.speciesId),card=document.createElement('div');card.className='card animal-card';
    card.innerHTML=`<div class="animal-portrait" data-specimen-art="${s.id}" style="${spriteStyle(s)}" role="img" aria-label="${SpecimenArt.portraitLabel(s)}"></div><div class="sector-details"><strong>${individualLabel(a)}</strong><span class="stage-tag">${stage(a)} · Day ${a.ageDays} · ${a.temperament}</span><p>${a.zone} · ${a.paddock}</p><div class="vital-row"><span>Health ${a.health}%</span><progress value="${a.health}" max="100"></progress></div><div class="vital-row"><span>Hunger ${a.hunger}%</span><progress value="${a.hunger}" max="100"></progress></div><div class="vital-row"><span>Stress ${a.stress}%</span><progress value="${a.stress}" max="100"></progress></div><p>Trait: ${a.trait}</p>${s.hybrid?`<p>Donors: ${s.donor1} + ${s.donor2}</p>`:''}<button class="sector-btn" onclick="jumpToFeed(${animals.indexOf(a)})">🌐 Live Optic Feed</button></div>`;
    return card;
}
const animalAtlas=typeof Image==='undefined'?null:new Image();
const biomeAtlas=typeof Image==='undefined'?null:new Image();
if(animalAtlas)animalAtlas.src='assets/prehistoric-atlas.png';
if(biomeAtlas)biomeAtlas.src='assets/biome-atlas.png';
