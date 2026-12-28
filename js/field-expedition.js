// Local expedition terrain and first-person exploration. One permit, one board:
// the explorer only selects existing stratigraphy tiles from within reach.
const FieldTerrain=(()=>{
    const width=116,depth=108,limits={minX:-57,maxX:57,minZ:-51,maxZ:53},radius=.48,reach=5.8,spacing=2;
    const profiles=Object.freeze({
        verdant:{sky:0xa6c9ba,ground:0x63794a,rock:0x776f54,water:0x538b77,surface:0,trees:true,foliage:0,amplitude:1.05},
        cinder:{sky:0xd2ae8a,ground:0xa16a46,rock:0x8e5a45,water:0x8a8171,surface:3,trees:false,foliage:3,amplitude:1.7},
        tidal:{sky:0xb4d6de,ground:0xb8ae87,rock:0x838b83,water:0x428b9d,surface:5,trees:false,foliage:4,amplitude:.7},
        frost:{sky:0xd2e4ee,ground:0xc1d4d9,rock:0x8fadb5,water:0x77a5c0,surface:7,trees:true,foliage:5,amplitude:1.1},
        sky:{sky:0xb6cddd,ground:0x978b64,rock:0x766f65,water:0x5b8391,surface:3,trees:false,foliage:3,amplitude:1.85},
        amber:{sky:0xbac8a4,ground:0x9d854f,rock:0x77654a,water:0x638d76,surface:0,trees:true,foliage:0,amplitude:.95}
    });
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),normalize=a=>Math.atan2(Math.sin(a),Math.cos(a)),cache=new Map();
    function layout(permit){
        const key=permit.site+'|'+permit.id;if(cache.has(key))return cache.get(key);
        const profile=profiles[permit.site];if(!profile)throw Error('Unknown field region');
        const random=(i,c)=>Expeditions.unit(permit.id,permit.site,i,c);
        const tiles=Array.from({length:30},(_,i)=>({i,x:-42.5+(i%6)*17+(random(i,31)-.5)*1.5,z:-38+Math.floor(i/6)*17+(random(i,32)-.5)*1.5,r:2.15}));
        const solids=[];
        // Dense visual scenery lives around the walkable survey lanes. Each
        // collidable prop uses the very same radius in render and movement.
        for(let i=0;i<220&&solids.length<34;i++){
            const x=-55+110*random(i,33),z=-49+90*random(i,34),r=1.1+1.75*random(i,35);
            if(permit.site==='tidal'&&x<-48||Math.hypot(x,z-48)<8||tiles.some(t=>Math.hypot(t.x-x,t.z-z)<t.r+r+2.6)||solids.some(t=>Math.hypot(t.x-x,t.z-z)<t.r+r+2.8))continue;
            solids.push({x,z,r,tree:profile.trees&&random(i,36)<.64,h:2.6+random(i,37)*4.3,yaw:random(i,38)*Math.PI*2});
        }
        // Camp shelters are real solid objects, with a clear central exit.
        solids.push({x:-7,z:47,r:3.7,camp:true},{x:7,z:47,r:3.7,camp:true});
        const l={key,site:permit.site,id:permit.id,profile,tiles,solids};
        cache.set(key,l);while(cache.size>12)cache.delete(cache.keys().next().value);return l;
    }
    function height(l,x,z){
        const a=l.profile.amplitude,seed=l.id*.73;
        let y=a*(.48*Math.sin(x*.061+seed)*Math.cos(z*.085)+.26*Math.sin(x*.13+z*.095+seed)+.2*Math.cos(z*.18-x*.025));
        if(l.site==='tidal')y-=4.8*clamp((-x-51)/14,0,1);
        // Surrounding ridges provide real topography outside the survey envelope.
        if(['cinder','sky','frost'].includes(l.site))y+=Math.pow(clamp((Math.max(Math.abs(x)-56,Math.abs(z)-52))/12,0,1),1.5)*(l.site==='sky'?8:5);
        return y;
    }
    function canWalk(l,x,z){
        if(!Number.isFinite(x)||!Number.isFinite(z)||x<limits.minX||x>limits.maxX||z<limits.minZ||z>limits.maxZ||l.site==='tidal'&&x<-50.5)return false;
        return !l.solids.some(o=>(x-o.x)**2+(z-o.z)**2<(o.r+radius)**2)&&!l.tiles.some(t=>(x-t.x)**2+(z-t.z)**2<(t.r+radius)**2);
    }
    function segment(l,a,b){const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.32));for(let i=0;i<=n;i++){const f=i/n;if(!canWalk(l,a.x+(b.x-a.x)*f,a.z+(b.z-a.z)*f))return false;}return true;}
    function move(l,p,dx,dz){
        if(![dx,dz,p.x,p.z].every(Number.isFinite))return {...p};
        const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.34));let x=p.x,z=p.z;
        for(let i=0;i<n;i++){const tx=x+dx/n,tz=z+dz/n;if(canWalk(l,tx,tz)){x=tx;z=tz;}else{if(canWalk(l,tx,z))x=tx;if(canWalk(l,x,tz))z=tz;}}
        return {x,z,yaw:normalize(p.yaw||0)};
    }
    function validPosition(a,p){return Boolean(p&&[p.x,p.z,p.yaw].every(Number.isFinite)&&Math.abs(p.yaw)<=Math.PI+1e-8&&canWalk(layout(a),p.x,p.z));}
    function nearby(l,p){let best=-1,d=reach;for(const t of l.tiles){const n=Math.hypot(p.x-t.x,p.z-t.z);if(n<=d){d=n;best=t.i;}}return best;}
    function route(l,start,index){
        if(!Number.isInteger(index)||index<0||index>=l.tiles.length||!canWalk(l,start.x,start.z))return null;
        if(nearby(l,start)===index)return [];
        const t=l.tiles[index],w=57,h=52,point=i=>({x:-56+i%w*spacing,z:-50+Math.floor(i/w)*spacing});
        let origin=-1,best=Infinity;
        // Connect the real saved position to a nearby walkable grid point.
        const cx=Math.round((start.x+56)/spacing),cz=Math.round((start.z+50)/spacing);
        for(let z=Math.max(0,cz-3);z<=Math.min(h-1,cz+3);z++)for(let x=Math.max(0,cx-3);x<=Math.min(w-1,cx+3);x++){const i=z*w+x,p=point(i),d=Math.hypot(p.x-start.x,p.z-start.z);if(d<best&&segment(l,start,p)){origin=i;best=d;}}
        if(origin<0)return null;
        // Cache the collision-tested grid edges once per permit; subsequent
        // assisted walks only search this compact graph.
        if(!l.nav){
            const links=Array.from({length:w*h},()=>[]);
            for(let i=0;i<w*h;i++){const p=point(i);if(!canWalk(l,p.x,p.z))continue;
                for(const k of [i%w<w-1?i+1:-1,i<(h-1)*w?i+w:-1])if(k>=0&&segment(l,p,point(k))){links[i].push(k);links[k].push(i);}
            }l.nav=links;
        }
        const prev=new Int32Array(w*h);prev.fill(-2);prev[origin]=-1;const queue=[origin];let goal=-1;
        for(let j=0;j<queue.length;j++){const i=queue[j],p=point(i);if(Math.hypot(p.x-t.x,p.z-t.z)<=reach-.45&&nearby(l,p)===index){goal=i;break;}
            for(const k of l.nav[i])if(prev[k]===-2){prev[k]=i;queue.push(k);}
        }
        if(goal<0)return null;const raw=[];for(let q=goal;q>=0;q=prev[q])raw.push(point(q));raw.reverse();
        // Remove grid corners only if each swept segment remains clear.
        const path=[];let last={x:start.x,z:start.z},i=0;
        while(i<raw.length){let j=i;while(j+1<raw.length&&segment(l,last,raw[j+1]))j++;if(Math.hypot(last.x-raw[j].x,last.z-raw[j].z)>.02){path.push(raw[j]);last=raw[j];}i=j+1;}
        return path;
    }
    return {profiles,width,depth,limits,reach,layout,height,canWalk,segment,move,validPosition,nearby,route,normalize};
})();
const FieldExplorer=(()=>{
    let mode='grid',view=null,frame=null,last=0,path=[],pressed=new Set(),pitch=-.05,drag=null,dirty=false,lastSave=0,quality='medium',permitKey=null,failed=false;
    const canvas=()=>byId('fieldCanvas'),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
    const active=()=>expeditionState.active;
    function createWorld(T,l,qualityName='medium'){
        const q=EnvironmentPBR.presets[EnvironmentPBR.validQuality(qualityName)],p=l.profile,scene=new T.Scene();
        scene.fog=new T.FogExp2(p.sky,l.site==='verdant'||l.site==='amber'?.010:.0065);
        const light=EnvironmentPBR.lighting(T,scene,p,l.site==='frost'?7:l.site==='cinder'?3:l.site==='tidal'?5:0,q);
        light.sun.position.set(-42,74,35);light.sun.target.position.set(0,0,-8);
        if(light.sun.castShadow){Object.assign(light.sun.shadow.camera,{left:-62,right:62,top:62,bottom:-62,near:1,far:170});light.sun.shadow.camera.updateProjectionMatrix();}
        const ground=new T.PlaneGeometry(164,146,Math.max(54,q.groundSegments),Math.max(50,q.groundSegments)).rotateX(-Math.PI/2),pos=ground.attributes.position,colors=[];
        for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);pos.setY(i,FieldTerrain.height(l,x,z));const tint=new T.Color(p.ground).multiplyScalar(.79+.18*Math.sin(x*.21+z*.09)**2+.18*Math.cos(x*.085-z*.16)**2);colors.push(tint.r,tint.g,tint.b);}
        ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));ground.computeVertexNormals();
        const terrain=new T.Mesh(ground,EnvironmentPBR.surfaceMaterial(T,p.surface,q,30,{vertexColors:true,color:0xffffff}));terrain.name='Regional dig terrain';terrain.receiveShadow=Boolean(q.shadow);scene.add(terrain);
        const rockMat=EnvironmentPBR.surfaceMaterial(T,3,q,1,{color:p.rock}),woodMat=EnvironmentPBR.surfaceMaterial(T,8,q,2,{color:0x9b8868}),digMat=EnvironmentPBR.surfaceMaterial(T,l.site==='frost'?7:l.site==='tidal'?5:0,q,1,{color:l.site==='frost'?0xb9ccd4:0xaa8561});
        const tentMat=new T.MeshStandardMaterial({color:0xc6bd9e,roughness:.96,side:T.DoubleSide}),frameMat=new T.MeshStandardMaterial({color:0x615a45,roughness:.83});
        const dummy=new T.Object3D(),windMaterials=[],foliage=[],rock=[],trunks=[],mesh=(geometry,material,x,y,z)=>{const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=Boolean(q.shadow);m.receiveShadow=Boolean(q.shadow);scene.add(m);return m;};
        function prop(o,i){
            const y=FieldTerrain.height(l,o.x,o.z);
            if(o.camp){const g=new T.CylinderGeometry(2.6,2.6,4.8,3,1,false);g.rotateZ(Math.PI/2);g.rotateY(Math.PI/2);const tent=mesh(g,tentMat,o.x,y+1.6,o.z);tent.rotation.y=Math.PI/6;mesh(new T.BoxGeometry(4.3,.16,4.4),frameMat,o.x,y+.05,o.z);return;}
            if(o.tree){trunks.push({x:o.x,y:y+o.h*.48,z:o.z,sx:o.r*.32,sy:o.h,sz:o.r*.32,r:o.yaw});for(let j=0;j<q.leafCards;j++)foliage.push({x:o.x,y:y+o.h*.79,z:o.z,sx:o.r*2.2,sy:o.h*.81,sz:1,r:o.yaw+j*Math.PI/q.leafCards});}
            else rock.push({x:o.x,y:y+o.r*.44,z:o.z,sx:o.r*.98,sy:o.r*(.7+Expeditions.unit(l.id,l.site,i,44)*.72),sz:o.r*.9,r:o.yaw});
        }
        l.solids.forEach(prop);
        // Layered cliff and forest silhouettes well outside the walking bounds.
        for(let i=0;i<86;i++){const edge=i%4,x=edge<2?(edge===0?-1:1)*(61+Expeditions.unit(l.id,l.site,i,45)*16):-74+148*Expeditions.unit(l.id,l.site,i,45),z=edge>=2?(edge===2?-1:1)*(57+Expeditions.unit(l.id,l.site,i,46)*12):-69+138*Expeditions.unit(l.id,l.site,i,46);
            if(l.site==='tidal'&&x<-53)continue;const r=2.8+Expeditions.unit(l.id,l.site,i,47)*3.7,h=4.7+r*.9;prop({x,z,r,h,tree:p.trees&&i%4!==0,yaw:i*.91},i+500);}
        // Ground cover only, not extra collision shapes. Avoid excavation markers
        // and the camp. Atlas alpha-card foliage remains instanced on every preset.
        for(let i=0,n=Math.floor(960*q.plantDensity);i<n;i++){const x=-58+116*Expeditions.unit(l.id,l.site,i,48),z=-52+104*Expeditions.unit(l.id,l.site,i,49);if(l.site==='tidal'&&x<-50||l.tiles.some(t=>Math.hypot(t.x-x,t.z-z)<3.3)||Math.hypot(x,z-48)<8)continue;const h=(l.site==='frost'?.35:.6)+Expeditions.unit(l.id,l.site,i,50)*.65;for(let j=0;j<q.plantCards;j++)foliage.push({x,y:FieldTerrain.height(l,x,z)+h*.4,z,sx:h*1.2,sy:h,sz:1,r:i*.82+j*Math.PI/q.plantCards,ground:true});}
        function batch(name,geometry,material,items,shadow=false){if(!items.length){geometry.dispose();material.dispose();return null;}const b=new T.InstancedMesh(geometry,material,items.length);b.name=name;items.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.scale.set(v.sx,v.sy,v.sz);dummy.rotation.set(0,v.r||0,0);dummy.updateMatrix();b.setMatrixAt(i,dummy.matrix);});b.instanceMatrix.needsUpdate=true;b.castShadow=Boolean(q.shadow&&shadow);b.receiveShadow=Boolean(q.shadow);scene.add(b);return b;}
        if(rock.length)batch('Sedimentary rock outcrops',new T.IcosahedronGeometry(1,1),rockMat,rock,true);else rockMat.dispose();
        if(trunks.length)batch('Field tree trunks',new T.CylinderGeometry(.54,1,1,9),woodMat,trunks,true);else woodMat.dispose();
        for(const ground of [false,true]){const items=foliage.filter(o=>Boolean(o.ground)===ground);if(!items.length)continue;const m=EnvironmentPBR.foliageMaterial(T,ground?p.foliage===5?3:2:p.foliage,q);batch(ground?'Field grasses and ferns':'Field foliage canopy',new T.PlaneGeometry(1,1),m,items,!ground);windMaterials.push(m);}
        let waterMap=null;
        if(l.site==='tidal'){const m=EnvironmentPBR.waterMaterial(T,p,false,q);waterMap=m.normalMap;const water=mesh(new T.PlaneGeometry(36,146).rotateX(-Math.PI/2),m,-70,-.64,0);water.name='Tidal coastline';}
        const ringGeo=new T.RingGeometry(2.33,2.48,32).rotateX(-Math.PI/2),moundGeo=new T.CylinderGeometry(1.4,2.10,.7,9),stakeGeo=new T.CylinderGeometry(.045,.055,.77,7),findGeo=new T.IcosahedronGeometry(.62,1);
        const status=Object.fromEntries([['unknown',0xc9b593],['promising',0xeccb72],['low',0x87afc1],['complete',0x85b5a0],['selected',0xe7f1ca]].map(([k,color])=>[k,new T.MeshBasicMaterial({color,side:T.DoubleSide})]));
        const deposits=Object.fromEntries([['fossil',0xdbd0b5],['amber',0xe1a23b],['artifact',0xbab4a6],['empty',0x554e43],['blueprint',0x7eb7d7]].map(([k,color])=>[k,new T.MeshStandardMaterial({color,roughness:.58,metalness:.15})]));
        const markers=l.tiles.map(t=>{const y=FieldTerrain.height(l,t.x,t.z),ring=mesh(ringGeo,status.unknown,t.x,y+.105,t.z),mound=mesh(moundGeo,digMat,t.x,y+.3,t.z),stake=mesh(stakeGeo,status.unknown,t.x+2.18,y+.40,t.z),found=mesh(findGeo,deposits.fossil,t.x,y+.32,t.z);found.visible=false;return {ring,mound,stake,found,y};});
        // Include otherwise-unused shared materials in disposal via a single
        // invisible group; the renderer never draws the placeholders.
        const resources=new T.Group();resources.visible=false;for(const mat of [...Object.values(status),...Object.values(deposits)])resources.add(new T.Mesh(findGeo,mat));scene.add(resources);
        const world={scene,...light,markers,status,deposits,windMaterials,waterMap,layout:l,profile:l.site==='tidal'?5:0,quality:qualityName};
        return world;
    }
    function updateWorld(w,a,target=-1){
        const tiles=Expeditions.board(a,baseSpecies,speciesCollection);
        w.markers.forEach((m,i)=>{const t=tiles[i],steps=a.steps[i],done=steps===t.depth,seen=Expeditions.surveyed(a,i),state=i===target?'selected':done?'complete':seen?(t.kind==='empty'?'low':'promising'):'unknown';
            m.ring.material=m.stake.material=w.status[state];m.mound.visible=!done;m.mound.scale.y=Math.max(.19,1-steps*.29);m.mound.position.y=m.y+.30*m.mound.scale.y;
            m.found.visible=done&&t.kind!=='empty';m.found.material=w.deposits[t.blueprint?'blueprint':t.kind];m.found.scale.set(t.kind==='fossil'?1.55:.8,t.kind==='fossil'?.4:.75,.7);
        });
    }
    function sync(){
        const a=active(),panel=byId('fieldExplorePanel'),grid=byId('fieldGrid');if(!panel||!grid)return;
        const isField=byId('miningScreen')?.classList.contains('active')&&!byId('fieldPanel').hidden;
        byId('fieldExploreMode').disabled=!a;byId('fieldExploreMode').setAttribute('aria-pressed',String(mode==='explore'));byId('fieldGridMode').setAttribute('aria-pressed',String(mode==='grid'));
        if(!a||!isField){close();panel.hidden=true;grid.hidden=false;return;}
        if(mode!=='explore'){close();panel.hidden=true;grid.hidden=false;return;}
        panel.hidden=false;grid.hidden=true;
        const key=a.site+'|'+a.id;
        if(view&&view.key===key){updateWorld(view.world,a,view.target);updateHUD();return;}
        if(view)close();if(failed&&permitKey===key){mode='grid';panel.hidden=true;grid.hidden=false;return;}permitKey=key;
        let renderer=null,world=null;
        try{
            if(typeof THREE==='undefined')throw Error('3D renderer unavailable');
            quality=EnvironmentPBR.loadQuality();const T=THREE,q=EnvironmentPBR.presets[quality];renderer=new T.WebGLRenderer({canvas:canvas(),antialias:quality!=='low',alpha:false,powerPreference:'high-performance'});
            renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,q.dpr));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
            if(renderer.shadowMap){renderer.shadowMap.enabled=Boolean(q.shadow);renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;}
            const camera=new T.PerspectiveCamera(66,1,.12,220);world=createWorld(T,FieldTerrain.layout(a),quality);
            view={key,renderer,camera,world,target:-1,w:0,h:0};last=0;path=[];pressed.clear();pitch=-.09;dirty=false;lastSave=0;failed=false;
            const select=byId('fieldWalkTarget');select.innerHTML='';for(const t of world.layout.tiles){const o=document.createElement('option');o.value=String(t.i);o.textContent='Survey marker '+String(t.i+1).padStart(2,'0');select.appendChild(o);}
            updateWorld(world,a);updateHUD();schedule();text('fieldExploreStatus','Drag to look · WASD to walk · select a marker for assisted walking.');
        }catch(e){console.warn('Expedition 3D unavailable:',e);if(view)close();else{if(world)Habitat3D.disposeScene(world.scene);renderer?.dispose?.();}failed=true;mode='grid';panel.hidden=true;grid.hidden=false;byId('fieldExploreMode').setAttribute('aria-pressed','false');byId('fieldGridMode').setAttribute('aria-pressed','true');text('fieldExploreStatus','3D unavailable. Your permit remains playable on the grid.');fieldNotice('3D exploration unavailable on this device. Continue on the same excavation grid.');}
    }
    function setMode(next){if(!['grid','explore'].includes(next)||next==='explore'&&!active())return;mode=next;if(next==='explore')failed=false;sync();}
    function schedule(){if(view&&frame===null)frame=requestAnimationFrame(render);}
    function updateHUD(){
        const a=active();if(!view||!a)return;const l=view.world.layout,tiles=Expeditions.board(a,baseSpecies,speciesCollection),near=FieldTerrain.nearby(l,a.position),tile=near>=0?tiles[near]:null;
        let message=near<0?'Walk to within 5.8 m of a survey marker.':'Marker '+String(near+1).padStart(2,'0')+' · '+(a.steps[near]===tile.depth?'Recovered':Expeditions.surveyed(a,near)?tile.kind==='empty'?'Low signal':'Promising deposit':a.steps[near]?'Layer '+a.steps[near]:'Unsurveyed');
        if(path.length)message+=' · Walking to marker '+(view.target+1);text('fieldNearby',message);
        const b=byId('fieldInteract');b.disabled=near<0||!tile||(fieldTool==='survey'?(a.scans.includes(near)||a.scans.length>=Expeditions.scanBudget(a)):a.steps[near]===tile.depth);text('fieldInteract',fieldTool==='survey'?'Survey nearby marker':'Excavate next layer');
        const map=byId('fieldMiniMap'),ctx=map?.getContext('2d');if(!ctx)return;const w=map.width,h=map.height,point=(x,z)=>[(x+58)/116*w,(z+54)/108*h];
        ctx.fillStyle='#192820';ctx.fillRect(0,0,w,h);for(const o of l.solids){const [x,z]=point(o.x,o.z);ctx.fillStyle='#697368';ctx.beginPath();ctx.arc(x,z,Math.max(2,o.r/116*w),0,Math.PI*2);ctx.fill();}
        for(const t of l.tiles){const [x,z]=point(t.x,t.z),v=a.steps[t.i],b=Expeditions.surveyed(a,t.i),data=tiles[t.i];ctx.fillStyle=v===data.depth?'#83b7a0':b?(data.kind==='empty'?'#87afc1':'#eaca76'):'#bba98b';ctx.beginPath();ctx.arc(x,z,5,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f1f3df';ctx.font='10px sans-serif';ctx.fillText(String(t.i+1),x+6,z+3);}
        if(path.length){ctx.strokeStyle='#d8e8b0';ctx.lineWidth=1.5;ctx.beginPath();let [x,z]=point(a.position.x,a.position.z);ctx.moveTo(x,z);for(const p of path){[x,z]=point(p.x,p.z);ctx.lineTo(x,z);}ctx.stroke();}
        const [x,z]=point(a.position.x,a.position.z);ctx.fillStyle='#fff5a2';ctx.beginPath();ctx.moveTo(x+Math.sin(a.position.yaw)*10,z-Math.cos(a.position.yaw)*10);ctx.lineTo(x+Math.sin(a.position.yaw+2.4)*7,z-Math.cos(a.position.yaw+2.4)*7);ctx.lineTo(x+Math.sin(a.position.yaw-2.4)*7,z-Math.cos(a.position.yaw-2.4)*7);ctx.closePath();ctx.fill();
    }
    function render(now=0){
        frame=null;const a=active();if(!view||!a)return;
        if(document.hidden){last=0;pressed.clear();path=[];schedule();return;}
        const dt=last?clamp((now-last)/1000,0,.08):0,lastRender=view.lastRender||0;last=now;
        let p=a.position,dx=0,dz=0,moving=false;
        if(pressed.has('turnleft')||pressed.has('turnright')){p.yaw=FieldTerrain.normalize(p.yaw+(Number(pressed.has('turnright'))-Number(pressed.has('turnleft')))*dt*1.7);dirty=true;}
        const f=Number(pressed.has('forward'))-Number(pressed.has('back')),s=Number(pressed.has('right'))-Number(pressed.has('left'));
        if(f||s){path=[];const n=Math.hypot(f,s)||1;dx=(f*Math.sin(p.yaw)+s*Math.cos(p.yaw))/n*dt*5.8;dz=(-f*Math.cos(p.yaw)+s*Math.sin(p.yaw))/n*dt*5.8;}
        else if(path.length){const t=path[0],d=Math.hypot(t.x-p.x,t.z-p.z),step=Math.min(d,dt*7.6);if(d<.055)path.shift();else{dx=(t.x-p.x)/d*step;dz=(t.z-p.z)/d*step;p.yaw=FieldTerrain.normalize(Math.atan2(dx,-dz));}}
        if(dx||dz){const next=FieldTerrain.move(view.world.layout,p,dx,dz);moving=Math.hypot(next.x-p.x,next.z-p.z)>.0001;Object.assign(p,next);dirty=dirty||moving;if(!moving&&path.length)path=[];}
        if(dirty&&now-lastSave>2200){saveGame();dirty=false;lastSave=now;}
        if(now-lastRender>=32||!view.lastRender){
            const c=canvas(),w=c.clientWidth||960,h=c.clientHeight||540;if(w!==view.w||h!==view.h){view.renderer.setSize(w,h,false);view.camera.aspect=w/h;view.camera.updateProjectionMatrix();view.w=w;view.h=h;}
            const y=FieldTerrain.height(view.world.layout,p.x,p.z)+1.74;view.camera.position.set(p.x,y,p.z);view.camera.lookAt(p.x+Math.sin(p.yaw)*Math.cos(pitch)*12,y+Math.sin(pitch)*12,p.z-Math.cos(p.yaw)*Math.cos(pitch)*12);
            EnvironmentPBR.animate(view.world,now/1000,false,{T:THREE,camera:view.camera,fogDensity:view.world.layout.site==='verdant'||view.world.layout.site==='amber'?.010:.0065,fogColor:view.world.layout.profile.sky,backgroundColor:view.world.layout.profile.sky});view.renderer.render(view.world.scene,view.camera);view.lastRender=now;
            if(moving||path.length||now-(view.lastHud||0)>200){updateHUD();view.lastHud=now;}
        }schedule();
    }
    function walkTo(value=byId('fieldWalkTarget')?.value){if(!view||!active()||value===''||!Number.isInteger(Number(value)))return false;const i=Number(value),route=FieldTerrain.route(view.world.layout,active().position,i);if(route===null){text('fieldExploreStatus','Cannot reach that marker. Try another or use the excavation grid.');return false;}path=route;view.target=i;updateWorld(view.world,active(),i);updateHUD();return true;}
    function interact(){if(!view||!active())return false;const i=FieldTerrain.nearby(view.world.layout,active().position);if(i<0)return false;return fieldTile(i);}
    function nudge(direction){if(!view||!active())return;const p=active().position;if(direction.startsWith('turn'))p.yaw=FieldTerrain.normalize(p.yaw+(direction==='turnleft'?-.28:.28));else{const f=direction==='forward'?1:direction==='back'?-1:0,s=direction==='right'?1:direction==='left'?-1:0;Object.assign(p,FieldTerrain.move(view.world.layout,p,(f*Math.sin(p.yaw)+s*Math.cos(p.yaw))*2,(-f*Math.cos(p.yaw)+s*Math.sin(p.yaw))*2));}dirty=true;path=[];updateHUD();}
    function input(e,down){const k={w:'forward',s:'back',a:'left',d:'right',arrowup:'forward',arrowdown:'back',arrowleft:'turnleft',arrowright:'turnright'}[String(e.key).toLowerCase()];if(k){e.preventDefault();if(down)pressed.add(k);else pressed.delete(k);}else if(down&&String(e.key).toLowerCase()==='e'){e.preventDefault();if(!e.repeat)interact();}}
    function press(k,e){if(!view)return;e?.preventDefault?.();e?.currentTarget?.setPointerCapture?.(e.pointerId);pressed.add(k);}
    function release(k){pressed.delete(k);}
    function down(e){if(!view)return;canvas()?.focus?.();canvas()?.setPointerCapture?.(e.pointerId);drag={x:e.clientX,y:e.clientY};}
    function pointerMove(e){if(!drag||!view||!active())return;const p=active().position;p.yaw=FieldTerrain.normalize(p.yaw+(e.clientX-drag.x)*.005);pitch=clamp(pitch-(e.clientY-drag.y)*.004,-.74,.57);drag={x:e.clientX,y:e.clientY};dirty=true;path=[];}
    function close(){
        if(frame!==null)cancelAnimationFrame(frame);frame=null;pressed.clear();path=[];drag=null;last=0;
        if(view){Habitat3D.disposeScene(view.world.scene);view.renderer.dispose();view=null;if(dirty){dirty=false;saveGame();}}
    }
    function contextLost(e){e?.preventDefault?.();close();failed=true;mode='grid';sync();fieldNotice('3D context lost. Your saved permit is available on the excavation grid.');}
    return {createWorld,updateWorld,sync,setMode,walkTo,interact,nudge,input,press,release,down,pointerMove,up:()=>drag=null,blur:()=>pressed.clear(),close,contextLost,isOpen:()=>Boolean(view),mode:()=>mode};
})();
