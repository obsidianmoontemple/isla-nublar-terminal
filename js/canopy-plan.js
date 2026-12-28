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
        ['islet','Tropical planted island','Landscape',5.5,5.5,290,5,0,3,'A lush rock-edged island of palms, ferns and flowers.'],
        ['bp_gallery','Verdant fossil gallery','Buildings',10,8,3400,19,14,28,'An open timber-and-glass gallery with a mounted fossil display.'],
        ['bp_geode','Cinder geode court','Decor',6.4,6.4,1100,11,0,6,'Bronze-framed mineral columns and a sculptural stone courtyard.'],
        ['bp_tidal','Tideglass pavilion','Buildings',10.4,8.4,3900,21,16,32,'A coastal-inspired glass exhibition pavilion, with shell and wave sculpture.'],
        ['bp_frost','Glacial crystal garden','Landscape',7.6,7.6,1250,12,4,7,'A pale stone garden with faceted blue crystal spires and planting.'],
        ['bp_sky','Skyfall observatory','Buildings',8.4,8.4,4200,20,14,26,'An elevated angular observation deck with an original wing sculpture.'],
        ['bp_amber','Amber lantern grove','Decor',5.6,5.6,950,10,0,5,'A circular bronze and amber lantern installation surrounded by foliage.']
    ];
    const catalog=Object.freeze(Object.fromEntries(definitions.map(([k,name,category,w,d,cost,appeal,capacity,upkeep,description],i)=>[k,Object.freeze({name,category,w,d,cost,appeal,capacity,upkeep,description,index:i,icon:['Paths','Water'].includes(category)?'◆':'•'})])));
    const blueprintSites=Object.freeze({bp_gallery:'verdant',bp_geode:'cinder',bp_tidal:'tidal',bp_frost:'frost',bp_sky:'sky',bp_amber:'amber'});
    const blueprintKeys=Object.freeze(Object.keys(blueprintSites)),isBlueprint=k=>Object.hasOwn(blueprintSites,k);
    const unlocked=(s,k)=>!isBlueprint(k)||Boolean(s.blueprints&&Object.hasOwn(s.blueprints,k));
    const keys=Object.freeze(Object.keys(catalog)),legacy=Object.freeze(keys.slice(0,6)),SIZE=160,CELL=20,WIDTH=8,TILES=64,MAX=960;
    const newState=()=>({items:[],nextId:1,paths:[],nextPath:1,terrain:{},reserves:[]});
    // Four contiguous quadrants. The original 4×4 indices (and 20×20
    // landscape patch IDs) stay unchanged so existing coordinates never move.
    const index=(col,row,b=4)=>((row>=b?2:0)+(col>=b?1:0))*b*b+(row%b)*b+col%b;
    const grid=(i,b=4)=>{const q=Math.floor(i/(b*b)),local=i%(b*b);return {col:(q%2)*b+local%b,row:Math.floor(q/2)*b+Math.floor(local/b)};};
    const cell=(x,z)=>x>=0&&z>=0&&x<SIZE&&z<SIZE?index(Math.floor(x/CELL),Math.floor(z/CELL)):-1;
    const center=i=>{const {col,row}=grid(i);return {x:(col+.5)*CELL,z:(row+.5)*CELL};};
    const label=i=>{const {col,row}=grid(i);return String.fromCharCode(65+col)+(row+1);};
    const ordered=Array.from({length:TILES},(_,i)=>index(i%WIDTH,Math.floor(i/WIDTH)));
    const angle=r=>((r%360)+360)%360;
    const snap=v=>Math.round(v*4)/4;
    function shape(k,x,z,rotation){const o=catalog[k],a=rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return {x,z,w:o.w/2,d:o.d/2,u:[c,-s],v:[s,c]};}
    function axesOverlap(a,b){const dx=b.x-a.x,dz=b.z-a.z;
        for(const axis of [a.u,a.v,b.u,b.v]){const dot=(u,v)=>u[0]*v[0]+u[1]*v[1],p=Math.abs(dx*axis[0]+dz*axis[1]),rad=a.w*Math.abs(dot(a.u,axis))+a.d*Math.abs(dot(a.v,axis))+b.w*Math.abs(dot(b.u,axis))+b.d*Math.abs(dot(b.v,axis));if(p>=rad-.00001)return false;}return true;}
    function cellsFor(k,x,z,r){if(!Object.hasOwn(catalog,k)||![x,z,r].every(Number.isFinite))return null;const a=shape(k,x,z,r),ex=a.w*Math.abs(a.u[0])+a.d*Math.abs(a.v[0]),ez=a.w*Math.abs(a.u[1])+a.d*Math.abs(a.v[1]);if(x-ex<-.00001||z-ez<-.00001||x+ex>SIZE+.00001||z+ez>SIZE+.00001)return null;
        const used=[];for(let i=0;i<TILES;i++){const p=center(i);if(axesOverlap(a,{x:p.x,z:p.z,w:CELL/2,d:CELL/2,u:[1,0],v:[0,1]}))used.push(i);}return used;}
    function check(s,k,x,z,r,ignore=0){if(!Object.hasOwn(catalog,k)||![x,z,r].every(Number.isFinite)||r<0||r>=360)return {ok:false,reason:'Invalid placement'};
        if(!unlocked(s,k))return {ok:false,reason:'Discover the construction blueprint on a regional expedition first'};
        const used=cellsFor(k,x,z,r);if(!used||!used.length||used.some(i=>s.districts[0][i]===null))return {ok:false,reason:'The entire footprint must be on owned land'};
        const a=shape(k,x,z,r);
        if(CanopyReserves.blocks(s,a))return {ok:false,reason:"Reserved wildlife perimeter or viewing gallery"};
        const civil=CanopyWorks.checkItem(s,k,a);if(civil)return civil;
        for(const p of s.canopy.items)if(p.id!==ignore&&axesOverlap(a,shape(p.key,p.x,p.z,p.r)))return {ok:false,reason:'Overlaps '+catalog[p.key].name};
        for(let i=0;i<TILES;i++){const old=s.districts[0][i];if(old&&Object.hasOwn(catalog,old)){const p=center(i);if(axesOverlap(a,shape(old,p.x,p.z,0)))return {ok:false,reason:'Overlaps a legacy improvement'};}}
        if(!ignore&&s.canopy.items.length>=MAX)return {ok:false,reason:'District object limit reached'};
        return {ok:true,reason:'Ready to build',cells:used};}
    function add(s,k,x,z,r,inventory=true){x=snap(x);z=snap(z);r=angle(r);const v=check(s,k,x,z,r);if(!v.ok||!Number.isSafeInteger(s.canopy.nextId)||s.canopy.nextId>=1000000||(inventory&&!(s.inventory[k]>0)))return false;if(inventory)s.inventory[k]--;const item={id:s.canopy.nextId++,key:k,x,z,r};s.canopy.items.push(item);return item;}
    function move(s,id,x,z,r){const item=s.canopy.items.find(p=>p.id===id);if(!item)return false;x=snap(x);z=snap(z);r=angle(r);if(!check(s,item.key,x,z,r,id).ok)return false;Object.assign(item,{x,z,r});return true;}
    function store(s,id){const i=s.canopy.items.findIndex(p=>p.id===id);if(i<0)return false;const p=s.canopy.items[i];if(s.inventory[p.key]>=128)return false;s.inventory[p.key]++;s.canopy.items.splice(i,1);return true;}
    function pointAt(s,x,z){for(let i=s.canopy.items.length-1;i>=0;i--){const p=s.canopy.items[i],a=shape(p.key,p.x,p.z,p.r),dx=x-p.x,dz=z-p.z;if(Math.abs(dx*a.u[0]+dz*a.u[1])<=a.w&&Math.abs(dx*a.v[0]+dz*a.v[1])<=a.d)return p;}return null;}
    function restore(s,raw,legacyLayout=false){const fail=()=>{throw Error('Invalid Canopy construction archive.');};s.canopy=newState();
        if(raw!=null){if(!raw||!Array.isArray(raw.items)||raw.items.length>MAX||!Number.isSafeInteger(raw.nextId)||raw.nextId<1||raw.nextId>1000000)fail();
            s.canopy.nextId=raw.nextId;const seen=new Set();for(const p of raw.items){if(!p||!Number.isSafeInteger(p.id)||p.id<1||p.id>=raw.nextId||seen.has(p.id)||!Object.hasOwn(catalog,p.key)||!Number.isFinite(p.x)||!Number.isFinite(p.z)||snap(p.x)!==p.x||snap(p.z)!==p.z||!Number.isFinite(p.r)||p.r<0||p.r>=360||!check(s,p.key,p.x,p.z,p.r).ok)fail();seen.add(p.id);s.canopy.items.push({id:p.id,key:p.key,x:p.x,z:p.z,r:p.r});}}
        // Migrate the original six single-tile improvements without changing their cost, ownership or stock.
        for(let i=0;i<TILES;i++){const k=s.districts[0][i];if(!k)continue;const p=center(i);s.districts[0][i]='';if(!add(s,k,p.x,p.z,0,false))fail();}
        CanopyWorks.restore(s,raw);CanopyReserves.restore(s,raw?.reserves,legacyLayout);
        return s.canopy;
    }
    function sample(){
        const s={blueprints:{},districts:Array.from({length:8},()=>Array(TILES).fill(null)),inventory:Object.fromEntries(keys.map(k=>[k,0])),canopy:newState(),finds:0};
        s.districts[0].fill('',0,16);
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
          ['tree',75,72,0],['tree',33,74,0],['tree',47,74,0],
          ['bench',34,37,90],['bench',46,37,90],['bench',34,43,90],['bench',46,43,90],
          ['lamp',31,26.5,0],['lamp',49,26.5,0],['lamp',31,57.5,0],['lamp',49,57.5,0],
          ['lamp',31,39,0],['lamp',49,39,0],['lamp',31,51,0],['lamp',49,51,0],
          ['fence',2,39,0],['fence',78,39,0],['palm',22,71,0],['palm',58,70,0],
          ['plaza',14,18.75,0],['plaza',66,18.75,0],['plaza',14,54.5,0],['plaza',66,55,0]);
        for(const [k,x,z,r] of layout)add(s,k,x,z,r,false);
        for(const line of [
          [[14,19],[14,22],[14,24]],[[40,19],[40,22],[40,24]],[[66,19],[66,22],[66,24]],
          [[14,40],[20,41],[28,41]],[[14,54],[14,57],[14,60]],[[66,41],[60,41],[52,41]],[[66,55],[66,57],[66,60]],
          [[28,56],[28,58],[28,60]],[[52,56],[52,58],[52,60]],[[28,60],[28,63],[28,66]],[[52,60],[52,63],[52,66]],[[14,54],[21,54],[28,54]],[[40,33],[43,35],[52,35]]
        ])CanopyWorks.addPath(s,line.map(([x,z])=>({x,z})));
        // Civil works in the example are paid-style landscape patches, not a baked image.
        for(const [x,z] of [[2,66],[6,66],[10,66],[2,70],[6,70],[2,74],[6,74]])CanopyWorks.paint(s,CanopyWorks.cell(x,z),'water');
        for(const [x,z] of [[2,2],[6,2],[74,6],[78,6]])CanopyWorks.paint(s,CanopyWorks.cell(x,z),'hill');

        return s;
    }
    return {catalog,keys,legacy,blueprintSites,blueprintKeys,isBlueprint,unlocked,SIZE,CELL,WIDTH,TILES,MAX,index,grid,label,ordered,newState,cell,center,angle,snap,shape,axesOverlap,cellsFor,check,add,move,store,pointAt,restore,sample};
})();

