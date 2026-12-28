// v9.6 — expanded wild reserves, autonomous articulated specimens and action cameras.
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
    const reserve=CreatureBehavior.reserve;
    function seedOf(value) {
        let n=2166136261;
        for (const char of String(value)) n=Math.imul(n^char.charCodeAt(0),16777619);
        return n>>>0;
    }
    function random(seed) {
        return () => {seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    }
    function groundHeight(profile,x,z) {
        const layout=reserve(profile);
        if(profile===6){
            const floor=-10+.45*Math.sin(x*.17)*Math.cos(z*.13);
            const coast=-x/layout.scale+.40*Math.sin(z/layout.scale*.17);
            const t=Math.max(0,Math.min(1,(coast-6.5)/12)),ramp=t*t*(3-2*t);
            const bank=8.48+.16*Math.sin(z*.18)+.12*Math.cos(x*.21+z*.11);
            return floor+(bank-floor)*ramp;
        }
        let y=.28*Math.sin(x*.26)*Math.cos(z*.22)+.15*Math.sin(z*.6+x*.27)+.35*Math.sin(x*.047)*Math.cos(z*.052);
        for(const p of layout.pools){
            const d=Math.hypot((x-p[0])/p[2],(z-p[1])/p[3]);
            if(d<=1)y=p[5]-p[4]*(1-d*d);
            else if(d<1.22){const t=(d-1)/.22,s=t*t*(3-2*t);y=p[5]*(1-s)+y*s;}
        }
        return y;
    }
    // The park clock drives every route; no new save fields are needed.
    function specimenPose(animal,type,zone,seconds,diet){
        return CreatureBehavior.pose(animal,type,zone,seconds,groundHeight,diet);
    }
    function createScene(T, index, paddock, qualityName='medium',gates={east:false,west:false}) {
        qualityName=EnvironmentPBR.validQuality(qualityName);
        const q=EnvironmentPBR.presets[qualityName];
        const p=profiles[index] || profiles[0], underwater=index===6,layout=reserve(index),extent=layout.extent,scale=layout.scale;
        const rnd=random(seedOf(index+'|'+paddock));
        const terrainRnd=random(seedOf(index+'|'+paddock+'|terrain'));
        const scene=new T.Scene();
        scene.fog=new T.FogExp2(p.sky,underwater?.020:.006);
        const lights=EnvironmentPBR.lighting(T,scene,p,index,q);
        const planeSize=layout.width+Math.max(52,extent*.8),groundSegments=Math.min(270,Math.round(q.groundSegments*(.70+.50*scale)));
        const plane=new T.PlaneGeometry(planeSize,planeSize,groundSegments,groundSegments);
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
        const terrain=new T.Mesh(plane,EnvironmentPBR.surfaceMaterial(T,index,q,26*planeSize/116,{vertexColors:true}));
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
        const pools=layout.pools,pool=pools[0];
        const nearPool=(x,z,margin=1)=>pools.some(p=>Math.hypot((x-p[0])/p[2],(z-p[1])/p[3])<margin);
        const gateLane=(x,z,margin=0)=>(x>=0?gates.east:gates.west)&&Containment.corridorClearance(index,x,z)<Containment.gateHalf+margin;
        const isPath=(x,z)=>CreatureBehavior.routeClearance(index,x,z)<3;
        const treeCount=Math.min(172,Math.round(p.trees*scale*scale*.60));
        const randomPoint=()=>[(rnd()-.5)*(layout.width-8),(rnd()-.5)*(layout.width-8)];
        for(let i=0,placed=0;i<treeCount*7&&placed<treeCount;i++){
            const [x,z]=randomPoint(),size=(index===0?5.5:index===7?3.8:3.4)+rnd()*3.2;
            if(gateLane(x,z,size*1.5+5)||nearPool(x,z,1.25)||Math.min(CreatureBehavior.routeClearance(index,x,z),Ecology.clearance(index,x,z))<size*1.3+9||Math.hypot(x,z)<10)continue;
            tree(x,z,size);placed++;
        }
        const rocks=Math.round((underwater?95:80)*scale*scale*.45);
        for(let i=0;i<rocks;i++){
            const [x,z]=randomPoint(),size=.35+rnd()*(index===3?3.2:1.55);
            if(!underwater&&(gateLane(x,z,size+4)||nearPool(x,z,1.15)||Math.min(CreatureBehavior.routeClearance(index,x,z),Ecology.clearance(index,x,z))<8+size*1.4||Math.hypot(x,z)<8))continue;
            if(underwater&&size>.42&&CreatureBehavior.routeClearance(index,x,z)===0)continue;
            rock(x,z,size,index===3?[0x474748,0x69605b,0x8f7767][i%3]:p.detail);
        }
        // Quality-independent logical obstacles in the shared movement
        // meadow. Their visual meshes also participate in camera obstruction.
        for(const o of Ecology.obstacles(index,paddock)){
            if(o.kind==='tree')tree(o.x,o.z,o.size);
            else rock(o.x,o.z,o.size,index===3?0x646060:p.detail);
        }
        const plantCount=Math.min(3800,Math.round((index===0?650:index===2?540:index===4?580:underwater?400:index===7?120:230)*scale*scale*.42));
        for(let i=0;i<plantCount;i++){
            const [x,z]=randomPoint();
            if(!underwater&&nearPool(x,z,.93))continue;
            if(isPath(x,z)&&rnd()<.78)continue;
            const color=new T.Color(p.green).lerp(new T.Color(p.detail),rnd()*.40);
            const size=(underwater?1.15:.25)+rnd()*(underwater?2.6:index===4?1.1:.65);
            clump(x,z,underwater&&groundHeight(index,x,z)>6.0?size*.24:size,color);
        }
        if(index===3||index===5){
            for(let i=0;i<Math.round(18*scale);i++){
                const x=-extent*.88+i*extent*1.76/Math.round(18*scale),z=-extent*.87+rnd()*2,h=(index===3?2:4)+rnd()*5;
                shape('rock',x,groundHeight(index,x,z)+h*.45,z,3,h,2.5,index===3?0x646060:0x9c957d,0,rnd()*2,0);
            }
        }
        if(index===1){
            // Reinforced concrete apron and shaded service shelter.
            const x=-extent*.73,z=extent*.66,y=groundHeight(index,x,z);
            shape('box',x,y+.04,z,11,.35,9,0x8c9290);
            for(const dx of [-4,4])for(const dz of [-3,3])shape('box',x+dx,y+2,z+dz,.36,4,.36,0x57605c);
            shape('box',x,y+4,z,10,.35,8,0x49565b);
        }
        if(index===5){
            for(const [x,z,h] of [[-extent*.76,extent*.59,12],[extent*.74,-extent*.65,18],[extent*.72,extent*.73,9]]) {
                shape('post',x,h*.5,z,.35,h,.35,0x7a7770);
                shape('box',x,h,z,5,.23,1.2,0x8c8067,0,.4);
            }
        }
        // Physical perimeter visible in every habitat, with taller heavy-security
        // posts and overflight containment in the aviary. Open crisis gates match the simulation corridor.
        const fenceH=index===1?5:index===5?layout.roof:underwater?6:2.8;
        const steel=underwater?0x527b84:0x6c7772,rail=underwater?0x38677a:0x71807a;
        const n=Math.ceil(layout.width/4),step=layout.width/n;
        for(const axis of [0,1])for(const sign of [-1,1]){
            const open=axis===1&&(sign===1?gates.east:gates.west);
            const gateHalf=open?Containment.gateHalf:0;
            const point=u=>axis===0?[u,sign*extent]:[sign*extent,u];
            const height=(x,z)=>index===5?0:groundHeight(index,x,z);
            for(let i=0;i<=n;i++){
                const u=-extent+i*step,[x,z]=point(u),y=height(x,z);
                if((axis===0||i>0&&i<n)&&(!open||Math.abs(u)>=gateHalf))shape('box',x,y+fenceH/2,z,.23,fenceH,.23,steel);
                if(i===n||open&&u<gateHalf&&u+step>-gateHalf)continue;
                const [nx,nz]=point(u+step),ny=height(nx,nz),tilt=Math.atan2(ny-y,step),len=Math.hypot(step,ny-y);
                for(let h=.45;h<=fenceH;h+=index===1?.62:index===5?2.6:.85){
                    shape('box',(x+nx)/2,(y+ny)/2+h,(z+nz)/2,axis===0?len:.064,.065,axis===0?.064:len,rail,axis===1?-tilt:0,0,axis===0?tilt:0);
                }
            }
            if(open)for(const z of [-gateHalf,gateHalf]){
                const x=sign*extent,y=groundHeight(index,x,z);
                shape('box',x,y+fenceH*.55,z,.8,fenceH*1.1,.8,0x384442);
                shape('box',x-sign*3,y+fenceH*.65,z,6,.20,.26,0x9b8042);
            }
        }
        if(index===5)for(let i=-extent;i<=extent;i+=9){
            shape('box',i,fenceH,0,.065,.065,layout.width,rail);
            shape('box',0,fenceH,i,layout.width,.065,.065,rail);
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
        for(const pool of underwater?[null]:pools){
            const water=new T.Mesh(underwater?new T.PlaneGeometry(layout.width+6,layout.width+6):new T.CircleGeometry(1,64),
                EnvironmentPBR.waterMaterial(T,p,underwater,q));
            water.name='PBR water';waterMap=waterMap||water.material.normalMap;
            water.rotation.x=-Math.PI/2;
            if(underwater)water.position.y=7.5;
            else {
                water.position.set(pool[0],pool[5],pool[1]);water.scale.set(pool[2],pool[3],1);
            }
            scene.add(water);
            for(let i=0;i<(pool&&pool[4]<1?5:12);i++){
                const ripple=new T.Mesh(new T.RingGeometry(.9,1,44),new T.MeshBasicMaterial({color:underwater?0x8fc8d6:0xa5c0b2,transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide}));
                ripple.rotation.x=-Math.PI/2;
                const angle=rnd()*6.28,r=rnd()*.64,size=.3+rnd()*1.1;
                ripple.position.set(underwater?(rnd()-.5)*layout.width*.8:pool[0]+Math.cos(angle)*r*pool[2],underwater?7.46:pool[5]+.018,underwater?(rnd()-.5)*layout.width*.8:pool[1]+Math.sin(angle)*r*pool[3]);
                ripple.scale.setScalar(size);scene.add(ripple);ripples.push({mesh:ripple,size,phase:rnd()*6.28});
            }
        }
        if(index!==5&&index!==6)createCareSites(T,scene,index);
        const obstacleGrid=new Map(),cell=12;
        for(const box of obstacles)for(let x=Math.floor(box.min.x/cell);x<=Math.floor(box.max.x/cell);x++)for(let z=Math.floor(box.min.z/cell);z<=Math.floor(box.max.z/cell);z++){
            const key=x+','+z;if(!obstacleGrid.has(key))obstacleGrid.set(key,[]);obstacleGrid.get(key).push(box);
        }
        return {scene,...lights,ripples,obstacles,obstacleGrid,cell,windMaterials,waterMap,profile:index,quality:qualityName,extent,layout,groundSegments,
            ...(underwater?{underwaterBackground:scene.background,surfaceBackground:new T.Color(0xa8c6d3),waterSurface:scene.getObjectByName('PBR water'),coastLighting:null}: {})};
    }
    // Small, low-profile care stations in the meadow. The serving prop is
    // placed once at the settled muzzle; it does not chase the head every frame.
    function createCareSites(T,scene,index){
        for(const [kind,p] of Object.entries(Ecology.sites(index))){
            if(kind==='water')continue; // actual natural basin in reserve layout, not a miniature trough
            const group=new T.Group();group.name='Care site: '+kind;
            const g=new T.Mesh(new T.CylinderGeometry(2.1,2.3,.12,24),new T.MeshStandardMaterial({color:{water:0x577477,food:0x656e3c,ration:0x72746c,shelter:0x8a8067}[kind],roughness:.95}));
            g.position.y=.05;group.add(g);
            group.position.set(p.x,groundHeight(index,p.x,p.z)+.07,p.z);scene.add(group);
            if(kind==='water'){
                const surface=new T.Mesh(new T.CircleGeometry(1.83,32),new T.MeshStandardMaterial({color:0x477f84,roughness:.24,metalness:.22}));
                surface.rotation.x=-Math.PI/2;surface.position.y=.13;group.add(surface);
            }
            if(kind==='food')for(let i=0;i<7;i++){
                const tuft=new T.Mesh(new T.ConeGeometry(.4,.7,6),new T.MeshStandardMaterial({color:0x587c39,roughness:1}));
                tuft.position.set(Math.cos(i*2.4)*1.5,.4,Math.sin(i*2.4)*1.5);group.add(tuft);
            }
        }
    }
    function removeCareProp(scene,entity){
        if(!entity.careProp)return;
        scene.remove(entity.careProp);disposeScene(entity.careProp);entity.careProp=null;
    }
    function updateCareProp(T,world,entity,pose){
        if(!entity.rig?.group.visible||!pose.site||pose.site==='drink'||pose.restBlend<.45){
            removeCareProp(world.scene,entity);return;
        }
        if(entity.careProp?.name!==pose.site){removeCareProp(world.scene,entity);}
        if(!entity.careProp&&pose.restBlend>=.92){
            const rig=entity.rig,scale=rig.group.scale.x,jaw=rig.bones.find(b=>b.name==='jaw'||b.name==='mouth parts');
            if(!jaw)return;rig.group.updateMatrixWorld(true);rig.mesh.skeleton.update();
            const muzzle=jaw.getWorldPosition(new T.Vector3()),forward=new T.Vector3(Math.cos(pose.yaw),0,-Math.sin(pose.yaw));
            // Sample the visibly deformed head, selecting the front of the jaw
            // rather than an arbitrary point at the center of the skeleton.
            const attr=rig.mesh.geometry.attributes.position,point=new T.Vector3(),samples=[];
            for(const [i,v] of (rig.features?.headVertices||[]).entries())if(i%6===0){point.fromBufferAttribute(attr,v);(rig.mesh.applyBoneTransform||rig.mesh.boneTransform).call(rig.mesh,v,point);rig.mesh.localToWorld(point);if(Math.abs(point.y-muzzle.y)<scale*.75)samples.push({p:point.clone(),d:point.clone().sub(muzzle).dot(forward)});}
            samples.sort((a,b)=>b.d-a.d);
            if(samples.length){const n=Math.min(8,samples.length);muzzle.set(0,0,0);for(let i=0;i<n;i++)muzzle.add(samples[i].p);muzzle.multiplyScalar(1/n);}
            const base=groundHeight(world.profile,muzzle.x,muzzle.z),top=Math.max(base+.15,muzzle.y-scale*.10),r=Math.max(.20,scale*.52),height=Math.max(.08,top-base);
            const group=new T.Group();group.name=pose.site;group.position.set(muzzle.x,base,muzzle.z);
            const stand=new T.Mesh(new T.CylinderGeometry(r*.72,r*.86,height,10),new T.MeshStandardMaterial({color:0x606760,roughness:.9}));
            stand.position.y=height*.5;group.add(stand);
            const rim=new T.Mesh(new T.CylinderGeometry(r,r*.85,.10*scale,20),new T.MeshStandardMaterial({color:0x777d72,roughness:.75}));
            rim.position.y=height;group.add(rim);
            const water=pose.site==='drink',food=new T.Mesh(water?new T.CylinderGeometry(r*.88,r*.88,.02,24):new T.IcosahedronGeometry(r*.68,1),
                new T.MeshStandardMaterial({color:water?0x66a6a9:pose.site==='graze'?0x537a37:0x854d39,roughness:water?.21:.95}));
            food.name='serving';food.position.y=height+(water?.06:r*.22);if(!water)food.scale.y=.65;group.add(food);
            world.scene.add(group);entity.careProp=group;
        }
        const serving=entity.careProp?.getObjectByName('serving');
        if(serving&&pose.site!=='drink'){const left=Math.max(.23,1-pose.siteProgress*.78);serving.scale.set(left,.65*left,left);}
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
    function nearbyObstacles(world,x0,z0,x1=x0,z1=z0){
        if(!world.obstacleGrid)return world.obstacles;
        const c=world.cell,out=new Set();
        for(let x=Math.floor(Math.min(x0,x1)/c);x<=Math.floor(Math.max(x0,x1)/c);x++)for(let z=Math.floor(Math.min(z0,z1)/c);z<=Math.floor(Math.max(z0,z1)/c);z++)
            for(const box of world.obstacleGrid.get(x+','+z)||[])out.add(box);
        return out;
    }
    function obstructed(world,p){for(const box of nearbyObstacles(world,p.x,p.z))if(box.containsPoint(p))return true;return false;}
    function rayClear(world,from,to){
        for(const box of nearbyObstacles(world,from.x,from.z,to.x,to.z))if(intersectsSegment(box,from,to))return false;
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
        if(obstructed(world,position))return 0;
        return footprint(T,focus,position,aim).reduce((sum,point)=>{
            // The pitched, padded bound on an amphibious animal contains
            // empty corners below the bank. Test the exposed silhouette,
            // not imaginary vertices buried in the terrain.
            if(focus.pose.amphibious&&!focus.closeup)point.y=Math.max(point.y,groundHeight(world.profile,point.x,point.z)+.13);
            return sum+(rayClear(world,position,point)?1:0);
        },0);
    }
    function resolveSpecimenCamera(T,world,focus,preferred,zoom,mode,aspect=16/9,lastAngle=null,lastHint=null){
        const extent=reserve(world.profile).extent,aim=cameraAim(T,focus),water=world.profile===6&&!focus.pose.amphibious;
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
        let best=null,probes=0;
        function candidate(angle,distance,pitch){
            probes++;
            const h=distance*Math.cos(pitch),x=aim.x+Math.sin(angle)*h,z=aim.z+Math.cos(angle)*h;
            let y=Math.max(aim.y+distance*Math.sin(pitch),groundHeight(world.profile,x,z)+(focus.closeup?.20:.9));
            if(water)y=Math.min(6.5,y);
            else if(world.profile===5)y=Math.min(reserve(5).roof-.75,y);
            const position=new T.Vector3(x,y,z);
            if(Math.max(Math.abs(x),Math.abs(z))>extent-.55||obstructed(world,position))return null;
            const bounds=screenFrame(T,focus,position,aim,aspect);
            if(bounds.left<-.95||bounds.right>.95||bounds.bottom<-.90||bounds.top>.90)return null;
            const score=visibility(T,world,focus,position,aim);
            const result={position,aim,angle,score,probes,hint:{angle,distance,pitch,desired,mode,zoom,aspect},adjusted:Math.abs(angle-preferred)>.01||distance<desired-.01||pitch!==preferredPitch};
            if(!best||score>best.score)best=result;
            return result;
        }
        // Reuse the previous clear distance and pitch as well as angle.
        // Check the *new* subject bounds, terrain and all five sight rays
        // every time; never trust the cached position or skip collision tests.
        if(lastHint&&lastHint.mode===mode&&lastHint.zoom===zoom&&lastHint.aspect===aspect&&
            [lastHint.angle,lastHint.distance,lastHint.pitch,lastHint.desired].every(Number.isFinite)){
            const d=Math.max(fit,desired+(lastHint.distance-lastHint.desired));
            const result=candidate(lastHint.angle,d,lastHint.pitch);
            if(result?.score===5)return result;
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
    function encounterCamera(T,world,a,b,zoom=1,aspect=16/9){
        if(!b||a.pose.airborne||b.pose.airborne||a.pose.aquatic||b.pose.aquatic)return null;
        const pa=cameraAim(T,a),pb=cameraAim(T,b),aim=pa.clone().lerp(pb,.5),gap=Math.hypot(pa.x-pb.x,pa.z-pb.z);
        if(gap>36)return null;
        const angle=Math.atan2(pa.z-pb.z,-(pa.x-pb.x));
        const span=gap+(a.width+b.width)*.5,fit=Math.max(6,span/(2*Math.tan(trackingFov*radians/2)*aspect*.73),Math.max(a.height,b.height)/(2*Math.tan(trackingFov*radians/2)*.68));
        for(const pitch of [.20,.40,.63])for(const off of [0,Math.PI,.38,-.38,Math.PI+.38,Math.PI-.38,.8,-.8])for(const multiplier of [1,1.25,1.55]){
            const az=angle+off,d=fit*multiplier/Math.min(1,zoom),h=d*Math.cos(pitch);
            const pos=new T.Vector3(aim.x+Math.sin(az)*h,aim.y+d*Math.sin(pitch),aim.z+Math.cos(az)*h);
            pos.y=Math.max(pos.y,groundHeight(world.profile,pos.x,pos.z)+.9);
            if(Math.max(Math.abs(pos.x),Math.abs(pos.z))>=world.extent-.55||obstructed(world,pos))continue;
            if([a,b].every(f=>{const v=screenFrame(T,f,pos,aim,aspect);return v.left>=-.94&&v.right<=.94&&v.bottom>=-.9&&v.top<=.9&&visibility(T,world,f,pos,aim)===5;}))
                return {position:pos,aim,angle:az,score:5,adjusted:false,encounter:true};
        }
        return null;
    }
    function wideCamera(T,world,mode,zoom,focus=null){
        const e=reserve(world.profile).extent,overview=mode==='overview';
        return {position:overview?new T.Vector3(0,e*3.25,e*.50):new T.Vector3(e*.45,e*3.20,e*.83),
            aim:new T.Vector3(0,world.profile===5?8:world.profile===6?4:0,0),fov:Math.max(29,Math.min(68,trackingFov/zoom))};
    }
    // Keep high-quality shadow detail near the tracked animal instead of
    // stretching the existing shadow map over a reserve several times wider.
    function updateReserveLighting(world,focus,wide){
        // Large overview distances would otherwise vanish into exponential fog.
        world.scene.fog.density=wide?.0015:world.profile===6?.020-.014*(world.coastLighting??0):.006;
        if(!world.sun.castShadow)return;
        const e=world.extent,x=wide?0:Math.round(focus.pose.x/6)*6,z=wide?0:Math.round(focus.pose.z/6)*6,r=wide?e*1.5:30;
        const key=[x,z,r].join('|');if(world.shadowFocus===key)return;world.shadowFocus=key;
        world.sun.position.set(x-26,wide?e*2:Math.max(37,focus.pose.y+30),z+13);
        world.sun.target.position.set(x,0,z);world.sun.target.updateMatrixWorld();
        Object.assign(world.sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,far:wide?e*4:120});
        world.sun.shadow.camera.updateProjectionMatrix();
    }
    let view=null,unavailable=false, cameraMode='tracking',yaw=.72,zoom=1,night=false,qualityName=EnvironmentPBR.loadQuality();
    // Resolution-only adaptive pacing. It never changes the physical scene,
    // animal motion, shadow/quality preset, or collision/camera checks.
    const pacing={scale:1,last:null,elapsed:0,count:0,healthy:0};
    function resetFramePacing(resetScale=false){
        pacing.last=null;pacing.elapsed=0;pacing.count=0;pacing.healthy=0;
        if(resetScale)pacing.scale=1;
    }
    function observeFrame(now){
        if(!Number.isFinite(now))return;
        const previous=pacing.last;pacing.last=now;
        if(previous===null||now<=previous)return;
        // Cap one-off stalls (loading a scene or waking a suspended tab).
        pacing.elapsed+=Math.min(250,now-previous);pacing.count++;
        if(pacing.elapsed<1400||pacing.count<6)return;
        const mean=pacing.elapsed/pacing.count;
        if(mean>31){pacing.scale=Math.max(.60,Math.round((pacing.scale-.12)*100)/100);pacing.healthy=0;}
        else if(mean<19){if(++pacing.healthy>=3){pacing.scale=Math.min(1,Math.round((pacing.scale+.08)*100)/100);pacing.healthy=0;}}
        else pacing.healthy=0;
        pacing.elapsed=0;pacing.count=0;
    }
    const renderScale=()=>pacing.scale;
    function applyPixelRatio(renderer,q){
        const dpr=Math.min(window.devicePixelRatio||1,q.dpr)*pacing.scale;
        if(!view||view.pixelRatio!==dpr){renderer.setPixelRatio(dpr);if(view)view.pixelRatio=dpr;}
    }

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
        const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,EnvironmentPBR.presets[qualityName].dpr)*pacing.scale);
        const select=document.getElementById('habitatGraphicsQuality');if(select)select.value=qualityName;
        renderer.outputColorSpace=T.SRGBColorSpace;
        renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
        view={T,renderer,canvas,camera:new T.PerspectiveCamera(48,1,.1,650),world:null,key:null,creatures:new Map(),artSources:new WeakMap(),width:0,height:0,pixelRatio:Math.min(window.devicePixelRatio||1,EnvironmentPBR.presets[qualityName].dpr)*pacing.scale};
        canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unloadHabitat();showFallback('3D context lost · artwork feed active. Reload to retry.');});
        canvas.addEventListener('pointerdown',e=>{
            if(cameraMode!=='orbit')return;
            canvas.setPointerCapture(e.pointerId);view.dragX=e.clientX;
        });
        canvas.addEventListener('pointermove',e=>{
            if(cameraMode==='orbit'&&view.dragX!==undefined){yaw+=(view.dragX-e.clientX)*.008;view.dragX=e.clientX;view.lastAngle=null;view.cameraHint=null;}
        });
        for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{view.dragX=undefined;});
    }
    function unloadHabitat(){
        if(!view?.world)return;
        for(const entity of view.creatures.values())if(entity.rig){view.world.scene.remove(entity.rig.group);entity.rig.dispose();}
        disposeScene(view.world.scene);view.world=null;view.key=null;view.creatures.clear();view.lastAngle=null;view.cameraHint=null;view.cameraKey=null;
        view.renderer.renderLists.dispose();
    }
    function updateCoastalLighting(T,world,cameraY){
        if(world.profile!==6)return;
        const t=Math.max(0,Math.min(1,(cameraY-7.0)/1.4));
        if(Math.abs((world.coastLighting??-1)-t)<.006)return;
        world.coastLighting=t;
        world.scene.fog.color.set(0x2a677a).lerp(new T.Color(0xa8c6d3),t);
        world.scene.fog.density=.020-.014*t;
        world.hemi.color.set(0x94ccd8).lerp(new T.Color(0xe1edff),t);
        world.sun.color.set(0xb4f4ff).lerp(new T.Color(0xffe2b9),t);
        world.scene.background=t>.48?world.surfaceBackground:world.underwaterBackground;
        world.coastFog=world.scene.fog.color.clone();world.coastHemi=world.hemi.color.clone();world.coastSun=world.sun.color.clone();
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
    function updateCollisionRing(T,world,entity,pose,enabled){
        if(!enabled||!Number.isFinite(pose?.collisionRadius)){
            if(entity.collisionRing)entity.collisionRing.visible=false;
            return;
        }
        if(!entity.collisionRing){
            const g=new T.BufferGeometry();
            g.setAttribute('position',new T.BufferAttribute(new Float32Array(64*3),3));
            const m=new T.LineBasicMaterial({color:0x6de7c6,transparent:true,opacity:.78,depthWrite:false});
            const ring=new T.LineLoop(g,m);ring.name='Collision envelope';ring.frustumCulled=false;world.scene.add(ring);entity.collisionRing=ring;
        }
        const ring=entity.collisionRing,v=ring.geometry.attributes.position;
        ring.visible=true;for(let i=0;i<v.count;i++){
            const a=i/v.count*Math.PI*2,x=pose.x+Math.cos(a)*pose.collisionRadius,z=pose.z+Math.sin(a)*pose.collisionRadius;
            v.setXYZ(i,x,groundHeight(world.profile,x,z)+.13,z);
        }
        v.needsUpdate=true;
    }
    function removeCollisionRing(scene,entity){
        if(!entity.collisionRing)return;
        scene.remove(entity.collisionRing);entity.collisionRing.geometry.dispose();entity.collisionRing.material.dispose();entity.collisionRing=null;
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
        const scene=view.world.scene;removeCollisionRing(scene,entity);removeCareProp(scene,entity);disposeCoastalWake(scene,entity.wake);
        if(entity.helper){scene.remove(entity.helper);entity.helper.geometry.dispose();entity.helper.material.dispose();}
        if(entity.rig){scene.remove(entity.rig.group);entity.rig.dispose();}
        scene.remove(entity.sprite,entity.shadow);entity.sprite.material.map?.dispose();entity.sprite.material.dispose();
        // Sprite geometry is shared internally by Three; only dispose unique circle.
        entity.shadow.geometry.dispose();entity.shadow.material.dispose();
    }
    function setStatus(id,value){const node=document.getElementById(id);if(node&&node.textContent!==value)node.textContent=value;}
    function updateResponseVehicle(T,world,pose){
        if(world.responseRanger)world.responseRanger.visible=false;
        if(!pose){if(world.responseVehicle)world.responseVehicle.visible=false;return;}
        // One fictional park ranger on foot, representing the player-led team.
        if(pose.mode==='manual'){
            if(world.responseVehicle)world.responseVehicle.visible=false;
            let ranger=world.responseRanger;
            if(!ranger){ranger=new T.Group();ranger.name='Field recovery ranger';
                const box=(w,h,d,color,x,y,z,parent=ranger)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.88}));m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;};
                box(.34,.62,.50,0x485c4d,0,1.18,0);box(.22,.42,.34,0x263d3b,-.22,1.2,0);
                const head=new T.Mesh(new T.SphereGeometry(.18,12,8),new T.MeshStandardMaterial({color:0xb99476,roughness:.9}));head.position.set(0,1.65,0);ranger.add(head);box(.40,.12,.42,0xbea46b,.04,1.80,0);
                const limbs=[];for(const sign of [-1,1]){
                    const leg=new T.Group();leg.position.set(0,.83,sign*.13);ranger.add(leg);box(.20,.67,.18,0x393c34,0,-.33,0,leg);box(.26,.15,.20,0x1e2723,.07,-.70,0,leg);limbs.push(leg);
                    const arm=new T.Group();arm.position.set(0,1.42,sign*.31);ranger.add(arm);box(.16,.49,.16,0x526755,0,-.20,0,arm);limbs.push(arm);
                }
                ranger.userData.limbs=limbs;world.responseRanger=ranger;world.scene.add(ranger);
            }
            ranger.visible=true;ranger.position.set(pose.x,pose.y,pose.z);ranger.rotation.y=pose.yaw;
            for(const [j,l] of ranger.userData.limbs.entries())l.rotation.z=pose.moving?Math.sin(pose.phase+(j<2?0:Math.PI)+(j%2?Math.PI:0))*.55:0;
            return;
        }
        let rover=world.responseVehicle;
        if(!rover){
            rover=new T.Group();rover.name='Containment response rover';
            const box=(w,h,d,color,x,y,z)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.7,metalness:.25}));mesh.position.set(x,y,z);mesh.castShadow=true;rover.add(mesh);};
            box(1.48,.28,.82,0x222b29,0,.39,0);box(.92,.50,.80,0x40594c,.15,.70,0);
            box(.46,.34,.77,0x203944,.32,1.04,0);box(.34,.15,.40,0xf7ab35,.10,1.31,0);
            for(const x of [-.53,.53])for(const z of [-.42,.42]){
                const tire=new T.Mesh(new T.CylinderGeometry(.24,.24,.17,12),new T.MeshStandardMaterial({color:0x181a1a,roughness:.95}));
                tire.rotation.x=Math.PI/2;tire.position.set(x,.24,z);rover.add(tire);
            }
            world.responseVehicle=rover;world.scene.add(rover);
        }
        rover.visible=true;rover.position.set(pose.x,pose.y,pose.z);rover.rotation.y=pose.yaw;
    }
    function draw(target,seconds){
        if(unavailable||document.getElementById('opticRenderMode')?.value==='artwork')return false;
        try{
            if(!view)initialize();
            const {T,canvas,renderer,camera}=view,index=sectorList.indexOf(target.zone);
            if(index<0)return false;
            const q=EnvironmentPBR.presets[qualityName],textures=EnvironmentPBR.state();
            const pad=actualPaddock(target),gates=Containment.gates(containmentState,index,pad);
            const key=index+'|'+pad+'|'+qualityName+'|'+textures.key+'|'+Number(gates.east)+Number(gates.west);
            if(view.key!==key){
                unloadHabitat();
                applyPixelRatio(renderer,q);
                if(renderer.shadowMap){renderer.shadowMap.enabled=Boolean(q.shadow);renderer.shadowMap.type=T.PCFSoftShadowMap;}
                view.world=createScene(T,index,pad,qualityName,gates);view.key=key;view.width=0;
            }
            applyPixelRatio(renderer,q);
            const old=document.getElementById('uniqueOpticCanvas');canvas.hidden=false;old.hidden=true;
            const width=Math.max(1,Math.min(q.width,Math.round(canvas.clientWidth||600))),height=Math.max(1,Math.round(width*9/16));
            if(width!==view.width||height!==view.height){renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();view.width=width;view.height=height;}
            const residents=animals.filter(a=>a.zone===target.zone&&actualPaddock(a)===pad);
            if(index!==5&&index!==6&&residents.some(a=>!ecologyEngine?.items.has(a.id)))ecologySync();
            const current=new Set(residents.map(a=>a.id));
            for(const [id,entity] of view.creatures)if(!current.has(id)){removeCreature(entity);view.creatures.delete(id);view.world.atmosphereDirty=true;}
            let focus=null;const candidates=[];
            for(const a of residents){
                const s=speciesFor(a.speciesId);if(!s)continue;
                const e=view.creatures.get(a.id)||addCreature(a,s),pose=ecologyPose(a,s,seconds);
                const art=SpecimenArt.resolve(s),lifeStage=stage(a);
                let frame=frameForArt(s.type,art,lifeStage,pose),artLabel=SpecimenArt.label(s,art);
                const wanted=document.getElementById("habitatCreatureMode")?.value!=="artwork"&&CreatureRigs.supports(s);
                if(wanted&&!e.rig&&!e.rigFailed){
                    try{e.rig=CreatureRigs.create(T,s);view.world.scene.add(e.rig.group);view.world.atmosphereDirty=true;}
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
                e.sprite.material.color.set(GeneticEnterprise.appearance(s,a.trait)?.color||0xffffff);
                const rigged=Boolean(wanted&&e.rig);
                if(e.rig)e.rig.group.visible=rigged;
                e.sprite.visible=!rigged&&Boolean(e.sprite.material.map);
                if(rigged){
                    e.rig.animate(pose,lifeStage,seconds);
                    e.rig.setTrait(a.trait);
                    frame=e.rig.frame(lifeStage,pose);artLabel=s.hybrid?'G'+GeneticEnterprise.generation(s)+' GENETIC PHENOTYPE':'SKELETAL 3D';
                    if(a.id===target.id&&document.getElementById('habitatShowSkeleton')?.checked&&!e.helper){e.helper=new T.SkeletonHelper(e.rig.mesh);e.helper.material.depthTest=false;e.helper.material.transparent=true;e.helper.material.opacity=.9;e.helper.renderOrder=999;view.world.scene.add(e.helper);}
                }
                updateCareProp(T,view.world,e,pose);
                updateCollisionRing(T,view.world,e,pose,Boolean(document.getElementById('habitatShowCollision')?.checked));
                if(e.helper)e.helper.visible=rigged&&a.id===target.id&&Boolean(document.getElementById('habitatShowSkeleton')?.checked);
                e.shadow.visible=!pose.aquatic&&!pose.airborne&&(!pose.amphibious||pose.swimBlend<.12);
                e.shadow.position.set(pose.x,groundHeight(index,pose.x,pose.z)+.045,pose.z);
                e.shadow.scale.set(frame.width*.33,frame.width*.14,1);
                updateCoastalWake(e.wake,pose,seconds,frame.width/11);
                const subject={id:a.id,name:s.name,pose,width:frame.width,height:frame.height,depth:frame.depth,anchor:frame.anchor,flyer:frame.flyer,artLabel,rigged};
                candidates.push(subject);if(a.id===target.id)focus=subject;
            }
            const team=Containment.teamPose(containmentState,index,pad,seconds,parkSeconds,groundHeight);
            updateResponseVehicle(T,view.world,team);
            const teamFocus=team?{id:-1,name:team.mode==='manual'?'Field ranger':'Response rover',pose:team,width:1.75,height:team.mode==='manual'?1.95:1.5,depth:1.12,anchor:0,rigged:true}:null;
            focus=focus||{pose:{x:3,y:0,z:3},width:4,height:4,anchor:.015};
            if(cameraMode==='field'&&containmentState?.incident){
                const i=containmentState.incident;focus=teamFocus||{id:-1,name:'Gate surveillance',pose:{x:0,y:groundHeight(index,0,0),z:0,yaw:0},width:5,height:3,anchor:0,rigged:true};
            }else if(cameraMode==='action'){
                if(view.actionKey!==key){view.actionKey=key;view.actionId=null;view.actionSince=-Infinity;}
                const selected=CreatureBehavior.actionTarget(candidates,view.actionId,seconds,view.actionSince);
                if(selected){if(view.actionId!==selected.id){view.actionId=selected.id;view.actionSince=seconds;}focus=selected;}
            }
            view.subjectId=focus.id??target.id;
            const {pose}=focus,keyForCamera=key+'|'+(focus.id??target.id)+'|'+cameraMode,extent=view.world.extent;
            const sameCamera=view.cameraKey===keyForCamera;
            if(!sameCamera){view.lastAngle=null;view.cameraHint=null;view.cameraKey=keyForCamera;}
            let cameraResult, cameraInfo='';
            if(cameraMode==='tracking'||cameraMode==='orbit'||cameraMode==='action'||cameraMode==='field'){
                const preferred=focus.rigged&&cameraMode!=='orbit'?(focus.flyer?.91:.57)+pose.yaw:yaw;
                let partner=cameraMode==='action'&&['pursuit','stalk','flee','display'].includes(pose.interaction)?candidates.find(c=>c.id===pose.relatedId):null;
                if(cameraMode==='field'&&containmentState?.incident?.search?.visible&&teamFocus)partner=candidates.find(c=>c.id===containmentState.incident.animalId)||null;
                if(!partner&&teamFocus&&focus.id===containmentState?.incident?.animalId&&cameraMode!=='orbit')partner=teamFocus;
                cameraResult=encounterCamera(T,view.world,focus,partner,zoom,camera.aspect)||resolveSpecimenCamera(T,view.world,focus,preferred,zoom,cameraMode,camera.aspect,cameraMode==='action'?null:view.lastAngle,cameraMode==='action'?null:view.cameraHint);
                view.lastAngle=cameraResult.angle;view.cameraHint=cameraResult.score===5&&!cameraResult.encounter?cameraResult.hint:null;
                // Smooth camera motion only if the intermediate pose is also
                // safe and fully framed. Never interpolate blindly through foliage.
                if(sameCamera&&cameraResult.score===5&&!cameraResult.encounter){
                    const eased=camera.position.clone().lerp(cameraResult.position,.32);
                    const bounds=screenFrame(T,focus,eased,cameraResult.aim,camera.aspect);
                    if(bounds.left>=-.95&&bounds.right<=.95&&bounds.bottom>=-.90&&bounds.top<=.90&&
                        Math.max(Math.abs(eased.x),Math.abs(eased.z))<extent-.55&&
                        (index!==6||pose.amphibious||eased.y<=6.5)&&(index!==5||eased.y<=reserve(5).roof-.75)&&
                        visibility(T,view.world,focus,eased,cameraResult.aim)===5)cameraResult.position=eased;
                }
                cameraInfo=cameraResult.encounter?' · ENCOUNTER VIEW':cameraResult.score<5?' · LIMITED VIEW':cameraResult.adjusted?' · ADJUSTED ANGLE':' · AUTO-FRAMED';
            }else {
                cameraResult=wideCamera(T,view.world,cameraMode,zoom,focus);
                view.lastAngle=null;view.cameraHint=null;
            }
            camera.position.copy(cameraResult.position);
            updateCoastalLighting(T,view.world,camera.position.y);
            updateReserveLighting(view.world,focus,cameraMode==='overview'||cameraMode==='fixed');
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
            const weather=EnvironmentPBR.animate(view.world,seconds,night,{T,camera,submerged:index===6&&(view.world.coastLighting??0)<.48,
                fogDensity:view.world.scene.fog.density,fogColor:index===6?view.world.coastFog:view.world.dayFogColor,hemiColor:index===6?view.world.coastHemi:view.world.dayHemiColor,sunColor:index===6?view.world.coastSun:view.world.daySunColor,backgroundColor:index===6&&view.world.scene.background?.isColor?((view.world.coastLighting??0)>.48?0xa8c6d3:0x2a677a):profiles[index].sky});
            canvas.classList.toggle('night-optics',night);
            renderer.render(view.world.scene,camera);
            setStatus('habitatRendererStatus',profiles[index].name+' · '+view.world.layout.width+' × '+view.world.layout.width+' units · '+(cameraMode==='field'?'FIELD: '+(focus.name||'Search')+' · ':cameraMode==='action'?'DIRECTOR: '+(focus.name||'Specimen')+' · ':'')+residents.length+' resident'+(residents.length===1?'':'s')+' · '+(night?'LOW-LIGHT SIM':'3D CAMERA')+' · '+textures.label+' / '+q.label.toUpperCase()+' · '+weather+(pacing.scale<1?' · AUTO RES '+Math.round(pacing.scale*100)+'%':'')+cameraInfo+' · '+(focus.artLabel||'FAMILY ART')+(isEscaped(target)?' · CONTAINMENT INCIDENT':''));
            setStatus('habitatActivity',pose.activity||'OBSERVING');
            return true;
        }catch(error){
            console.warn('Habitat 3D unavailable:',error);
            unloadHabitat();showFallback('3D unavailable · switched to original artwork.');
            return false;
        }
    }
    function setCamera(mode){if(['tracking','fixed','orbit','overview','action','field'].includes(mode)){cameraMode=mode;if(view){view.lastAngle=null;view.cameraHint=null;view.actionKey=null;}}}
    function rotate(step){yaw+=step;cameraMode='orbit';if(view){view.lastAngle=null;view.cameraHint=null;}const select=document.getElementById('habitatCameraMode');if(select)select.value='orbit';}
    function setZoom(value){const n=Number(value);if(Number.isFinite(n)){zoom=Math.max(.7,Math.min(1.65,n));if(view){view.lastAngle=null;view.cameraHint=null;}}}
    function setQuality(name){
        qualityName=EnvironmentPBR.validQuality(name);resetFramePacing(true);
        EnvironmentPBR.saveQuality(qualityName);
        const select=document.getElementById('habitatGraphicsQuality');if(select)select.value=qualityName;
    }
    function getQuality(){return qualityName;}
    function setNight(enabled){night=Boolean(enabled);}
    return {currentSubject:()=>view?.subjectId,updateResponseVehicle,updateCollisionRing,removeCollisionRing,encounterCamera,updateCareProp,removeCareProp,profiles,seedOf,groundHeight,specimenPose,specimenFrame,frameForArt,createScene,disposeScene,resolveSpecimenCamera,visibility,rayClear,cameraAim,screenFrame,wideCamera,updateReserveLighting,updateCoastalLighting,createCoastalWake,updateCoastalWake,disposeCoastalWake,draw,unloadHabitat,setCamera,rotate,setZoom,setNight,setQuality,getQuality,resetFramePacing,observeFrame,renderScale};
})();
