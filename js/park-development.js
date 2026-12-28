// Player-owned development parcels. Existing animal reserves remain operational.
// The board is an editable planning view, not a stitched live 3D island.
const ParkDevelopment=(()=>{
    const width=CanopyPlan.WIDTH,tiles=CanopyPlan.TILES,entry=5;
    const catalog=CanopyPlan.catalog;
    const create=()=>({blueprints:{},districts:Array.from({length:8},(_,z)=>Array.from({length:tiles},(_,i)=>z===0&&i===entry?'':null)),inventory:Object.fromEntries(Object.keys(catalog).map(k=>[k,k==='trail'?2:k==='garden'?1:0])),finds:0,canopy:CanopyPlan.newState()});
    const valid=(z,i)=>Number.isInteger(z)&&z>=0&&z<8&&Number.isInteger(i)&&i>=0&&i<tiles;
    const neighbors=i=>{const {col,row}=CanopyPlan.grid(i);return [[col-1,row],[col+1,row],[col,row-1],[col,row+1]].filter(([x,z])=>x>=0&&x<width&&z>=0&&z<width).map(([x,z])=>CanopyPlan.index(x,z));};
    const owned=(s,z)=>s.districts[z].filter(x=>x!==null).length;
    const canBuy=(s,z,i)=>valid(z,i)&&s.districts[z][i]===null&&(owned(s,z)===0?i===entry:neighbors(i).some(n=>s.districts[z][n]!==null));
    const landCost=(s,z)=>1800+owned(s,z)*360+z*90;
    function acquire(s,z,i){if(!canBuy(s,z,i))return false;s.districts[z][i]='';return true;}
    function addItem(s,k){if(!Object.hasOwn(catalog,k)||!CanopyPlan.unlocked(s,k)||s.inventory[k]>=128)return false;s.inventory[k]++;return true;}
    function unlockBlueprint(s,k,permit,day){
        if(!CanopyPlan.isBlueprint(k)||CanopyPlan.unlocked(s,k)||!Number.isSafeInteger(permit)||permit<1||permit>=1000000||!Number.isSafeInteger(day)||day<0||day>1000000)return false;
        s.blueprints??={};s.blueprints[k]={permit,day,site:CanopyPlan.blueprintSites[k]};return true;
    }
    function place(s,z,i,k){if(!valid(z,i)||!CanopyPlan.legacy.includes(k)||s.districts[z][i]!==''||s.inventory[k]<=0)return false;if(z===0){const p=CanopyPlan.center(i);return Boolean(CanopyPlan.add(s,k,p.x,p.z,0));}s.inventory[k]--;s.districts[z][i]=k;return true;}
    function remove(s,z,i){if(!valid(z,i))return false;if(z===0){const p=CanopyPlan.center(i),item=CanopyPlan.pointAt(s,p.x,p.z);if(item)return CanopyPlan.store(s,item.id);}const k=s.districts[z][i];if(!Object.hasOwn(catalog,k)||!addItem(s,k))return false;s.districts[z][i]='';return true;}
    function stats(s){
        let land=0,built=0,appeal=0,capacity=0,upkeep=0;
        for(const district of s.districts)for(const k of district){if(k!==null)land++;if(Object.hasOwn(catalog,k)){built++;appeal+=catalog[k].appeal;capacity+=catalog[k].capacity;upkeep+=catalog[k].upkeep;}}
        const routes=CanopyGuests.analyse(s),drill=typeof containmentState!=='undefined'&&containmentState?.incident?.drill;
        const residents=r=>drill?CanopyReserves.residents(s,r):CanopyReserves.occupied(s,r),available=r=>drill||!CanopyReserves.incident(r);
        for(const p of s.canopy.items){const o=catalog[p.key];built++;appeal+=o.appeal;upkeep+=o.upkeep;}
        capacity+=routes.capacity;upkeep+=s.canopy.paths.length+Object.values(s.canopy.terrain).filter(k=>k==='water').length;
        for(const r of s.canopy.reserves){built++;upkeep+=(r.enrichment||0)*4+Math.ceil(r.size/4)+(r.zone===1?10:r.zone===4?Math.ceil(CanopyReserves.shore(r).depth*3):r.zone===5?Math.ceil(CanopyReserves.aviary(r).height*.65):0);if(routes.reserveAccess.has(r.site)&&available(r))appeal+=Math.min(18,residents(r).length*9)+(r.enrichment||0)*2;}
        // Only physically reachable destinations can take a district service order.
        // Reserve availability is evaluated at settlement, not cached in the path graph.
        const routeLength=new Map(routes.routes.map(r=>[r.id,r.route.length-1]));
        const visitorVenues=routes.targets.filter(t=>t.id>0||s.canopy.reserves.some(r=>CanopyReserves.routeId(r)===t.id&&available(r)&&residents(r).length>0)).map(t=>({id:t.id,key:t.key,distance:routeLength.get(t.id)??Math.max(0,routes.route(t.node).length-1)}));
        return {facilityInventory:s.canopy.items.map(({id,key})=>({id,key})),visitorVenues,land,built,appeal:Math.min(appeal,120),capacity:Math.min(capacity,120),upkeep,guestService:routes.service,guestConcessions:routes.concessions,guestCapacity:routes.capacity,guestFacilities:routes.connected};
    }
    function discover(s,rare,rng=Math.random){if(!rare||rng()>=.12||!addItem(s,'fossil'))return false;s.finds=Math.min(1000000000,s.finds+1);return true;}
    function restore(v){
        if(v==null)return create();const invalid=()=>{throw Error('Invalid park development archive.');};
        if(!v||!Array.isArray(v.districts)||v.districts.length!==8||!v.inventory||!Number.isSafeInteger(v.finds)||v.finds<0||v.finds>1000000000)invalid();
        const districts=v.districts.map((d,z)=>{
            if(!Array.isArray(d)||![16,tiles].includes(d.length)||d.some(k=>k!==null&&k!==''&&!CanopyPlan.legacy.includes(k)))invalid();
            const all=d.map((k,i)=>k!==null?i:-1).filter(i=>i>=0);
            if(!all.length){if(z===0)invalid();return [...d,...Array(tiles-d.length).fill(null)];}
            if(d[entry]===null)invalid();
            const seen=new Set([entry]),queue=[entry];while(queue.length){for(const n of neighbors(queue.shift()))if(n<d.length&&d[n]!==null&&!seen.has(n)){seen.add(n);queue.push(n);}}
            if(seen.size!==all.length)invalid();return [...d,...Array(tiles-d.length).fill(null)];
        });
        const blueprints={};if(v.blueprints!=null){if(typeof v.blueprints!=='object'||Array.isArray(v.blueprints))invalid();for(const [k,b] of Object.entries(v.blueprints)){if(!CanopyPlan.isBlueprint(k)||!b||b.site!==CanopyPlan.blueprintSites[k]||!Number.isSafeInteger(b.permit)||b.permit<1||b.permit>=1000000||!Number.isSafeInteger(b.day)||b.day<0||b.day>1000000)invalid();blueprints[k]={permit:b.permit,day:b.day,site:b.site};}}
        const inventory={};for(const k of Object.keys(catalog)){const n=v.inventory[k]??((!CanopyPlan.legacy.includes(k)&&v.canopy==null||CanopyPlan.isBlueprint(k)&&v.blueprints==null)?0:undefined);if(!Number.isSafeInteger(n)||n<0||n>128||n>0&&!CanopyPlan.unlocked({blueprints},k))invalid();inventory[k]=n;}
        const state={districts,inventory,blueprints,finds:v.finds};CanopyPlan.restore(state,v.canopy,v.districts[0].length===16);return state;
    }
    return {catalog,create,restore,canBuy,landCost,acquire,addItem,unlockBlueprint,place,remove,stats,discover,owned,tiles,entry};
})();
let parkDevelopment=ParkDevelopment.create(),developmentZone=1,developmentTile=5,parkMapMode='build';
function developmentMode(mode){
    if(!['build','districts','masterplan'].includes(mode))return;parkMapMode=mode;
    byId('canopyStudio').hidden=mode!=='build';byId('parkBuildView').hidden=mode!=='districts';byId('parkConceptView').hidden=mode!=='masterplan';
    for(const k of ['build','districts','masterplan']){const b=byId('mapMode_'+k);b.classList.toggle('active',mode===k);b.setAttribute('aria-pressed',String(mode===k));}
    IslandWorld.close();if(mode==='build'){CanopyStudio.open();}else {CanopyStudio.close();if(mode==='districts')refreshDevelopment();else refreshParkMap();}
}
function developmentSelectZone(){
    const z=Number(byId('developmentZone').value);if(Number.isInteger(z)&&z>=0&&z<8){developmentZone=z;developmentTile=ParkDevelopment.entry;refreshDevelopment();}
}
function developmentSelectTile(i){if(!Number.isInteger(i)||i<0||i>=ParkDevelopment.tiles)return;developmentTile=i;refreshDevelopment();}
function refreshDevelopment(){
    if(!byId('developmentTiles'))return;
    businessOptions('developmentZone',sectorList.map((z,i)=>[String(i),z]).slice(1));
    byId('developmentZone').value=String(developmentZone);
    businessOptions('developmentItem',Object.entries(ParkDevelopment.catalog).filter(([k])=>CanopyPlan.legacy.includes(k)).map(([k,o])=>[k,o.name+' · '+Business.money(o.cost)+' · '+parkDevelopment.inventory[k]+' in inventory']));
    const tiles=byId('developmentTiles');tiles.innerHTML='';
    const district=parkDevelopment.districts[developmentZone],n=ParkDevelopment.owned(parkDevelopment,developmentZone),stats=ParkDevelopment.stats(parkDevelopment);
    CanopyPlan.ordered.forEach(i=>{const v=district[i];
        const b=document.createElement('button');b.className='land-tile';b.dataset.state=v===null?(ParkDevelopment.canBuy(parkDevelopment,developmentZone,i)?'available':'locked'):v===''?'owned':'built';b.classList.toggle('selected',i===developmentTile);b.setAttribute('aria-pressed',String(i===developmentTile));
        const name=document.createElement('strong'),sub=document.createElement('small');
        name.textContent=CanopyPlan.label(i);
        sub.textContent=Object.hasOwn(ParkDevelopment.catalog,v)?ParkDevelopment.catalog[v].name:v===''?'Owned':b.dataset.state==='available'?'Available':'Locked';
        b.appendChild(name);b.appendChild(sub);b.onclick=()=>developmentSelectTile(i);tiles.appendChild(b);
    });
    text('developmentSummary',stats.land+' owned parcels · '+stats.built+' improvements · '+stats.appeal+' appeal · '+stats.capacity+' extra visitor capacity');
    text('developmentDistrict',n+' / '+ParkDevelopment.tiles+' visitor parcels owned');developmentPreview();
}
function developmentPreview(){
    const v=parkDevelopment.districts[developmentZone][developmentTile],k=byId('developmentItem').value,item=ParkDevelopment.catalog[k],cost=ParkDevelopment.landCost(parkDevelopment,developmentZone),canBuy=ParkDevelopment.canBuy(parkDevelopment,developmentZone,developmentTile);
    text('developmentSelected','Parcel '+CanopyPlan.label(developmentTile)+' · '+(v===null?'Unowned':v===''?'Open owned land':ParkDevelopment.catalog[v].name));
    text('developmentItemInfo',item?item.name+' · '+parkDevelopment.inventory[k]+' available · +'+item.appeal+' appeal'+(item.capacity?' · +'+item.capacity+' visitor capacity':'')+' · '+Business.money(item.upkeep)+' daily upkeep':'Select an item');
    text('developmentBuyLand','Acquire land · '+Business.money(cost));byId('developmentBuyLand').disabled=!canBuy||businessState.cash<cost;
    text('developmentBuyItem',item?'Buy item · '+Business.money(item.cost):'Buy item');byId('developmentBuyItem').disabled=!item||parkDevelopment.inventory[k]>=128||businessState.cash<item.cost;
    byId('developmentPlace').disabled=v!==''||!item||parkDevelopment.inventory[k]<=0;
    byId('developmentRemove').disabled=!Object.hasOwn(ParkDevelopment.catalog,v);
}
function developmentAction(action){
    const z=developmentZone,i=developmentTile,k=byId('developmentItem').value,item=ParkDevelopment.catalog[k],v=parkDevelopment.districts[z][i];let msg='';
    if(action==='land'&&ParkDevelopment.canBuy(parkDevelopment,z,i)){
        const price=ParkDevelopment.landCost(parkDevelopment,z);if(!operationalCharge(price,'Visitor district land'))return false;ParkDevelopment.acquire(parkDevelopment,z,i);msg='LAND ACQUIRED · '+sectorList[z]+' parcel '+(i+1)+' · '+Business.money(price);
    }else if(action==='item'&&item&&parkDevelopment.inventory[k]<128){
        if(!operationalCharge(item.cost,'Park decor · '+item.name))return false;ParkDevelopment.addItem(parkDevelopment,k);msg='DECOR PURCHASED · '+item.name;
    }else if(action==='place'&&ParkDevelopment.place(parkDevelopment,z,i,k))msg='PARK IMPROVED · '+item.name+' placed in '+sectorList[z];
    else if(action==='remove'&&ParkDevelopment.remove(parkDevelopment,z,i))msg='DECOR STORED · '+ParkDevelopment.catalog[v].name+' returned to inventory';
    else return false;
    logMessage(msg,'Business');refreshDevelopment();refreshBusiness();saveGame();return true;
}