// Canopy civil works: paid curved promenade ribbons and 4m landscape patches.
// All predicates use world-space metres; no render dependency.
const CanopyWorks=(()=>{
 const PATCH=4,N=CanopyPlan.SIZE/PATCH,R=1.4,MAX_PATHS=320,MAX_LEN=55;
 const walkable=k=>['trail','plaza','bridge'].includes(k);
 const palette={grass:{name:'Restore meadow',cost:25},gravel:{name:'Sandstone ground',cost:35},water:{name:'Excavate pond',cost:150},hill:{name:'Raise landscaped mound',cost:80}};
 const cell=(x,z)=>{const c=CanopyPlan.cell(x,z);return c<0?-1:CanopyPlan.index(Math.floor(x/PATCH),Math.floor(z/PATCH),N/2);};
 const center=i=>{const {col,row}=CanopyPlan.grid(i,N/2);return {x:(col+.5)*PATCH,z:(row+.5)*PATCH};};
 const terrain=(s,x,z)=>s.canopy.terrain?.[cell(x,z)]||'grass';
 const validPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x===CanopyPlan.snap(p.x)&&p.z===CanopyPlan.snap(p.z)&&p.x>=0&&p.z>=0&&p.x<=CanopyPlan.SIZE&&p.z<=CanopyPlan.SIZE;
 const diskBox=(x,z,r,b)=>{const dx=x-b.x,dz=z-b.z;return Math.hypot(Math.max(0,Math.abs(dx*b.u[0]+dz*b.u[1])-b.w),Math.max(0,Math.abs(dx*b.v[0]+dz*b.v[1])-b.d))<r-1e-5;};
 const square=(x,z,w)=>({x,z,w:w/2,d:w/2,u:[1,0],v:[0,1]});
 function points(raw){if(!Array.isArray(raw)||raw.length!==3||!raw.every(validPoint))return null;const [a,b,c]=raw;const length=Math.hypot(a.x-b.x,a.z-b.z)+Math.hypot(b.x-c.x,b.z-c.z);if(length<3||length>MAX_LEN||Math.hypot(a.x-c.x,a.z-c.z)<2.5)return null;
   const n=Math.ceil(length/.25),out=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t;out.push({x:u*u*a.x+2*u*t*b.x+t*t*c.x,z:u*u*a.z+2*u*t*b.z+t*t*c.z});}return out;}
 function blockedTerrain(s,b){for(const [i,k] of Object.entries(s.canopy.terrain||{})){if(k!=='hill'&&k!=='water')continue;const p=center(Number(i));if(CanopyPlan.axesOverlap(b,square(p.x,p.z,PATCH)))return k;}return null;}
 function hitsPath(s,b){for(const p of s.canopy.paths||[]){const q=points(p.points);if(q?.some(v=>diskBox(v.x,v.z,R+.13,b)))return true;}return false;}
 function checkItem(s,k,b){const h=blockedTerrain(s,b);if(h)return {ok:false,reason:h==='water'?'Cannot build on water':'Level this mound before building'};if(!walkable(k)&&hitsPath(s,b))return {ok:false,reason:'Overlaps a constructed promenade'};return null;}
 function checkPath(s,raw){const q=points(raw);if(!q)return {ok:false,reason:'Choose three points for a curve (3–55 m)'};if((s.canopy.paths||[]).length>=MAX_PATHS||s.canopy.nextPath>=1000000)return {ok:false,reason:'Promenade limit reached'};
   const same=(a,b)=>a.every((p,i)=>p.x===b[i].x&&p.z===b[i].z);
   if(s.canopy.paths.some(p=>same(raw,p.points)||same(raw,p.points.slice().reverse())))return {ok:false,reason:'This promenade is already constructed'};
   const r=R+.13,items=s.canopy.items.filter(p=>!walkable(p.key)).map(p=>({box:CanopyPlan.shape(p.key,p.x,p.z,p.r),key:p.key}));
   const terrainBoxes=Object.entries(s.canopy.terrain||{}).filter(([,k])=>k==='water'||k==='hill').map(([i])=>{const p=center(+i);return square(p.x,p.z,PATCH);});
   const locked=s.districts[0].flatMap((k,i)=>{const p=CanopyPlan.center(i);return k===null?[square(p.x,p.z,20)]:[];});
   for(const p of q){if(p.x<r||p.x>CanopyPlan.SIZE-r||p.z<r||p.z>CanopyPlan.SIZE-r||locked.some(b=>diskBox(p.x,p.z,r,b)))return {ok:false,reason:'Promenade must stay entirely on owned land'};
     if(CanopyReserves.blocksVisitorPoint(s,p.x,p.z,r))return {ok:false,reason:'Promenade must remain outside wildlife fencing'};const hit=items.find(v=>diskBox(p.x,p.z,r,v.box));if(hit)return {ok:false,reason:'Promenade crosses '+CanopyPlan.catalog[hit.key].name};if(terrainBoxes.some(b=>diskBox(p.x,p.z,r,b)))return {ok:false,reason:'Promenade crosses water or raised ground'};}
   let len=0;for(let i=1;i<q.length;i++)len+=Math.hypot(q[i].x-q[i-1].x,q[i].z-q[i-1].z);return {ok:true,reason:'Ready to construct',cost:Math.ceil(len*12),length:len,points:q};}
 function addPath(s,raw){const v=checkPath(s,raw);if(!v.ok)return false;const p={id:s.canopy.nextPath++,points:raw.map(p=>({x:p.x,z:p.z}))};s.canopy.paths.push(p);return p;}
 function removePath(s,id){const i=s.canopy.paths.findIndex(p=>p.id===id);if(i<0)return false;s.canopy.paths.splice(i,1);return true;}
 function pathAt(s,x,z){let best=null,d=R+.5;for(const p of s.canopy.paths){for(const q of points(p.points)){const e=Math.hypot(q.x-x,q.z-z);if(e<d){best=p;d=e;}}}return best;}
 function checkPatch(s,i,k){if(!Number.isInteger(i)||i<0||i>=N*N||!Object.hasOwn(palette,k))return {ok:false,reason:'Select a landscape patch'};const p=center(i),c=CanopyPlan.cell(p.x,p.z);if(s.districts[0][c]===null)return {ok:false,reason:'Acquire this land first'};if((s.canopy.terrain[i]||'grass')===k)return {ok:false,reason:'Already '+palette[k].name.toLowerCase()};
   if(CanopyReserves.customBlocks(s,square(p.x,p.z,PATCH)))return {ok:false,reason:'Wildlife habitat cannot be landscaped from the public district'};if(k==='hill'||k==='water'){const b=square(p.x,p.z,PATCH);if(CanopyReserves.blocks(s,b)||s.canopy.items.some(p=>CanopyPlan.axesOverlap(b,CanopyPlan.shape(p.key,p.x,p.z,p.r)))||hitsPath(s,b))return {ok:false,reason:'Move the existing improvement or promenade first'};}
   return {ok:true,cost:palette[k].cost,reason:'Ready to landscape'};}
 function paint(s,i,k){if(!checkPatch(s,i,k).ok)return false;if(k==='grass')delete s.canopy.terrain[i];else s.canopy.terrain[i]=k;return true;}
 function elevation(s,x,z){const i=cell(x,z),k=terrain(s,x,z);if(i<0||k!=='water'&&k!=='hill')return 0;const p=center(i),fx=x-p.x,fz=z-p.z;let e=PATCH/2;for(const [dx,dz,v] of [[1,0,PATCH/2-fx],[-1,0,PATCH/2+fx],[0,1,PATCH/2-fz],[0,-1,PATCH/2+fz]])if(terrain(s,p.x+dx*PATCH,p.z+dz*PATCH)!==k)e=Math.min(e,v);const t=Math.max(0,Math.min(1,e/.85));return (k==='water'?-1.45:1.45)*t*t*(3-2*t);}
 function restore(s,raw){if(raw==null)return;const fail=()=>{throw Error('Invalid Canopy civil works archive.');};const patches=raw.terrain??{},paths=raw.paths??[],next=raw.nextPath??1;
   if(!patches||typeof patches!=='object'||Array.isArray(patches)||Object.keys(patches).length>N*N||!Array.isArray(paths)||paths.length>MAX_PATHS||!Number.isSafeInteger(next)||next<1||next>1000000)fail();
   for(const [i,k] of Object.entries(patches)){if(String(Number(i))!==i||k==='grass'||!paint(s,Number(i),k))fail();}
   const seen=new Set();for(const p of paths){if(!p||!Number.isSafeInteger(p.id)||p.id<1||p.id>=next||seen.has(p.id)||!checkPath(s,p.points).ok)fail();seen.add(p.id);s.canopy.paths.push({id:p.id,points:p.points.map(q=>({x:q.x,z:q.z}))});}
   s.canopy.nextPath=next;
 }
 return {PATCH,N,R,palette,cell,center,terrain,walkable,points,diskBox,square,checkPath,addPath,removePath,pathAt,checkPatch,paint,elevation,checkItem,restore};
})();

