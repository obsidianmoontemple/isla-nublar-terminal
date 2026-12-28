// Fictional genetic simulation. No real biological protocols or organisms are created.
const GeneticEnterprise=(()=>{
    const effects=['recovery','metabolism','calm','growth','hydration','stamina','armor','appeal'];
    const labels={recovery:'Tissue recovery',metabolism:'Feed efficiency',calm:'Stress resistance',growth:'Accelerated growth',hydration:'Water efficiency',stamina:'Endurance',armor:'Encounter resilience',appeal:'Exhibition appeal'};
    const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
    const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
    // Palette, pattern and two fictional, balanced game modifiers per donor.
    const samples=[
        ['Tree Frog','#75a85a','mottle','recovery','hydration'],['Pit Viper','#bb8d38','diamond','armor','stamina'],
        ['Cuttlefish','#b58ada','ripple','calm','appeal'],['Gorgonian Coral','#e07f82','speckle','armor','appeal'],
        ['Basilisk Lizard','#4aab85','stripe','stamina','hydration'],['Wolverine','#ae8051','stripe','recovery','armor'],
        ['Electric Eel','#43c8d8','ripple','stamina','appeal'],['Scorpion','#ba7c45','diamond','armor','metabolism'],
        ['Axolotl','#e2a5ba','speckle','recovery','calm'],['Snow Leopard','#c7d2dc','rosette','stamina','calm'],
        ['Poison Dart Frog','#edac32','speckle','armor','appeal'],['Peacock','#249e9e','rosette','appeal','calm'],
        ['Octopus','#b65c62','mottle','calm','hydration'],['Pangolin','#98765c','diamond','armor','metabolism'],
        ['Arctic Fox','#d5dfe7','stripe','metabolism','calm'],['Komodo Dragon','#829358','mottle','armor','recovery'],
        ['Manta Ray','#467b92','ripple','stamina','hydration'],['Firefly','#a9d45c','speckle','appeal','growth'],
        ['Zebra','#d9d1b7','stripe','stamina','metabolism'],['Tiger','#dc8a3b','stripe','stamina','armor'],
        ['Chameleon','#76c9a1','diamond','calm','hydration'],['Jellyfish','#8eabd9','ripple','appeal','recovery'],
        ['Elephant','#a49384','mottle','calm','armor'],['Hummingbird','#bc68ac','rosette','growth','appeal']
    ];
    const modern=Object.fromEntries(samples.map(([name,color,pattern,a,b],i)=>['m:'+i,{key:'m:'+i,name,color,pattern,stats:{[a]:1,[b]:.65},glow:[6,17,21].includes(i)?1:0}]));
    const modernByName=Object.fromEntries(Object.values(modern).map(g=>[g.name,g.key]));
    const patterns=['stripe','mottle','rosette','diamond','speckle','ripple'];
    const palettes=['#c48b52','#7bada0','#d4a663','#b89cbe','#82a45a','#a76e63','#9dafc4','#cbba89','#b0a68d','#78a7bf','#d39b8a','#c7d8b6'];
    function wild(s){
        const h=hash(s.id),type=s.type, pair=type==='aquatic'||type==='sea_arthropod'?['hydration','stamina']:['pterosaur','small_flyer','insect_flyer','flocky','swarm'].includes(type)?['stamina','growth']:['ankylosaur','ceratopsian','arthropod','ice_mammal','mammoth'].includes(type)?['armor','metabolism']:s.diet==='Carnivore'?['stamina','recovery']:['metabolism','calm'];
        return {key:'g:'+s.id,name:s.name,color:palettes[h%palettes.length],pattern:patterns[(h>>>8)%patterns.length],stats:{[pair[0]]:.7+(h%21)/100,[pair[1]]:.45+((h>>>16)%25)/100},glow:0};
    }
    const generation=s=>s?.genome?.generation||0;
    function records(s){return s.genome?.genes||[{gene:wild(s),weight:1}];}
    function composition(parts,gen,signature){
        const merged=new Map();
        for(const [items,weight] of parts)for(const {gene,weight:w} of items){const old=merged.get(gene.key);merged.set(gene.key,{gene,weight:(old?.weight||0)+weight*w});}
        const genes=[...merged.values()].sort((a,b)=>b.weight-a.weight||a.gene.key.localeCompare(b.gene.key));
        const stats=Object.fromEntries(effects.map(k=>[k,clamp(genes.reduce((n,{gene,weight})=>n+(gene.stats[k]||0)*weight,0)*1.5)]));
        const seed=hash(signature),accents=genes.slice().sort((a,b)=>b.weight-a.weight||hash(signature+a.gene.key)-hash(signature+b.gene.key));
        // Favor a non-body ancestor's palette/pattern; each unique lineage retains a reproducible phase.
        const accent=accents.find(x=>x.gene.key!==parts[0][0][0].gene.key)||accents[0],other=accents.find(x=>x.gene.key!==accent.gene.key)||accent;
        return {generation:gen,signature,genes,stats,color:accent.gene.color,secondary:other.gene.color,pattern:accent.gene.pattern,seed,
            glow:clamp(genes.reduce((n,x)=>n+x.weight*x.gene.glow,0)*2),novelty:genes.length};
    }
    function legacy(base,p,s){return composition([[records(base),.5],[[{gene:modern[modernByName[p]],weight:1}],.25],[[{gene:modern[modernByName[s]],weight:1}],.25]],1,'legacy:'+base.id+':'+p+':'+s);}
    function resolveDonor(key,lookup){
        if(typeof key!=='string')return null;
        if(Object.hasOwn(modern,key))return {name:modern[key].name,generation:0,genes:[{gene:modern[key],weight:1}]};
        if(!/^g:[1-9]\d{0,3}$/.test(key))return null;
        const s=lookup(Number(key.slice(2)));return s?{name:s.name,generation:generation(s),genes:records(s),species:s}:null;
    }
    function quote(host,keys,lookup){
        if(!host||generation(host)>=3||!Array.isArray(keys)||keys.length<1||keys.length>2||new Set(keys).size!==keys.length||keys.includes('g:'+host.id))return null;
        const sorted=keys.slice().sort(),donors=sorted.map(k=>resolveDonor(k,lookup));
        if(donors.some(d=>!d||d.generation>=3))return null;
        const gen=1+Math.max(generation(host),...donors.map(d=>d.generation));
        const signature=host.id+'|'+sorted.join('|');
        const genome=composition([[records(host),.5],...donors.map(d=>[d.genes,.5/donors.length])],gen,signature);
        return {genome,lineage:{host:host.id,donors:sorted},donors,amber:90+40*gen,dna:120+60*gen,cash:350+150*gen};
    }
    function create(host,q,id,lookup){
        const root=lookup(host.hybrid?host.baseId:host.id);
        if(!root||root.hybrid)return null;
        return {...root,id,name:root.name+' / G'+q.genome.generation+' '+q.genome.pattern+' H'+id,hybrid:true,rarity:'Hybrid',baseId:root.id,donor1:q.donors[0].name,donor2:q.donors[1]?.name||'—',trait:'Standard DNA',lineage:q.lineage,genome:q.genome};
    }
    const traits={
        'Amphibian Regeneration Matrix':{color:'#72a97c',pattern:'speckle',secondary:'#acd4a4',seed:21,glow:0},
        'Cuttlefish Camouflage':{color:'#a09372',pattern:'ripple',secondary:'#777a5e',seed:34,glow:0},
        'Viper Toxic Gland':{color:'#c68d43',pattern:'diamond',secondary:'#685c42',seed:55,glow:0},
        'Avian Growth Accelerator':{color:'#c29768',pattern:'stripe',secondary:'#d5bca3',seed:86,glow:0},
        'Bioluminescent Chromatophores':{color:'#4fb5ab',pattern:'speckle',secondary:'#8be3bf',seed:105,glow:.8}
    };
    function appearance(s,trait){const t=traits[trait];return t&&s?.genome?{...s.genome,color:t.color,secondary:s.genome.color,glow:Math.max(t.glow,s.genome.glow),seed:s.genome.seed^t.seed}:t||s?.genome||null;}
    // Only colors/materials change; original dimensions, joints and swept collision envelopes stay identical.
    function paint(T,rig,s,trait){
        const mesh=rig.mesh,g=mesh.geometry,col=g.attributes.color,pos=g.attributes.position,p=appearance(s,trait);
        if(!col||!pos)return;
        if(!rig.originalColors){if(!p)return;rig.originalColors=col.array.slice();}
        const original=rig.originalColors;
        if(!p){col.array.set(original);col.needsUpdate=true;const mat=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;if(rig.originalRoughness!==undefined)mat.roughness=rig.originalRoughness;return;}
        const a=new T.Color(p.color),b=new T.Color(p.secondary),phase=(p.seed%6283)/1000;
        g.computeBoundingBox();const box=g.boundingBox,xspan=Math.max(.1,box.max.x-box.min.x),yspan=Math.max(.1,box.max.y-box.min.y),zspan=Math.max(.1,box.max.z-box.min.z);
        const skip=new Uint8Array(col.count);
        if(g.index&&g.groups.length>1)for(const group of g.groups)if(group.materialIndex===1||group.materialIndex===2)for(let i=group.start;i<group.start+group.count;i++)skip[g.index.getX(i)]=1;
        for(let i=0;i<pos.count;i++){
            const ix=i*3;
            if(skip[i]){col.setXYZ(i,original[ix],original[ix+1],original[ix+2]);continue;}
            const x=(pos.getX(i)-box.min.x)/xspan,y=(pos.getY(i)-box.min.y)/yspan,z=(pos.getZ(i)-box.min.z)/zspan;
            const u=x*22+phase,v=y*18+z*7,noise=Math.sin(u*2.97+Math.cos(v*3.6))*Math.cos(v*2.19-u);
            const wave=p.pattern==='stripe'?Math.sin(u+Math.sin(v)*.75):p.pattern==='diamond'?Math.cos(u)*Math.cos(v):p.pattern==='ripple'?Math.sin(u+Math.sin(v*1.5)*2):p.pattern==='speckle'?noise:p.pattern==='rosette'?Math.cos(u*1.5)*Math.cos(v*1.6):Math.sin(u*1.2+v)*Math.cos(v*1.4-u*.5);
            const strength=.30+clamp((wave+.2)*.75)*.43,pigment=wave>.28?a:b;
            col.setXYZ(i,original[ix]*(1-strength)+pigment.r*strength,original[ix+1]*(1-strength)+pigment.g*strength,original[ix+2]*(1-strength)+pigment.b*strength);
        }
        col.needsUpdate=true;
        const mat=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
        if(rig.originalRoughness===undefined)rig.originalRoughness=mat.roughness;
        mat.roughness=clamp(rig.originalRoughness-(s.genome?.stats.hydration||0)*.13+(s.genome?.stats.armor||0)*.05,.35,1);
        if(p.glow){mat.emissive.set(p.color);mat.emissiveIntensity=p.glow*.30;}
    }
    function wrapRig(T,rig,s){
        const prior=rig.setTrait;let last=null;
        rig.setTrait=trait=>{if(last===trait)return;last=trait;prior?.(trait);paint(T,rig,s,trait);};
        rig.setTrait('Standard DNA');return rig;
    }
    const sponsors=[{id:'exhibit',name:'Wildlife Discovery Foundation',min:1,base:380},{id:'research',name:'Paleo Research Alliance',min:2,base:580},{id:'prestige',name:'Horizon Nature Collective',min:3,base:850}];
    const createMarket=()=>({contracts:[],sales:0,sponsorRevenue:0,saleRevenue:0});
    const maxMoney=1000000000;
    const add=(a,b)=>Math.min(maxMoney,a+b);
    function ready(a,s){return !!s?.hybrid&&a.ageDays>=8&&a.health>=75&&a.stress<=50&&a.hunger<=70;}
    function salePrice(a,s){return Math.round((1400*generation(s)+s.requiredShards*70+(s.genome?.novelty||2)*300)*(a.health/100)*(1+(s.genome?.stats.appeal||0)*.25));}
    function offer(a,s,bid){return ready(a,s)&&generation(s)>=bid.min?Math.round(bid.base+generation(s)*90+(s.genome?.novelty||2)*35+(s.genome?.stats.appeal||0)*180+(a.trait==='Bioluminescent Chromatophores'?100:0)):0;}
    function sign(state,a,s,bid,day){const pay=offer(a,s,bid);if(!pay||state.contracts.length>=4||state.contracts.some(c=>c.animalId===a.id))return false;state.contracts.push({animalId:a.id,speciesId:s.id,sponsor:bid.id,start:day,end:day+3,rate:pay});return true;}
    function settle(state,day,animals,lookup,open,escaped){
        let amount=0;
        for(const c of state.contracts){const a=animals.find(a=>a.id===c.animalId);
            if(day>c.start&&day<=c.end&&open&&a&&a.id!==escaped&&ready(a,lookup(a.speciesId)))amount+=c.rate;
        }
        state.contracts=state.contracts.filter(c=>day<c.end&&animals.some(a=>a.id===c.animalId));
        return amount;
    }
    function restoreMarket(v,day,animals,lookup,nextId){
        if(v==null)return createMarket();
        const fail=()=>{throw Error('Invalid genetics business archive.');};
        const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
        if(!v||!Array.isArray(v.contracts)||v.contracts.length>4||!['sales','sponsorRevenue','saleRevenue'].every(k=>int(v[k],0,maxMoney)))fail();
        const seen=new Set(),contracts=v.contracts.map(c=>{
            const a=animals.find(a=>a.id===c?.animalId),s=lookup(c?.speciesId),b=sponsors.find(b=>b.id===c?.sponsor);
            if(!c||!int(c.animalId,1,nextId-1)||seen.has(c.animalId)||!s?.hybrid||!b||generation(s)<b.min||(a&&a.speciesId!==c.speciesId)||!int(c.start,Math.max(0,day-2),day)||c.end!==c.start+3||!int(c.rate,b.base,b.base+300+27*35+180+100))fail();
            seen.add(c.animalId);return {animalId:c.animalId,speciesId:c.speciesId,sponsor:c.sponsor,start:c.start,end:c.end,rate:c.rate};
        });
        return {contracts,sales:v.sales,sponsorRevenue:v.sponsorRevenue,saleRevenue:v.saleRevenue};
    }
    return {modern,labels,generation,quote,create,legacy,appearance,wrapRig,sponsors,createMarket,ready,salePrice,offer,sign,settle,restoreMarket,add};
})();
let geneticsMarket=GeneticEnterprise.createMarket();
const geneUnlocked=id=>getUnlockedDinos().find(s=>s.id===id);
function geneOptions(id,entries){businessOptions(id,entries);}
function geneLabRefresh(){
    if(!byId('geneHost'))return;
    const parents=getUnlockedDinos().filter(s=>GeneticEnterprise.generation(s)<3);
    geneOptions('geneHost',parents.map(s=>[String(s.id),s.name+' · G'+GeneticEnterprise.generation(s)]));
    const entries=[...parents.map(s=>['g:'+s.id,s.name+' · G'+GeneticEnterprise.generation(s)]),...Object.values(GeneticEnterprise.modern).map(d=>[d.key,d.name+' · donor bank'])];
    geneOptions('geneDonorA',entries.filter(e=>e[0]!=='g:'+byId('geneHost').value));
    geneOptions('geneDonorB',[['none','No second donor'],...entries.filter(e=>e[0]!=='g:'+byId('geneHost').value&&e[0]!==byId('geneDonorA').value)]);
    geneOptions('geneAsset',animals.filter(a=>speciesFor(a.speciesId)?.hybrid).map(a=>[String(a.id),individualLabel(a)]));
    geneOptions('geneSponsor',GeneticEnterprise.sponsors.map(b=>[b.id,b.name+' · G'+b.min+'+']));
    genePreview();geneMarketPreview();
}
function geneQuote(){
    const host=geneUnlocked(Number(byId('geneHost').value)),keys=[byId('geneDonorA').value,byId('geneDonorB').value].filter(k=>k&&k!=='none');
    return {host,q:GeneticEnterprise.quote(host,keys,geneUnlocked)};
}
function genePreview(){
    const {host,q}=geneQuote(),duplicate=q&&dinoDatabase.some(s=>s.genome?.signature===q.genome.signature);
    text('genePreview',q?'Generation '+q.genome.generation+' · '+q.genome.pattern+' pattern · '+q.genome.novelty+' ancestral genomes':'Select distinct unlocked parent and donor genomes.');
    text('geneCost',q?q.amber+' Amber · '+q.dna+' DNA · '+Business.money(q.cash):'—');
    text('geneEffects',q?Object.entries(q.genome.stats).filter(([,v])=>v>.04).map(([k,v])=>GeneticEnterprise.labels[k]+' '+Math.round(v*100)+'% expression').join(' · '):'—');
    const color=byId('geneSwatch');
    if(q){const a=q.genome.color,b=q.genome.secondary,pattern=q.genome.pattern;
        const styles={stripe:'repeating-linear-gradient(115deg,'+a+' 0 12px,'+b+' 12px 22px)',speckle:'radial-gradient(circle,'+a+' 24%,transparent 26%)',rosette:'radial-gradient(circle,'+b+' 16%,'+a+' 19% 32%,transparent 34%)',diamond:'repeating-conic-gradient('+a+' 0 25%,'+b+' 0 50%)',mottle:'radial-gradient(ellipse,'+a+' 32%,transparent 48%)',ripple:'repeating-linear-gradient(150deg,'+a+' 0 5px,'+b+' 8px 16px,'+a+' 20px)'};
        color.style.backgroundColor=b;color.style.backgroundImage=styles[pattern];color.style.backgroundSize=['speckle','rosette','diamond','mottle'].includes(pattern)?'23px 21px':'auto';
    }else{color.style.background='#34483d';}
    text('geneLineage',q?q.genome.genes.map(x=>x.gene.name+' '+Math.round(x.weight*100)+'%').join(' · '):'—');
    text('geneReadiness',duplicate?'This exact cross is already registered.':labLevel<3?'Upgrade to laboratory level 3.':q&&hybridTotal>=MAX_HYBRIDS?'Hybrid registry full.':q&&(amber<q.amber||dna<q.dna||businessState.cash<q.cash)?'Extract more resources or earn park cash.':'Hatch the new genome after synthesis.');
    byId('geneSynthesize').disabled=!q||duplicate||labLevel<3||hybridTotal>=MAX_HYBRIDS||amber<q.amber||dna<q.dna||businessState.cash<q.cash;
}
function synthesizeLineage(){
    const {host,q}=geneQuote();if(!q||labLevel<3||hybridTotal>=MAX_HYBRIDS||dinoDatabase.some(s=>s.genome?.signature===q.genome.signature)||amber<q.amber||dna<q.dna||businessState.cash<q.cash){logMessage('Genetic cross unavailable: check lineage, lab level and resources.');return false;}
    const s=GeneticEnterprise.create(host,q,nextHybridId,geneUnlocked);if(!s||!operationalCharge(q.cash,'Genetic synthesis G'+q.genome.generation))return false;
    amber-=q.amber;dna-=q.dna;nextHybridId++;hybridTotal++;dinoDatabase.push(s);
    refreshGameUI();byId('hatchSpecies').value=String(s.id);updateHatcheryDestination(true);
    logMessage('GENOME REGISTERED · '+s.name+' · ready for incubation.','Genetics');saveGame();return true;
}
function geneSelected(){const a=animals.find(a=>a.id===Number(byId('geneAsset').value));return {a,s:a&&speciesFor(a.speciesId),bid:GeneticEnterprise.sponsors.find(b=>b.id===byId('geneSponsor').value)};}
function geneMarketPreview(){
    const {a,s,bid}=geneSelected(),active=a&&geneticsMarket.contracts.find(c=>c.animalId===a.id),ready=a&&GeneticEnterprise.ready(a,s)&&!isEscaped(a);
    const pay=ready&&bid?GeneticEnterprise.offer(a,s,bid):0;
    text('geneMarketStatus',!a?'Hatch a hybrid to start.':active?'Sponsored until park day '+(active.end+1)+' · '+Business.money(active.rate)+'/eligible day':ready?'Eligible for sponsorship or export.':'Adult, health ≥75%, stress ≤50%, hunger ≤70%, no escape required.');
    text('geneSponsorRate',pay?Business.money(pay)+' / eligible day · 3 days':'Not eligible for this sponsor');
    text('geneSalePrice',ready&&!active?Business.money(GeneticEnterprise.salePrice(a,s)):'Unavailable');
    byId('geneSign').disabled=!pay||!!active||geneticsMarket.contracts.length>=4;
    byId('geneSell').disabled=!ready||!!active;
    text('geneMarketRevenue',Business.money(geneticsMarket.sponsorRevenue)+' sponsorships · '+Business.money(geneticsMarket.saleRevenue)+' exports · '+geneticsMarket.sales+' specimens sold');
    businessRows('geneContracts',geneticsMarket.contracts.map(c=>['#'+c.animalId+' · '+GeneticEnterprise.sponsors.find(b=>b.id===c.sponsor).name,Business.money(c.rate)+' / day · through day '+(c.end+1)]));
}
function geneSponsorSign(){
    const {a,s,bid}=geneSelected();if(!a||!bid||isEscaped(a)||!GeneticEnterprise.sign(geneticsMarket,a,s,bid,businessDay()))return false;
    logMessage('SPONSOR SIGNED · '+bid.name+' funds '+individualLabel(a)+' for 3 park days; daily payments require eligibility.','Business');geneMarketPreview();saveGame();return true;
}
function geneSellAnimal(){
    const {a,s}=geneSelected();if(!a||!GeneticEnterprise.ready(a,s)||isEscaped(a)||geneticsMarket.contracts.some(c=>c.animalId===a.id))return false;
    const price=GeneticEnterprise.salePrice(a,s);if(!confirm('Transfer '+individualLabel(a)+' permanently to a simulated partner park for '+Business.money(price)+'?'))return false;
    const selected=activeAnimal()?.id,paid=Math.min(price,1000000000-businessState.cash);if(paid<price)return false;
    Business.earn(businessState,paid,businessDay(),'Specimen export · G'+GeneticEnterprise.generation(s));geneticsMarket.sales=GeneticEnterprise.add(geneticsMarket.sales,1);geneticsMarket.saleRevenue=GeneticEnterprise.add(geneticsMarket.saleRevenue,paid);
    Breeding.cancelFor(a.id,'Parent exported');animals=animals.filter(x=>x.id!==a.id);activeFeedIndex=Math.max(0,animals.findIndex(x=>x.id===selected));refreshGameUI();updateFeedSelectors();
    logMessage('SPECIMEN EXPORTED · '+individualLabel(a)+' · +'+Business.money(paid),'Business');saveGame();return true;
}
function geneDay(day){
    const amount=Math.min(1000000000-businessState.cash,GeneticEnterprise.settle(geneticsMarket,day,animals,speciesFor,businessState.open&&!(containmentState.incident&&!containmentState.incident.drill),containmentState.incident?.animalId));
    if(amount){geneticsMarket.sponsorRevenue=GeneticEnterprise.add(geneticsMarket.sponsorRevenue,Math.min(amount,1000000000-businessState.cash));logMessage('SPONSOR REVENUE · +'+Business.money(amount),'Business');}
    return amount;
}
