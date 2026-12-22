// v9.5 — autonomous movement and selectively articulated specimens in PBR habitats.
const Habitat3D = (() => {
    const profiles = [
        {name:'Canopy / Jungle',sky:0x9abdb0,ground:0x526641,detail:0x9b8555,water:0x397a73,green:0x386444,trees:30,pool:[-12,-7,6,4]},
        {name:'Heavy Security Pen',sky:0xa6aeb3,ground:0x736e59,detail:0xa9a08a,water:0x527977,green:0x696b43,trees:4,pool:[-12,-7,4,3]},
        {name:'Plains / Savannah',sky:0xcad8d6,ground:0x9a884c,detail:0xd0b56b,water:0x537b72,green:0x657544,trees:9,pool:[-12,-7,6,4]},
        {name:'Volcanic Ridge',sky:0xb6a499,ground:0x4f4946,detail:0x8a7261,water:0x597a7c,green:0x777252,trees:3,pool:[-12,-7,4,3]},
        {name:'Wetland Delta',sky:0xa9c6b8,ground:0x576a4b,detail:0x7f9167,water:0x416f65,green:0x567745,trees:17,pool:[-13,-8,9,6]},
        {name:'Coastal Cliff Aviary',sky:0x9ec6d9,ground:0x847f65,detail:0xb6a58a,water:0x468998,green:0x5f8455,trees:12,pool:[-13,-7,6,4]},
        {name:'Deep Water Lagoon',sky:0x2a677a,ground:0x687f74,detail:0xa6b4a0,water:0x508ea4,green:0x477a64,trees:0},
        {name:'Glacial Tundra',sky:0xc6dce7,ground:0xb8cacc,detail:0xeaf1f1,water:0x76a9bf,green:0x426b62,trees:13,pool:[-12,-7,6,4]}
    ];
    const extent = 26;
    function seedOf(value) {
        let n=2166136261;
        for (const char of String(value)) n=Math.imul(n^char.charCodeAt(0),16777619);
        return n>>>0;
    }
    function random(seed) {
        return () => {seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    }
    function groundHeight(profile,x,z) {
        if(profile===6){
            const floor=-5+.32*Math.sin(x*.23)*Math.cos(z*.18);
            // Western bank: the existing central/eastern deep-water enclosure
            // remains intact. A broad curved ramp meets the surface and dry
            // shelf; every rig, mesh, sight ray and camera uses this heightfield.
            const coast=-x+.40*Math.sin(z*.17);
            const t=Math.max(0,Math.min(1,(coast-6.5)/12.0)),ramp=t*t*(3-2*t);
            const bank=8.48+.16*Math.sin(z*.31)+.12*Math.cos(x*.43+z*.18);
            return floor+(bank-floor)*ramp;
        }
        const p=profiles[profile].pool;
        let y=.28*Math.sin(x*.26)*Math.cos(z*.22)+.15*Math.sin(z*.6+x*.27);
        if(p){
            const d=Math.hypot((x-p[0])/p[2],(z-p[1])/p[3]);
            y-=.85*Math.max(0,1.28-d);
        }
        return y;
    }
    // The same visible play clock drives motion between visits; no save fields are needed.
    function specimenPose(animal, type, zone, seconds, diet) {
        if(animal.health!==undefined||(type==='spinosaurus'&&zone===6))return CreatureBehavior.pose(animal,type,zone,seconds,groundHeight,diet);
        const id=animal.id, phase=(seedOf(id)%360)*Math.PI/180;
        const airborne=['pterosaur','small_flyer','insect_flyer'].includes(type) && zone===5;
        const aquatic=['aquatic','sea_arthropod'].includes(type) && zone===6;
        const speed=.055+(seedOf(id+'speed')%30)/1000;
        const angle=phase+seconds*speed, radius=4+(seedOf(id+'r')%6);
        const x=Math.cos(angle)*radius+3, z=Math.sin(angle)*radius*.7+3;
        const y=airborne?7+Math.sin(angle*2)*1.5:aquatic?.3+Math.sin(angle)*1.6:groundHeight(zone,x,z)+.08;
        return {x,y,z,airborne,aquatic,heading:-Math.sin(angle),activity:airborne?'GLIDING':aquatic?'SWIMMING':'ROAMING'};
    }
    function createScene(T, index, paddock, qualityName='medium') {
        qualityName=EnvironmentPBR.validQuality(qualityName);
        const q=EnvironmentPBR.presets[qualityName];
        const p=profiles[index] || profiles[0], underwater=index===6;
        const rnd=random(seedOf(index+'|'+paddock));
        const terrainRnd=random(seedOf(index+'|'+paddock+'|terrain'));
        const scene=new T.Scene();
        scene.fog=new T.FogExp2(p.sky,underwater?.033:.015);
        const lights=EnvironmentPBR.lighting(T,scene,p,index,q);
        const plane=new T.PlaneGeometry(116,116,q.groundSegments,q.groundSegments);
        plane.rotateX(-Math.PI/2);
        const xyz=plane.attributes.position, colors=[];
        for(let i=0;i<xyz.count;i++){
            const x=xyz.getX(i),z=xyz.getZ(i);
            let height=groundHeight(index,x,z);
            if(!underwater && Math.max(Math.abs(x),Math.abs(z))>extent+2) height += Math.min(9,(Math.max(Math.abs(x),Math.abs(z))-extent-2)*.15)*(1.1+.65*Math.sin(x*.12+z*.15));
            xyz.setY(i,height);
            const shade=.82+.10*Math.sin(x*.53+z*.37)+terrainRnd()*.08;
            if(underwater&&height>5.9){
                const dry=Math.max(0,Math.min(1,(height-5.9)/2.2));
                colors.push(shade*(1+.17*dry),shade*(1+.09*dry),shade*(1-.22*dry));
            }else colors.push(shade,shade,shade);
        }
        plane.setAttribute('color',new T.Float32BufferAttribute(colors,3));plane.computeVertexNormals();
        // Preserve the original v9.1.1 seeded object placement across all presets.
        for(let i=0;i<65*65+128*128;i++)rnd();
        const terrain=new T.Mesh(plane,EnvironmentPBR.surfaceMaterial(T,index,q,26,{vertexColors:true}));
        terrain.name='PBR terrain';terrain.receiveShadow=Boolean(q.shadow);scene.add(terrain);

        // Batch repeated rocks, trees, grass and structural elements into a handful
        // of draw calls instead of creating a mesh per leaf or fence rail.
        const bank={
            rock:{geometry:new T.IcosahedronGeometry(1,1),items:[]},
            crown:{geometry:new T.IcosahedronGeometry(1,1),items:[]},
            post:{geometry:new T.CylinderGeometry(.76,1,1,12),items:[]},
            branch:{geometry:new T.CylinderGeometry(.35,1,1,8),items:[]},
            cone:{geometry:new T.ConeGeometry(1,1,8),items:[]},
            box:{geometry:new T.BoxGeometry(1,1,1),items:[]}
        };
        const plants=[];
        function shape(kind,x,y,z,sx,sy,sz,color,rx=0,ry=0,rz=0){
            bank[kind].items.push({x,y,z,sx,sy,sz,color,rx,ry,rz});
        }
        function rock(x,z,size,color=p.detail){
            const y=groundHeight(index,x,z);
            shape('rock',x,y+size*.38,z,size,size*(.5+rnd()*.7),size*(.7+rnd()*.6),color,rnd()*.6,rnd()*6,rnd()*.4);
        }
        function branch(x0,y0,z0,x1,y1,z1,thickness,color){
            const delta=new T.Vector3(x1-x0,y1-y0,z1-z0),length=delta.length();
            if(length<.001)return;
            const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));
            shape('branch',(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,thickness,length,thickness,color,rot.x,rot.y,rot.z);
        }
        function tree(x,z,size){
            const y=groundHeight(index,x,z), angle=rnd()*6.28;
            const h=size*(.9+rnd()*.35),wood=index===7?0x5e6463:0x705438;
            shape('post',x,y+h*.48,z,.15*size,h,.15*size,wood,0,angle,.06);
            if(index===7){
                for(let i=0;i<3;i++)shape('cone',x,y+h*(.62+i*.22),z,size*(.54-i*.12),h*.75,size*(.54-i*.12),p.green,0,angle+i);
                shape('cone',x,y+h*1.16,z,size*.25,h*.37,size*.25,0xc6d9da);
            }else{
                const clusters=index===0?7:5;
                for(let i=0;i<clusters;i++){
                    const a=i/clusters*Math.PI*2+angle,r=size*(.23+rnd()*.2);
                    const color=new T.Color(p.green).multiplyScalar(.75+rnd()*.6);
                    const cx=x+Math.cos(a)*r,cy=y+h*(.8+rnd()*.27),cz=z+Math.sin(a)*r;
                    shape('crown',cx,cy,cz,size*.48,size*(index===2?.20:.38),size*.45,color,rnd()*.35,a,0);
                    branch(x,y+h*.58,z,cx,cy,cz,size*.065,wood);
                    branch(cx,cy,cz,cx+Math.cos(a)*size*.20,cy+size*.13,cz+Math.sin(a)*size*.20,size*.029,wood);
                }
            }
        }
        function clump(x,z,scale,color){
            const y=groundHeight(index,x,z);
            const hash=seedOf(x+'|'+z+'|'+index);
            for(let j=0;j<4;j++)rnd(); // preserve seeded positions downstream
            if((hash%1000)/1000>=q.plantDensity)return;
            const kind=index===0&&hash%3===0?2:index===4&&hash%2===0||underwater&&y<7.5?4:3;
            const h=scale*(kind===2?1.18:1);
            plants.push({kind,x,y:y+h*.42,z,width:scale*(kind===2?1.55:.92),height:h,color,rotation:hash%628/100,cards:q.plantCards});
        }
        const pool=p.pool;
        const nearPool=(x,z,margin=1)=>pool&&Math.hypot((x-pool[0])/pool[2],(z-pool[1])/pool[3])<margin;
        const isPath=(x,z)=>Math.hypot(x-3,z-3)<11;
        for(let i=0;i<p.trees;i++){
            const a=(i/p.trees)*Math.PI*2+rnd()*.25, randomRadius=19+rnd()*6;
            const size=(index===0?5.5:index===7?3.8:3.4)+rnd()*3.2;
            // Reserve a genuinely open inner clearing, including the reach of
            // the canopy (not just the trunk). The outer forest is still visible.
            const r=Math.max(randomRadius,15.7+size*.98),x=3+Math.cos(a)*r,z=3+Math.sin(a)*r;
            if(nearPool(x,z,1.2))continue;
            tree(x,z,size);
        }
        for(let i=0;i<(underwater?95:80);i++){
            const x=(rnd()-.5)*48,z=(rnd()-.5)*48;
            const size=.35+rnd()*(index===3?3.2:1.55);
            if(!underwater&&(nearPool(x,z,1.15)||Math.hypot(x-3,z-3)<15.2+size*1.3))continue;
            if(underwater&&size>.65&&(Math.hypot(x-3,z-3)<14.8+size||(x<-5.5&&Math.abs(z-3)<9)))continue;
            rock(x,z,size,index===3?[0x474748,0x69605b,0x8f7767][i%3]:p.detail);
        }
        for(let i=0;i<(index===0?650:index===2?540:index===4?580:underwater?400:index===7?120:230);i++){
            const x=(rnd()-.5)*48,z=(rnd()-.5)*48;
            if(!underwater&&nearPool(x,z,.93))continue;
            if(isPath(x,z)&&rnd()<.78)continue;
            const color=new T.Color(p.green).lerp(new T.Color(p.detail),rnd()*.40);
            const scale=(underwater?1.15:.25)+rnd()*(underwater?2.6:index===4?1.1:.65);
            clump(x,z,underwater&&groundHeight(index,x,z)>6.0?scale*.24:scale,color);
        }
        if(index===3||index===5){
            for(let i=0;i<18;i++){
                const x=-24+i*2.8,z=-22+rnd()*2,h=(index===3?2:4)+rnd()*5;
                shape('rock',x,groundHeight(index,x,z)+h*.45,z,3,h,2.5,index===3?0x646060:0x9c957d,0,rnd()*2,0);
            }
        }
        if(index===1){
            // Reinforced concrete apron and shaded service shelter.
            shape('box',-17,.04,13,11,.35,9,0x8c9290);
            for(const x of [-21,-13])for(const z of [10,16])shape('box',x,2,z,.36,4,.36,0x57605c);
            shape('box',-17,4,13,10,.35,8,0x49565b);
        }
        if(index===5){
            for(const [x,z,h] of [[-16,9,6],[16,-9,7],[14,16,4]]) {
                shape('post',x,h*.5,z,.35,h,.35,0x7a7770);
                shape('box',x,h,z,5,.23,1.2,0x8c8067,0,.4);
            }
        }
        // Physical perimeter visible in every habitat, with taller heavy-security
        // posts and overflight containment in the aviary. Collision is not yet simulated.
        const fenceH=index===1?5:index===5?11:underwater?6:2.8;
        if(underwater){
            for(let i=0;i<=13;i++){
                const z=-extent+i*(extent*2/13),x=-extent,y=groundHeight(index,x,z);
                shape('box',x,y+1.7,z,.23,3.4,.23,0x527b84);
                if(i<13)for(const h of [.75,1.70,2.65])shape('box',x,y+h,z+2,.12,.12,4.15,0x71807a);
            }
        }
        const deckY=underwater?-5:0,steel=underwater?0x527b84:0x6c7772;
        const rail=underwater?0x38677a:0x71807a;
        for(let i=0;i<=13;i++){
            const u=-extent+i*(extent*2/13);
            for(const sign of [-1,1]){
                shape('box',u,deckY+fenceH/2,sign*extent,.23,fenceH,.23,steel);
                if(i>0&&i<13)shape('box',sign*extent,deckY+fenceH/2,u,.23,fenceH,.23,steel);
            }
        }
        for(let y=.45;y<=fenceH;y+=index===1?.62:index===5?1.15:.85){
            for(const sign of [-1,1]){
                shape('box',0,deckY+y,sign*extent,extent*2,.065,.064,rail);
                shape('box',sign*extent,deckY+y,0,.064,.065,extent*2,rail);
            }
        }
        if(index===5){
            for(let i=-24;i<=24;i+=4){
                shape('box',i,fenceH,0,.045,.045,extent*2,rail);
                shape('box',0,fenceH,i,extent*2,.045,.045,rail);
            }
        }
        // Cache conservative world-space bounds for camera line-of-sight tests.
        // Grass/reeds are intentionally omitted (too narrow to hide a specimen).
        const obstacles=[], foliageBanks=new Map(),windMaterials=[];
        function addCards(item){
            if(!foliageBanks.has(item.kind))foliageBanks.set(item.kind,[]);
            const items=foliageBanks.get(item.kind);
            for(let i=0;i<item.cards;i++)items.push({...item,rotation:item.rotation+i*Math.PI/item.cards});
        }
        for(const plant of plants)addCards(plant);
        const dummy=new T.Object3D(),white=new T.Color(0xffffff);
        for(const [kind,b] of Object.entries(bank)){
            if(!b.items.length){b.geometry.dispose();continue;}
            const leafy=kind==='crown'||kind==='cone';
            const material=leafy?null:kind==='rock'?EnvironmentPBR.surfaceMaterial(T,3,q,1):
                kind==='post'||kind==='branch'?EnvironmentPBR.surfaceMaterial(T,8,q,2):
                new T.MeshStandardMaterial({roughness:.78,metalness:.15});
            const batch=leafy?null:new T.InstancedMesh(b.geometry,material,b.items.length);
            b.geometry.computeBoundingBox();
            b.items.forEach((item,i)=>{
                dummy.position.set(item.x,item.y,item.z);dummy.scale.set(item.sx,item.sy,item.sz);
                dummy.rotation.set(item.rx,item.ry,item.rz);dummy.updateMatrix();
                if(batch){
                    const tint=new T.Color(item.color);
                    batch.setMatrixAt(i,dummy.matrix);batch.setColorAt(i,kind==='box'?tint:white.clone().lerp(tint,.25));
                }
                if(kind!=='cone'||Math.max(item.sx,item.sz)>=.3){
                    if(kind!=='rock'||Math.max(item.sx,item.sy,item.sz)>=.55){
                        const bounds=b.geometry.boundingBox.clone().applyMatrix4(dummy.matrix).expandByScalar(.12);
                        obstacles.push(bounds);
                    }
                }
                if(leafy){
                    const card={kind:kind==='cone'?5:index===5?1:0,x:item.x,y:item.y,z:item.z,
                        width:Math.min(item.sx,item.sz)*1.55,height:item.sy*(kind==='cone'?.88:1.65),
                        color:item.color,rotation:item.ry,cards:q.leafCards};
                    addCards(card);
                    // Actual alpha cards sway, so include their full conservative
                    // volume in addition to the original collision proxy.
                    const half=card.width*.53,hh=card.height*.53;
                    obstacles.push(new T.Box3(new T.Vector3(card.x-half,card.y-hh,card.z-half),new T.Vector3(card.x+half,card.y+hh,card.z+half)));
                }
            });
            if(batch){
                batch.name='PBR '+kind;batch.instanceMatrix.needsUpdate=true;
                batch.instanceColor.needsUpdate=true;batch.castShadow=Boolean(q.shadow);batch.receiveShadow=Boolean(q.shadow);scene.add(batch);
            }else b.geometry.dispose();
        }
        for(const [kind,items] of foliageBanks){
            const mat=EnvironmentPBR.foliageMaterial(T,kind,q),batch=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,items.length);
            batch.name='PBR foliage:'+kind;
            items.forEach((item,i)=>{
                dummy.position.set(item.x,item.y,item.z);dummy.rotation.set(0,item.rotation,0);
                dummy.scale.set(item.width,item.height,item.width);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);
                batch.setColorAt(i,white.clone().lerp(new T.Color(item.color),.18));
            });
            batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true;
            batch.castShadow=Boolean(q.shadow)&&[0,1,5].includes(kind);batch.receiveShadow=Boolean(q.shadow);
            scene.add(batch);windMaterials.push(mat);
        }
        const ripples=[];let waterMap=null;
        if(pool||underwater){
            const water=new T.Mesh(underwater?new T.PlaneGeometry(58,58):new T.CircleGeometry(1,64),
                EnvironmentPBR.waterMaterial(T,p,underwater,q));
            water.name='PBR water';waterMap=water.material.normalMap;
            water.rotation.x=-Math.PI/2;
            if(underwater)water.position.y=7.5;
            else {
                water.position.set(pool[0],-.26,pool[1]);water.scale.set(pool[2],pool[3],1);
            }
            scene.add(water);
            for(let i=0;i<12;i++){
                const ripple=new T.Mesh(new T.RingGeometry(.9,1,44),new T.MeshBasicMaterial({color:underwater?0x8fc8d6:0xa5c0b2,transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide}));
                ripple.rotation.x=-Math.PI/2;
                const angle=rnd()*6.28,r=rnd()*.64,size=.3+rnd()*1.1;
                ripple.position.set(underwater?(rnd()-.5)*40:pool[0]+Math.cos(angle)*r*pool[2],underwater?7.46:-.24,underwater?(rnd()-.5)*40:pool[1]+Math.sin(angle)*r*pool[3]);
                ripple.scale.setScalar(size);scene.add(ripple);ripples.push({mesh:ripple,size,phase:rnd()*6.28});
            }
        }
        return {scene,...lights,ripples,obstacles,windMaterials,waterMap,profile:index,quality:qualityName,
            ...(underwater?{underwaterBackground:scene.background,surfaceBackground:new T.Color(0xa8c6d3),waterSurface:scene.getObjectByName('PBR water'),coastLighting:null}: {})};
    }
    function disposeScene(scene) {
        const geometries=new Set(),materials=new Set(),textures=new Set();
        if(scene.background?.isTexture)textures.add(scene.background);
        if(scene.environment?.isTexture)textures.add(scene.environment);
        scene.traverse(obj=>{
            if(obj.isLight&&obj.shadow?.map)obj.shadow.map.dispose();
            if(obj.geometry&&!obj.isSprite)geometries.add(obj.geometry);
            if(obj.material)for(const mat of Array.isArray(obj.material)?obj.material:[obj.material]){
                materials.add(mat);
                for(const value of Object.values(mat))if(value?.isTexture)textures.add(value);
            }
            if(obj.isInstancedMesh)obj.dispose();
        });
        for(const texture of textures)texture.dispose();
        for(const material of materials)material.dispose();
        for(const geo of geometries)geo.dispose();
    }
    const bodySizes={longneck:9,trex:6.8,ceratopsian:5.6,stegosaur:5.5,ankylosaur:4.6,hadrosaur:5.2,spinosaurus:7,baryonyx:5.7,pterosaur:5.3,aquatic:8,raptor:3.5,frilled_raptor:3.6,flocky:3.4,tundra:5.6,small_flyer:2.8,tiny_ceratopsian:2.8,swarm:2.4,mammoth:7,ice_mammal:5.4,ice_predator:3.7,insect_flyer:1.8,arthropod:2.4,sea_arthropod:2.1};
    // Use measured alpha bounds so each species fills the camera without
    // stretching, clipping anatomy, or leaving large transparent margins.
    function frameForArt(type,art,lifeStage,pose) {
        const c=SpecimenArt.crop(art),size=(bodySizes[type]||4)*(lifeStage==='Adult'?1:lifeStage==='Adolescent'?.73:.47);
        return {...c,width:size*c.aspect/Math.max(1,c.aspect),height:size/Math.max(1,c.aspect),anchor:pose.amphibious?.015+.485*(pose.swimBlend??0):(pose.airborne||pose.aquatic)?.5:.015};
    }
    function specimenFrame(type,cell,lifeStage,pose) {
        return frameForArt(type,SpecimenArt.legacy(cell),lifeStage,pose);
    }
    const radians=Math.PI/180, trackingFov=48, axes=['x','y','z'];
    // Conservative segment vs. AABB slab test. Includes the starting camera point
    // so the camera cannot sit inside a trunk, rock, canopy, or structure.
    function intersectsSegment(box,a,b) {
        let low=0,high=1;
        for(const key of axes){
            const delta=b[key]-a[key],min=box.min[key],max=box.max[key];
            if(Math.abs(delta)<1e-9){if(a[key]<min||a[key]>max)return false;continue;}
            let t0=(min-a[key])/delta,t1=(max-a[key])/delta;
            if(t0>t1)[t0,t1]=[t1,t0];
            low=Math.max(low,t0);high=Math.min(high,t1);
            if(low>high)return false;
        }
        return high>=0&&low<=1;
    }
    function rayClear(world,from,to){
        for(const box of world.obstacles)if(intersectsSegment(box,from,to))return false;
        // Account for terrain between the two points (not the transparent water surface).
        const steps=Math.max(2,Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/2));
        for(let i=0;i<=steps;i++){
            const t=i/steps,x=from.x+(to.x-from.x)*t,z=from.z+(to.z-from.z)*t,y=from.y+(to.y-from.y)*t;
            if(y<groundHeight(world.profile,x,z)+.05)return false;
        }
        return true;
    }
    function cameraAim(T,focus){
        return new T.Vector3(focus.pose.x,focus.pose.y+focus.height*(.5-focus.anchor),focus.pose.z);
    }
    // Approximate the visible billboard footprint using the actual viewing basis.
    // Test center and four inset corners, not just a single ray to the animal.
    function billboardBasis(T,focus,position,aim){
        const right=new T.Vector3(position.z-aim.z,0,aim.x-position.x);
        if(right.lengthSq()<1e-8)right.set(1,0,0);else right.normalize();
        const forward=aim.clone().sub(position).normalize(),up=right.clone().cross(forward).normalize();
        const center=new T.Vector3(focus.pose.x,focus.pose.y,focus.pose.z).addScaledVector(up,focus.height*(.5-focus.anchor));
        return {right,forward,up,center};
    }
    function footprint(T,focus,position,aim){
        const {right,up,center}=billboardBasis(T,focus,position,aim),points=[center];
        let span=focus.width;
        if(focus.rigged){const angle=focus.pose.yaw||0,along=new T.Vector3(Math.cos(angle),0,-Math.sin(angle)),side=new T.Vector3(Math.sin(angle),0,Math.cos(angle));span=Math.abs(right.dot(along))*focus.width+Math.abs(right.dot(side))*(focus.depth??focus.width*.44);}
        for(const x of [-.36,.36])for(const y of [-.32,.32])points.push(center.clone().addScaledVector(right,span*x).addScaledVector(up,focus.height*y));
        return points;
    }
    function screenFrame(T,focus,position,aim,aspect,fov=trackingFov){
        const {right,forward,up,center}=billboardBasis(T,focus,position,aim);
        const tan=Math.tan(fov*radians/2);
        let left=Infinity,rightEdge=-Infinity,bottom=Infinity,top=-Infinity;
        const corners=[];
        if(focus.rigged){
            const base=new T.Vector3(focus.pose.x,focus.pose.y,focus.pose.z),angle=focus.pose.yaw||0,
                along=new T.Vector3(Math.cos(angle),0,-Math.sin(angle)),side=new T.Vector3(Math.sin(angle),0,Math.cos(angle));
            for(const x of [-.5,.5])for(const y of [0,1])for(const z of [-.5,.5])corners.push(base.clone().addScaledVector(along,focus.width*x).addScaledVector(side,(focus.depth??focus.width*.44)*z).add(new T.Vector3(0,focus.height*(y-focus.anchor),0)));
        }else for(const x of [-.5,.5])for(const y of [-.5,.5])corners.push(center.clone().addScaledVector(right,focus.width*x).addScaledVector(up,focus.height*y));
        for(const corner of corners){
            const v=corner.sub(position);
            const depth=v.dot(forward);
            if(depth<=.1)return {left:-Infinity,right:Infinity,bottom:-Infinity,top:Infinity};
            const u=v.dot(right)/(depth*tan*aspect),w=v.dot(up)/(depth*tan);
            left=Math.min(left,u);rightEdge=Math.max(rightEdge,u);bottom=Math.min(bottom,w);top=Math.max(top,w);
        }
        return {left,right:rightEdge,bottom,top};
    }
    function visibility(T,world,focus,position,aim){
        if(world.obstacles.some(box=>box.containsPoint(position)))return 0;
        return footprint(T,focus,position,aim).reduce((sum,point)=>{
            // The pitched, padded bound on an amphibious animal contains
            // empty corners below the bank. Test the exposed silhouette,
            // not imaginary vertices buried in the terrain.
            if(focus.pose.amphibious&&!focus.closeup)point.y=Math.max(point.y,groundHeight(world.profile,point.x,point.z)+.13);
            return sum+(rayClear(world,position,point)?1:0);
        },0);
    }
    function resolveSpecimenCamera(T,world,focus,preferred,zoom,mode,aspect=16/9,lastAngle=null){
        const aim=cameraAim(T,focus),water=world.profile===6&&!focus.pose.amphibious;
        const tan=Math.tan(trackingFov*radians/2);
        const wide=mode==='orbit'?1.14:1;
        const span=focus.rigged?Math.max(focus.width,focus.depth??0):focus.width;
        const fit=Math.max(focus.closeup?.5:2.2,focus.height/(2*tan*.82),span/(2*tan*aspect*.88));
        const desired=Math.max(fit,wide*Math.max(focus.closeup?.72:3.2,focus.height/(2*tan*(focus.rigged?.74:.61)),span/(2*tan*aspect*(focus.rigged?.80:.68)))/zoom);
        const distances=[...new Set(focus.rigged?[desired+span*.09,desired+span*.20,desired+span*.34,desired+span*.5,desired+span*.68,desired,fit+span*.45,fit+span*.67]:[desired,Math.max(fit,desired*.82),fit])];
        const angles=[];
        if(Number.isFinite(lastAngle))angles.push(lastAngle);
        for(const offset of [0,.35,-.35,.70,-.70,1.05,-1.05,1.57,-1.57,2.09,-2.09,2.62,-2.62,Math.PI]){
            angles.push(preferred+offset);
        }
        const uniqueAngles=[...new Set(angles)];
        const preferredPitch=mode==='orbit'?.27:focus.flyer?.34:focus.pose.amphibious?.24:.16;
        let best=null;
        function candidate(angle,distance,pitch){
            const h=distance*Math.cos(pitch),x=aim.x+Math.sin(angle)*h,z=aim.z+Math.cos(angle)*h;
            let y=Math.max(aim.y+distance*Math.sin(pitch),groundHeight(world.profile,x,z)+(focus.closeup?.20:.9));
            if(water)y=Math.min(6.5,y);
            else if(world.profile===5)y=Math.min(10.25,y);
            const position=new T.Vector3(x,y,z);
            if(Math.max(Math.abs(x),Math.abs(z))>extent-.55||world.obstacles.some(box=>box.containsPoint(position)))return null;
            const bounds=screenFrame(T,focus,position,aim,aspect);
            if(bounds.left<-.95||bounds.right>.95||bounds.bottom<-.90||bounds.top>.90)return null;
            const score=visibility(T,world,focus,position,aim);
            const result={position,aim,angle,score,adjusted:Math.abs(angle-preferred)>.01||distance<desired-.01||pitch!==preferredPitch};
            if(!best||score>best.score)best=result;
            return result;
        }
        // First choose a camera within the normal eye-level/pitch range; then
        // try an elevated angle. The closest clear candidate preserves control.
        for(const pitch of [preferredPitch,.42,.64]){
            for(const angle of uniqueAngles)for(const d of distances){
                const result=candidate(angle,d,pitch);
                if(result?.score===5)return result;
            }
        }
        // Last resort: preserve the best partial view rather than forcing the
        // creature to render through walls. Report limited visibility explicitly.
        if(best)return best;
        const position=new T.Vector3(aim.x,water?6.5:Math.max(14,aim.y+7),aim.z+.01);
        return {position,aim,angle:preferred,score:0,adjusted:true};
    }
    function wideCamera(T,world,mode,zoom,focus=null){
        if(focus?.pose.amphibious){
            return {position:new T.Vector3(4,mode==='overview'?31:18,mode==='overview'?15:24),
                aim:new T.Vector3(-12,7,3),fov:Math.max(38,Math.min(68,trackingFov/zoom))};
        }
        const water=world.profile===6;
        const position=mode==='overview'?
            new T.Vector3(12,water?17:41,17):
            new T.Vector3(water?3:15,water?5.7:23,water?20:23);
        return {position,aim:new T.Vector3(3,water?-.4:1.2,3),fov:Math.max(29,Math.min(68,trackingFov/zoom))};
    }
    let view=null,unavailable=false, cameraMode='tracking',yaw=.72,zoom=1,night=false,qualityName=EnvironmentPBR.loadQuality();
    function showFallback(message){
        unavailable=true;
        const canvas=document.getElementById('habitatCanvas'),old=document.getElementById('uniqueOpticCanvas');
        if(canvas)canvas.hidden=true;if(old)old.hidden=false;
        text('habitatRendererStatus',message);
        const select=document.getElementById('opticRenderMode');
        if(select){select.value='artwork';for(const option of Array.from(select.options||[]))if(option.value==='3d')option.disabled=true;}
        const controls=document.getElementById('habitatCameraControls');if(controls)controls.disabled=true;
        const hud=document.getElementById('habitatHUD');if(hud)hud.hidden=true;
        const marker=document.getElementById('habitatTargetMarker');if(marker)marker.hidden=true;
    }
    function initialize(){
        const T=window.THREE,canvas=document.getElementById('habitatCanvas');
        if(!T||!canvas)throw new Error('3D engine unavailable');
        const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,EnvironmentPBR.presets[qualityName].dpr));
        const select=document.getElementById('habitatGraphicsQuality');if(select)select.value=qualityName;
        renderer.outputColorSpace=T.SRGBColorSpace;
        renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
        view={T,renderer,canvas,camera:new T.PerspectiveCamera(48,1,.1,150),world:null,key:null,creatures:new Map(),artSources:new WeakMap(),width:0,height:0};
        canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unloadHabitat();showFallback('3D context lost · artwork feed active. Reload to retry.');});
        canvas.addEventListener('pointerdown',e=>{
            if(cameraMode!=='orbit')return;
            canvas.setPointerCapture(e.pointerId);view.dragX=e.clientX;
        });
        canvas.addEventListener('pointermove',e=>{
            if(cameraMode==='orbit'&&view.dragX!==undefined){yaw+=(view.dragX-e.clientX)*.008;view.dragX=e.clientX;view.lastAngle=null;}
        });
        for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{view.dragX=undefined;});
    }
    function unloadHabitat(){
        if(!view?.world)return;
        for(const entity of view.creatures.values())if(entity.rig){view.world.scene.remove(entity.rig.group);entity.rig.dispose();}
        disposeScene(view.world.scene);view.world=null;view.key=null;view.creatures.clear();view.lastAngle=null;view.cameraKey=null;
        view.renderer.renderLists.dispose();
    }
    function updateCoastalLighting(T,world,cameraY){
        if(world.profile!==6)return;
        const t=Math.max(0,Math.min(1,(cameraY-7.0)/1.4));
        if(Math.abs((world.coastLighting??-1)-t)<.006)return;
        world.coastLighting=t;
        world.scene.fog.color.set(0x2a677a).lerp(new T.Color(0xa8c6d3),t);
        world.scene.fog.density=.033-.017*t;
        world.hemi.color.set(0x94ccd8).lerp(new T.Color(0xe1edff),t);
        world.sun.color.set(0xb4f4ff).lerp(new T.Color(0xffe2b9),t);
        world.scene.background=t>.48?world.surfaceBackground:world.underwaterBackground;
        if(world.waterSurface)world.waterSurface.material.opacity=.30+.24*t;
    }
    function createCoastalWake(T,scene){
        const group=new T.Group();group.name='Specimen surface wake';
        for(let i=0;i<3;i++){
            const ring=new T.Mesh(new T.RingGeometry(.88,1,48),new T.MeshBasicMaterial({color:0xc1ede6,transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide}));
            ring.rotation.x=-Math.PI/2;group.add(ring);
        }
        group.visible=false;scene.add(group);return group;
    }
    function updateCoastalWake(group,pose,seconds,size=1){
        if(!group)return;
        group.visible=Boolean(pose.amphibious&&pose.swimBlend>.40);
        if(!group.visible)return;
        for(const [i,m] of group.children.entries()){
            const f=((seconds*.52+i/3)%1+1)%1,d=(1+f*2.7)*size;
            m.position.set(pose.x-Math.cos(pose.yaw)*d,pose.waterline+.018+i*.004,pose.z+Math.sin(pose.yaw)*d);
            m.scale.setScalar((.65+.85*f)*size);
            m.material.opacity=.19*(1-f)*pose.swimBlend;
            m.visible=groundHeight(6,m.position.x,m.position.z)<pose.waterline-.15;
        }
    }
    function disposeCoastalWake(scene,group){
        if(!group)return;scene.remove(group);
        for(const m of group.children){m.geometry.dispose();m.material.dispose();}
    }
    function addCreature(a,s){
        const {T,world}=view;
        const shadow=new T.Mesh(new T.CircleGeometry(1,30),new T.MeshBasicMaterial({color:0x0b1817,transparent:true,opacity:.22,depthWrite:false}));
        shadow.rotation.x=-Math.PI/2;world.scene.add(shadow);
        const mat=new T.SpriteMaterial({transparent:true,alphaTest:.1,depthWrite:false,color:0xffffff});
        const sprite=new T.Sprite(mat);sprite.center.set(.5,.015);sprite.visible=false;world.scene.add(sprite);
        const entity={sprite,shadow,artKey:null,rig:null,rigFailed:false,helper:null,wake:s.type==='spinosaurus'&&world.profile===6?createCoastalWake(T,world.scene):null};
        view.creatures.set(a.id,entity);return entity;
    }
    function removeCreature(entity){
        const scene=view.world.scene;disposeCoastalWake(scene,entity.wake);
        if(entity.helper){scene.remove(entity.helper);entity.helper.geometry.dispose();entity.helper.material.dispose();}
        if(entity.rig){scene.remove(entity.rig.group);entity.rig.dispose();}
        scene.remove(entity.sprite,entity.shadow);entity.sprite.material.map?.dispose();entity.sprite.material.dispose();
        // Sprite geometry is shared internally by Three; only dispose unique circle.
        entity.shadow.geometry.dispose();entity.shadow.material.dispose();
    }
    function setStatus(id,value){const node=document.getElementById(id);if(node&&node.textContent!==value)node.textContent=value;}
    function draw(target,seconds){
        if(unavailable||document.getElementById('opticRenderMode')?.value==='artwork')return false;
        try{
            if(!view)initialize();
            const {T,canvas,renderer,camera}=view,index=sectorList.indexOf(target.zone);
            if(index<0)return false;
            const q=EnvironmentPBR.presets[qualityName],textures=EnvironmentPBR.state();
            const key=index+'|'+target.paddock+'|'+qualityName+'|'+textures.key;
            if(view.key!==key){
                unloadHabitat();
                renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,q.dpr));
                if(renderer.shadowMap){renderer.shadowMap.enabled=Boolean(q.shadow);renderer.shadowMap.type=T.PCFSoftShadowMap;}
                view.world=createScene(T,index,target.paddock,qualityName);view.key=key;view.width=0;
            }
            const old=document.getElementById('uniqueOpticCanvas');canvas.hidden=false;old.hidden=true;
            const width=Math.max(1,Math.min(q.width,Math.round(canvas.clientWidth||600))),height=Math.max(1,Math.round(width*9/16));
            if(width!==view.width||height!==view.height){renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();view.width=width;view.height=height;}
            const residents=animals.filter(a=>a.zone===target.zone&&a.paddock===target.paddock);
            const current=new Set(residents.map(a=>a.id));
            for(const [id,entity] of view.creatures)if(!current.has(id)){removeCreature(entity);view.creatures.delete(id);}
            let focus=null;
            for(const a of residents){
                const s=speciesFor(a.speciesId);if(!s)continue;
                const e=view.creatures.get(a.id)||addCreature(a,s),pose=specimenPose(a,s.type,index,seconds,s.diet);
                const art=SpecimenArt.resolve(s),lifeStage=stage(a);
                let frame=frameForArt(s.type,art,lifeStage,pose),artLabel=SpecimenArt.label(s,art);
                const wanted=document.getElementById("habitatCreatureMode")?.value!=="artwork"&&CreatureRigs.supports(s);
                if(wanted&&!e.rig&&!e.rigFailed){
                    try{e.rig=CreatureRigs.create(T,s);view.world.scene.add(e.rig.group);}
                    catch(error){e.rigFailed=true;console.warn("Specimen rig unavailable; using species artwork:",error);}
                }
                if(e.artKey!==art.key&&SpecimenArt.ready(art.image)){
                    const map=new T.Texture(art.image);map.colorSpace=T.SRGBColorSpace;
                    // Keep individual UV transforms while allowing Three to share
                    // the underlying source across residents from the same sheet.
                    if(view.artSources.has(art.image))map.source=view.artSources.get(art.image);
                    else view.artSources.set(art.image,map.source);
                    const c=SpecimenArt.coordinates(art);
                    map.repeat.set(c.width,c.height);
                    map.offset.set(c.left,1-c.top-c.height);
                    map.generateMipmaps=false;map.minFilter=T.LinearFilter;
                    map.needsUpdate=true;
                    e.sprite.material.map?.dispose();e.sprite.material.map=map;e.sprite.material.needsUpdate=true;
                    e.artKey=art.key;e.sprite.visible=true;
                }
                e.sprite.center.set(.5,frame.anchor);
                e.sprite.scale.set(frame.width,frame.height,1);e.sprite.position.set(pose.x,pose.y,pose.z);
                e.sprite.material.color.set(a.trait==='Bioluminescent Chromatophores'?0xb3ffe4:0xffffff);
                const rigged=Boolean(wanted&&e.rig);
                if(e.rig)e.rig.group.visible=rigged;
                e.sprite.visible=!rigged&&Boolean(e.sprite.material.map);
                if(rigged){
                    e.rig.animate(pose,lifeStage,seconds);
                    e.rig.setTrait(a.trait);
                    frame=e.rig.frame(lifeStage,pose);artLabel=s.hybrid?'HYBRID BASE RIG':'SKELETAL 3D';
                    if(a.id===target.id&&document.getElementById('habitatShowSkeleton')?.checked&&!e.helper){e.helper=new T.SkeletonHelper(e.rig.mesh);e.helper.material.depthTest=false;e.helper.material.transparent=true;e.helper.material.opacity=.9;e.helper.renderOrder=999;view.world.scene.add(e.helper);}
                }
                if(e.helper)e.helper.visible=rigged&&a.id===target.id&&Boolean(document.getElementById('habitatShowSkeleton')?.checked);
                e.shadow.visible=!pose.aquatic&&!pose.airborne&&(!pose.amphibious||pose.swimBlend<.12);
                e.shadow.position.set(pose.x,groundHeight(index,pose.x,pose.z)+.045,pose.z);
                e.shadow.scale.set(frame.width*.33,frame.width*.14,1);
                updateCoastalWake(e.wake,pose,seconds,frame.width/11);
                if(a.id===target.id)focus={pose,width:frame.width,height:frame.height,depth:frame.depth,anchor:frame.anchor,flyer:frame.flyer,artLabel,rigged};
            }
            focus=focus||{pose:{x:3,y:0,z:3},width:4,height:4,anchor:.015};
            const {pose}=focus,keyForCamera=key+'|'+target.id+'|'+cameraMode;
            const sameCamera=view.cameraKey===keyForCamera;
            if(!sameCamera){view.lastAngle=null;view.cameraKey=keyForCamera;}
            let cameraResult, cameraInfo='';
            if(cameraMode==='tracking'||cameraMode==='orbit'){
                const preferred=focus.rigged&&cameraMode==='tracking'?(focus.flyer?.91:.57)+pose.yaw:yaw;
                cameraResult=resolveSpecimenCamera(T,view.world,focus,preferred,zoom,cameraMode,camera.aspect,view.lastAngle);
                view.lastAngle=cameraResult.angle;
                // Smooth camera motion only if the intermediate pose is also
                // safe and fully framed. Never interpolate blindly through foliage.
                if(sameCamera&&cameraResult.score===5){
                    const eased=camera.position.clone().lerp(cameraResult.position,.32);
                    const bounds=screenFrame(T,focus,eased,cameraResult.aim,camera.aspect);
                    if(bounds.left>=-.95&&bounds.right<=.95&&bounds.bottom>=-.90&&bounds.top<=.90&&
                        Math.max(Math.abs(eased.x),Math.abs(eased.z))<extent-.55&&
                        (index!==6||pose.amphibious||eased.y<=6.5)&&(index!==5||eased.y<=10.25)&&
                        visibility(T,view.world,focus,eased,cameraResult.aim)===5)cameraResult.position=eased;
                }
                cameraInfo=cameraResult.score<5?' · LIMITED VIEW':cameraResult.adjusted?' · ADJUSTED ANGLE':' · AUTO-FRAMED';
            }else {
                cameraResult=wideCamera(T,view.world,cameraMode,zoom,focus);
                view.lastAngle=null;
            }
            camera.position.copy(cameraResult.position);
            updateCoastalLighting(T,view.world,camera.position.y);
            camera.lookAt(cameraResult.aim);
            const fov=cameraResult.fov??trackingFov;
            if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
            camera.updateMatrixWorld();
            const marker=document.getElementById('habitatTargetMarker');
            if(marker){
                if(cameraMode==='fixed'||cameraMode==='overview'){
                    const bounds=screenFrame(T,focus,camera.position,cameraResult.aim,camera.aspect,camera.fov);
                    marker.hidden=bounds.left<-.98||bounds.right>.98||bounds.bottom<-.98||bounds.top>.98;
                    if(!marker.hidden){
                        marker.style.left=(50+25*(bounds.left+bounds.right))+'%';
                        marker.style.top=(50-25*(bounds.bottom+bounds.top))+'%';
                        marker.style.width=(1.5+50*(bounds.right-bounds.left))+'%';
                        marker.style.height=(1.5+50*(bounds.top-bounds.bottom))+'%';
                    }
                }else marker.hidden=true;
            }
            for(const ripple of view.world.ripples){
                ripple.mesh.scale.setScalar(ripple.size*(.9+.14*Math.sin(seconds*1.3+ripple.phase)));
                ripple.mesh.material.opacity=.1+.06*Math.sin(seconds*1.3+ripple.phase);
            }
            EnvironmentPBR.animate(view.world,seconds,night);
            canvas.classList.toggle('night-optics',night);
            renderer.render(view.world.scene,camera);
            setStatus('habitatRendererStatus',profiles[index].name+' · '+residents.length+' resident'+(residents.length===1?'':'s')+' · '+(night?'LOW-LIGHT SIM':'3D CAMERA')+' · '+textures.label+' / '+q.label.toUpperCase()+cameraInfo+' · '+(focus.artLabel||'FAMILY ART'));
            setStatus('habitatActivity',pose.activity||'OBSERVING');
            return true;
        }catch(error){
            console.warn('Habitat 3D unavailable:',error);
            unloadHabitat();showFallback('3D unavailable · switched to original artwork.');
            return false;
        }
    }
    function setCamera(mode){if(['tracking','fixed','orbit','overview'].includes(mode)){cameraMode=mode;if(view)view.lastAngle=null;}}
    function rotate(step){yaw+=step;cameraMode='orbit';if(view)view.lastAngle=null;const select=document.getElementById('habitatCameraMode');if(select)select.value='orbit';}
    function setZoom(value){const n=Number(value);if(Number.isFinite(n)){zoom=Math.max(.7,Math.min(1.65,n));if(view)view.lastAngle=null;}}
    function setQuality(name){
        qualityName=EnvironmentPBR.validQuality(name);
        EnvironmentPBR.saveQuality(qualityName);
        const select=document.getElementById('habitatGraphicsQuality');if(select)select.value=qualityName;
    }
    function getQuality(){return qualityName;}
    function setNight(enabled){night=Boolean(enabled);}
    return {profiles,seedOf,groundHeight,specimenPose,specimenFrame,frameForArt,createScene,disposeScene,resolveSpecimenCamera,visibility,rayClear,cameraAim,screenFrame,wideCamera,updateCoastalLighting,createCoastalWake,updateCoastalWake,disposeCoastalWake,draw,unloadHabitat,setCamera,rotate,setZoom,setNight,setQuality,getQuality};
})();