// Reachability and guest itineraries. A 1m navigation lattice is derived from
// the constructed walkable geometry; no visitor crosses a locked parcel,
// a building footprint, terrain obstruction, or an unconnected path component.
const CanopyGuests=(()=>{
 const N=CanopyPlan.SIZE,L=N*N,cache=new WeakMap(),publicKeys=['visitor','cafe','museum','conservatory','hotel','tower','lodge','pergola','bench','garden','fountain','fossil','statue','pond','bp_gallery','bp_tidal','bp_frost','bp_sky'];
 const point=i=>({x:i%N+.5,z:Math.floor(i/N)+.5});
 const cell=(x,z)=>x>=0&&z>=0&&x<N&&z<N?Math.floor(z)*N+Math.floor(x):-1;
 const signature=s=>JSON.stringify([s.districts[0],s.canopy.items,s.canopy.paths,s.canopy.terrain,s.canopy.reserves]);
 function analyse(s){
   const sig=signature(s),prior=cache.get(s);if(prior?.sig===sig)return prior;
   const obstacles=s.canopy.items.filter(p=>!CanopyWorks.walkable(p.key)).map(p=>CanopyPlan.shape(p.key,p.x,p.z,p.r));
   // Spatial buckets preserve the same exact disk-box edge test while
   // avoiding scanning every building in a large, mature park.
   const buckets=Array.from({length:CanopyPlan.TILES},()=>[]);
   for(const o of obstacles){const r=Math.hypot(o.w,o.d)+.6;for(let row=Math.max(0,Math.floor((o.z-r)/CanopyPlan.CELL));row<=Math.min(CanopyPlan.WIDTH-1,Math.floor((o.z+r)/CanopyPlan.CELL));row++)for(let col=Math.max(0,Math.floor((o.x-r)/CanopyPlan.CELL));col<=Math.min(CanopyPlan.WIDTH-1,Math.floor((o.x+r)/CanopyPlan.CELL));col++)buckets[CanopyPlan.index(col,row)].push(o);}
   const walk=new Uint8Array(L),safe=new Uint8Array(L),reach=new Uint8Array(L),parent=new Int32Array(L).fill(-1),height=new Float32Array(L).fill(.07);
   const bounds=(x,z,r,fn)=>{for(let iz=Math.max(0,Math.floor(z-r));iz<=Math.min(N-1,Math.floor(z+r));iz++)for(let ix=Math.max(0,Math.floor(x-r));ix<=Math.min(N-1,Math.floor(x+r));ix++)fn(iz*N+ix,ix+.5,iz+.5);};
   for(let i=0;i<L;i++){const p=point(i),land=CanopyPlan.cell(p.x,p.z),k=CanopyWorks.terrain(s,p.x,p.z);safe[i]=s.districts[0][land]!==null&&k!=='water'&&k!=='hill'&&!CanopyReserves.blocksVisitorPoint(s,p.x,p.z,.4)?1:0;}
   for(const p of s.canopy.items){const b=CanopyPlan.shape(p.key,p.x,p.z,p.r),path=CanopyWorks.walkable(p.key);bounds(p.x,p.z,Math.hypot(b.w,b.d)+.6,(i,x,z)=>{const dx=x-b.x,dz=z-b.z,u=dx*b.u[0]+dz*b.u[1],v=dx*b.v[0]+dz*b.v[1];
     if(path){if(Math.abs(u)<=b.w-.18&&Math.abs(v)<=b.d+.15){walk[i]=1;height[i]=p.key==='bridge'?.37+Math.cos(Math.min(4,Math.abs(v))/4*Math.PI/2)*.83:p.key==='plaza'?.26:.21;}}
     else if(CanopyWorks.diskBox(x,z,.38,b))safe[i]=0;
   });}
   for(const p of s.canopy.paths){for(const q of CanopyWorks.points(p.points))bounds(q.x,q.z,CanopyWorks.R,(i,x,z)=>{if(Math.hypot(x-q.x,z-q.z)<=CanopyWorks.R-.17){walk[i]=1;height[i]=Math.max(height[i],.13);}});}
   for(const r of s.canopy.reserves)for(const g of CanopyReserves.galleries(r)){bounds(g.x,g.z,7,(i,x,z)=>{if(Math.abs((x-g.x)*g.u[0]+(z-g.z)*g.u[1])<g.w&&Math.abs((x-g.x)*g.v[0]+(z-g.z)*g.v[1])<g.d){walk[i]=1;height[i]=.26;}});}
   for(let i=0;i<L;i++)walk[i]&=safe[i];
   const adjacent=i=>[i%N>0?i-1:-1,i%N<N-1?i+1:-1,i>=N?i-N:-1,i<L-N?i+N:-1].filter(n=>n>=0);
   const door=p=>{const b=CanopyPlan.shape(p.key,p.x,p.z,p.r);return {x:p.x+b.v[0]*(b.d+.45),z:p.z+b.v[1]*(b.d+.45)};};
   function nearby(p,mask,r=4.1){let best=-1,d=r;bounds(p.x,p.z,r,(i,x,z)=>{const dist=Math.hypot(x-p.x,z-p.z);if(mask[i]&&dist<d){let clear=true;for(let t=.2;t<.99;t+=.2){const j=cell(p.x+(x-p.x)*t,p.z+(z-p.z)*t);if(j<0||!safe[j]){clear=false;break;}}if(clear){d=dist;best=i;}}});return best;}
   let start=-1,entry=null;for(const p of s.canopy.items.filter(p=>p.key==='visitor')){const v=nearby(door(p),walk);if(v>=0){start=v;entry=p;break;}}
   function edgeClear(i,j){const a=point(i),b=point(j);for(const t of [.25,.5,.75]){const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;const parcel=CanopyPlan.cell(x,z);if(parcel<0||CanopyReserves.blocksVisitorPoint(s,x,z,.4)||buckets[parcel].some(o=>CanopyWorks.diskBox(x,z,.25,o)))return false;const k=CanopyWorks.terrain(s,x,z);if(k==='hill'||k==='water'||s.districts[0][parcel]===null)return false;}return true;}
   const queue=[];if(start>=0){queue.push(start);reach[start]=1;parent[start]=start;for(let j=0;j<queue.length;j++)for(const k of adjacent(queue[j]))if(walk[k]&&!reach[k]&&edgeClear(queue[j],k)){reach[k]=1;parent[k]=queue[j];queue.push(k);}}
   const access=new Map(),targets=[];let capacity=0,service=0,concessions=0;
   for(const p of s.canopy.items){if(!publicKeys.includes(p.key))continue;const n=p===entry?start:nearby(door(p),reach,4.5);if(n<0)continue;access.set(p.id,n);capacity+=CanopyPlan.catalog[p.key].capacity;if(p.key==='cafe'){service+=4;concessions+=35;}if(p.key==='hotel'){service+=3;concessions+=70;}if(p.key==='museum')concessions+=20;if(p.key==='bench'||p.key==='pergola')service++;if(p.id!==entry?.id)targets.push({id:p.id,key:p.key,node:n});}
   const reserveAccess=new Set();for(const r of s.canopy.reserves){const g=CanopyReserves.gallery(r),n=nearby(g,reach,2.8);if(n<0)continue;const id=CanopyReserves.routeId(r);reserveAccess.add(r.site);access.set(id,n);capacity+=6;targets.push({id,key:"reserve-"+r.site,node:n});}
   // Routing only follows the BFS tree (orthogonal adjacent legal path cells).
   function route(n){if(!reach[n])return [];const out=[];for(let i=n,limit=0;limit<L;limit++){const p=point(i);out.push({...p,y:height[i],i});if(i===start)break;i=parent[i];if(i<0)return [];}return out.reverse();}
   const routes=targets.map(p=>({...p,route:route(p.node)})).filter(p=>p.route.length>2);
   if(!routes.length&&queue.length>3){const far=queue[queue.length-1];routes.push({key:'promenade',id:0,route:route(far)});}
   const result={sig,reserveAccess,walk,reach,safe,height,start,entry,access,targets,routes,connected:access.size,capacity,service:Math.min(12,service),concessions:Math.min(200,concessions),walkCells:queue.length,route};cache.set(s,result);return result;
 }
 function attendance(a,b,sample=false){return a.start<0||!a.routes.length?0:sample?32:b.open&&b.staff.guest>0?Math.min(b.guests,Math.max(0,a.capacity),48):0;}
 // Each guest makes a round trip, with an independent stride speed and dwell
 // at the selected accessible venue. The visual crowd is a representative
 // subset of actual guest attendance; it cannot create revenue itself.
 function poses(a,count,seconds){const out=[];if(!count||!a.routes.length)return out;for(let i=0;i<count;i++){const ri=i%a.routes.length,dest=a.routes[ri],r=dest.route,len=r.length-1,speed=1.17+(ri%4)*.045,dwell=1.4,period=2*len/speed+dwell*2,num=Math.ceil((count-ri)/a.routes.length),phase=Math.floor(i/a.routes.length)*period/num+ri*.73;let t=((seconds+phase)%period+period)%period,dist,moving=true;
     if(t<len/speed){dist=t*speed;}else if(t<len/speed+dwell){dist=len;moving=false;}else if(t<2*len/speed+dwell){dist=len-(t-len/speed-dwell)*speed;}else{dist=0;moving=false;}
     const v=Math.min(len-.0001,Math.max(0,dist)),j=Math.floor(v),f=v-j,p=r[j],q=r[j+1],reverse=t>=len/speed+dwell&&t<2*len/speed+dwell;let dx=q.x-p.x,dz=q.z-p.z;
     if(f<.25&&j>0){const w=(.25-f)*2;dx=dx*(1-w)+(p.x-r[j-1].x)*w;dz=dz*(1-w)+(p.z-r[j-1].z)*w;}else if(f>.75&&j+2<r.length){const w=(f-.75)*2;dx=dx*(1-w)+(r[j+2].x-q.x)*w;dz=dz*(1-w)+(r[j+2].z-q.z)*w;}
     const heading=Math.atan2(dx,dz)+(reverse?Math.PI:0),x=p.x+(q.x-p.x)*f,z=p.z+(q.z-p.z)*f,offset=.31+(i%3-1)*.045,lx=x+Math.cos(heading)*offset,lz=z-Math.sin(heading)*offset,side=cell(lx,lz),ok=side>=0&&a.reach[side]&&a.safe[side];
     out.push({x:ok?lx:x,z:ok?lz:z,y:p.y+(q.y-p.y)*f,heading,stride:moving?Math.sin(seconds*8.4+i*1.6):0,dest:dest.key,moving});
   }return out;}
 return {analyse,attendance,poses,point,cell,publicKeys};
})();

