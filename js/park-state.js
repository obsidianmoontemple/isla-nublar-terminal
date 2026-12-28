// Shared game-state, UI synchronization and versioned local save support.
const SAVE_KEY = 'isla-terminal-v118-save';
const VERSION_17_SAVE_KEY = 'isla-terminal-v117-save';
const VERSION_16_SAVE_KEY = 'isla-terminal-v116-save';
const VERSION_15_SAVE_KEY = 'isla-terminal-v115-save';
const VERSION_14_SAVE_KEY = 'isla-terminal-v1012-save';
const VERSION_13_SAVE_KEY = 'isla-terminal-v1011-save';
const VERSION_12_SAVE_KEY = 'isla-terminal-v1010-save';
const VERSION_11_SAVE_KEY = 'isla-terminal-v109-save';
const VERSION_10_SAVE_KEY = 'isla-terminal-v108-save';
const VERSION_9_SAVE_KEY = 'isla-terminal-v107-save';
const VERSION_8_SAVE_KEY = 'isla-terminal-v106-save';
const VERSION_7_SAVE_KEY = 'isla-terminal-v105-save';
const VERSION_6_SAVE_KEY = 'isla-terminal-v104-save';
const VERSION_5_SAVE_KEY = 'isla-terminal-v103-save';
const VERSION_4_SAVE_KEY = 'isla-terminal-v102-save';
const VERSION_3_SAVE_KEY = 'isla-terminal-v94-save';
const PREVIOUS_SAVE_KEY = 'isla-terminal-v90-save';
const LEGACY_SAVE_KEY = 'isla-terminal-v88-save';
// Regional field expeditions. The concealed board is derived from the permit,
// not saved as editable rewards. Every completed layer can be claimed only once.
const Expeditions=(()=>{
    const sites=Object.freeze([
        {id:'verdant',name:'Verdant Formation',collection:'Terrestrial',fee:350,rig:1,artifacts:['fern','track'],theme:'forest'},
        {id:'cinder',name:'Cinder Basin',collection:'Terrestrial',fee:550,rig:2,artifacts:['egg','bone'],theme:'earth'},
        {id:'tidal',name:'Tidal Shale',collection:'Marine',fee:500,rig:1,artifacts:['shell','tooth'],theme:'ocean'},
        {id:'frost',name:'Frostbound Moraine',collection:'Glacial',fee:650,rig:2,artifacts:['ivory','pollen'],theme:'ice'},
        {id:'sky',name:'Skyfall Escarpment',collection:'Aerial',fee:550,rig:1,artifacts:['wing','feather'],theme:'earth'},
        {id:'amber',name:'Ancient Amber Grove',collection:'Invertebrate',fee:450,rig:1,artifacts:['inclusion','trilobite'],theme:'forest'}
    ].map(s=>Object.freeze({...s,artifacts:Object.freeze(s.artifacts)})));
    const artifacts=Object.freeze(Object.fromEntries([
        ['fern','Fern impression','Leaf veins preserved in a fine-grained sediment slab.','garden'],
        ['track','Titan track cast','A broad footprint left in an ancient floodplain.','fossil'],
        ['egg','Mineralized eggshell','A fragment of a prehistoric nesting site.','statue'],
        ['bone','Ironstone bone fragment','Weathered bone preserved in a reddish mineral matrix.','fossil'],
        ['shell','Spiral shell cast','A beautifully preserved chambered marine shell.','fountain'],
        ['tooth','Marine predator tooth','A dense tooth from an ancient ocean predator.','fossil'],
        ['ivory','Glacial ivory fragment','A pale fragment preserved in frozen sediment.','statue'],
        ['pollen','Ancient pollen sample','Fine grains reveal a lost cold-climate ecosystem.','tree'],
        ['wing','Wing membrane impression','Delicate tissue traces etched into shale.','pergola'],
        ['feather','Feather impression','A fine branching imprint from a prehistoric flyer.','garden'],
        ['inclusion','Amber inclusion','A tiny ancient organism trapped in fossil resin.','lamp'],
        ['trilobite','Trilobite cast','A segmented silhouette preserved in ancient rock.','fossil']
    ].map(([id,name,description,decor])=>[id,Object.freeze({name,description,decor})])));
    const site=id=>sites.find(s=>s.id===id),count=30,cap=1000000;
    const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
    const create=()=>({nextId:1,finds:0,album:{},active:null,history:[]});
    function unit(id,siteId,index,channel=0){
        let x=(Math.imul(id,0x9e3779b1)^Math.imul(index+1,0x85ebca6b)^Math.imul(channel+1,0xc2b2ae35)^Math.imul(sites.findIndex(s=>s.id===siteId)+1,0x27d4eb2d))>>>0;
        x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return ((x^(x>>>16))>>>0)/4294967296;
    }
    const budget=a=>36+4*(a.rig-1),scanBudget=a=>3+Math.floor((a.rig-1)/3);
    const remaining=a=>budget(a)-a.steps.reduce((n,v)=>n+v,0);
    function board(a,catalog,collection){
        const s=site(a.site);if(!s)return [];
        const pool=catalog.filter(d=>collection(d)===s.collection);
        if(!pool.length)throw Error('Empty expedition collection.');
        const rank=Array.from({length:count},(_,i)=>i).sort((i,j)=>unit(a.id,a.site,i,0)-unit(a.id,a.site,j,0)||i-j);
        const tiles=Array.from({length:count},(_,i)=>{
            const r=rank.indexOf(i),depth=1+Math.floor(unit(a.id,a.site,i,1)*3);
            if(r<2)return {kind:'artifact',artifact:s.artifacts[r],depth:Math.max(2,depth)};
            if(r<14){const d=pool[Math.floor(unit(a.id,a.site,i,2)*pool.length)];return {kind:'fossil',speciesId:d.id,depth,rare:['Epic','Apex'].includes(d.rarity)};}
            if(r<20)return {kind:'amber',depth,rare:unit(a.id,a.site,i,3)<.18};
            return {kind:'empty',depth};
        });
        // Blueprint caches are deliberately scarce, independent of the geological layers.
        // No reward changes on reload, and completed legacy tiles are never paid twice.
        if(unit(a.id,a.site,0,21)<.52){const k=Object.keys(CanopyPlan.blueprintSites).find(k=>CanopyPlan.blueprintSites[k]===a.site);tiles[rank[2+Math.floor(unit(a.id,a.site,0,22)*18)]].blueprint=k;}
        const decor={verdant:'tree',cinder:'statue',tidal:'pond',frost:'garden',sky:'pergola',amber:'lamp'}[a.site];
        for(let i=0;i<tiles.length;i++)if(['fossil','amber'].includes(tiles[i].kind)&&unit(a.id,a.site,i,23)<.075)tiles[i].decor=decor;
        return tiles;
    }
    function begin(s,id,rig,day){
        const p=site(id);if(!p||s.active||!integer(s.nextId,1,cap-1)||!integer(rig,p.rig,10)||!integer(day,0,cap))return false;
        s.active={id:s.nextId++,site:id,rig,day,steps:Array(count).fill(0),scans:[],position:{x:0,z:48,yaw:0}};return true;
    }
    function scan(a,i){
        if(!a||!integer(i,0,count-1)||a.scans.includes(i)||a.scans.length>=scanBudget(a))return false;
        a.scans.push(i);return true;
    }
    const surveyed=(a,i)=>a.scans.some(j=>Math.abs(i%6-j%6)+Math.abs(Math.floor(i/6)-Math.floor(j/6))<=1);
    function dig(s,i,catalog,collection){
        const a=s.active;if(!a||!integer(i,0,count-1)||remaining(a)<=0)return null;
        const tiles=board(a,catalog,collection),t=tiles[i];if(a.steps[i]>=t.depth)return null;
        a.steps[i]++;const complete=a.steps[i]===t.depth;
        if(complete&&t.kind!=='empty')s.finds=Math.min(cap,s.finds+1);
        let first=false;
        if(complete&&t.kind==='artifact'){
            const r=s.album[t.artifact];first=!r;
            if(r)r.count=Math.min(cap,r.count+1);else s.album[t.artifact]={count:1,day:a.day,claimed:false};
        }
        return {complete,tile:t,first,exhausted:remaining(a)===0||a.steps.every((n,j)=>n===tiles[j].depth)};
    }
    function finish(s,catalog,collection){
        const a=s.active;if(!a)return null;
        const tiles=board(a,catalog,collection),found=tiles.filter((t,i)=>t.kind!=='empty'&&a.steps[i]===t.depth);
        const r={id:a.id,site:a.site,day:a.day,rig:a.rig,actions:budget(a)-remaining(a),finds:found.length,artifacts:found.filter(t=>t.kind==='artifact').length};
        s.history.unshift(r);s.history=s.history.slice(0,12);s.active=null;return r;
    }
    function restore(v,rig,day,catalog,collection,version=18){
        if(v==null)return create();const bad=()=>{throw Error('Invalid expedition archive.');};
        if(!v||!integer(v.nextId,1,cap)||!integer(v.finds,0,cap)||!v.album||typeof v.album!=='object'||Array.isArray(v.album)||!Array.isArray(v.history)||v.history.length>12)bad();
        const s=create();s.nextId=v.nextId;s.finds=v.finds;
        let total=0;for(const [id,a] of Object.entries(v.album)){
            if(!Object.hasOwn(artifacts,id)||!a||!integer(a.count,1,cap)||!integer(a.day,0,day)||typeof a.claimed!=='boolean')bad();
            total+=a.count;s.album[id]={count:a.count,day:a.day,claimed:a.claimed};
        }
        if(total>v.finds)bad();
        let prior=v.nextId,recorded=0;
        for(const r of v.history){const p=site(r?.site);if(!p||!integer(r.id,1,prior-1)||!integer(r.day,0,day)||!integer(r.rig,p.rig,rig)||!integer(r.actions,0,budget(r))||!integer(r.finds,0,Math.min(20,r.actions))||!integer(r.artifacts,0,Math.min(2,r.finds)))bad();prior=r.id;recorded+=r.finds;s.history.push({id:r.id,site:r.site,day:r.day,rig:r.rig,actions:r.actions,finds:r.finds,artifacts:r.artifacts});}
        if(v.active!=null){const a=v.active,p=site(a.site);
            if(!p||a.id!==v.nextId-1||s.history.some(r=>r.id>=a.id)||!integer(a.rig,p.rig,rig)||!integer(a.day,0,day)||!Array.isArray(a.steps)||a.steps.length!==count||!Array.isArray(a.scans)||a.scans.length>scanBudget(a)||new Set(a.scans).size!==a.scans.length||!a.scans.every(i=>integer(i,0,count-1)))bad();
            const tiles=board(a,catalog,collection);
            if(!a.steps.every((n,i)=>integer(n,0,tiles[i].depth))||remaining(a)<=0||a.steps.every((n,i)=>n===tiles[i].depth))bad();
            const found=tiles.filter((t,i)=>t.kind!=='empty'&&a.steps[i]===t.depth);recorded+=found.length;
            for(const t of found)if(t.kind==='artifact'&&!s.album[t.artifact])bad();
            const pos=a.position??(version<18?{x:0,z:48,yaw:0}:null);
            if(!pos||!FieldTerrain.validPosition(a,pos))bad();
            s.active={id:a.id,site:a.site,rig:a.rig,day:a.day,steps:[...a.steps],scans:[...a.scans],position:{x:pos.x,z:pos.z,yaw:pos.yaw}};
        }
        if(recorded>s.finds)bad();return s;
    }
    return {sites,artifacts,site,create,board,begin,scan,surveyed,dig,finish,budget,scanBudget,remaining,restore,unit,count};
})();
let expeditionState=Expeditions.create();