// Fictional example parks, not accounts or networked player data.
const partnerIslands={
    emerald:{name:'Emerald Canopy',art:'assets/island-emerald.webp',description:'A lush botanical sanctuary with curved pathways, canopy bridges, lagoons and luxury visitor gardens.',features:[
        [35,51,'Glass conservatory','A pale-stone glass conservatory anchors a botanical and scientific visitor district.'],
        [44,71,'Terraced gardens','Flower beds and a fountain create an inviting pedestrian plaza.'],
        [62,50,'Canopy bridges','Elevated walkways connect forest observation points without clearing the jungle.'],
        [78,14,'Coastal aviary','A mesh-roofed flight reserve preserves panoramic water and cliff views.'],
        [18,59,'Fossil garden','A decorative excavation display turns scientific discoveries into visitor attractions.'],
        [60,34,'Great lagoon','A large central waterbody separates visitor paths and marine wildlife.']
    ]},
    amber:{name:'Amber Canyon',art:'assets/island-amber.webp',description:'A golden canyon research island with museums, fossil displays, ornamental plazas and broad oasis lakes.',features:[
        [77,25,'Research conservatory','Glass and bronze research galleries overlook the mesas.'],
        [80,47,'Fossil exhibition plaza','Skeleton displays and paved paths celebrate expedition discoveries.'],
        [67,53,'Sculpture terrace','A bronze monument marks the promenade overlooking the river.'],
        [49,69,'Stone bridges','Decorative bridges connect canyon districts and guest viewing areas.'],
        [20,31,'Highland paddocks','Large grass terraces support a sheltered herd reserve.'],
        [34,56,'River oasis','Wide watering areas, palms and connected lagoons create a natural sanctuary.']
    ]}
};
let activePartnerIsland='emerald';
function toggleVisitLabels(show){byId('visitPins').hidden=!show;}
function visitFeature(index){
    const s=partnerIslands[activePartnerIsland],f=s.features[index];if(!f)return;
    text('visitFeature',f[2]);text('visitFeatureDescription',f[3]);
    Array.from(byId('visitPins').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
}
function visitIsland(key){
    if(!Object.hasOwn(partnerIslands,key))return;activePartnerIsland=key;const p=partnerIslands[key],art=byId('visitArt');
    if(art.getAttribute?art.getAttribute('src')!==p.art:art.src!==p.art){byId('visitArtError').hidden=true;art.src=p.art;}
    art.alt=p.name+' — '+p.description;text('visitTitle',p.name);text('visitDescription',p.description);
    for(const k of Object.keys(partnerIslands)){const b=byId('visit_'+k);b.classList.toggle('active',k===key);b.setAttribute('aria-pressed',String(k===key));}
    const pins=byId('visitPins');pins.innerHTML='';
    p.features.forEach(([x,y,name],i)=>{
        const b=document.createElement('button');b.className='map-pin';b.style.left=x+'%';b.style.top=y+'%';b.textContent=name;b.onclick=()=>visitFeature(i);pins.appendChild(b);
    });visitFeature(0);
}