// Read-only replay of one settled visitor. The recorded venue outcomes are
// historical; paths are recomputed on the present safe, reachable walk graph.
const GuestJourney=(()=>{
 const actions={meal:'Collecting meal',lodging:'Checking in',exhibit:'Visiting attraction',view:'Watching wildlife',rest:'Resting'};
 const statusNames={1:'Over budget',2:'No available venue',3:'Left queue unserved',4:'Served'};
 function build(nav,report,index){
   const g=report?.journeys?.[index];if(!g||nav.start<0)return null;
   const root=nav.route(nav.start);if(!root.length)return null;const segments=[],visits=[],byId=new Map(report.venues.map(v=>[v.id,v]));let current=root,elapsed=0,heading=0,skipped=0;
   const append=(a)=>{segments.push({...a,start:elapsed,end:elapsed+a.duration});elapsed+=a.duration;};
   function move(next,label){
     let same=0;while(same<Math.min(current.length,next.length)&&current[same].i===next[same].i)same++;
     const path=[...current.slice(Math.max(0,same-1)).reverse(),...next.slice(same)];
     if(path.length>1){const q=path.at(-1),p=path.at(-2);heading=Math.atan2(q.x-p.x,q.z-p.z);append({path,duration:(path.length-1)/1.35,label,heading});}
     current=next;
   }
   const events=g.events.map((e,j)=>({e,k:VisitorOperations.kinds[j]})).filter(v=>v.e&&v.e[0]>=3).sort((a,b)=>a.e[1]-b.e[1]);
   for(const {e,k} of events){
     const [status,slot,id,wait]=e,v=byId.get(id),target=v&&nav.targets.find(t=>t.id===id&&t.key===v.key),next=target?nav.route(target.node):[];
     if(!next.length){skipped++;continue;}
     const name=id>0?(CanopyPlan.catalog[v.key]?.name||v.key):v.key.replace('reserve-','').replaceAll('-',' ')+' gallery';
     move(next,'Walking to '+name);const p=next.at(-1);
     const queue=status===3?4.5:wait*.045;
     if(queue>0)append({point:p,duration:queue,label:'Waiting · '+name,heading});
     append({point:p,duration:status===3?1.8:3.5,label:(status===3?'Leaving unserved':actions[k])+' · '+name,heading});
     visits.push({id,k,status,wait});
   }
   if(!visits.length)return null;move(root,'Returning to entrance');append({point:root[0],duration:1.5,label:'Journey complete',heading});
   return {day:report.day,index,profile:g.profile,segments,visits,skipped,duration:elapsed,signature:nav.sig};
 }
 function pose(plan,time){
   if(!plan)return null;const t=Math.min(plan.duration,Math.max(0,time)),seg=plan.segments.find(s=>t<s.end)||plan.segments.at(-1);
   if(!seg.path){const p=seg.point;return {x:p.x,z:p.z,y:p.y,heading:seg.heading,moving:false,stride:0,journey:true,action:seg.label,complete:t>=plan.duration};}
   const d=Math.min(seg.path.length-1,(t-seg.start)*1.35),j=Math.min(seg.path.length-2,Math.floor(d)),f=d-j,p=seg.path[j],q=seg.path[j+1];
   return {x:p.x+(q.x-p.x)*f,z:p.z+(q.z-p.z)*f,y:p.y+(q.y-p.y)*f,heading:Math.atan2(q.x-p.x,q.z-p.z),moving:true,stride:Math.sin(t*8.4),journey:true,action:seg.label,complete:false};
 }
 return {build,pose,statusNames};
})();