// Park achievements are permanent high-water records from actual simulation
// systems. Rewards are explicit, fixed and claimed once; no real purchases.
const Prestige=(()=>{
    const tracks=Object.freeze({builder:'Park architecture',discovery:'Discovery & research',wildlife:'Wildlife stewardship',enterprise:'Park enterprise'});
    const missions=Object.freeze([
        ['first-land','builder','Room to grow','Acquire four total park parcels.','land',4,30,{cash:450}],
        ['first-build','builder','Welcoming destination','Place five real Canopy buildings or decorations.','built',5,40,{decor:'bench'}],
        ['sanctuary','builder','Room to roam','Create two editable wildlife reserves.','reserves',2,55,{cash:1500}],
        ['district','builder','A thriving district','Own sixteen land parcels.','land',16,70,{decor:'statue'}],
        ['architect','builder','Master architect','Place twenty-four Canopy buildings or decorations.','built',24,90,{cash:3000,decor:'fountain'}],
        ['blueprint-build','builder','Discovery made real','Build an original unlocked blueprint attraction or decoration.','blueprintBuilt',1,70,{cash:1300}],
        ['fieldwork','discovery','Field scientist','Recover three finds on regional excavations.','finds',3,30,{amber:80}],
        ['collector','discovery','A cabinet of curiosities','Discover three different expedition artifacts.','artifacts',3,40,{decor:'fossil'}],
        ['genome','discovery','Genome researcher','Unlock eight base species in the genome vault.','genomes',8,55,{dna:150}],
        ['rig','discovery','Deep research','Upgrade the extraction rig to level four.','rig',4,70,{amber:300}],
        ['curator','discovery','The Lost Ages collection','Collect all twelve distinct artifacts.','artifacts',12,100,{diamonds:1,decor:'statue'}],
        ['master-plans','discovery','Archive of invention','Recover all six regional construction blueprints.','blueprints',6,100,{amber:300,dna:250}],
        ['herd','wildlife','A living collection','Care for four living animal residents.','animals',4,30,{amber:90}],
        ['diversity','wildlife','A diverse biosphere','Care for six distinct living species.','diversity',6,40,{dna:120}],
        ['welfare','wildlife','Sanctuary standard','Maintain six animals simultaneously at health ≥ 80, stress ≤ 30 and hunger ≤ 40.','healthy',6,55,{cash:1200,decor:'garden'}],
        ['offspring','wildlife','New generation','Successfully hatch a naturally bred animal.','offspring',1,70,{dna:200}],
        ['hybrid','wildlife','Genetic frontiers','Care for a living second-generation or higher hybrid.','hybrid',2,90,{cash:2200,dna:250}],
        ['visitors','enterprise','Opening day','Admit at least ten guests to the actual Canopy district in one daily report.','visitors',10,30,{cash:400}],
        ['services','enterprise','Guest experience','Complete twenty food, lodging or attraction orders in a single daily report.','services',20,40,{cash:750}],
        ['reputation','enterprise','Destination of choice','Reach at least 80% satisfaction on a settled day with forty or more guests.','satisfaction',80,55,{decor:'lamp',cash:1000}],
        ['profit','enterprise','A sustainable business','Earn a daily operating surplus of $1,500.','profit',1500,70,{cash:1800}],
        ['landmark','enterprise','Premier destination','Welcome one hundred guests to the actual Canopy district in a single day.','visitors',100,90,{cash:3500,decor:'statue'}]
    ].map(([id,track,name,description,metric,target,xp,reward])=>Object.freeze({id,track,name,description,metric,target,xp,reward:Object.freeze(reward)})));
    const bounds=Object.freeze({blueprints:6,blueprintBuilt:960,land:512,built:960,reserves:64,finds:1000000,artifacts:12,genomes:1000,rig:10,animals:10000,diversity:10000,healthy:10000,offspring:10000,hybrid:3,visitors:900,services:2700,satisfaction:100,profit:1000000000});
    const create=()=>({best:Object.fromEntries(Object.keys(bounds).map(k=>[k,0])),claimed:[]});
    const find=id=>missions.find(m=>m.id===id);
    function observe(s,values){for(const [k,max] of Object.entries(bounds)){const n=values[k];if(Number.isFinite(n))s.best[k]=Math.max(s.best[k],Math.min(max,Math.max(0,Math.floor(n))));}return s;}
    const ready=(s,m)=>Boolean(m&&!s.claimed.includes(m.id)&&s.best[m.metric]>=m.target);
    const points=s=>s.claimed.reduce((n,id)=>n+(find(id)?.xp||0),0);
    const ranks=Object.freeze([{name:'Founding researcher',xp:0},{name:'Park operator',xp:100},{name:'Island specialist',xp:250},{name:'Wildlife director',xp:450},{name:'Park visionary',xp:700},{name:'Legacy curator',xp:1000}].map(Object.freeze));
    function rank(s){const xp=points(s),i=ranks.findLastIndex(r=>xp>=r.xp);return {current:ranks[i],next:ranks[i+1]||null,xp};}
    function restore(v,version=18){if(v==null)return create();const bad=()=>{throw Error('Invalid prestige archive.');};
        if(!v||!v.best||typeof v.best!=='object'||Array.isArray(v.best)||(version>=18?Object.keys(v.best).length!==Object.keys(bounds).length:Object.keys(v.best).some(k=>!Object.hasOwn(bounds,k)))||!Array.isArray(v.claimed)||v.claimed.length>missions.length||new Set(v.claimed).size!==v.claimed.length)bad();
        const s=create();for(const [k,max] of Object.entries(bounds)){const x=v.best[k]??(version<18&&['blueprints','blueprintBuilt'].includes(k)?0:undefined);if(!Number.isSafeInteger(x)||x<0||x>max)bad();s.best[k]=x;}
        for(const id of v.claimed){const m=find(id);if(!m||s.best[m.metric]<m.target)bad();s.claimed.push(id);}return s;
    }
    return {tracks,missions,create,observe,ready,find,points,ranks,rank,restore};
})();
let prestigeState=Prestige.create();
function capturePrestige(){
    if(!businessState)return;
    const r=businessState.visitorReport,p=parkDevelopment;
    Prestige.observe(prestigeState,{
        blueprints:Object.keys(p.blueprints||{}).length,blueprintBuilt:p.canopy.items.filter(i=>CanopyPlan.isBlueprint(i.key)).length,
        land:p.districts.reduce((n,d)=>n+d.filter(i=>i!==null).length,0),built:p.canopy.items.length,reserves:p.canopy.reserves.length,
        finds:expeditionState.finds,artifacts:Object.keys(expeditionState.album).length,genomes:baseSpecies.filter(d=>genomeVault[d.name].count===d.requiredShards).length,rig:drillLevel,
        animals:animals.length,diversity:new Set(animals.map(a=>a.speciesId)).size,healthy:animals.filter(a=>a.health>=80&&a.hunger<=40&&a.stress<=30).length,
        offspring:animals.filter(a=>a.pedigree?.generation>0).length,hybrid:animals.reduce((n,a)=>{const d=speciesFor(a.speciesId);return Math.max(n,d?.hybrid?GeneticEnterprise.generation(d):0);},0),
        visitors:r?.districtGuests||0,services:r?['meal','lodging','exhibit'].reduce((n,k)=>n+r.services[k].served,0):0,
        satisfaction:r?.admitted>=40?businessState.satisfaction:0,profit:businessState.lastReport?.net||0
    });
}
function prestigeRewardText(m){
    const r=m.reward;return [r.cash?Business.money(r.cash):'',r.amber?r.amber+' Amber':'',r.dna?r.dna+' DNA':'',r.diamonds?r.diamonds+' Diamond':'',r.decor?ParkDevelopment.catalog[r.decor].name:'',m.xp+' Prestige XP'].filter(Boolean).join(' · ');
}
function claimPrestige(id){
    capturePrestige();const m=Prestige.find(id);if(!Prestige.ready(prestigeState,m))return false;const r=m.reward;
    if((r.decor&&parkDevelopment.inventory[r.decor]>=128)||businessState.cash+(r.cash||0)>1000000000||businessState.diamonds+(r.diamonds||0)>1000000000||!Number.isSafeInteger(amber+(r.amber||0))||!Number.isSafeInteger(dna+(r.dna||0))){
        text('prestigeNotice','Reward cannot fit in your inventory or wallet. Your achievement is saved; make space and claim again.');return false;
    }
    if(r.decor&&!ParkDevelopment.addItem(parkDevelopment,r.decor))return false;
    if(r.cash)Business.earn(businessState,r.cash,businessDay(),'Prestige · '+m.name);
    amber+=r.amber||0;dna+=r.dna||0;businessState.diamonds+=r.diamonds||0;prestigeState.claimed.push(id);
    const msg=m.name+' achieved · '+prestigeRewardText(m);text('prestigeNotice',msg);logMessage(msg,'System');updateResourceUI();saveGame();refreshBusiness();return true;
}
function refreshPrestige(){
    if(!byId('prestigeMissions')||byId('business_prestige').hidden)return;
    capturePrestige();const rank=Prestige.rank(prestigeState),track=byId('prestigeTrack').value||'builder';
    text('prestigeRank',rank.current.name);text('prestigeXP',rank.xp+' XP · '+prestigeState.claimed.length+' / '+Prestige.missions.length+' achievements claimed');
    text('prestigeNext',rank.next?'Next: '+rank.next.name+' at '+rank.next.xp+' XP':'Highest prestige rank earned');
    const meter=byId('prestigeRankMeter');meter.max=rank.next?.xp||rank.xp||1;meter.value=rank.xp;
    const list=byId('prestigeMissions'),key=JSON.stringify([track,prestigeState]);if(list.dataset.key===key)return;list.dataset.key=key;list.innerHTML='';
    for(const m of Prestige.missions.filter(m=>m.track===track)){
        const claimed=prestigeState.claimed.includes(m.id),ready=Prestige.ready(prestigeState,m),n=Math.min(m.target,prestigeState.best[m.metric]);
        const card=document.createElement('article');card.className='prestige-mission '+(claimed?'claimed':ready?'ready':'');
        const h=document.createElement('h3');h.textContent=m.name;const desc=document.createElement('p');desc.textContent=m.description;
        const progress=document.createElement('progress');progress.max=m.target;progress.value=n;progress.setAttribute('aria-label',m.name+' progress');
        const status=document.createElement('p');status.textContent=(claimed?'Completed':n+' / '+m.target)+' · '+prestigeRewardText(m);
        const btn=document.createElement('button');btn.type='button';btn.className=ready?'business-primary':'business-secondary';btn.textContent=claimed?'Claimed':ready?'Claim reward':'In progress';btn.disabled=!ready;btn.addEventListener('click',()=>claimPrestige(m.id));
        for(const node of [h,desc,progress,status,btn])card.appendChild(node);list.appendChild(card);
    }
}

