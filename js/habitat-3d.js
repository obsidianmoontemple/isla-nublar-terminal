// v9.1 — deterministic, local 3D habitats. The current animal artwork is
// placed on depth-tested billboards; articulated meshes are a later upgrade.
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
        if (profile===6) return -5 + .32*Math.sin(x*.23)*Math.cos(z*.18);
        const p=profiles[profile].pool;
        let y=.28*Math.sin(x*.26)*Math.cos(z*.22)+.15*Math.sin(z*.6+x*.27);
        if(p){
            const d=Math.hypot((x-p[0])/p[2],(z-p[1])/p[3]);
            y-=.85*Math.max(0,1.28-d);
        }
        return y;
    }
    // The same visible play clock drives motion between visits; no save fields are needed.
    function specimenPose(animal, type, zone, seconds) {
        const id=animal.id, phase=(seedOf(id)%360)*Math.PI/180;
        const airborne=['pterosaur','small_flyer'].includes(type) && zone===5;
        const aquatic=type==='aquatic' && zone===6;
        const speed=.055+(seedOf(id+'speed')%30)/1000;
        const angle=phase+seconds*speed, radius=4+(seedOf(id+'r')%6);
        const x=Math.cos(angle)*radius+3, z=Math.sin(angle)*radius*.7+3;
        const y=airborne?7+Math.sin(angle*2)*1.5:aquatic?.3+Math.sin(angle)*1.6:groundHeight(zone,x,z)+.08;
        return {x,y,z,airborne,aquatic,heading:-Math.sin(angle),activity:airborne?'GLIDING':aquatic?'SWIMMING':'ROAMING'};
    }
    function createScene(T, index, paddock) {
        const p=profiles[index] || profiles[0], underwater=index===6;
        const rnd=random(seedOf(index+'|'+paddock));
        const scene=new T.Scene();
        scene.background=new T.Color(p.sky);
        scene.fog=new T.FogExp2(p.sky,underwater?.033:.015);
        const hemi=new T.HemisphereLight(index===6?0x9fd9e1:0xf1f1db, p.ground, 2.0);
        const sun=new T.DirectionalLight(index===6?0xace8f4:0xffedce,2.3);
        sun.position.set(-13,23,10); scene.add(hemi,sun);

        const plane=new T.PlaneGeometry(116,116,64,64);
        plane.rotateX(-Math.PI/2);
        const xyz=plane.attributes.position, colors=[], base=new T.Color(p.ground), fleck=new T.Color(p.detail);
        for(let i=0;i<xyz.count;i++){
            const x=xyz.getX(i),z=xyz.getZ(i);
            let height=groundHeight(index,x,z);
            if(!underwater && Math.max(Math.abs(x),Math.abs(z))>extent+2) height += Math.min(9,(Math.max(Math.abs(x),Math.abs(z))-extent-2)*.15)*(1.1+.65*Math.sin(x*.12+z*.15));
            xyz.setY(i,height);
            const color=base.clone().lerp(fleck, Math.max(0,Math.min(1,.19+.26*Math.sin(x*.53+z*.37)+rnd()*.35)));
            colors.push(color.r,color.g,color.b);
        }
        plane.setAttribute('color',new T.Float32BufferAttribute(colors,3));plane.computeVertexNormals();
        // Repeating fine-grained terrain texture adds detail at ground-level camera angles.
        const data=new Uint8Array(128*128*4);
        for(let i=0;i<data.length;i+=4){
            const v=165+Math.floor(rnd()*90);data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;
        }
        const texture=new T.DataTexture(data,128,128,T.RGBAFormat);
        texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(28,28);
        texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
        texture.generateMipmaps=true;texture.needsUpdate=true;
        const terrain=new T.Mesh(plane,new T.MeshStandardMaterial({vertexColors:true,map:texture,roughness:.96}));
        scene.add(terrain);

        // Batch repeated rocks, trees, grass and structural elements into a handful
        // of draw calls instead of creating a mesh per leaf or fence rail.
        const bank={
            rock:{geometry:new T.IcosahedronGeometry(1,0),items:[]},
            crown:{geometry:new T.IcosahedronGeometry(1,1),items:[]},
            post:{geometry:new T.CylinderGeometry(.76,1,1,8),items:[]},
            cone:{geometry:new T.ConeGeometry(1,1,8),items:[]},
            box:{geometry:new T.BoxGeometry(1,1,1),items:[]}
        };
        function shape(kind,x,y,z,sx,sy,sz,color,rx=0,ry=0,rz=0){
            bank[kind].items.push({x,y,z,sx,sy,sz,color,rx,ry,rz});
        }
        function rock(x,z,size,color=p.detail){
            const y=groundHeight(index,x,z);
            shape('rock',x,y+size*.38,z,size,size*(.5+rnd()*.7),size*(.7+rnd()*.6),color,rnd()*.6,rnd()*6,rnd()*.4);
        }
        function tree(x,z,size){
            const y=groundHeight(index,x,z), angle=rnd()*6.28;
            const h=size*(.9+rnd()*.35),wood=index===7?0x5e6463:0x705438;
            shape('post',x,y+h*.48,z,.22*size,h,.22*size,wood,0,angle,.06);
            if(index===7){
                for(let i=0;i<3;i++)shape('cone',x,y+h*(.62+i*.22),z,size*(.54-i*.12),h*.75,size*(.54-i*.12),p.green,0,angle+i);
                shape('cone',x,y+h*1.16,z,size*.25,h*.37,size*.25,0xc6d9da);
            }else{
                const clusters=index===0?7:5;
                for(let i=0;i<clusters;i++){
                    const a=i/clusters*Math.PI*2+angle,r=size*(.23+rnd()*.2);
                    const color=new T.Color(p.green).multiplyScalar(.75+rnd()*.6);
                    shape('crown',x+Math.cos(a)*r,y+h*(.8+rnd()*.27),z+Math.sin(a)*r,size*.48,size*(index===2?.20:.38),size*.45,color,rnd()*.35,a,0);
                }
            }
        }
        function clump(x,z,scale,color){
            const y=groundHeight(index,x,z);
            for(let j=0;j<4;j++) {
                const a=rnd()*Math.PI*2;
                shape('cone',x+Math.cos(a)*scale*.16,y+scale*.45,z+Math.sin(a)*scale*.16,.045*scale,scale,.09*scale,color,.27*Math.cos(a),a,.27*Math.sin(a));
            }
        }
        const pool=p.pool;
        const nearPool=(x,z,margin=1)=>pool&&Math.hypot((x-pool[0])/pool[2],(z-pool[1])/pool[3])<margin;
        const isPath=(x,z)=>Math.hypot(x-3,z-3)<11;
        for(let i=0;i<p.trees;i++){
            const a=(i/p.trees)*Math.PI*2+rnd()*.25, r=16+rnd()*8,x=Math.cos(a)*r,z=Math.sin(a)*r;
            if(nearPool(x,z,1.2))continue;
            tree(x,z,(index===0?5.5:index===7?3.8:3.4)+rnd()*3.2);
        }
        for(let i=0;i<(underwater?95:80);i++){
            const x=(rnd()-.5)*48,z=(rnd()-.5)*48;
            if(!underwater&&(nearPool(x,z,1.15)||isPath(x,z)))continue;
            rock(x,z,.35+rnd()*(index===3?3.2:1.55),index===3?[0x474748,0x69605b,0x8f7767][i%3]:p.detail);
        }
        for(let i=0;i<(index===0?650:index===2?540:index===4?580:underwater?400:index===7?120:230);i++){
            const x=(rnd()-.5)*48,z=(rnd()-.5)*48;
            if(!underwater&&nearPool(x,z,.93))continue;
            if(isPath(x,z)&&rnd()<.78)continue;
            const color=new T.Color(p.green).lerp(new T.Color(p.detail),rnd()*.40);
            clump(x,z,(underwater?1.15:.25)+rnd()*(underwater?2.6:index===4?1.1:.65),color);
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
        for(const b of Object.values(bank)){
            if(!b.items.length){b.geometry.dispose();continue;}
            const batch=new T.InstancedMesh(b.geometry,new T.MeshStandardMaterial({roughness:.84}),b.items.length);
            const dummy=new T.Object3D();
            b.items.forEach((item,i)=>{
                dummy.position.set(item.x,item.y,item.z);dummy.scale.set(item.sx,item.sy,item.sz);
                dummy.rotation.set(item.rx,item.ry,item.rz);dummy.updateMatrix();
                batch.setMatrixAt(i,dummy.matrix);batch.setColorAt(i,new T.Color(item.color));
            });
            batch.instanceMatrix.needsUpdate=true;
            batch.instanceColor.needsUpdate=true;scene.add(batch);
        }
        const ripples=[];
        if(pool||underwater){
            const water=new T.Mesh(underwater?new T.PlaneGeometry(58,58):new T.CircleGeometry(1,64),
                new T.MeshPhysicalMaterial({color:p.water,roughness:.27,metalness:.12,transparent:true,opacity:underwater?.22:.9,depthWrite:false,side:T.DoubleSide}));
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
        return {scene,hemi,sun,ripples,profile:index};
    }
    function disposeScene(scene) {
        const geometries=new Set(),materials=new Set(),textures=new Set();
        scene.traverse(obj=>{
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
    const bodySizes={longneck:9,trex:6.8,ceratopsian:5.6,stegosaur:5.5,ankylosaur:4.6,hadrosaur:5.2,spinosaurus:7,baryonyx:5.7,pterosaur:5.3,aquatic:8,raptor:3.5,frilled_raptor:3.6,flocky:3.4,tundra:5.6,small_flyer:2.8,tiny_ceratopsian:2.8,swarm:2.4};
    let view=null,unavailable=false, cameraMode='tracking',yaw=.72,zoom=1,night=false;
    function showFallback(message){
        unavailable=true;
        const canvas=document.getElementById('habitatCanvas'),old=document.getElementById('uniqueOpticCanvas');
        if(canvas)canvas.hidden=true;if(old)old.hidden=false;
        text('habitatRendererStatus',message);
        const select=document.getElementById('opticRenderMode');
        if(select){select.value='artwork';for(const option of Array.from(select.options||[]))if(option.value==='3d')option.disabled=true;}
        const controls=document.getElementById('habitatCameraControls');if(controls)controls.disabled=true;
        const hud=document.getElementById('habitatHUD');if(hud)hud.hidden=true;
    }
    function initialize(){
        const T=window.THREE,canvas=document.getElementById('habitatCanvas');
        if(!T||!canvas)throw new Error('3D engine unavailable');
        const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
        renderer.outputColorSpace=T.SRGBColorSpace;
        renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
        view={T,renderer,canvas,camera:new T.PerspectiveCamera(48,1,.1,150),world:null,key:null,creatures:new Map(),width:0,height:0};
        canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unloadHabitat();showFallback('3D context lost · artwork feed active. Reload to retry.');});
        canvas.addEventListener('pointerdown',e=>{
            if(cameraMode!=='orbit')return;
            canvas.setPointerCapture(e.pointerId);view.dragX=e.clientX;
        });
        canvas.addEventListener('pointermove',e=>{
            if(cameraMode==='orbit'&&view.dragX!==undefined){yaw+=(view.dragX-e.clientX)*.008;view.dragX=e.clientX;}
        });
        for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{view.dragX=undefined;});
    }
    function unloadHabitat(){
        if(!view?.world)return;
        disposeScene(view.world.scene);view.world=null;view.key=null;view.creatures.clear();
        view.renderer.renderLists.dispose();
    }
    function addCreature(a,s){
        const {T,world}=view;
        const shadow=new T.Mesh(new T.CircleGeometry(1,30),new T.MeshBasicMaterial({color:0x0b1817,transparent:true,opacity:.22,depthWrite:false}));
        shadow.rotation.x=-Math.PI/2;world.scene.add(shadow);
        const mat=new T.SpriteMaterial({transparent:true,alphaTest:.1,depthWrite:false,color:0xffffff});
        const sprite=new T.Sprite(mat);sprite.center.set(.5,.18);sprite.visible=false;world.scene.add(sprite);
        const entity={sprite,shadow,cell:spriteCells[s.type]??1};
        view.creatures.set(a.id,entity);return entity;
    }
    function removeCreature(entity){
        const scene=view.world.scene;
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
            const key=index+'|'+target.paddock;
            if(view.key!==key){unloadHabitat();view.world=createScene(T,index,target.paddock);view.key=key;}
            const old=document.getElementById('uniqueOpticCanvas');canvas.hidden=false;old.hidden=true;
            const width=Math.max(1,Math.min(1200,Math.round(canvas.clientWidth||600))),height=Math.max(1,Math.round(width*9/16));
            if(width!==view.width||height!==view.height){renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();view.width=width;view.height=height;}
            const residents=animals.filter(a=>a.zone===target.zone&&a.paddock===target.paddock);
            const current=new Set(residents.map(a=>a.id));
            for(const [id,entity] of view.creatures)if(!current.has(id)){removeCreature(entity);view.creatures.delete(id);}
            let focus=null;
            for(const a of residents){
                const s=speciesFor(a.speciesId);if(!s)continue;
                const e=view.creatures.get(a.id)||addCreature(a,s),pose=specimenPose(a,s.type,index,seconds);
                if(!e.sprite.material.map && animalAtlas?.complete && animalAtlas.naturalWidth){
                    const map=new T.Texture(animalAtlas);map.colorSpace=T.SRGBColorSpace;
                    // Half-texel inset avoids bleeding between neighboring atlas cells.
                    const dx=.5/animalAtlas.naturalWidth,dy=.5/animalAtlas.naturalHeight;
                    map.repeat.set(.25-2*dx,1/3-2*dy);
                    map.offset.set((e.cell%4)/4+dx,1-(Math.floor(e.cell/4)+1)/3+dy);
                    map.needsUpdate=true;e.sprite.material.map=map;e.sprite.material.needsUpdate=true;e.sprite.visible=true;
                }
                const size=(bodySizes[s.type]||4)*(stage(a)==='Adult'?1:stage(a)==='Adolescent'?.73:.47);
                e.sprite.scale.set(size,size,1);e.sprite.position.set(pose.x,pose.y,pose.z);
                e.sprite.material.color.set(a.trait==='Bioluminescent Chromatophores'?0xb3ffe4:0xffffff);
                e.shadow.visible=!pose.aquatic&&!pose.airborne;
                e.shadow.position.set(pose.x,groundHeight(index,pose.x,pose.z)+.045,pose.z);
                e.shadow.scale.set(size*.35,size*.14,1);
                if(a.id===target.id)focus={pose,size};
            }
            const {pose,size}=focus||{pose:{x:3,y:0,z:3},size:4};
            const water=index===6;
            const center=new T.Vector3(pose.x,pose.y+size*.3,pose.z);
            if(cameraMode==='tracking'){
                const d=(size*1.9+7)/zoom;
                camera.position.set(center.x+Math.sin(yaw)*d,water?Math.min(5.8,center.y+1.7):center.y+Math.max(2,d*.26),center.z+Math.cos(yaw)*d);
                camera.lookAt(center);
            }else if(cameraMode==='orbit'){
                const d=(size*2+12)/zoom;
                camera.position.set(center.x+Math.sin(yaw)*d,water?Math.min(5.8,center.y+2):center.y+d*.42,center.z+Math.cos(yaw)*d);
                camera.lookAt(center);
            }else if(cameraMode==='overview'){
                camera.position.set(15/zoom,water?15/zoom:36/zoom,22/zoom);camera.lookAt(0,water?-2:0,0);
            }else{
                camera.position.set(17/zoom,water?3.7:13/zoom,23/zoom);camera.lookAt(0,water?-1:0,0);
            }
            for(const ripple of view.world.ripples){
                ripple.mesh.scale.setScalar(ripple.size*(.9+.14*Math.sin(seconds*1.3+ripple.phase)));
                ripple.mesh.material.opacity=.1+.06*Math.sin(seconds*1.3+ripple.phase);
            }
            view.world.hemi.intensity=night?.44:2;
            view.world.sun.intensity=night?.18:2.3;
            canvas.classList.toggle('night-optics',night);
            renderer.render(view.world.scene,camera);
            setStatus('habitatRendererStatus',profiles[index].name+' · '+residents.length+' resident'+(residents.length===1?'':'s')+' · '+(night?'LOW-LIGHT SIM':'3D CAMERA'));
            setStatus('habitatActivity',pose.activity||'OBSERVING');
            return true;
        }catch(error){
            console.warn('Habitat 3D unavailable:',error);
            unloadHabitat();showFallback('3D unavailable · switched to original artwork.');
            return false;
        }
    }
    function setCamera(mode){if(['tracking','fixed','orbit','overview'].includes(mode))cameraMode=mode;}
    function rotate(step){yaw+=step;cameraMode='orbit';const select=document.getElementById('habitatCameraMode');if(select)select.value='orbit';}
    function setZoom(value){const n=Number(value);if(Number.isFinite(n))zoom=Math.max(.7,Math.min(1.65,n));}
    function setNight(enabled){night=Boolean(enabled);}
    return {profiles,seedOf,groundHeight,specimenPose,createScene,disposeScene,draw,unloadHabitat,setCamera,rotate,setZoom,setNight};
})();