// Real paddock deeds. The public gallery stays on owned visitor land; the
// purchased reserve extends outward, never across another construction site.
// Metre-snapped simple polygons, with an enclosed, collision-safe ecology core.
const ReservePolygons=(()=>{
 const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
 const edges=p=>p.map((a,i)=>[a,p[(i+1)%p.length]]);
 const area=p=>edges(p).reduce((n,[a,b])=>n+a.x*b.z-b.x*a.z,0)/2;
 const box=p=>({minX:Math.min(...p.map(a=>a.x)),maxX:Math.max(...p.map(a=>a.x)),minZ:Math.min(...p.map(a=>a.z)),maxZ:Math.max(...p.map(a=>a.z))});
 const dist=(p,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);};
 const intersects=(a,b,c,d)=>{const x=cross(a,b,c),y=cross(a,b,d),u=cross(c,d,a),v=cross(c,d,b);return x*y<0&&u*v<0||Math.abs(x)<1e-7&&dist(c,a,b)<1e-7||Math.abs(y)<1e-7&&dist(d,a,b)<1e-7||Math.abs(u)<1e-7&&dist(a,c,d)<1e-7||Math.abs(v)<1e-7&&dist(b,c,d)<1e-7;};
 function inside(p,q){let yes=false;for(const [a,b] of edges(p)){if(dist(q,a,b)<1e-7)return true;if((a.z>q.z)!==(b.z>q.z)&&q.x<(b.x-a.x)*(q.z-a.z)/(b.z-a.z)+a.x)yes=!yes;}return yes;}
 const distance=(p,q)=>Math.min(...edges(p).map(([a,b])=>dist(q,a,b)));
 function near(p,q,r=0,b=box(p)){return q.x>=b.minX-r&&q.x<=b.maxX+r&&q.z>=b.minZ-r&&q.z<=b.maxZ+r&&(inside(p,q)||distance(p,q)<=r);}
 function touches(p,q,r=0){const a=box(p),b=box(q);if(a.maxX+r<b.minX||b.maxX+r<a.minX||a.maxZ+r<b.minZ||b.maxZ+r<a.minZ)return false;return p.some(v=>near(q,v,r,b))||q.some(v=>near(p,v,r,a))||edges(p).some(([a,b])=>edges(q).some(([c,d])=>intersects(a,b,c,d)));}
 const corners=b=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>({x:b.x+u*b.w*b.u[0]+v*b.d*b.v[0],z:b.z+u*b.w*b.u[1]+v*b.d*b.v[1]}));
 function valid(p){if(!Array.isArray(p)||p.length<3||p.length>10||!p.every(q=>q&&Number.isInteger(q.x)&&Number.isInteger(q.z)&&q.x>=1&&q.x<=159&&q.z>=1&&q.z<=159))return false;if(new Set(p.map(q=>q.x+','+q.z)).size!==p.length||Math.abs(area(p))<1)return false;const e=edges(p);if(p.some((b,i)=>{const a=p[(i+p.length-1)%p.length],c=p[(i+1)%p.length];return Math.abs(cross(a,b,c))<1e-7&&(a.x-b.x)*(c.x-b.x)+(a.z-b.z)*(c.z-b.z)>0;}))return false;return e.every(([a,b],i)=>Math.hypot(a.x-b.x,a.z-b.z)>=6&&!e.some(([c,d],j)=>j>i+1&&!(i===0&&j===e.length-1)&&intersects(a,b,c,d)));}
 function core(p){const b=box(p);let best={x:0,z:0,radius:0};const check=(x,z)=>{const q={x,z};if(!inside(p,q))return;const radius=distance(p,q);if(radius>best.radius)best={x,z,radius};};for(let z=b.minZ;z<=b.maxZ;z+=2)for(let x=b.minX;x<=b.maxX;x+=2)check(x,z);const {x,z}=best;for(let dz=-2;dz<=2;dz+=.25)for(let dx=-2;dx<=2;dx+=.25)check(x+dx,z+dz);best.radius=Math.floor(best.radius*100)/100;return best;}
 function gallery(p,i){const [a,b]=edges(p)[i]||[];if(!a)return null;const len=Math.hypot(b.x-a.x,b.z-a.z);if(len<14)return null;const u=[(b.x-a.x)/len,(b.z-a.z)/len],sign=Math.sign(area(p)),v=[u[1]*sign,-u[0]*sign];return {x:(a.x+b.x)/2+v[0]*5.5,z:(a.z+b.z)/2+v[1]*5.5,w:6,d:2,u,v};}
 return {edges,area,box,distance,inside,near,touches,corners,valid,core,gallery};
})();
// A derived, deterministic navigation lattice for each actual irregular fence.
// All movement is still checked exactly against the polygon and swept bodies;
// the lattice supplies waypoints only, never locations to teleport to.
const EnclosureNavigation=(()=>{
 const P=ReservePolygons,EPS=1e-7,STEP=3,margin=.4;
 const length=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const pointSegment=(p,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);};
 const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
 function segmentDistance(a,b,c,d){if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0;return Math.min(pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b));}
 function make(poly){
   const edges=P.edges(poly),box=P.box(poly),cache=new Map();
   const inside=p=>p.x>=box.minX&&p.x<=box.maxX&&p.z>=box.minZ&&p.z<=box.maxZ&&P.inside(poly,p);
   function valid(p,r,solids=[]){return inside(p)&&edges.every(([a,b])=>pointSegment(p,a,b)+EPS>=r+margin)&&solids.every(o=>length(p,o)+EPS>=r+o.radius);}
   function clear(a,b,r,solids=[]){return inside(a)&&inside(b)&&edges.every(([c,d])=>segmentDistance(a,b,c,d)+EPS>=r+margin)&&solids.every(o=>pointSegment(o,a,b)+EPS>=r+o.radius);}
   function graph(radius,solids){
     // Round the radius UP: a cached route is always conservative. Limit
     // cache size and use logical coordinates, independent of display zoom.
     const r=Math.ceil(radius*4)/4,key=r+'|'+solids.map(o=>[o.x,o.z,o.radius].join(',')).join(';');let g=cache.get(key);if(g){cache.delete(key);cache.set(key,g);return g;}
     const nodes=[],grid=new Map();
     for(let z=Math.ceil(box.minZ/STEP);z<=Math.floor(box.maxZ/STEP);z++)for(let x=Math.ceil(box.minX/STEP);x<=Math.floor(box.maxX/STEP);x++){const p={x:x*STEP,z:z*STEP,ix:x,iz:z,links:[]};if(valid(p,r,solids)){grid.set(x+','+z,nodes.length);nodes.push(p);}}
     for(const p of nodes)for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const n=grid.get((p.ix+dx)+','+(p.iz+dz));if(n!==undefined&&clear(p,nodes[n],r,solids))p.links.push(n);}
     // Only roam in the component reachable from the original safe core.
     // A tiny disconnected pocket or too-narrow passage is not a target.
     let root=-1,best=Infinity;nodes.forEach((p,i)=>{const d=Math.hypot(p.x,p.z);if(d<best){best=d;root=i;}});
     const reached=new Set(root<0?[]:[root]),queue=root<0?[]:[root];for(let i=0;i<queue.length;i++)for(const n of nodes[queue[i]].links)if(!reached.has(n)){reached.add(n);queue.push(n);}
     g={nodes,reachable:queue,root,routes:new Map(),r};cache.set(key,g);if(cache.size>24)cache.delete(cache.keys().next().value);return g;
   }
   function nearest(p,r,solids=[]){if(valid(p,r,solids))return {x:p.x,z:p.z};const g=graph(r,solids);let best=null,d=Infinity;for(const i of g.reachable){const v=g.nodes[i],q=length(p,v);if(q<d){d=q;best=v;}}return best?{x:best.x,z:best.z}:{x:0,z:0};}
   function goal(seed,r,solids=[]){const g=graph(r,solids);if(!g.reachable.length)return {x:0,z:0};const v=g.nodes[g.reachable[(seed>>>0)%g.reachable.length]];return {x:v.x,z:v.z};}
   function visibleNode(g,p,r,solids){let best=-1,d=Infinity;for(const i of g.reachable){const v=g.nodes[i],q=length(p,v);if(q<d&&clear(p,v,r,solids)){best=i;d=q;}}return best;}
   function waypoint(a,b,r,solids=[]){
     if(clear(a,b,r,solids))return b;
     const g=graph(r,solids),from=visibleNode(g,a,r,solids),to=visibleNode(g,b,r,solids);if(from<0||to<0)return a;
     let parent=g.routes.get(to);
     if(!parent){parent=new Int32Array(g.nodes.length).fill(-1);parent[to]=to;const q=[to];for(let i=0;i<q.length;i++)for(const n of g.nodes[q[i]].links)if(parent[n]<0){parent[n]=q[i];q.push(n);}g.routes.set(to,parent);if(g.routes.size>32)g.routes.delete(g.routes.keys().next().value);}
     if(parent[from]<0)return a;
     // Smooth by choosing the furthest visible point along the safe route.
     let i=from,best=g.nodes[from];while(i!==to){const n=parent[i];if(n<0||n===i||!clear(a,g.nodes[n],r,solids))break;i=n;best=g.nodes[i];}
     return {x:best.x,z:best.z};
   }
   return {inside,valid,clear,nearest,goal,waypoint,box};
 }
 return {make,segmentDistance};
})();
const CanopyReserves=(()=>{
 const sites=Object.freeze({east:{name:'East reserve',plots:[CanopyPlan.cell(158,38),CanopyPlan.cell(158,42)],x:CanopyPlan.SIZE-2,sign:1},west:{name:'West reserve',plots:[4,8],x:2,sign:-1},north:{name:'North aviary',plots:[CanopyPlan.cell(78,2),CanopyPlan.cell(82,2)],x:80,sign:-1},south:{name:'South wetland',plots:[CanopyPlan.cell(138,158),CanopyPlan.cell(142,158)],x:140,sign:1}});
 const sizes=[104,132,160],prices=[8800,13200,18500],zones=[0,1,2,4,5,6];
 const box=(site)=>CanopyWorks.square(sites[site].x,40,4); // expanded to 12m below
 const P=ReservePolygons,layouts=new WeakMap();
 function layout(r){let l=layouts.get(r);if(!l){l={core:P.core(r.points),box:P.box(r.points),gallery:P.gallery(r.points,r.edge)};layouts.set(r,l);}return l;}
 function navigation(r){if(!r?.points)return null;const l=layout(r);if(!l.navigation){const c=l.core,scale=(c.radius-4)/Ecology.radius(r.zone);l.navigation=EnclosureNavigation.make(r.points.map(p=>({x:(p.x-c.x)/scale,z:(p.z-c.z)/scale})));}return l.navigation;}
 function find(s,zone,pad){return s?.canopy?.reserves?.find(r=>r.zone===zone&&r.pad===pad)||null;}
 function gallery(site){if(typeof site==='object'){if(site.points)return layout(site).gallery;site=site.site;}return site==='north'?{...CanopyWorks.square(80,2,4),w:6}:site==='south'?{...CanopyWorks.square(140,158,4),w:6}:{...box(site),d:6};}
 function marine(r){return r&&!r.points&&r.zone===6?{half:r.size/2,depth:[24,32,40][sizes.indexOf(r.size)],sign:sites[r.site].sign}:null;}
 function aviary(r){return r&&!r.points&&r.site==='north'&&r.zone===5?{half:r.size/2,height:[30,40,50][sizes.indexOf(r.size)]}:null;}
 function shore(r){if(!r||r.zone!==4)return null;const b=bounds(r),scale=((b.coreRadius??b.half)-4)/Ecology.radius(4),depth=r.points?Math.max(6,Math.min(10,6+Math.floor((scale-1)*3)*2)):[6,8,10][sizes.indexOf(r.size)];return WetlandHabitat.shape(Ecology.radius(4),depth);}
 function shoreSpecies(s){return [15,17,34].includes(s?.hybrid?s.baseId:s?.id);}
 function flightSpecies(s){return ['pterosaur','small_flyer','insect_flyer'].includes(s?.type);}
 function realCamera(r){return !!(r?.points||marine(r)||aviary(r)||shore(r));}
 function label(r){return r.points?r.name:marine(r)?(r.site==='east'?'East':'West')+' marine lagoon':shore(r)&&r.site!=='south'?sites[r.site].name.replace('reserve','wetland'):sites[r.site].name;}
 function routeId(r){return r.site==='east'?-1:r.site==='west'?-2:r.site==='north'?-9:r.site==='south'?-10:-2-Number(r.site.split('-')[1]);}
 function outline(r){if(r.points)return r.points;const b=bounds(r);return P.corners(CanopyWorks.square(b.x,b.z,b.half*2));}
 function contains(r,x,z,margin=0){return P.inside(outline(r),{x,z})&&(!margin||P.distance(outline(r),{x,z})>=margin);}
 function customBlocks(s,b){return s.canopy.reserves.some(r=>r.points&&P.touches(r.points,P.corners(b),.5));}
 function blocksVisitorPoint(s,x,z,r=0){return s.canopy.reserves.some(a=>a.points&&P.near(a.points,{x,z},r+.6,layout(a).box));}
 function checkCustom(s,zone,points,edge=-1){
   const no=reason=>({ok:false,reason});
   if(zone===6)return no('Deep-water habitats require a coastal reserve site');
   if(zone===5)return no('Flight habitats require the north aviary site');
   if(!zones.includes(zone)||!P.valid(points))return no('Draw 3–10 distinct corners, with sides at least 6 m long; fences must not cross');
   if(s.canopy.reserves.filter(r=>r.points).length>=6)return no('Custom reserve limit reached');
   const owned=poly=>poly.every(p=>p.x>=0&&p.x<=160&&p.z>=0&&p.z<=160)&&!s.districts[0].some((k,i)=>{if(k!==null)return false;const c=CanopyPlan.center(i);return P.touches(poly,P.corners(CanopyWorks.square(c.x,c.z,20)),.15);});
   if(!owned(points))return no('Acquire every parcel touched by the fence');
   const conflict=poly=>s.canopy.reserves.some(r=>P.touches(poly,outline(r),1)||galleries(r).some(g=>P.touches(poly,P.corners(g),1)));
   if(conflict(points))return no('Fence overlaps an existing reserve or gallery');
   if(s.canopy.items.some(p=>P.touches(points,P.corners(CanopyPlan.shape(p.key,p.x,p.z,p.r)),1)))return no('Move improvements outside the wildlife perimeter');
   if(Object.entries(s.canopy.terrain).some(([i,k])=>['water','hill'].includes(k)&&P.touches(points,P.corners(CanopyWorks.square(CanopyWorks.center(+i).x,CanopyWorks.center(+i).z,4)),.5)))return no('Level terrain and remove public ponds before enclosing');
   if(s.canopy.paths.some(p=>CanopyWorks.points(p.points).some(q=>P.near(points,q,2.1))))return no('Fence would cut through a guest promenade');
   const core=P.core(points);if(core.radius<Ecology.radius(zone)+4)return no('Needs a wider uninterrupted habitat: at least '+Math.ceil(2*(Ecology.radius(zone)+4))+' m across');
   const choices=edge===-1?points.map((_,i)=>i):[edge];
   for(const i of choices){const g=P.gallery(points,i);if(!g)continue;const poly=P.corners(g);if(!owned(poly)||P.touches(points,poly,1)||conflict(poly)||!clearGallery(s,g))continue;
     const area=Math.abs(P.area(points)),perimeter=P.edges(points).reduce((n,[a,b])=>n+Math.hypot(a.x-b.x,a.z-b.z),0);return {ok:true,reason:'Ready to construct',cost:Math.ceil(area*.45+perimeter*16+1200)+(zone===1?2200:zone===4?5200:0),area,perimeter,core,gallery:g,edge:i};}
   return no('Choose a fence side with room for an owned, clear viewing gallery');
 }
 function addCustom(s,zone,points,edge,pad,name='',site=null){const v=checkCustom(s,zone,points,edge);if(!v.ok||!validPad(pad)||s.canopy.reserves.some(r=>r.zone===zone&&r.pad===pad))return false;
   site=site||Array.from({length:6},(_,i)=>'custom-'+(i+1)).find(id=>!s.canopy.reserves.some(r=>r.site===id));if(!site||!/^custom-[1-6]$/.test(site)||s.canopy.reserves.some(r=>r.site===site))return false;
   const r={site,zone,size:Math.round(Math.sqrt(v.area)),pad,points:points.map(p=>({x:p.x,z:p.z})),edge:v.edge,name:typeof name==='string'&&name.trim()?name.trim().slice(0,32):'Sanctuary '+site.slice(7)};s.canopy.reserves.push(r);return r;
 }
 const oldGallery=()=>({...CanopyWorks.square(78,40,4),d:6});
 function galleries(r){return r.legacyGallery?[gallery(r),oldGallery()]:[gallery(r)];}
 function bounds(r){if(r.points){const c=layout(r).core;return {x:c.x,z:c.z,half:Math.max(...r.points.map(p=>Math.max(Math.abs(p.x-c.x),Math.abs(p.z-c.z)))),coreRadius:c.radius};}if(r.site==='north')return {x:80,z:-2-r.size/2,half:r.size/2};if(r.site==='south')return {x:140,z:162+r.size/2,half:r.size/2};const site=sites[r.site],x=site.x+site.sign*(4+r.size/2);return {x,z:40,half:r.size/2};}
 const clearGallery=(s,g)=>!s.canopy.items.some(p=>CanopyPlan.axesOverlap(g,CanopyPlan.shape(p.key,p.x,p.z,p.r)))&&!Object.entries(s.canopy.terrain).some(([i,k])=>['water','hill'].includes(k)&&CanopyPlan.axesOverlap(g,CanopyWorks.square(CanopyWorks.center(+i).x,CanopyWorks.center(+i).z,4)));
 // An existing east deed moves to the new external boundary. Migrate its
 // already-paid access corridor and keep its old deck as connecting pavement.
 function connectEast(s){for(const z of [30,50])for(const x of [90,110,130,150]){const i=CanopyPlan.cell(x,z);if(s.districts[0][i]===null)s.districts[0][i]='';}
   for(const points of [[{x:78,z:40},{x:98,z:40},{x:118,z:40}],[{x:118,z:40},{x:138,z:40},{x:158,z:40}]])if(!CanopyWorks.addPath(s,points))throw Error('Invalid legacy reserve access corridor.');
 }
 const cost=(zone,size)=>prices[sizes.indexOf(size)]+(zone===1?2200:zone===6?9000+size*20:zone===5?11000+size*25:zone===4?5200+size*16:0);
 function check(s,site,zone,size){
   if(!Object.hasOwn(sites,site)||!zones.includes(zone)||!sizes.includes(size))return {ok:false,reason:'Select a valid reserve design'};
   if((zone===5)!==(site==='north'))return {ok:false,reason:'The north site is reserved for flight habitats; choose east or west for other habitats'};
   if(site==='south'&&zone!==4)return {ok:false,reason:'The south site is dedicated to amphibious wetlands'};
   if(s.canopy.reserves.some(r=>r.site===site))return {ok:false,reason:'Site already developed'};
   const d=sites[site],g=gallery(site);
   if(d.plots.some(i=>s.districts[0][i]===null))return {ok:false,reason:'Acquire parcels '+d.plots.map(CanopyPlan.label).join(' and ')+' first'};
   if(!clearGallery(s,g)||blocks(s,g))return {ok:false,reason:'Clear the viewing gallery footprint first'};
   return {ok:true,cost:cost(zone,size),reason:'Ready to construct'};
 }
 const validPad=p=>typeof p==='string'&&/^Paddock (?:[5-9]|1\d|2[0-4])$/.test(p);
 function add(s,site,zone,size,pad){if(!check(s,site,zone,size).ok||!validPad(pad)||s.canopy.reserves.some(r=>r.zone===zone&&r.pad===pad))return false;const r={site,zone,size,pad};s.canopy.reserves.push(r);return r;}
 function expand(s,site,size){const r=s.canopy.reserves.find(r=>r.site===site);if(!r||r.points||!sizes.includes(size)||size<=r.size)return false;r.size=size;return true;}
 function blocks(s,b){return customBlocks(s,b)||s.canopy.reserves.some(r=>galleries(r).some(g=>CanopyPlan.axesOverlap(g,b)));}
 function restore(s,raw,legacyLayout=false){
   if(raw==null)return;const fail=()=>{throw Error('Invalid wildlife reserve archive.');};
   if(!Array.isArray(raw)||raw.length>10)fail();
   for(const r of raw){
     if(r?.enrichment!==undefined&&(!Number.isInteger(r.enrichment)||r.enrichment<0||r.enrichment>2))fail();
     if(r&&/^custom-[1-6]$/.test(r.site)){if(!Array.isArray(r.points)||!Number.isInteger(r.edge)||r.edge<0||r.edge>=r.points.length||typeof r.name!=='string'||r.name.length>32||!addCustom(s,r.zone,r.points,r.edge,r.pad,r.name,r.site))fail();if(r.enrichment)s.canopy.reserves.at(-1).enrichment=r.enrichment;continue;}
     if(!r||!Object.hasOwn(sites,r.site)||!zones.includes(r.zone)||!sizes.includes(r.size)||!validPad(r.pad)||s.canopy.reserves.some(p=>p.site===r.site||p.zone===r.zone&&p.pad===r.pad)||('legacyGallery' in r&&typeof r.legacyGallery!=='boolean'))fail();
     const legacyEast=legacyLayout&&r.site==='east',oldDeck=legacyEast||r.legacyGallery===true;
     if(oldDeck&&(r.zone===6||r.site!=='east'||[7,11].some(i=>s.districts[0][i]===null)||!clearGallery(s,oldGallery())))fail();
     if(legacyEast)connectEast(s);
     const saved=add(s,r.site,r.zone,r.size,r.pad);if(!saved)fail();if(oldDeck)saved.legacyGallery=true;if(r.enrichment)saved.enrichment=r.enrichment;
   }
 }
 function residents(s,r){return typeof parkDevelopment!=='undefined'&&s===parkDevelopment?animals.filter(a=>a.zone===sectorList[r.zone]&&a.paddock===r.pad):[];}
 function occupied(s,r){if((r.points||shore(r))&&incident(r))return [];return residents(s,r).filter(a=>!isEscaped(a));}
 function incident(r){const a=typeof containmentState==='undefined'?null:containmentState?.incident;return a?.zone===r.zone&&[a.home,a.dest].includes(r.pad);}
 function worldPoint(r,p){const b=bounds(r),scale=marine(r)||aviary(r)?1:((b.coreRadius??b.half)-4)/Ecology.radius(r.zone);return {x:b.x+p.x*scale,z:b.z+p.z*scale,scale,...(marine(r)||aviary(r)?{y:p.y}: {})};}
 return {shore,shoreSpecies,aviary,flightSpecies,marine,realCamera,navigation,find,checkCustom,addCustom,label,routeId,outline,contains,customBlocks,blocksVisitorPoint,sites,sizes,zones,gallery,galleries,bounds,cost,check,add,expand,blocks,restore,connectEast,residents,occupied,incident,worldPoint};
})();
