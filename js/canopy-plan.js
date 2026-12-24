// Original Canopy district construction catalogue and bounded free-placement state.
// Parcel ownership is retained from the park economy; coordinates are in metres.
const CanopyPlan=(()=>{
    const definitions=[
        ['trail','Flagstone path','Paths',2.8,8,80,1,0,1,'Hand-laid stone path segment. Rotate to join other paths.'],
        ['garden','Botanical garden','Landscape',7.8,7.8,200,3,0,3,'Formal planting beds, paths and flowering shrubs.'],
        ['fossil','Fossil monument','Decor',5.8,4.2,350,5,0,2,'A curated skeletal exhibit on a carved stone plinth.'],
        ['fountain','Water garden','Water',6.8,6.8,650,7,0,5,'A carved circular fountain with a planted surround.'],
        ['lodge','Viewing lodge','Buildings',9,8,1250,8,6,12,'Timber-and-stone visitor lodge with broad viewing verandas.'],
        ['conservatory','Glass conservatory','Buildings',10.5,8.4,2200,12,8,18,'A glazed botanical house with framed arched roof and interior planting.'],
        ['visitor','Arrival pavilion','Buildings',11.8,8.2,1850,9,10,16,'Open-air reception hall, ticket windows and a deep timber canopy.'],
        ['cafe','Terrace café','Buildings',9,8.4,1500,9,10,15,'A shaded café with timber façade, glazed doors and outdoor seating.'],
        ['museum','Natural history museum','Buildings',12.2,9.8,3000,16,12,25,'Stone museum with colonnade, glass atrium and fossil exhibit.'],
        ['lab','Research station','Buildings',10.7,7.4,2600,7,0,20,'A modern laboratory with slatted screens, utility roof and observation windows.'],
        ['hotel','Rainforest retreat','Buildings',12.8,10.8,5400,20,24,42,'A two-storey tropical guest retreat with balconies and planted terraces.'],
        ['tower','Canopy observation tower','Buildings',6.0,6.0,1050,7,5,9,'Elevated timber lookout with stairs, railings and a shelter roof.'],
        ['pergola','Garden pergola','Decor',5.6,4.8,320,4,1,3,'Timber trellis, shaded bench and flowering climbers.'],
        ['bench','Stone & timber bench','Decor',2.4,1.35,80,1,1,1,'A carefully crafted bench with stone supports and timber slats.'],
        ['lamp','Path lantern','Decor',1.2,1.2,95,1,0,1,'A slender bronze garden lantern.'],
        ['palm','Fan palm','Landscape',4.5,4.5,100,2,0,1,'A layered tropical palm with a textured trunk and individual fronds.'],
        ['tree','Rainforest shade tree','Landscape',6.7,6.7,185,3,0,2,'An irregular spreading tree with sculpted branches and leaf clusters.'],
        ['flowers','Flower border','Landscape',3.9,2.6,75,2,0,1,'A dense planted border with flowers and varied foliage.'],
        ['pond','Natural koi pond','Water',9,7.5,720,8,0,6,'Irregular stone banks, water lilies, reeds and turquoise water.'],
        ['bridge','Timber footbridge','Paths',3.5,8.8,480,4,0,4,'Arched wooden footbridge, rails and individual deck boards.'],
        ['plaza','Courtyard paving','Paths',6.5,6.5,170,3,0,2,'Sandstone plaza with patterned paving and edge stones.'],
        ['fence','Decorative timber fence','Paths',1.2,7.8,125,1,0,1,'Visitor garden boundary; not a dinosaur containment fence.'],
        ['statue','Bronze sauropod sculpture','Decor',5.4,3.6,540,7,0,3,'An original bronze long-necked prehistoric sculpture.'],
        ['islet','Tropical planted island','Landscape',5.5,5.5,290,5,0,3,'A lush rock-edged island of palms, ferns and flowers.']
    ];
    const catalog=Object.freeze(Object.fromEntries(definitions.map(([k,name,category,w,d,cost,appeal,capacity,upkeep,description],i)=>[k,Object.freeze({name,category,w,d,cost,appeal,capacity,upkeep,description,index:i,icon:['Paths','Water'].includes(category)?'◆':'•'})])));
    const keys=Object.freeze(Object.keys(catalog)),legacy=Object.freeze(keys.slice(0,6)),SIZE=80,CELL=20,MAX=240;
    const newState=()=>({items:[],nextId:1});
    const cell=(x,z)=>x>=0&&z>=0&&x<SIZE&&z<SIZE?Math.floor(z/CELL)*4+Math.floor(x/CELL):-1;
    const center=i=>({x:(i%4+.5)*CELL,z:(Math.floor(i/4)+.5)*CELL});
    const angle=r=>((r%360)+360)%360;
    const snap=v=>Math.round(v*4)/4;
    function shape(k,x,z,rotation){const o=catalog[k],a=rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return {x,z,w:o.w/2,d:o.d/2,u:[c,-s],v:[s,c]};}
    function axesOverlap(a,b){const dx=b.x-a.x,dz=b.z-a.z;
        for(const axis of [a.u,a.v,b.u,b.v]){const dot=(u,v)=>u[0]*v[0]+u[1]*v[1],p=Math.abs(dx*axis[0]+dz*axis[1]),rad=a.w*Math.abs(dot(a.u,axis))+a.d*Math.abs(dot(a.v,axis))+b.w*Math.abs(dot(b.u,axis))+b.d*Math.abs(dot(b.v,axis));if(p>=rad-.00001)return false;}return true;}
    function cellsFor(k,x,z,r){if(!Object.hasOwn(catalog,k)||![x,z,r].every(Number.isFinite))return null;const a=shape(k,x,z,r),ex=a.w*Math.abs(a.u[0])+a.d*Math.abs(a.v[0]),ez=a.w*Math.abs(a.u[1])+a.d*Math.abs(a.v[1]);if(x-ex<-.00001||z-ez<-.00001||x+ex>SIZE+.00001||z+ez>SIZE+.00001)return null;
        const used=[];for(let i=0;i<16;i++){const p=center(i);if(axesOverlap(a,{x:p.x,z:p.z,w:CELL/2,d:CELL/2,u:[1,0],v:[0,1]}))used.push(i);}return used;}
    function check(s,k,x,z,r,ignore=0){if(!Object.hasOwn(catalog,k)||![x,z,r].every(Number.isFinite)||r<0||r>=360)return {ok:false,reason:'Invalid placement'};
        const used=cellsFor(k,x,z,r);if(!used||!used.length||used.some(i=>s.districts[0][i]===null))return {ok:false,reason:'The entire footprint must be on owned land'};
        const a=shape(k,x,z,r);
        for(const p of s.canopy.items)if(p.id!==ignore&&axesOverlap(a,shape(p.key,p.x,p.z,p.r)))return {ok:false,reason:'Overlaps '+catalog[p.key].name};
        for(let i=0;i<16;i++){const old=s.districts[0][i];if(old&&Object.hasOwn(catalog,old)){const p=center(i);if(axesOverlap(a,shape(old,p.x,p.z,0)))return {ok:false,reason:'Overlaps a legacy improvement'};}}
        if(!ignore&&s.canopy.items.length>=MAX)return {ok:false,reason:'District object limit reached'};
        return {ok:true,reason:'Ready to build',cells:used};}
    function add(s,k,x,z,r,inventory=true){x=snap(x);z=snap(z);r=angle(r);const v=check(s,k,x,z,r);if(!v.ok||!Number.isSafeInteger(s.canopy.nextId)||s.canopy.nextId>=1000000||(inventory&&!(s.inventory[k]>0)))return false;if(inventory)s.inventory[k]--;const item={id:s.canopy.nextId++,key:k,x,z,r};s.canopy.items.push(item);return item;}
    function move(s,id,x,z,r){const item=s.canopy.items.find(p=>p.id===id);if(!item)return false;x=snap(x);z=snap(z);r=angle(r);if(!check(s,item.key,x,z,r,id).ok)return false;Object.assign(item,{x,z,r});return true;}
    function store(s,id){const i=s.canopy.items.findIndex(p=>p.id===id);if(i<0)return false;const p=s.canopy.items[i];if(s.inventory[p.key]>=128)return false;s.inventory[p.key]++;s.canopy.items.splice(i,1);return true;}
    function pointAt(s,x,z){for(let i=s.canopy.items.length-1;i>=0;i--){const p=s.canopy.items[i],a=shape(p.key,p.x,p.z,p.r),dx=x-p.x,dz=z-p.z;if(Math.abs(dx*a.u[0]+dz*a.u[1])<=a.w&&Math.abs(dx*a.v[0]+dz*a.v[1])<=a.d)return p;}return null;}
    function restore(s,raw){const fail=()=>{throw Error('Invalid Canopy construction archive.');};s.canopy=newState();
        if(raw!=null){if(!raw||!Array.isArray(raw.items)||raw.items.length>MAX||!Number.isSafeInteger(raw.nextId)||raw.nextId<1||raw.nextId>1000000)fail();
            s.canopy.nextId=raw.nextId;const seen=new Set();for(const p of raw.items){if(!p||!Number.isSafeInteger(p.id)||p.id<1||p.id>=raw.nextId||seen.has(p.id)||!Object.hasOwn(catalog,p.key)||!Number.isFinite(p.x)||!Number.isFinite(p.z)||snap(p.x)!==p.x||snap(p.z)!==p.z||!Number.isFinite(p.r)||p.r<0||p.r>=360||!check(s,p.key,p.x,p.z,p.r).ok)fail();seen.add(p.id);s.canopy.items.push({id:p.id,key:p.key,x:p.x,z:p.z,r:p.r});}}
        // Migrate the original six single-tile improvements without changing their cost, ownership or stock.
        for(let i=0;i<16;i++){const k=s.districts[0][i];if(!k)continue;const p=center(i);s.districts[0][i]='';if(!add(s,k,p.x,p.z,0,false))fail();}
        return s.canopy;
    }
    function sample(){
        const s={districts:Array.from({length:8},()=>Array(16).fill(null)),inventory:Object.fromEntries(keys.map(k=>[k,0])),canopy:newState(),finds:0};
        s.districts[0]=Array(16).fill('');
        const layout=[];
        // Connected promenade with perpendicular side paths. The example uses
        // the same footprint, grid, model and collision rules as player builds.
        for(const z of [24,60])for(let x=4;x<80;x+=8)layout.push(['trail',x,z,90]);
        for(const x of [28,52])for(const z of [10.5,18.5,29.5,37.5,45.5,53.5,65.5,73.5])layout.push(['trail',x,z,0]);
        layout.push(
          ['visitor',14,11,0],['museum',40,12,0],['conservatory',66,12,0],
          ['lodge',14,34,0],['cafe',14,48,0],['hotel',66,34,0],['lab',66,49,0],
          ['fountain',40,40,0],['garden',40,51.5,0],['plaza',40,30,0],
          ['pond',14,71,0],['bridge',40,71,90],['tower',66,71,0],
          ['pergola',11,3.5,0],['fossil',34,19.5,0],['statue',46,19.5,0],['islet',40,4,0],
          ['flowers',34,34,0],['flowers',46,34,0],['flowers',34,46,0],['flowers',46,46,0],
          ['palm',5,12,0],['palm',23,12,0],['palm',57,12,0],['palm',75,12,0],
          ['tree',6,31,0],['tree',74,45,0],['tree',6,49,0],['tree',74,31,0],
          ['tree',5,72,0],['tree',75,72,0],['tree',33,74,0],['tree',47,74,0],
          ['bench',34,37,90],['bench',46,37,90],['bench',34,43,90],['bench',46,43,90],
          ['lamp',31,26.5,0],['lamp',49,26.5,0],['lamp',31,57.5,0],['lamp',49,57.5,0],
          ['lamp',31,39,0],['lamp',49,39,0],['lamp',31,51,0],['lamp',49,51,0],
          ['fence',2,39,0],['fence',78,39,0],['palm',22,71,0],['palm',58,70,0],
          ['plaza',14,18.75,0],['plaza',66,18.75,0],['plaza',14,54.5,0],['plaza',66,55,0]);
        for(const [k,x,z,r] of layout)add(s,k,x,z,r,false);
        return s;
    }
    return {catalog,keys,legacy,SIZE,CELL,MAX,newState,cell,center,angle,snap,shape,axesOverlap,cellsFor,check,add,move,store,pointAt,restore,sample};
})();