const TRAITS = ['Standard DNA', 'Amphibian Regeneration Matrix', 'Cuttlefish Camouflage', 'Viper Toxic Gland', 'Avian Growth Accelerator', 'Bioluminescent Chromatophores'];
const PRIMARY_DONORS = ['Tree Frog', 'Pit Viper', 'Cuttlefish', 'Gorgonian Coral'];
const SECONDARY_DONORS = ['Basilisk Lizard', 'Wolverine', 'Electric Eel', 'Scorpion'];
const MOODS = {
    feed: { moodState: 'calm', baseMood: '🥗 [FED & CONTENT]', emoji: '🥗' },
    agitate: { moodState: 'agitated', baseMood: '⚡ [AGITATED / THREATENING]', emoji: '⚡' }
};
const byId = id => document.getElementById(id);
function text(id, value) { const el=byId(id),next=String(value); if(el&&el.textContent!==next)el.textContent=next; }

function updateResourceUI() {
    businessSync();text('walletCash',Business.money(businessState.cash));text('walletDiamonds',businessState.diamonds);
    ['walletAmber','amberCount', 'miningAmberCount', 'opsAmberCount'].forEach(id => text(id, amber));
    ['walletDNA','dnaCount', 'miningDnaCount', 'opsDnaCount'].forEach(id => text(id, dna));
}
function updateMiningUI() {
    text('drillLevelText', drillLevel);
    text('drillTier', `Level ${drillLevel}`);
    text('tierTime', `${25 + drillLevel * 5}s`);
    text('tierPayload', `${drillLevel.toFixed(1)}x`);
    text('miningTimer', extractionTimer);
    text('drillStability', `${drillStability}%`);
    text('rigUpgradeButton', drillLevel >= MAX_RIG_LEVEL ? 'MAXIMUM RIG LEVEL' : `UPGRADE RIG LEVEL (Cost: ${drillLevel * 100} Amber)`);
    byId('rigUpgradeButton').disabled = miningActive || drillLevel >= MAX_RIG_LEVEL;
    byId('drillStartButton').disabled = miningActive;
    byId('miningCollection').disabled = miningActive;
    const flushRemaining = Math.max(0, Math.ceil((nextFlushAt - Date.now()) / 1000));
    byId('flushButton').disabled = !miningActive || flushRemaining > 0 || drillStability === 100;
    text('flushButton', flushRemaining && miningActive ? `THERMAL FLUSH (${flushRemaining}s)` : 'THERMAL FLUSH');
}
function updateLabUI() {
    ['labLevelDisplay', 'labLevelNav', 'stationLabLevel'].forEach(id => text(id, labLevel));
    text('splicedCount', splicedTotal); text('hybridCount', hybridTotal);
    const button = byId('labUpgradeButton');
    button.disabled = labLevel >= MAX_LAB_LEVEL;
    text('labUpgradeButton', button.disabled ? 'MAXIMUM LAB LEVEL' : 'UPGRADE LAB LEVEL (150 Amber, 200 DNA)');
    text('labLevelDesc', labLevel >= 3 ? 'Lab Level 3: Gene Splicing and Hybridization are unlocked.' : `Lab Level ${labLevel}: Gene Splicing unlocked. Hybridization requires Level 3.`);
    byId('hybridCard').classList.toggle('locked-feature', labLevel < 3);
    text('hybridLockText', labLevel < 3 ? `🔒 LOCKED: Requires Lab Level 3 (Current: Level ${labLevel})` : 'HYBRIDIZATION UNLOCKED');
    ['hybridBase','hybridDonor1','hybridDonor2','hybridButton'].forEach(id => { byId(id).disabled = labLevel < 3; });
    updateWuTargetSelect();geneLabRefresh();
}
function updatePowerUI() {
    zoneVoltages.forEach((value, i) => {
        text(`zone${i + 1}Voltage`, value.toLocaleString('en-US') + 'V' + (value === 60000 ? ' (MAX)' : ''));
        byId(`zone${i + 1}Voltage`).style.color = value > baseVoltages[i] ? 'var(--neon-amber)' : 'var(--neon-cyan)';
    });
    const total = zoneVoltages.reduce((sum, v) => sum + v, 0);
    const base = baseVoltages.reduce((sum, v) => sum + v, 0);
    text('gridLoad', `${Math.round(total / base * 160)} MW (simulated)`);
}
function refreshGameUI() {
    ecologySync();refreshEcologyControls();refreshContainment();
    updateResourceUI(); refreshBusiness(); updateMiningUI(); updatePowerUI(); updateLabUI();
    renderGenomeVault(); renderBiosphereRegistry(); renderSectorCensus(activeSectorFilter);
    if(!activeAnimal())activeFeedIndex=0;
    if(activeAnimal())updateTelemetry(activeAnimal());
    updateHatcherySelect();renderHatchery();text('parkDay',`Park day ${Math.floor(parkSeconds/DAY_SECONDS)+1}`);
}
function updateTelemetry(a) {
    const s=speciesFor(a.speciesId),risk=cohabitRisk(a);
    text('activeFeedTitle', `Park Live Optics // ${a.zone} [${actualPaddock(a)}]`);
    text('telemetryName',individualLabel(a)); text('telemetrySector',a.zone);text('telemetryPaddock',actualPaddock(a)+(isEscaped(a)?' · Home: '+a.paddock:''));
    text('telemetryDiet',s.diet);text('telemetryStatusTag',animalMood(a));text('telemetryType',s.type.toUpperCase()+' PHYSIOLOGY');
    text('telemetryThreat',s.threat);text('telemetryTrait',a.trait+(s.hybrid?' · G'+GeneticEnterprise.generation(s)+' '+s.genome.pattern:''));
    text('telemetryAge',`${stage(a)} · ${a.ageDays} days`);text('telemetrySex',a.sex);text('telemetryPedigree',pedigreeLabel(a)); text('telemetryTemperament',a.temperament);
    updateEcologyTelemetry(a);
    text('telemetryHealth',a.health+'%');text('telemetryHunger',a.hunger+'%');text('telemetryStress',a.stress+'%');
    text('telemetryHabitat',!suitable(s,a.zone)?'Mismatched biome':risk.mixed?'Mixed predators/prey':risk.territorial?'Territorial conflict':risk.alone?'Herd companion recommended':'Compatible habitat');
    setOptions('telemetrySectorSelect',sectorList.filter(z=>suitable(s,z)||z===a.zone),a.zone);
    setOptions('telemetryPaddockSelect',paddocksBySector[a.zone].filter(p=>p===a.paddock||occupancy(a.zone,p,a.id)<capacity(a.zone)&&safeAssignment(s,a.zone,p,a.id)),a.paddock);
    for(const id of ['telemetrySectorSelect','telemetryPaddockSelect','telemetryFeedButton','telemetryTreatButton','telemetryAgitateButton'])if(byId(id))byId(id).disabled=isEscaped(a);
}
function setOptions(id, values, chosen) {
    const select = byId(id);
    if(Array.from(select.options).length===values.length&&Array.from(select.options).every((o,i)=>o.value===values[i])){if(values.includes(chosen)&&select.value!==chosen)select.value=chosen;return;}
    select.innerHTML = '';
    values.forEach(value => {
        const opt = document.createElement('option'); opt.value = value; opt.textContent = value; select.appendChild(opt);
    });
    if (values.includes(chosen)) select.value = chosen;
}
function upgradeLabLevel() {
    if (labLevel >= MAX_LAB_LEVEL) return;
    if (amber < 150 || dna < 200) { logMessage('Lab upgrade requires 150 amber and 200 DNA.'); return; }
    amber -= 150; dna -= 200; labLevel++;
    logMessage(`Laboratory upgraded to level ${labLevel}.`); updateResourceUI(); updateLabUI(); saveGame();
}
function executeGeneSplice() {
    const dino = animals.find(a => a.id === Number(byId('wuTargetSelect').value));
    const trait = byId('wuTraitSelect').value;
    if (!dino || !TRAITS.slice(1).includes(trait)) { logMessage('Select an unlocked specimen and a valid trait.'); return; }
    if (dino.trait === trait) { logMessage('Specimen already has that trait.'); return; }
    const cost = speciesFor(dino.speciesId).requiredShards * 3;
    if (dna < cost) { logMessage(`Splicing requires ${cost} DNA.`); return; }
    dna -= cost; dino.trait = trait; splicedTotal++;
    logMessage(`${individualLabel(dino)} trait updated to ${trait}.`);
    updateResourceUI(); updateLabUI();
    if (dino === activeAnimal()) updateTelemetry(dino);
    renderBiosphereRegistry();renderSectorCensus(activeSectorFilter);
    saveGame();
}
function updateHybridBaseSelect() {
    const select = byId('hybridBase');
    if (!select) return;
    const previous = select.value;
    const available = getUnlockedDinos().filter(d => !d.hybrid);
    setOptions('hybridBase', available.map(d => d.name), previous);
    updateHybridNamePreview();
}
function hybridName(base, p, s, id) {
    return `${base.name} / ${p.split(' ').map(w => w[0]).join('')}-${s.split(' ').map(w => w[0]).join('')} H${id}`;
}
function updateHybridNamePreview() {
    const base = getUnlockedDinos().find(d => !d.hybrid && d.name === byId('hybridBase').value);
    const p = byId('hybridDonor1').value, s = byId('hybridDonor2').value;
    text('hybridNamePreview', base && PRIMARY_DONORS.includes(p) && SECONDARY_DONORS.includes(s) ? hybridName(base, p, s, nextHybridId) : 'Select an unlocked base species');
}
function makeHybrid(base, p, s, id) {
    return {...base, id, name: hybridName(base, p, s, id), hybrid: true, rarity: 'Hybrid',
        baseId: base.id, donor1: p, donor2: s, trait: 'Standard DNA',genome:GeneticEnterprise.legacy(base,p,s)};
}
function breedNamedHybrid() {
    if (labLevel < 3 || hybridTotal >= MAX_HYBRIDS) { logMessage('Hybridization unavailable: level 3 required or registry capacity reached.'); return; }
    const base = getUnlockedDinos().find(d => !d.hybrid && d.name === byId('hybridBase').value);
    const p = byId('hybridDonor1').value, s = byId('hybridDonor2').value;
    if (!base || !PRIMARY_DONORS.includes(p) || !SECONDARY_DONORS.includes(s)) { logMessage('Select an unlocked base species and valid donors.'); return; }
    if (amber < 200 || dna < 300) { logMessage('Hybridization requires 200 amber and 300 DNA.'); return; }
    amber -= 200; dna -= 300;
    const hybrid = makeHybrid(base, p, s, nextHybridId++);
    dinoDatabase.push(hybrid); hybridTotal++;
    logMessage(`Hybrid genome registered: ${hybrid.name}.`); refreshGameUI(); updateHybridNamePreview(); saveGame();
}
function createPaddock() {
    const pads = paddocksBySector[activeSectorFilter];
    if (!pads || pads.length >= MAX_PADDOCKS) { logMessage('Paddock limit reached.'); return; }
    if(!operationalCharge(1800,"Paddock construction"))return;
    const name = `Paddock ${pads.length + 1}`;
    pads.push(name);
    renderSectorCensus(activeSectorFilter);
    const dino = activeAnimal();
    if (dino?.zone === activeSectorFilter) updateTelemetry(dino);
    logMessage(`${name} constructed in ${activeSectorFilter}.`); saveGame();
}
function balanceGrid() {
    zoneVoltages = [...baseVoltages]; updatePowerUI();
    logMessage('Simulated grid balanced; boosts reset to baseline.'); saveGame();
}
function scanPerimeters() {
    const boosted = zoneVoltages.filter((v, i) => v > baseVoltages[i]).length;
    logMessage(`Perimeter review: 8 zones; ${boosted} boosted. ${containmentState.incident?Containment.labels[containmentState.incident.phase]:'No active incident'}. ${Object.values(containmentState.condition).filter(v=>v<60).length} paddock(s) below 60% integrity.`);
}

