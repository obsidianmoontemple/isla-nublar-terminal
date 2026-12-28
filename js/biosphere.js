// v9.0 living biosphere: species are genome templates; specimens and eggs are separate.
const MAX_ANIMALS = 240, MAX_EGGS = 6, DAY_SECONDS = 30;
let animals = [], eggs = [], nextAnimalId = 1, nextEggId = 1, parkSeconds = 0;
let biosphereTimer = null;
let parkTickAt = performance.now();
function visualParkTime(now=performance.now()){return parkSeconds+Math.max(0,Math.min(1,(now-parkTickAt)/1000));}
// A small, render-only jitter buffer absorbs normal timer variance without
// changing the game clock. It never extrapolates outside checked segments.
// Active incident/escort presentation stays on the current segment so the
// animal and responder always use the same collision-checked fraction.
function cameraPresentationTime(clock,now=performance.now()){
    const buffered=!containmentState?.incident&&ecologyEngine?.previous?.time===parkSeconds-1;
    const lower=Math.max(0,parkSeconds-(buffered?1:0)),upper=parkSeconds+1;
    const ideal=Math.max(lower,visualParkTime(now)-(buffered?.15:0));
    if(!Number.isFinite(clock.time)||!Number.isFinite(clock.at)||now<clock.at||now-clock.at>1500||clock.tick>parkSeconds){
        clock.time=ideal;
    }else{
        const dt=Math.max(0,(now-clock.at)/1000),prediction=clock.time+dt;
        // Gently reconcile timer jitter instead of resetting the visual
        // clock at every tick. A delayed frame uses its true elapsed time.
        const correction=Math.max(-dt*.08,Math.min(dt*.08,(ideal-prediction)*.10));
        clock.time=Math.max(lower,Math.min(upper,Math.max(clock.time,prediction+correction)));
    }
    clock.at=now;clock.tick=parkSeconds;
    return clock.time;
}
let ecologyEngine=null, ecologySettings=null, containmentState=null;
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
    return animals.filter(a => a.zone === zone && (a.paddock === paddock || actualPaddock(a) === paddock) && a.id !== exclude).length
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
    if(index===4&&CanopyReserves.shore(CanopyReserves.find(parkDevelopment,index,pad))&&!CanopyReserves.shoreSpecies(s))return false;
    if(index===5&&CanopyReserves.aviary(CanopyReserves.find(parkDevelopment,index,pad)))return CanopyReserves.flightSpecies(s);
    if(index===6&&CanopyReserves.marine(CanopyReserves.find(parkDevelopment,index,pad)))return s.type==='aquatic';
    if(index===5||index===6)return true; // specialized ecosystems arrive later
    const incomingPredator=s.diet==='Carnivore';
    return [...animals.filter(a=>a.id!==exclude),...eggs].filter(a=>a.zone===zone&&(a.paddock===pad||actualPaddock(a)===pad))
        .every(a=>{const mate=speciesFor(a.speciesId);return mate&&(mate.diet==='Carnivore')===incomingPredator&&(!incomingPredator||mate.id===s.id);});
}
function cohabitRisk(a) {
    const s=speciesFor(a.speciesId);
    const neighbors=animals.filter(b=>b.id!==a.id && b.zone===a.zone && actualPaddock(b)===actualPaddock(a)&&!(containmentState?.incident?.drill&&(b.id===containmentState.incident.animalId||a.id===containmentState.incident.animalId)));
    const mixed=neighbors.some(b=>(speciesFor(b.speciesId).diet==='Carnivore') !== (s.diet==='Carnivore'));
    const territorial = s.diet==='Carnivore' && neighbors.some(b=>speciesFor(b.speciesId).diet==='Carnivore' && b.speciesId!==a.speciesId);
    const alone=isHerdSpecies(s)&&!neighbors.some(b=>b.speciesId===a.speciesId);
    return {mixed,territorial,alone};
}
// Managed breeding reserves one incubation slot and one habitat slot.
// Pedigrees remain bounded and independent of sold/deceased ancestors.
const Breeding=(()=>{
    const duration=8,window=180,cooldown=240,cost=250;
    const unique=ids=>[...new Set(ids)].sort((a,b)=>a-b);
    const initial=id=>({sex:id%2?'Female':'Male',pedigree:{generation:0,parents:[],grandparents:[],greatGrandparents:[]},breedReadyAt:0});
    const ancestry=a=>[a.id,...a.pedigree.parents,...a.pedigree.grandparents,...a.pedigree.greatGrandparents];
    const related=(a,b)=>ancestry(a).some(id=>ancestry(b).includes(id));
    function validate(p,limit){
        if(!p||!Number.isSafeInteger(p.generation)||p.generation<0||p.generation>1000000)throw Error('Invalid specimen pedigree.');
        const result={generation:p.generation};
        for(const [key,max] of [['parents',2],['grandparents',4],['greatGrandparents',8]]){
            const ids=p[key];if(!Array.isArray(ids)||ids.length>max||ids.some(id=>!Number.isSafeInteger(id)||id<1||id>=limit)||unique(ids).length!==ids.length)throw Error('Invalid specimen ancestry.');
            result[key]=unique(ids);
        }
        if(result.parents.length!==(p.generation?2:0)||!p.generation&&(result.grandparents.length||result.greatGrandparents.length)||p.generation===1&&(result.grandparents.length||result.greatGrandparents.length)||p.generation===2&&result.greatGrandparents.length)throw Error('Invalid pedigree generation.');
        return result;
    }
    const child=(a,b)=>({generation:Math.max(a.pedigree.generation,b.pedigree.generation)+1,parents:unique([a.id,b.id]),grandparents:unique([...a.pedigree.parents,...b.pedigree.parents]),greatGrandparents:unique([...a.pedigree.grandparents,...b.pedigree.grandparents])});
    const active=e=>e.natural===true&&e.courtship<duration;
    const sameHabitat=(a,b)=>a.zone===b.zone&&a.paddock===b.paddock;
    const healthy=a=>a.health>=75&&a.hunger<=45&&a.stress<=35;
    const incident=a=>{const i=containmentState?.incident;return i&&i.zone===sectorList.indexOf(a.zone)&&[i.home,i.pad,i.dest].includes(a.paddock);};
    const available=a=>!isEscaped(a)&&!incident(a);
    function quote(a,b){
        if(!a||!b||a.id===b.id)return 'Choose two adults.';
        if(a.sex!=='Female'||b.sex!=='Male'||a.speciesId!==b.speciesId)return 'Select an opposite-sex adult of the same genome.';
        if(!sameHabitat(a,b)||!available(a)||!available(b))return 'Both adults must share a secure assigned habitat.';
        if(stage(a)!=='Adult'||stage(b)!=='Adult')return 'Both specimens must be adults.';
        if(related(a,b))return 'Blocked: shared ancestry within three generations.';
        if(!healthy(a)||!healthy(b))return 'Both adults need health ≥75%, hunger ≤45%, stress ≤35%.';
        if([a,b].some(p=>p.breedReadyAt>parkSeconds||eggs.some(e=>active(e)&&e.pedigree.parents.includes(p.id))))return 'A parent is already paired or recovering.';
        const s=speciesFor(a.speciesId),r=ecologyRecord(a);
        if(!suitable(s,a.zone)||!safeAssignment(s,a.zone,a.paddock)||!(Ecology.groundAnimal(r)||r.marine||r.aviary))return 'A compatible simulated habitat is required.';
        if(eggs.length>=MAX_EGGS||animals.length+eggs.length>=MAX_ANIMALS||occupancy(a.zone,a.paddock)>=capacity(a.zone))return 'No free incubation or habitat space.';
        if(businessState.cash<cost)return 'Insufficient park cash for breeding care.';
        return '';
    }
    function begin(a,b){
        const reason=quote(a,b);if(reason){logMessage('BREEDING · '+reason);return false;}
        if(!operationalCharge(cost,'Breeding veterinary monitoring'))return false;
        const id=nextEggId++,s=speciesFor(a.speciesId),time=hatchDuration(s),trait=(id+a.id+b.id)%2?a.trait:b.trait;
        eggs.push({id,speciesId:s.id,zone:a.zone,paddock:a.paddock,duration:time,remaining:time,natural:true,trait,pedigree:child(a,b),courtship:0,deadline:parkSeconds+window});
        a.breedReadyAt=b.breedReadyAt=parkSeconds+cooldown;
        logMessage('COURTSHIP AUTHORIZED · '+individualLabel(a)+' + '+individualLabel(b)+' · space reserved.','Genetics');ecologySync();renderHatchery();updateHatcheryDestination();saveGame();return true;
    }
    function cancel(id,reason='Cancelled by park manager'){
        const e=eggs.find(e=>e.id===id&&active(e));if(!e)return false;
        eggs=eggs.filter(x=>x!==e);logMessage('COURTSHIP ENDED · '+reason+' · reservation released.','Genetics');return true;
    }
    function cancelFor(id,reason){let changed=false;for(const e of [...eggs])if(active(e)&&e.pedigree.parents.includes(id))changed=cancel(e.id,reason)||changed;return changed;}
    function advance(){
        let changed=false;
        for(const e of [...eggs]){
            if(!active(e)){e.remaining--;continue;}
            const [a,b]=e.pedigree.parents.map(id=>animals.find(x=>x.id===id));
            if(!a||!b||!sameHabitat(a,b)||a.zone!==e.zone||a.paddock!==e.paddock||!available(a)||!available(b)||parkSeconds>=e.deadline){
                changed=cancel(e.id,parkSeconds>=e.deadline?'Pair did not settle in time':'Parent or habitat unavailable')||changed;continue;
            }
            const x=ecologyEngine?.items.get(a.id),y=ecologyEngine?.items.get(b.id),r=ecologyRecord(a),q=ecologyRecord(b),radius=r.marine?Ecology.marineRadius:r.aviary?Ecology.flightRadius:Ecology.footprint;
            if(x?.mode==='courtship'&&y?.mode==='courtship'&&healthy(a)&&healthy(b)&&Math.hypot(x.x-y.x,(x.y??0)-(y.y??0),x.z-y.z)<=radius(r)+radius(q)+4){
                e.courtship++;if(e.courtship===duration){logMessage('BREEDING SUCCESS · '+speciesFor(e.speciesId).name+' · natural incubation begins.','Genetics');changed=true;}
            }
        }
        return changed;
    }
    function records(list,pending){
        const map=new Map();
        for(const e of pending)if(active(e)){const [a,b]=e.pedigree.parents;map.set(a,b);map.set(b,a);}
        return list.map(r=>map.has(r.id)?{...r,courtship:map.get(r.id)}:r);
    }
    return {duration,window,cooldown,cost,initial,validate,related,child,active,sameHabitat,quote,begin,cancel,cancelFor,advance,records};
})();
function refreshBreeding(){
    const mother=byId('breedMother'),father=byId('breedFather');if(!mother||!father)return;
    const fill=(id,el,list)=>{setOptions(id,list.map(a=>String(a.id)),el.value);for(const o of el.options){const a=animals.find(x=>x.id===Number(o.value));if(a)o.textContent=individualLabel(a)+' · '+a.paddock+(a.pedigree.generation?' · F'+a.pedigree.generation:'');}};
    fill('breedMother',mother,animals.filter(a=>a.sex==='Female'&&stage(a)==='Adult'));
    const a=animals.find(a=>a.id===Number(mother.value));
    fill('breedFather',father,animals.filter(b=>a&&b.sex==='Male'&&stage(b)==='Adult'&&a.speciesId===b.speciesId&&Breeding.sameHabitat(a,b)));
    const b=animals.find(b=>b.id===Number(father.value)),reason=Breeding.quote(a,b);
    text('breedStatus',reason||(a.trait===b.trait?'Guaranteed inherited trait: '+a.trait:'Offspring inherits one parental trait: '+a.trait+' / '+b.trait));
    byId('breedStart').disabled=!!reason;
}
function startBreeding(){return Breeding.begin(animals.find(a=>a.id===Number(byId('breedMother').value)),animals.find(a=>a.id===Number(byId('breedFather').value)));}
function trackBreeding(id){const e=eggs.find(e=>e.id===id&&Breeding.active(e)),i=e?animals.findIndex(a=>e.pedigree.parents.includes(a.id)):-1;if(i>=0)jumpToFeed(i);}
function cancelBreeding(id){if(Breeding.cancel(id)){renderHatchery();updateHatcheryDestination();saveGame();}}
function pedigreeLabel(a){return a.pedigree.generation?'F'+a.pedigree.generation+' · parents '+a.pedigree.parents.map(id=>'#'+String(id).padStart(4,'0')).join(' / '):'Founder · no recorded parents';}
function makeAnimal(s,zone,paddock,ageDays=0,trait='Standard DNA') {
    const id=nextAnimalId++;return {id,...Breeding.initial(id),speciesId:s.id, zone,paddock,ageDays,health:100,hunger:20,stress:10,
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
    text('eggCount',`${eggs.length} / ${MAX_EGGS} incubators reserved`);refreshBreeding();
    if(!eggs.length){grid.innerHTML='<p class="empty-state">No specimens incubating. Select an unlocked genome to begin.</p>';return;}
    for(const egg of eggs){
        const s=speciesFor(egg.speciesId);
        const card=document.createElement('div');card.className='card egg-card';
        const progress=Math.round(100*(1-egg.remaining/egg.duration));
        if(Breeding.active(egg)){card.innerHTML=`<div class="sector-details"><strong>COURTSHIP · ${s.name}</strong><p>Parents ${egg.pedigree.parents.map(id=>'#'+String(id).padStart(4,'0')).join(' / ')} · ${egg.paddock}</p><progress max="${Breeding.duration}" value="${egg.courtship}"></progress><p>${egg.courtship}/${Breeding.duration} close-contact seconds · ${Math.max(0,egg.deadline-parkSeconds)}s left to settle</p><button class="business-secondary" onclick="trackBreeding(${egg.id})">Watch pair</button> <button class="business-secondary" onclick="cancelBreeding(${egg.id})">Cancel pairing</button></div>`;grid.appendChild(card);continue;}
        card.innerHTML=`<div class="sector-details"><strong>${s.development==='embryo'?'EMBRYO':'EGG'} ${egg.id} · ${s.name}</strong><p>${egg.zone} · ${egg.paddock}</p><progress max="100" value="${progress}"></progress><p>${egg.remaining}s remaining · ${progress}%</p>${egg.natural?`<p>Natural offspring · F${egg.pedigree.generation} · ${egg.trait}</p>`:''}</div>`;
        grid.appendChild(card);
    }
}
// Ecology state is owned by the park clock, independent of any open camera.
function ecologyRecord(a,s=speciesFor(a.speciesId),development=parkDevelopment){
    const zone=sectorList.indexOf(a.zone),reserve=CanopyReserves.find(development,zone,a.paddock);
    return {...a,zone,diet:s.diet,navigation:CanopyReserves.navigation(reserve),shore:CanopyReserves.shoreSpecies(s)?CanopyReserves.shore(reserve):null,marine:s.type==='aquatic'?CanopyReserves.marine(reserve):null,aviary:CanopyReserves.flightSpecies(s)?CanopyReserves.aviary(reserve):null,type:s.type,herd:isHerdSpecies(s),
        genetic:s.genome?.stats,baseId:s.hybrid?s.baseId:s.id,maturity:stage(a)==='Adult'?1:stage(a)==='Adolescent'?.73:.47,
        size:(RigCatalog.resolve(s)?.size??1)*(stage(a)==='Adult'?1:stage(a)==='Adolescent'?.73:.47)};
}
function securityPads(pads=paddocksBySector){return sectorList.map(z=>pads[z]);}
function actualPaddock(a){return containmentState?.incident?.animalId===a.id?containmentState.incident.pad:a.paddock;}
function isEscaped(a){return Boolean(a&&containmentState?.incident?.animalId===a.id);}
function baseEcologyRecords(list=animals,lookup=speciesFor,development=parkDevelopment,pending=eggs){return Breeding.records(list.map(a=>ecologyRecord(a,lookup(a.speciesId),development)),pending);}
function ecologyRecords(list=animals,lookup=speciesFor,security=containmentState,development=parkDevelopment,pending=eggs){return Containment.records(security,baseEcologyRecords(list,lookup,development,pending));}
function ecologySync(){
    containmentState??=Containment.create();
    ecologySettings??=Ecology.settings(null);
    ecologyEngine??=Ecology.create(parkSeconds);
    Ecology.sync(ecologyEngine,ecologyRecords(),parkSeconds);
}
function ecologyPose(a,s,seconds){
    return Ecology.pose(ecologyEngine,Containment.effective(containmentState,ecologyRecord(a,s)),containmentState?.incident?Math.max(parkSeconds,seconds):seconds,Habitat3D.groundHeight,!containmentState?.incident)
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
    ecologySettings=Ecology.settings(Ecology.presets[name]);
    if(name==='sanctuary'){containmentState.options.frequency='off';containmentState.options.mortality=false;containmentState.options.humanInjuries=false;containmentState.options.humanMortality=false;}
    refreshEcologyControls();refreshContainment();saveGame();
    logMessage('Wildlife settings: '+name.toUpperCase()+'.');
}
function setEcologyOption(key,value){
    if(!Object.hasOwn(Ecology.defaults,key)||typeof value!=='boolean')return;
    ecologySettings={...ecologySettings,[key]:value};refreshEcologyControls();saveGame();
}
function updateEcologyTelemetry(a){
    const s=ecologySettings?.enabled&&ecologyEngine?.items.get(a.id);
    text('telemetryThirst',s&&!ecologyRecord(a).marine&&!ecologyRecord(a).aviary?Math.round(s.thirst)+'%':'—');
    text('telemetryEnergy',s?Math.round(s.energy)+'%':'—');
}
function tickEcology(){
    // E.step already synchronizes residents and validates the swept paths.
    // Only active recovery needs the earlier sync for evasion preparation.
    if(!ecologyEngine||!containmentState||!ecologySettings||containmentState.incident)ecologySync();
    const hadIncident=Boolean(containmentState.incident);
    let changed=false;
    const {effects,events,securityEvents,changed:incidentChanged}=Containment.tick(containmentState,ecologyEngine,baseEcologyRecords(),securityPads(),parkSeconds,ecologySettings,zoneVoltages,baseVoltages);
    const byAnimal=new Map(animals.map(a=>[a.id,a])),dead=new Set();
    for(const e of effects){const a=byAnimal.get(e.id);if(!a||dead.has(a.id))continue;
        if(e.kind==='fish')logMessage('CAUGHT FISH · '+individualLabel(a)+' · hunger reduced by '+Math.min(a.hunger,-e.hunger)+' points.','Wildlife');
        for(const k of ['health','hunger','stress'])if(e[k]){
            const lethal=k==='health'&&ecologySettings.injuries&&containmentState.options.mortality&&['contact','counter'].includes(e.kind);
            if(lethal&&a.health+e[k]<=0){dead.add(a.id);Containment.recordDeath(containmentState,ecologyRecord(a),parkSeconds,e.kind);logMessage('SPECIMEN LOST · '+individualLabel(a));}
            else a[k]=clamp(a[k]+e[k],k==='health'?5:0,100);changed=true;
        }
    }
    if(dead.size){for(const id of dead)Breeding.cancelFor(id,'Parent lost');const selected=activeAnimal()?.id;animals=animals.filter(a=>!dead.has(a.id));activeFeedIndex=Math.max(0,animals.findIndex(a=>a.id===selected));ecologySync();
        if(!animals.length&&byId('parkView').classList.contains('active')){Habitat3D.unloadHabitat();switchTab('biosphere');}
    }
    const securityLabels={alert:'PERIMETER FAILURE',gate:'Home gate reached',crossed:'Asset crossed perimeter',loose:'Asset at large', 'team-arrived':'Response rover deployed',secured:'Asset secured by response team',returning:'Guided return commenced','return-gate':'Return gate reached','home-gate':'Asset entered home reserve',recovered:'RECOVERY COMPLETE',trace:'Coarse trace detected','no-trace':'No trace in scan range',searched:'Sector searched',sighting:'Visual contact confirmed','lost-contact':'Visual contact lost','recovery-interrupted':'Recovery link interrupted','ranger-injury':'RANGER INJURED','ranger-loss':'RANGER CASUALTY','medical-withdrawal':'Medical withdrawal'};
    for(const e of securityEvents){const a=byAnimal.get(e.id);if(a)logMessage('CONTAINMENT · '+securityLabels[e.kind]+' · '+individualLabel(a));}
    if(ecologySettings.enabled&&ecologySettings.hydration&&ecologySettings.waterStress&&parkSeconds%DAY_SECONDS===0){
        for(const a of animals){const s=ecologyEngine.items.get(a.id);if(s?.thirst>=80){a.stress=clamp(a.stress+3);a.health=clamp(a.health-2,5,100);changed=true;}}
    }
    const labels={stalk:'stalking',pursuit:'pursuing',contact:'encounter / prey escapes',display:'threat display at',drink:'drinking',graze:'foraging',feed:'feeding on supplied ration',fish:'fishing at the shoreline',rest:'settling to rest'};
    for(const e of events.slice(0,12)){const a=byAnimal.get(e.id),b=byAnimal.get(e.target);if(a)logMessage(individualLabel(a)+' · '+labels[e.kind]+(b?' · '+individualLabel(b):'')+(e.injury?' · injury':''));}
    if(activeAnimal()&&byId('parkView').classList.contains('active'))updateEcologyTelemetry(activeAnimal());
    if(hadIncident||containmentState.incident||securityEvents.length||byId('ops').classList.contains('active'))refreshContainment();
    return changed||incidentChanged;
}
function updateNeeds(a) {
    const s=speciesFor(a.speciesId),risk=cohabitRisk(a);
    const compatible=suitable(s,a.zone),crowded=occupancy(a.zone,actualPaddock(a))>capacity(a.zone);
    const genes=s.genome?.stats||{};
    a.ageDays+=(a.trait==='Avian Growth Accelerator'||(genes.growth||0)>=.42&&a.ageDays%2===0)&&a.ageDays<8?2:1;
    a.hunger=clamp(a.hunger+Math.max(2,Math.round((s.diet==='Carnivore'?7:5)*(1-(genes.metabolism||0)*.35))));
    const opt=ecologySettings||Ecology.defaults;
    const shift=(compatible||!opt.habitatStress?-4:10)+(crowded&&opt.crowdStress?8:0)+(risk.mixed&&opt.mixedStress?12:0)+(risk.territorial&&opt.territoryStress?7:0)+(risk.alone&&opt.isolationStress?2:-1)+(a.temperament==='Watchful'?1:0)-(a.trait==='Cuttlefish Camouflage'?2:0)-Math.round((genes.calm||0)*4);
    const reserve=CanopyReserves.find(parkDevelopment,sectorList.indexOf(a.zone),actualPaddock(a));
    a.stress=clamp(a.stress+shift-(compatible&&!isEscaped(a)?(reserve?.enrichment||0)*2:0));
    const harm=(a.hunger>=80&&opt.hungerHarm?5:0)+(a.stress>=75&&opt.stressHarm?4:0)+(!compatible&&opt.habitatStress?2:0);
    // Routine needs remain nonfatal; only optional encounter mortality can remove a specimen.
    a.health=clamp(a.health+(harm?-harm:(a.hunger<50&&a.stress<35?2:0))+(a.trait==='Amphibian Regeneration Matrix'?2:0)+Math.round((genes.recovery||0)*3),5,100);
}
function animalMood(a) {
    if(isEscaped(a))return Containment.labels[containmentState.incident.phase];
    if(a.health<30)return 'CRITICAL · treatment required';
    if(a.hunger>=80)return 'HUNGRY · feeding required';
    if(a.stress>=65)return 'AGITATED · high stress';
    if(a.stress>=30)return 'WATCHFUL';
    return ['Calm','Curious','Watchful'].includes(a.temperament)?a.temperament.toUpperCase():'CALM';
}
function tickBiosphere() {
    if(document.hidden)return;
    parkSeconds++;parkTickAt=performance.now();
    const oldRoster=animals.map(a=>a.id).join(',');
    const incidentStamp=()=>{const i=containmentState?.incident;return [i?.id,i?.phase,i?.pad,i?.team?.staged,containmentState?.humanInjuries,containmentState?.humanLosses,containmentState?.losses,containmentState?.recovered].join('|');};
    const oldIncident=incidentStamp();
    let changed=false;
    const breedingChanged=Breeding.advance();
    const due=eggs.filter(e=>e.remaining<=0);
    eggs=eggs.filter(e=>e.remaining>0);
    for(const e of due){
        const s=speciesFor(e.speciesId);
        const a=makeAnimal(s,e.zone,e.paddock,0,e.trait||'Standard DNA');if(e.natural)a.pedigree=e.pedigree;animals.push(a);changed=true;
        logMessage(`HATCH COMPLETE: ${individualLabel(a)} arrived in ${e.paddock}.`);
    }
    if(parkSeconds%DAY_SECONDS===0){animals.forEach(updateNeeds);changed=true;}
    changed=tickEcology()||changed;
    const rosterChanged=oldRoster!==animals.map(a=>a.id).join(',');
    const financialChanged=businessTick();
    text('parkDay',`Park day ${Math.floor(parkSeconds/DAY_SECONDS)+1}`);
    if(byId('hatchery').classList.contains('active')) {
        renderHatchery(); if(changed)updateHatcheryDestination();
    }
    // Rebuild only the screen being viewed. The simulation and saves continue
    // independently; switchTab refreshes each deferred screen on entry.
    if(changed){
        if(byId('parkMap').classList.contains('active'))refreshParkMap();
        if(byId('genetics').classList.contains('active'))geneMarketPreview();
        if(byId('biosphere').classList.contains('active'))renderBiosphereRegistry();
        if(byId('sectorDetailView').classList.contains('active'))renderSectorCensus(activeSectorFilter);
        if(byId('genetics').classList.contains('active'))updateWuTargetSelect();
        if(byId('parkView').classList.contains('active')&&activeAnimal())updateTelemetry(activeAnimal());
    }
    if(rosterChanged){updateFeedSelectors();updateWuTargetSelect();if(byId('genetics').classList.contains('active'))geneLabRefresh();if(!byId('hatchery').classList.contains('active'))updateHatcherySelect();}
    // Keep critical transitions and completed business days durable immediately.
    // Routine movement/vitals checkpoints every 5 seconds avoid synchronously
    // serializing the full park every second during a long active breach.
    if(rosterChanged||breedingChanged||financialChanged||oldIncident!==incidentStamp())saveGame();
    else if(parkSeconds%5===0)queueRoutineSave();
}
function startBiosphereClock() {
    if(biosphereTimer!==null)clearInterval(biosphereTimer);
    biosphereTimer=setInterval(tickBiosphere,1000);
    if(typeof window.addEventListener==='function')window.addEventListener('pagehide',saveGame);
}
function moveAnimal(a,zone,pad) {
    if(!a||!sectorList.includes(zone)||!paddocksBySector[zone]?.includes(pad))return false;
    if(isEscaped(a)){logMessage('Active containment incident: recover this specimen before transfer.');return false;}
    if(a.zone===zone&&a.paddock===pad)return true;
    if(occupancy(zone,pad,a.id)>=capacity(zone)){logMessage('Destination paddock is full.');updateTelemetry(a);return false;}
    const s=speciesFor(a.speciesId);
    if(!suitable(s,zone)){logMessage('Transfer rejected: unsuitable habitat for this species.');updateTelemetry(a);return false;}
    if(!safeAssignment(s,zone,pad,a.id)){logMessage('Transfer rejected: incompatible wildlife. Choose a separate paddock.');updateTelemetry(a);return false;}
    Breeding.cancelFor(a.id,'Parent transferred');a.zone=zone;a.paddock=pad;ecologySync();
    updateTelemetry(a);renderSectorCensus(activeSectorFilter);renderBiosphereRegistry();
    logMessage(`${individualLabel(a)} transferred to ${zone}, ${pad}.`);saveGame();return true;
}
function careForAnimal(a,action) {
    if(!a)return;
    if(isEscaped(a)){logMessage('Recover the escaped specimen before routine care.');return;}
    if(action==='feed'){
        if(a.hunger===0){logMessage('Specimen is already fed.');return;}
        if(businessState.rations>0)businessState.rations--;else if(!operationalCharge(45,'Specimen feeding'))return;
        a.hunger=clamp(a.hunger-45);a.stress=clamp(a.stress-5);
        ecologySync();if(ecologySettings.enabled)Ecology.requestRation(ecologyEngine,a.id);
    }else if(action==='treat'){
        if(a.health===100&&a.stress===0){logMessage('Treatment not needed.');return;}
        if(businessState.medical>0)businessState.medical--;else if(!operationalCharge(120,'Veterinary treatment'))return;
        a.health=clamp(a.health+25);a.stress=clamp(a.stress-25);
    }else if(action==='agitate')a.stress=clamp(a.stress+20);
    else return;
    updateResourceUI();updateTelemetry(a);renderBiosphereRegistry();renderSectorCensus(activeSectorFilter);
    logMessage(`${individualLabel(a)} · ${action==='treat'?'veterinary treatment':action==='feed'?'feeding completed':'stress increased'}.`);saveGame();
}
function spriteStyle(s) { return SpecimenArt.portraitStyle(s); }
function animalCard(a) {
    const s=speciesFor(a.speciesId),card=document.createElement('div');card.className='card animal-card';
    card.innerHTML=`<div class="animal-portrait" data-specimen-art="${s.id}" style="${spriteStyle(s)}" role="img" aria-label="${SpecimenArt.portraitLabel(s)}"></div><div class="sector-details"><strong>${individualLabel(a)}</strong><span class="stage-tag">${stage(a)} · ${a.sex} · Day ${a.ageDays} · ${a.temperament}</span><p>${a.zone} · ${actualPaddock(a)}${isEscaped(a)?' · ASSIGNED: '+a.paddock+' · '+animalMood(a):''}</p><div class="vital-row"><span>Health ${a.health}%</span><progress value="${a.health}" max="100"></progress></div><div class="vital-row"><span>Hunger ${a.hunger}%</span><progress value="${a.hunger}" max="100"></progress></div><div class="vital-row"><span>Stress ${a.stress}%</span><progress value="${a.stress}" max="100"></progress></div><p>Trait: ${a.trait}</p><p>${pedigreeLabel(a)}</p>${s.hybrid?`<p>Donors: ${s.donor1} + ${s.donor2}</p>`:''}<button class="sector-btn" onclick="jumpToFeed(${animals.indexOf(a)})">🌐 Live Optic Feed</button></div>`;
    return card;
}
const animalAtlas=typeof Image==='undefined'?null:new Image();
const biomeAtlas=typeof Image==='undefined'?null:new Image();
if(animalAtlas)animalAtlas.src='assets/prehistoric-atlas.png';
if(biomeAtlas)biomeAtlas.src='assets/biome-atlas.png';

// Operations desk: the player directs a mission; the park simulation resolves it.
function securitySelection(){return animals.find(a=>a.id===Number(byId('securityAnimal')?.value));}
function refreshContainment(){
    if(!containmentState||!byId('securityAnimal'))return;
    const c=containmentState,i=c.incident,sel=byId('securityAnimal'),eligible=animals.filter(a=>Containment.eligible(ecologyRecord(a)));
    const ids=eligible.map(a=>String(a.id)),prev=sel.value;
    if(Array.from(sel.options).map(o=>o.value).join(',')!==ids.join(',')){setOptions('securityAnimal',ids,prev);for(const o of sel.options)o.textContent=individualLabel(animals.find(a=>a.id===Number(o.value)));}
    const a=securitySelection(),asset=i&&animals.find(a=>a.id===i.animalId),z=a?sectorList.indexOf(a.zone):-1,condition=a?Containment.integrity(c,z,a.paddock):100;
    text('securityIncident',i?(i.drill?'DRILL · ':'BREACH · ')+Containment.labels[i.phase]:'All assigned paddocks secure');
    text('securityLocation',asset?individualLabel(asset)+' · '+asset.zone+' · Home: '+i.home+' · Actual: '+i.pad:'No active incident');
    text('securityTeam',!i?'Standby':!i.team?'Awaiting dispatch':i.team.staged?'Dispatched · staging at destination':i.phase==='loose'?(i.search?.mode==='manual'?'Player-led ranger':'Autonomous rover')+' · '+(i.search?.visible?'Visual contact':'Searching'):i.phase==='secured'?'On site · recovery hold':'Escort / home transfer');
    text('securityCondition',a?a.paddock+' integrity: '+condition+'%':'Select a land specimen');
    text('securityStats','Recovered: '+c.recovered+' · Animal losses: '+c.losses+' · Injured responders: '+c.humanInjuries+' · Responder fatalities: '+c.humanLosses);
    text('securityHistory',c.history.slice(0,5).map(x=>'#'+x.id+' · '+(speciesFor(x.speciesId)?.name||'Specimen')+' · '+x.outcome.toUpperCase()+(x.drill?' (drill)':'')).join(' | ')||'No completed incidents');
    byId('securityFrequency').value=c.options.frequency;byId('securityMortality').checked=c.options.mortality;byId('securityHumanInjuries').checked=c.options.humanInjuries;byId('securityHumanMortality').checked=c.options.humanMortality;
    byId('securityDrill').disabled=!!i||!a;byId('securityDispatch').disabled=!i||!!i.team;byId('securityManual').disabled=!i||!!i.team||(!i.drill&&availableRangers()===0);byId('securityLocate').disabled=!asset;
    if(byId('securityFieldPanel'))byId('securityFieldPanel').hidden=!(i?.team&&i.search?.mode==='manual');
    refreshFieldControls();
    byId('securityRepair').disabled=!a||condition===100||businessState?.cash<200||!!(i&&i.zone===z&&[i.home,i.dest].includes(a.paddock));
}
function setContainmentFrequency(value){if(!['off','low','normal','high'].includes(value))return;containmentState.options.frequency=value;refreshContainment();saveGame();}
function setContainmentMortality(value){containmentState.options.mortality=value===true;refreshContainment();saveGame();}
function startContainmentDrill(){const a=securitySelection();if(!a)return;const r=ecologyRecord(a);if(Containment.start(containmentState,r,securityPads()[r.zone],parkSeconds,true)){logMessage('SAFE RECOVERY DRILL · '+individualLabel(a));refreshGameUI();saveGame();}}
function dispatchContainment(mode='auto'){if(mode==='manual'&&containmentState.incident&&!containmentState.incident.drill&&availableRangers()===0){logMessage('No available ranger. Hire a responder or dispatch the AI rover.');return;}if(Containment.dispatch(containmentState,mode)){logMessage(mode==='manual'?'Player-led ranger dispatched. Choose a search sector.':'AI rover dispatched to survey terrain.');refreshContainment();saveGame();}}
function locateContainment(){const i=containmentState.incident;if(i){const index=animals.findIndex(a=>a.id===i.animalId);if(index>=0){Habitat3D.setCamera('field');byId('habitatCameraMode').value='field';jumpToFeed(index);}}}
function repairContainment(){const a=securitySelection();if(!a||businessState.cash<200)return;const z=sectorList.indexOf(a.zone);if(Containment.integrity(containmentState,z,a.paddock)<100&&Containment.repair(containmentState,z,a.paddock)){operationalCharge(200,'Perimeter repair');logMessage('Perimeter repaired: '+a.paddock+' ($200).');refreshContainment();saveGame();}}

function setRangerSafety(k,value){if(!['humanInjuries','humanMortality'].includes(k))return;containmentState.options[k]=value===true;refreshContainment();saveGame();}
function refreshFieldControls(){
    const i=containmentState?.incident,f=Containment.fieldReport(containmentState,parkSeconds),manual=!!(i?.phase==='loose'&&i.team&&!i.team.staged&&f?.mode==='manual');
    for(const prefix of ['securityField','opticField']){
        if(!byId(prefix+'Panel'))continue;
        if(prefix==='opticField')byId(prefix+'Panel').hidden=!i;
        text(prefix+'Report',!f?'Dispatch a recovery team to begin searching.':i.team?.staged?'Team en route to search area':!i.team?'Awaiting dispatch':(f.mode==='manual'?'PLAYER-LED RANGER':'AI ROVER')+' · '+(f.visible?'VISUAL CONTACT':'SEARCHING')+' · Order: '+f.command.toUpperCase()+' · responder health '+f.health+'%');
        text(prefix+'Trace',f&&f.clue>=0?'Last trace: '+Containment.sectorNames[f.clue]+' · '+f.age+' ticks old'+(f.visible?' · current sighting':' · unconfirmed'):'No confirmed trace. Exact location unknown.');
        text(prefix+'Progress',f?'Surveyed sectors: '+f.visits+' · '+(f.visible?'Specimen: '+f.exertion:'No visual')+' · Recovery link '+f.progress+'/'+f.required+(f.ready?' · Ready to authorize':''):'Capture link inactive');
        for(let n=0;n<9;n++){const button=byId(prefix+'Cell'+n);if(!button)continue;button.disabled=!manual;button.classList.toggle('field-team',f?.teamSector===n);button.classList.toggle('field-clue',f?.clue===n);button.classList.toggle('field-order',f?.waypoint===n);button.title=Containment.sectorNames[n];text(prefix+'Cell'+n,Containment.sectorNames[n].split(' · ')[0]+(f?.teamSector===n?' · TEAM':'')+(f?.clue===n?' · TRACE':''));}
        for(const d of ['N','W','E','S'])byId(prefix+'Steer'+d).disabled=!manual;
        for(const [key,enable] of [['Scan',f?.scanReady],['Follow',f?.visible&&f.command!=='follow'&&!f.authorized],['Hold',true],['Secure',f?.ready&&!f?.authorized]])byId(prefix+key).disabled=!manual||!enable;
    }
}
function fieldOrder(ok,label){if(ok){logMessage('FIELD OPS · '+label);refreshContainment();saveGame();}}
function securityWaypoint(n){fieldOrder(Containment.waypoint(containmentState,n),'Search '+Containment.sectorNames[n]);}
function securityScan(){fieldOrder(Containment.scan(containmentState,parkSeconds),'Trace scan requested');}
function securityFollow(){fieldOrder(Containment.follow(containmentState),'Follow confirmed visual');}
function securityHold(){fieldOrder(Containment.hold(containmentState),'Hold position');}
function securityAuthorize(){fieldOrder(Containment.authorize(containmentState),'Recovery authorized');}

function securitySteer(dx,dz){fieldOrder(Containment.steer(containmentState,dx,dz),'Ranger movement ordered');}