// Only validated, versioned game data enters the engine; imports never inject HTML.
function snapshotGame() {
    capturePrestige();
    const specimens = dinoDatabase.map(d => ({id: d.id, zone: d.zone, paddock: d.paddock, trait: d.trait,
        mood: d.baseMood === MOODS.feed.baseMood ? 'feed' : d.baseMood === MOODS.agitate.baseMood ? 'agitate' : 'default',
        ...(d.hybrid ? {baseId: d.baseId, donor1: d.donor1, donor2: d.donor2,...(d.lineage?{lineage:d.lineage}: {})} : {})}));
    return {version: 18, amber, dna, labLevel, drillLevel, splicedTotal, zoneVoltages: [...zoneVoltages],
        paddockCounts: sectorList.map(zone => paddocksBySector[zone].length),
        shards: baseSpecies.map(d => genomeVault[d.name].count), specimens, animals: animals.map(a=>({...a})), eggs: eggs.map(e=>({...e})), nextAnimalId,nextEggId,parkSeconds,ecology:{settings:ecologySettings||Ecology.settings(null),state:Ecology.exportState(ecologyEngine)},containment:Containment.exportState(containmentState),business:JSON.parse(JSON.stringify(businessState||Business.create(parkSeconds,containmentState))),geneticsMarket:JSON.parse(JSON.stringify(geneticsMarket)),parkDevelopment:JSON.parse(JSON.stringify(parkDevelopment)),expeditions:JSON.parse(JSON.stringify(expeditionState)),prestige:JSON.parse(JSON.stringify(prestigeState))};
}
function validInt(value, min, max) { return Number.isSafeInteger(value) && value >= min && value <= max; }
function validateCatalog(data) {
    const old = data.version < 3, count = old ? LEGACY_BASE_COUNT : BASE_SPECIES_COUNT;
    if ( !validInt(data.amber, 0, Number.MAX_SAFE_INTEGER) || !validInt(data.dna, 0, Number.MAX_SAFE_INTEGER)
        || !validInt(data.labLevel, 1, MAX_LAB_LEVEL) || !validInt(data.drillLevel, 1, MAX_RIG_LEVEL)
        || !validInt(data.splicedTotal, 0, Number.MAX_SAFE_INTEGER)
        || !Array.isArray(data.shards) || data.shards.length !== count
        || !data.shards.every((v,i) => validInt(v, 0, baseSpecies[i].requiredShards))
        || data.shards[0] !== baseSpecies[0].requiredShards
        || !Array.isArray(data.paddockCounts) || data.paddockCounts.length !== sectorList.length
        || !data.paddockCounts.every(v => validInt(v, 4, MAX_PADDOCKS))
        || !Array.isArray(data.zoneVoltages) || data.zoneVoltages.length !== sectorList.length
        || !data.zoneVoltages.every((v,i) => validInt(v, baseVoltages[i], 60000))
        || !Array.isArray(data.specimens) || !validInt(data.specimens.length, count, count + MAX_HYBRIDS)) {
        throw Error('Invalid or unsupported saved game.');
    }
    const pads = Object.fromEntries(sectorList.map((zone,i) => [zone, [...availablePaddocks,
        ...Array.from({length: data.paddockCounts[i]-4}, (_,j) => `Paddock ${j+5}`)]]));
    const restored = [];
    for(const [i,entry] of data.specimens.entries()) {
        const expectedId = i < count ? baseSpecies[i].id : FIRST_HYBRID_ID + i - count;
        if (!entry || entry.id !== expectedId || !sectorList.includes(entry.zone) || !pads[entry.zone].includes(entry.paddock)
            || !TRAITS.includes(entry.trait) || !['default','feed','agitate'].includes(entry.mood)) throw Error('Invalid specimen record.');
        let dino;
        if (i < count) {if(entry.lineage!==undefined)throw Error('Invalid base lineage.');dino = {...baseSpecies[i]};}
        else if(entry.lineage!==undefined){
            const line=entry.lineage,unlocked=id=>restored.find(s=>s.id===id&&(s.hybrid||data.shards[baseSpecies.findIndex(b=>b.id===id)]===s.requiredShards));
            if(old||!line||!Number.isSafeInteger(line.host))throw Error('Invalid hybrid lineage.');
            const host=unlocked(line.host),q=GeneticEnterprise.quote(host,line.donors,unlocked);
            if(!q||restored.some(s=>s.genome?.signature===q.genome.signature))throw Error('Invalid hybrid lineage.');
            dino=GeneticEnterprise.create(host,q,entry.id,unlocked);
            if(!dino||entry.baseId!==dino.baseId||entry.donor1!==dino.donor1||entry.donor2!==dino.donor2)throw Error('Invalid hybrid lineage.');
        }
        else {
            const baseIndex = baseSpecies.slice(0,count).findIndex(d => d.id === entry.baseId);
            const base = baseSpecies[baseIndex];
            if (!base || data.shards[baseIndex] !== base.requiredShards ||
                !PRIMARY_DONORS.includes(entry.donor1) || !SECONDARY_DONORS.includes(entry.donor2)) throw Error('Invalid hybrid record.');
            dino = makeHybrid(base, entry.donor1, entry.donor2, entry.id);
        }
        Object.assign(dino, {zone: entry.zone, paddock: entry.paddock, trait: entry.trait}, MOODS[entry.mood] || {});
        restored.push(dino);
    }
    // Keep old hybrid IDs, animals, eggs, traits and resources unchanged.
    if(old){
        const additions=baseSpecies.slice(count).map(s=>({...s}));
        restored.splice(count,0,...additions);
        data={...data,shards:[...data.shards,...additions.map(()=>0)]};
    }
    return {data, pads, restored};
}
// v8.8 migration preserves every previously unlocked species as an adult animal.
function validateGame(data) {
    if(!data || ![1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18].includes(data.version))throw Error('Unsupported saved game version.');
    const result=validateCatalog(data);
    const {restored,pads}=result;
    const unlocked=id=>restored.some(s=>s.id===id&&(s.hybrid||result.data.shards[baseSpecies.findIndex(b=>b.id===id)]===s.requiredShards));
    if(data.version===1){
        let id=1;
        const migrated=restored.filter(s=>unlocked(s.id)).map(s=>({
            ...Breeding.initial(id),id:id++,speciesId:s.id,zone:s.zone,paddock:s.paddock,ageDays:12,health:100,hunger:20,
            stress:s.moodState==='agitated'?65:10,temperament:'Calm',trait:s.trait
        }));
        return {...result,individuals:migrated,pending:[],nextIndividualId:id,nextIncubatorId:1,parkTime:0,migrated:true};
    }
    if(!Array.isArray(data.animals)||!Array.isArray(data.eggs)||data.animals.length+data.eggs.length>MAX_ANIMALS||data.eggs.length>MAX_EGGS||
        !validInt(data.nextAnimalId,1,1000000)||!validInt(data.nextEggId,1,1000000)||!validInt(data.parkSeconds,0,1000000000))throw Error('Invalid biosphere save.');
    const animalIds=new Set(),eggIds=new Set();
    const validLocation=e=>e&&unlocked(e.speciesId)&&sectorList.includes(e.zone)&&pads[e.zone].includes(e.paddock);
    const individuals=data.animals.map(e=>{
        if(!validLocation(e)||!validInt(e.id,1,data.nextAnimalId-1)||animalIds.has(e.id)||!validInt(e.ageDays,0,1000000)||
            !validInt(e.health,5,100)||!validInt(e.hunger,0,100)||!validInt(e.stress,0,100)||!TRAITS.includes(e.trait)||
            !['Calm','Curious','Watchful'].includes(e.temperament))throw Error('Invalid individual specimen.');
        animalIds.add(e.id);
        const meta=data.version<12?{...Breeding.initial(e.id),...(e.sex!=null?{sex:e.sex,pedigree:e.pedigree,breedReadyAt:e.breedReadyAt}:{})}:e;
        if(!['Female','Male'].includes(meta.sex)||!validInt(meta.breedReadyAt,0,data.parkSeconds+Breeding.cooldown))throw Error('Invalid breeding profile.');
        return {id:e.id,sex:meta.sex,pedigree:Breeding.validate(meta.pedigree,e.id),breedReadyAt:meta.breedReadyAt,speciesId:e.speciesId,zone:e.zone,paddock:e.paddock,ageDays:e.ageDays,health:e.health,hunger:e.hunger,stress:e.stress,trait:e.trait,temperament:e.temperament};
    });
    const pending=data.eggs.map(e=>{
        const template=restored.find(s=>s.id===e?.speciesId);
        if(!validLocation(e)||!validInt(e.id,1,data.nextEggId-1)||eggIds.has(e.id)||!template||!suitable(template,e.zone)||e.duration!==hatchDuration(template)||!validInt(e.remaining,1,e.duration))throw Error('Invalid incubator record.');
        eggIds.add(e.id);
        const result={id:e.id,speciesId:e.speciesId,zone:e.zone,paddock:e.paddock,duration:e.duration,remaining:e.remaining};
        if(e.natural===true){
            if(data.version<12||!TRAITS.includes(e.trait)||!validInt(e.courtship,0,Breeding.duration)||!validInt(e.deadline,0,data.parkSeconds+Breeding.window)||e.courtship<Breeding.duration&&e.remaining!==e.duration)throw Error('Invalid natural incubation.');
            const pedigree=Breeding.validate(e.pedigree,data.nextAnimalId);if(!pedigree.generation)throw Error('Invalid natural pedigree.');
            Object.assign(result,{natural:true,trait:e.trait,pedigree,courtship:e.courtship,deadline:e.deadline});
        }else if(e.natural!==undefined)throw Error('Invalid incubation origin.');
        return result;
    });
    const paired=new Set();
    for(const e of pending){
        if(Breeding.active(e)){
            const [a,b]=e.pedigree.parents.map(id=>individuals.find(x=>x.id===id));
            if(!a||!b||a.sex===b.sex||a.speciesId!==e.speciesId||b.speciesId!==e.speciesId||!Breeding.sameHabitat(a,b)||a.zone!==e.zone||a.paddock!==e.paddock||Breeding.related(a,b)||paired.has(a.id)||paired.has(b.id)||JSON.stringify(Breeding.child(a,b))!==JSON.stringify(e.pedigree))throw Error('Invalid active courtship.');
            paired.add(a.id);paired.add(b.id);
        }
        const reserved=pending.filter(x=>x.zone===e.zone&&x.paddock===e.paddock).length;
        const present=individuals.filter(x=>x.zone===e.zone&&x.paddock===e.paddock).length;
        if(reserved+present>capacity(e.zone))throw Error('Incubator destination over capacity.');
    }
    if(data.ecology!=null&&(typeof data.ecology!=='object'||Array.isArray(data.ecology)||!data.ecology.settings))throw Error('Invalid ecology archive.');
    const lookup=id=>restored.find(s=>s.id===id);
    if(data.version>=4&&(!data.parkDevelopment||!data.parkDevelopment.canopy))throw Error('Invalid Canopy construction archive.');
    if(data.version>=5&&(!Array.isArray(data.parkDevelopment.canopy.paths)||!data.parkDevelopment.canopy.terrain||!Number.isSafeInteger(data.parkDevelopment.canopy.nextPath)))throw Error('Invalid Canopy civil works archive.');
    if(data.version>=6&&!Array.isArray(data.parkDevelopment.canopy.reserves))throw Error("Invalid wildlife reserve archive.");
    if(data.version>=7&&(!Array.isArray(data.parkDevelopment.districts)||data.parkDevelopment.districts.some(d=>!Array.isArray(d)||d.length!==CanopyPlan.TILES)))throw Error("Invalid expanded parcel archive.");
    if(data.version>=18&&!data.parkDevelopment.blueprints)throw Error('Missing blueprint archive.');
    const development=ParkDevelopment.restore(data.parkDevelopment);
    if(data.version>=16&&!data.expeditions)throw Error("Missing expedition archive.");
    if(data.version>=17&&!data.prestige)throw Error("Missing prestige archive.");
    const prestige=Prestige.restore(data.prestige,data.version);
    const expeditions=Expeditions.restore(data.expeditions,data.drillLevel,Math.floor(data.parkSeconds/DAY_SECONDS),baseSpecies,speciesCollection,data.version);
    for(const [key,b] of Object.entries(development.blueprints)){if(b.permit>=expeditions.nextId||b.day>Math.floor(data.parkSeconds/DAY_SECONDS))throw Error('Invalid blueprint provenance.');const record=expeditions.history.find(r=>r.id===b.permit);if(record&&(record.site!==b.site||record.day!==b.day||!record.finds))throw Error('Invalid blueprint provenance.');if(expeditions.active?.id===b.permit){const a=expeditions.active,tiles=Expeditions.board(a,baseSpecies,speciesCollection);if(a.site!==b.site||a.day!==b.day||!tiles.some((t,i)=>t.blueprint===key&&a.steps[i]===t.depth))throw Error('Invalid blueprint provenance.');}}
    for(const r of development.canopy.reserves)if(!pads[sectorList[r.zone]].includes(r.pad))throw Error("Reserve paddock missing from catalogue.");
    for(const a of [...individuals,...pending])if(CanopyReserves.marine(CanopyReserves.find(development,sectorList.indexOf(a.zone),a.paddock))&&lookup(a.speciesId)?.type!=='aquatic')throw Error('Non-aquatic specimen in a deep-water reserve.');
    for(const a of [...individuals,...pending])if(CanopyReserves.aviary(CanopyReserves.find(development,sectorList.indexOf(a.zone),a.paddock))&&!CanopyReserves.flightSpecies(lookup(a.speciesId)))throw Error('Non-flying specimen in a flight reserve.');
    for(const a of [...individuals,...pending])if(CanopyReserves.shore(CanopyReserves.find(development,sectorList.indexOf(a.zone),a.paddock))&&!CanopyReserves.shoreSpecies(lookup(a.speciesId)))throw Error('Incompatible specimen in an amphibious wetland.');
    const security=Containment.restore(data.containment,baseEcologyRecords(individuals,lookup,development,pending),securityPads(pads),data.parkSeconds,id=>Boolean(lookup(id)),data.nextAnimalId);
    const business=Business.restore(data.business,data.parkSeconds,security);
    const market=GeneticEnterprise.restoreMarket(data.geneticsMarket,Math.floor(data.parkSeconds/DAY_SECONDS),individuals,lookup,data.nextAnimalId);
    const options=Ecology.settings(data.ecology?.settings),engine=Ecology.restore(data.ecology?.state,ecologyRecords(individuals,lookup,security,development,pending),data.parkSeconds);
    return {...result,options,engine,security,business,market,development,expeditions,prestige,individuals,pending,nextIndividualId:data.nextAnimalId,nextIncubatorId:data.nextEggId,parkTime:data.parkSeconds,migrated:data.version<18};
}
function applyValidatedGame({data,pads,restored,individuals,pending,nextIndividualId,nextIncubatorId,parkTime,options,engine,security,business,market,development,expeditions,prestige}) {
    containmentState=security||Containment.create();
    businessState=business||Business.create(parkTime,containmentState);clearBusinessForecast();
    geneticsMarket=market||GeneticEnterprise.createMarket();
    parkDevelopment=development||ParkDevelopment.create();
    expeditionState=expeditions||Expeditions.create();
    prestigeState=prestige||Prestige.create();
    fieldTool=expeditionState.active?"excavate":"survey";fieldReward=expeditionState.active?"Saved excavation restored. Continue your active permit.":"Choose a field site and obtain an excavation permit.";
    ecologySettings=options||Ecology.settings(null);ecologyEngine=engine||Ecology.create(parkTime);
    animals=individuals;eggs=pending;nextAnimalId=nextIndividualId;nextEggId=nextIncubatorId;parkSeconds=parkTime;parkTickAt=performance.now();
    amber = data.amber; dna = data.dna; labLevel = data.labLevel; drillLevel = data.drillLevel; splicedTotal = data.splicedTotal;
    zoneVoltages = [...data.zoneVoltages]; Object.assign(paddocksBySector, pads);
    dinoDatabase.splice(0, dinoDatabase.length, ...restored);
    baseSpecies.forEach((d,i) => { genomeVault[d.name].count = data.shards[i]; });
    hybridTotal = restored.filter(s=>s.hybrid).length; nextHybridId = FIRST_HYBRID_ID + hybridTotal;
    activeFeedIndex = 0; activeSectorFilter = sectorList[0];
    extractionTimer = 25 + drillLevel * 5; drillStability = 100;
}
let routineSaveHandle=null,routineSaveToken=0;
function queueRoutineSave(){
    // Routine writes are best-effort during camera idle time; critical events,
    // player commands and pagehide still call saveGame synchronously.
    if(!byId('parkView')?.classList.contains('active')||typeof window.requestIdleCallback!=='function')return saveGame();
    if(routineSaveHandle===null){
        const token=++routineSaveToken;
        routineSaveHandle=window.requestIdleCallback(()=>{
            if(token!==routineSaveToken)return;
            routineSaveHandle=null;saveGame();
        },{timeout:800});
    }
    return true;
}
// Keep a known-good checkpoint separately from the main slot. Never silently
// replace an unreadable current save with a fresh park.
const SAVE_CHECKPOINT_KEY=SAVE_KEY+'-checkpoint',SAVE_DAMAGED_KEY=SAVE_KEY+'-damaged';
let lastGoodSave=null,lastCheckpointAt=-Infinity,saveBlocked=false,damagedRaw=null,saveRecoveryMessage='';
function showSaveRecovery(message=''){
    saveRecoveryMessage=message;const panel=byId('saveRecovery');if(!panel)return;
    panel.hidden=!message;text('saveRecoveryMessage',message);
    byId('saveRecoveryExport').hidden=damagedRaw===null;
    byId('saveRecoveryResume').hidden=!saveBlocked;
}
function storeDamagedSave(raw){
    damagedRaw=raw;
    try{const existing=localStorage.getItem(SAVE_DAMAGED_KEY);
        // Keep an earlier, different unreadable save instead of overwriting it.
        if(existing!==null&&existing!==raw)return false;
        localStorage.setItem(SAVE_DAMAGED_KEY,raw);return localStorage.getItem(SAVE_DAMAGED_KEY)===raw;
    }catch{return false;}
}
function saveGame() {
    if(routineSaveHandle!==null){
        routineSaveToken++;
        if(typeof window.cancelIdleCallback==='function')window.cancelIdleCallback(routineSaveHandle);
        routineSaveHandle=null;
    }
    if(saveBlocked){text('saveStatus','Autosave paused — protect your existing progress');return false;}
    try {
        const raw=JSON.stringify(snapshotGame()),previous=lastGoodSave,now=Date.now();
        localStorage.setItem(SAVE_KEY,raw);lastGoodSave=raw;
        // A checkpoint is best-effort and rate limited; the main save must still
        // work under storage pressure. Keep the previous in-memory valid save.
        if(now-lastCheckpointAt>=60000||now<lastCheckpointAt){lastCheckpointAt=now;
            try{if(previous!==null||localStorage.getItem(SAVE_CHECKPOINT_KEY)===null)localStorage.setItem(SAVE_CHECKPOINT_KEY,previous??raw);}catch(_){}
        }
        text('saveStatus','Saved locally');return true;
    } catch {
        text('saveStatus','Local save unavailable — export a backup');return false;
    }
}
function loadGame() {
    let candidates=[],primaryBad=false,primaryProtected=false,firstBad=null,original=null;
    try {
        for(const key of [SAVE_KEY,SAVE_CHECKPOINT_KEY,VERSION_17_SAVE_KEY,VERSION_16_SAVE_KEY,VERSION_15_SAVE_KEY,VERSION_14_SAVE_KEY,VERSION_13_SAVE_KEY,VERSION_12_SAVE_KEY,VERSION_11_SAVE_KEY,VERSION_10_SAVE_KEY,VERSION_9_SAVE_KEY,VERSION_8_SAVE_KEY,VERSION_7_SAVE_KEY,VERSION_6_SAVE_KEY,VERSION_5_SAVE_KEY,VERSION_4_SAVE_KEY,VERSION_3_SAVE_KEY,PREVIOUS_SAVE_KEY,LEGACY_SAVE_KEY]){
            const raw=localStorage.getItem(key);if(raw!==null)candidates.push({key,raw});
        }
        for(const {key,raw} of candidates){
            let validated;
            try{validated=validateGame(JSON.parse(raw));}catch{
                firstBad??=raw;if(key===SAVE_KEY){primaryBad=true;primaryProtected=storeDamagedSave(raw);}continue;
            }
            applyValidatedGame(validated);lastGoodSave=raw;
            if(primaryBad&&!primaryProtected){
                saveBlocked=true;showSaveRecovery('A damaged local save could not be backed up safely. Recovered a playable park, but autosave is paused. Download the damaged save or import a known-good backup.');text('saveStatus','Recovered backup — autosave paused');return true;
            }
            if(key!==SAVE_KEY||validated.migrated){
                if(primaryBad||key===SAVE_CHECKPOINT_KEY)showSaveRecovery('Recovered from '+(key===SAVE_CHECKPOINT_KEY?'the last known-good checkpoint':'an older valid save')+'. '+(primaryBad?'The damaged original was preserved for download. ':'')+'Your progress may be slightly earlier.');
                if(saveGame())text('saveStatus',primaryBad?'Backup recovered — original preserved':key===SAVE_CHECKPOINT_KEY?'Checkpoint recovered':'Older progress migrated; original backup retained');
            }else{
                text('saveStatus','Saved game loaded');
                try{original=localStorage.getItem(SAVE_DAMAGED_KEY);if(original!==null){damagedRaw=original;showSaveRecovery('A previously damaged save is preserved. Download it if you need help recovering it.');}}catch(_){}
            }
            return true;
        }
        if(!candidates.length){text('saveStatus','New game — not saved yet');return false;}
        damagedRaw=firstBad;saveBlocked=true;
        showSaveRecovery('No readable local save was found. Your original data has not been overwritten. You can play temporarily, export the damaged file, or import a valid backup.');
        text('saveStatus','Unreadable save — autosave paused');return false;
    } catch {
        saveBlocked=true;showSaveRecovery('Browser storage cannot be read. Play is available, but autosave is paused. Export a backup to preserve this session.');text('saveStatus','Storage unavailable — autosave paused');return false;
    }
}
function exportDamagedSave(){
    if(damagedRaw===null)return false;const url=URL.createObjectURL(new Blob([damagedRaw],{type:'application/octet-stream'}));
    const a=document.createElement('a');a.href=url;a.download='prehistoric-park-damaged-save.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return true;
}
function resumeLocalSaves(){
    if(!saveBlocked||!confirm('Resume saving this park and replace the unreadable current slot? Export your damaged data first if you want to keep it.'))return false;
    saveBlocked=false;lastGoodSave=JSON.stringify(snapshotGame());lastCheckpointAt=-Infinity;const ok=saveGame();
    if(!ok){saveBlocked=true;return false;}
    showSaveRecovery(damagedRaw!==null?'Local saving resumed. You can still download the damaged data during this session.':'Local saving resumed.');return true;
}
function exportCheckpoint(){
    try{
        const raw=localStorage.getItem(SAVE_CHECKPOINT_KEY);
        if(raw===null){logMessage('No saved checkpoint yet. Export the current park instead.');return false;}
        validateGame(JSON.parse(raw));
        // Download the original verified archive, not current or migrated state.
        const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
        const a=document.createElement('a');a.href=url;a.download='prehistoric-park-checkpoint.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
        logMessage('Verified checkpoint exported. Current park is unchanged.');return true;
    }catch{logMessage('Checkpoint unavailable or unreadable. Export the current park instead.');return false;}
}
function exportGame() {
    const blob = new Blob([JSON.stringify(snapshotGame(), null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'prehistoric-park-v11.8-save.json';
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    logMessage('Save backup exported.');
}
async function importGame(file) {
    if (!file) return;
    try {
        if (file.size > 1024 * 1024) throw Error('Save file too large.');
        const validated = validateGame(JSON.parse(await file.text()));
        if (!confirm('Replace your current park progress with this saved game?')) return;
        stopMiningSession();
        FieldExplorer.close();
        applyValidatedGame(validated);saveBlocked=false;lastGoodSave=JSON.stringify(snapshotGame());lastCheckpointAt=-Infinity;
        refreshGameUI(); switchTab('sectors'); const ok=saveGame();if(ok)showSaveRecovery(damagedRaw!==null?'Imported a valid backup. The damaged data remains available for download.':'');
        logMessage(ok?'Game backup imported.':'Game backup loaded in memory; local save failed. Export the current park to preserve this session.');
    } catch (error) { logMessage(`Import rejected: ${error.message}`); }
    finally { byId('importSaveFile').value = ''; }
}
