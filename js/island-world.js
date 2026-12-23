// v10.1 — Island development scene. This view renders the saved visitor parcels,
// not the separately simulated wildlife paddocks. No additional save state.
const IslandWorld = (() => {
    const districts = Object.freeze([
        {name:'Canopy',x:-102,z:-48,color:0x537d43,ground:5.6,trees:1},
        {name:'Security',x:-102,z:48,color:0x81816b,ground:5.2,trees:.34},
        {name:'Savannah',x:-34,z:-48,color:0xa6a16b,ground:6.2,trees:.33},
        {name:'Volcanic',x:34,z:-48,color:0x70625b,ground:7.8,trees:.18},
        {name:'Wetlands',x:-34,z:48,color:0x62886b,ground:4.8,trees:.77},
        {name:'Aviary',x:34,z:48,color:0x8b9a70,ground:6.8,trees:.6},
        {name:'Lagoon',x:102,z:48,color:0x8da886,ground:4.9,trees:.45},
        {name:'Tundra',x:102,z:-48,color:0xc4d2d0,ground:8.8,trees:.42}
    ]);
    const SPACING=10.4, TILE=9.65, SIZE_X=420,SIZE_Z=285, SEA=0;
    const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
    const mix=(a,b,t)=>a+(b-a)*t;
    const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const valid=(z,i)=>Number.isInteger(z)&&z>=0&&z<8&&Number.isInteger(i)&&i>=0&&i<16;
    function parcel(z,i){if(!valid(z,i))return null;const d=districts[z];return {x:d.x+(i%4-1.5)*SPACING,z:d.z+(Math.floor(i/4)-1.5)*SPACING,y:d.ground,district:z,tile:i};}
    const allParcels=Object.freeze(districts.flatMap((_,z)=>Array.from({length:16},(_,i)=>Object.freeze(parcel(z,i)))));
    function coastal(x,z){
        const a=Math.atan2(z/116,x/172),r=Math.hypot(x/172,z/116);
        const outline=1+.068*Math.sin(a*5+.8)+.044*Math.cos(a*9-.5)+.025*Math.sin(a*14);
        return (outline-r)*45;
    }
    function districtAt(x,z){let result=0,dist=Infinity;districts.forEach((d,i)=>{const d2=(x-d.x)**2+(z-d.z)**2;if(d2<dist){dist=d2;result=i;}});return result;}
    function height(x,z){
        const coast=coastal(x,z),land=smooth(-3,13,coast);
        let h=clamp(coast*.62,-19,7)+land*(1.25*Math.sin(x*.062+z*.047)+1.4*Math.cos(z*.07-x*.02)+.55*Math.sin(x*.31+z*.15));
        // Broader ridge and glacial peak, with a basin and estuary. Parcel pads
        // are blended into their surroundings so architecture always sits flush.
        h+=32*Math.exp(-((x-37)**2/450+(z+83)**2/220))*land;
        h+=38*Math.exp(-((x-85)**2/450+(z+79)**2/210))*land;
        h+=15*Math.exp(-((x+100)**2/780+(z+78)**2/420))*land;
        h+=10*Math.exp(-((x-33)**2/420+(z-83)**2/350))*land;
        const lakeAngle=Math.atan2(z/23,(x+1)/33),lake=Math.hypot((x+1)/33,z/23)/(1+.12*Math.sin(lakeAngle*3+.3)+.07*Math.cos(lakeAngle*5));
        h=mix(-5.6+3.4*lake*lake,h,smooth(.74,1.30,lake));
        // A narrow, meandering tidal river links the inland lagoon to the coast.
        // Blending the pads below keeps every visitor plot buildable.
        if(z>12){const riverX=1+3.9*Math.sin(z*.057)+.04*(z-20),w=6.2+1.2*Math.sin(z*.11),dist=Math.abs(x-riverX)/w;
            const strength=smooth(12,24,z)*(1-smooth(.60,1.48,dist));h=mix(h,-3.0+1.6*dist*dist,strength);}

        const estuary=Math.hypot((x-145)/25,(z-44)/30);
        h=mix(-7+4.5*estuary*estuary,h,smooth(.75,1.27,estuary));
        for(const d of districts){
            const dist=Math.max(Math.abs(x-d.x),Math.abs(z-d.z));
            const blend=1-smooth(21.5,30,dist);
            if(blend>0)h=mix(h,d.ground,blend);
        }
        return h;
    }
    function nearParcel(x,z,margin=3){return districts.some(d=>Math.max(Math.abs(x-d.x),Math.abs(z-d.z))<21+margin);}
    let cachedColorEngine=null,biomeColors=null;
    function tint(T,x,z,h=height(x,z)){
        if(cachedColorEngine!==T){cachedColorEngine=T;biomeColors=districts.map(d=>new T.Color(d.color));}
        if(h<.6)return new T.Color(0xb9ab87);
        if(h<2.5)return new T.Color(0xcdbb91).lerp(new T.Color(districts[districtAt(x,z)].color),smooth(.6,2.5,h));
        const c=new T.Color();let sum=0;
        for(const d of districts){const w=1/Math.pow(1200+(x-d.x)**2+(z-d.z)**2,2.1);sum+=w;}
        c.setRGB(0,0,0);for(let i=0;i<districts.length;i++){const d=districts[i],w=1/Math.pow(1200+(x-d.x)**2+(z-d.z)**2,2.1)/sum,base=biomeColors[i];c.r+=base.r*w;c.g+=base.g*w;c.b+=base.b*w;}
        const dominant=districtAt(x,z);
        if(h>12&&dominant===7)c.lerp(new T.Color(0xdce4e5),smooth(12,24,h));
        else if(h>13)c.lerp(new T.Color(dominant===3?0x66625d:0x8c8872),smooth(13,28,h));
        return c.multiplyScalar(.89+.12*Math.sin(x*.26+z*.21)+.08*Math.cos(x*.41-z*.34));
    }
    function vegetation(quality='medium'){
        const limit={low:620,medium:1250,high:1900,ultra:2600}[quality]||1250,random=rng(931247),result=[];
        for(let n=0;n<limit*11&&result.length<limit;n++){
            const x=(random()-.5)*350,z=(random()-.5)*238,y=height(x,z),d=districtAt(x,z),r=random();
            if(y<2.6||y>24||nearParcel(x,z,2)||r>districts[d].trees||Math.hypot((x+1)/29,z/25)<1.32)continue;
            const scale=1.7+random()*2.9,type=d===7?'pine':d===2?'acacia':d===3?'scrub':random()<.18?'palm':'broad';
            result.push({x,z,y,scale,type,d,angle:random()*Math.PI*2});
        }
        return result;
    }
    const stateKey=s=>JSON.stringify(s.districts);
    function tileState(s,z,i){const v=s.districts[z][i];return v===null?(ParkDevelopment.canBuy(s,z,i)?'available':'locked'):v===''?'owned':'built';}
    function material(T,color,options={}){return new T.MeshStandardMaterial({color,roughness:.87,...options});}
    function batch(T,parent,geo,mat,entries,name,shadows=false){
        if(!entries.length){geo.dispose();mat.dispose();return null;}
        const m=new T.InstancedMesh(geo,mat,entries.length);m.name=name;
        const obj=new T.Object3D();entries.forEach((e,i)=>{
            obj.position.set(e[0],e[1],e[2]);obj.scale.set(e[3],e[4],e[5]);obj.rotation.set(e[7]||0,e[8]||0,e[9]||0);obj.updateMatrix();
            m.setMatrixAt(i,obj.matrix);if(e[6]!==undefined)m.setColorAt(i,new T.Color(e[6]));
        });m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
        m.castShadow=shadows;m.receiveShadow=shadows;m.computeBoundingSphere();parent.add(m);return m;
    }
    function dispose(root){
        const geos=new Set(),mats=new Set(),textures=new Set();
        if(root.background?.isTexture)textures.add(root.background);
        if(root.environment?.isTexture)textures.add(root.environment);
        root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geos.add(o.geometry);if(o.isLight&&o.shadow?.map)o.shadow.map.dispose();
            for(const m of (Array.isArray(o.material)?o.material:o.material?[o.material]:[])){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}
        });
        for(const t of textures)t.dispose();for(const m of mats)m.dispose();for(const g of geos)g.dispose();
    }
    function terrain(T,q,quality){
        const seg={low:104,medium:152,high:192,ultra:216}[quality]||152,g=new T.PlaneGeometry(SIZE_X,SIZE_Z,seg,Math.round(seg*.69));g.rotateX(-Math.PI/2);
        const p=g.attributes.position,colors=[];
        for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=height(x,z),c=tint(T,x,z,h);p.setY(i,h);colors.push(c.r,c.g,c.b);}
        g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
        // Existing original PBR sand/stone microstructure, with authored biome tints.
        const m=EnvironmentPBR.surfaceMaterial(T,5,q,38,{vertexColors:true,color:0xffffff,roughness:.94,normalScale:new T.Vector2(.30,.30)});
        const mesh=new T.Mesh(g,m);mesh.name='Continental terrain';mesh.receiveShadow=!!q.shadow;return mesh;
    }
    function water(T,q){
        const g=new T.PlaneGeometry(1320,1100,200,166);g.rotateX(-Math.PI/2);
        const p=g.attributes.position,colors=[];
        for(let i=0;i<p.count;i++){
            const h=height(p.getX(i),p.getZ(i)),deep=smooth(0,15,-h),c=new T.Color(0x7dc9bc).lerp(new T.Color(0x1c6c8b),deep);colors.push(c.r,c.g,c.b);
        }
        g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        const m=EnvironmentPBR.waterMaterial(T,{water:0xffffff},false,q);m.vertexColors=true;m.transparent=false;m.opacity=1;m.depthWrite=true;m.roughness=.27;m.normalScale.set(.44,.44);
        const w=new T.Mesh(g,m);w.position.y=SEA+.10;w.name='Coastal sea and freshwater basins';return w;
    }
    function addForest(T,world,q,quality){
        const entries=vegetation(quality),wood=[],broad=[],pine=[],leaves=[],rock=[],palms=[];
        const palette=[0x38592f,0x506d38,0x8a9150,0x635e48,0x426b49,0x55794a,0x447d59,0x45665d];
        for(const [index,e] of entries.entries()){const {x,z,y,scale:s,type,d,angle:a}=e,c=palette[d],vary=new T.Color(c).multiplyScalar(.83+.32*(Math.sin(x*1.7+z*2.1)*.5+.5));
            wood.push([x,y+s*.63,z,s*.12,s*1.26,s*.12,d===7?0x77716a:0x77634b,0,a,.04]);
            if(type==='pine'){
                for(let i=0;i<3;i++)pine.push([x,y+s*(.66+i*.34),z,s*(.56-i*.11),s*.94,s*(.56-i*.11),vary,0,a+i]);
                if(y>10)pine.push([x,y+s*1.54,z,s*.29,s*.65,s*.29,0xcad8d6,0,a]);
            }else if(type==='palm'){
                for(let i=0;i<5;i++){const a2=a+i*Math.PI*2/5;palms.push([x+Math.cos(a2)*s*.39,y+s*1.33,z+Math.sin(a2)*s*.39,s*.74,s*.12,s*.22,0x618557,0,-a2,.16]);}
            }else{
                const thin=type==='acacia'?.36:.61;
                for(let i=0;i<5;i++){const a2=a+i*Math.PI*2/5,b=i===4?.12:.38; broad.push([x+Math.cos(a2)*s*b,y+s*(1.05+.20*Math.sin(i)),z+Math.sin(a2)*s*b,s*.55,s*thin,s*.53,vary,.16,a2,.12]);}
            }
            if(quality!=='low'&&type!=='pine'&&index%3===0){
                // Cutout foliage cards add finer leaf edges near the zoomed view.
                for(let i=0;i<2;i++)leaves.push([x+(i-.5)*s*.32,y+s*.97,z,s*1.35,s*1.38,1,vary,0,a+i*Math.PI/2,0]);
            }
        }
        const random=rng(42019);for(let j=0;j<660;j++){const x=(random()-.5)*355,z=(random()-.5)*235,y=height(x,z);if(y<.6||nearParcel(x,z,1)||y<2&&random()<.71)continue;const s=.5+random()*2.1;rock.push([x,y+s*.23,z,s,s*(.38+random()*.5),s*.72,new T.Color(y>18?0xc6ceca:0x887e6b).multiplyScalar(.8+random()*.35),random(),random()*6,random()*.4]);}
        const sh=!!q.shadow;
        batch(T,world,new T.CylinderGeometry(.60,1,1,7),material(T,0xffffff),wood,'Forest trunks',sh);
        batch(T,world,new T.IcosahedronGeometry(1,1),material(T,0xffffff),broad,'Canopy clusters',sh);
        batch(T,world,new T.ConeGeometry(1,1,9),material(T,0xffffff),pine,'Alpine conifers',sh);
        batch(T,world,new T.IcosahedronGeometry(1,0),material(T,0xffffff),palms,'Palm leaves',sh);
        batch(T,world,new T.IcosahedronGeometry(1,1),material(T,0xffffff),rock,'Coastal and mountain rocks',sh);
        if(leaves.length){const m=EnvironmentPBR.foliageMaterial(T,2,q);batch(T,world,new T.PlaneGeometry(1,1),m,leaves,'Fine canopy foliage',false);}
        return entries.length;
    }
    function lineLoop(T,parent,x,z,y,r,color){
        const points=[[-r,-r],[r,-r],[r,r],[-r,r]].map(([a,b])=>new T.Vector3(x+a,y,z+b));
        const geo=new T.BufferGeometry().setFromPoints(points),l=new T.LineLoop(geo,new T.LineBasicMaterial({color,transparent:true,opacity:.85}));parent.add(l);return l;
    }
    // Shared geometry primitives are instanced across all real improvements.
    function buildDevelopment(T,s,quality){
        const group=new T.Group();group.name='Saved visitor development';
        const shapes={box:[],cyl:[],sphere:[],roof:[]},picks=[],outlines={available:[],owned:[]};
        const put=(k,x,y,z,sx,sy,sz,c,rx=0,ry=0,rz=0)=>shapes[k].push([x,y,z,sx,sy,sz,c,rx,ry,rz]);
        const base=(p,col)=>put('box',p.x,p.y-.05,p.z,TILE,.22,TILE,col);
        const path=0xcabf9a,stone=0xe5d7be,trim=0x465d58,glass=0x88b8bf,leaf=0x608a56,wood=0x855f41;
        const plant=(x,y,z,s,c=leaf)=>{put('cyl',x,y+s*.41,z,.14*s,s*.8,.14*s,wood);put('sphere',x,y+s*.88,z,s*.48,s*.48,s*.48,c);};
        const pickGeo=new T.PlaneGeometry(TILE,TILE),pickMat=new T.MeshBasicMaterial({visible:false,side:T.DoubleSide});
        for(const p of allParcels){
            const {x,z,y,district:d,tile:i}=p,v=s.districts[d][i],status=tileState(s,d,i);
            // Discrete overlay is enough to select undeveloped plots without
            // filling the unpurchased wilderness with opaque squares.
            if(status==='available'||status==='owned'||status==='built'){
                const r=TILE/2,points=[[-r,-r],[r,-r],[r,r],[-r,r]];
                const out=outlines[status==='available'?'available':'owned'];
                for(let n=0;n<4;n++){const a=points[n],b=points[(n+1)%4];out.push(x+a[0],y+.13,z+a[1],x+b[0],y+.13,z+b[1]);}
            }
            if(status==='locked'||status==='available'){
                const random=rng(811+p.district*81+p.tile*113);
                // Keep a naturally planted parcel until the player acquires it.
                const count=Math.round(districts[d].trees*3);
                for(let j=0;j<count;j++){const a=x+(random()-.5)*6.4,b=z+(random()-.5)*6.4,h=1.1+random()*1.7;plant(a,y,b,h,d===7?0x55776b:d===3?0x807866:0x537c4d);}
            }
            if(v!==null){
                base(p,v===''?0x9ea88c:path);
                if(v==='trail'){
                    put('box',x,y+.12,z,3.3,.22,9.2,stone);
                    for(let k=0;k<4;k++)put('box',x,y+.22,z-3.6+k*2.4,3.1,.12,.1,0x9e9680);
                    plant(x-3,y,z-2.8,1.8);plant(x+3,y,z+2.8,1.8);
                }else if(v==='garden'){
                    put('box',x,y+.11,z,7.5,.38,7.5,0x597c50);
                    for(let k=0;k<4;k++){put('box',x+(k%2?2:-2),y+.31,z+(k<2?-2:2),3.35,.32,3.35,0x35664c);for(let j=0;j<3;j++)put('sphere',x+(k%2?2:-2)+(j-1)*.72,y+.75,z+(k<2?-2:2),.60,.35,.60,[0xe1a5a4,0xe3bf76,0xb5a2ce][j]);}
                    put('box',x,y+.36,z,1.25,.16,8.1,stone);put('box',x,y+.36,z,8.1,.16,1.25,stone);
                }else if(v==='fossil'){
                    put('cyl',x,y+.2,z,3.2,.4,3.2,stone);put('box',x,y+1.05,z,4.2,1.3,2.4,0x977d60);
                    put('sphere',x+.65,y+2.4,z,1.9,.75,.8,0xe8d5aa,0,.1,.2);
                    for(let j=0;j<5;j++)put('cyl',x-1.8+j*.65,y+1.8,z,.14,1.3,.14,0xe8d5aa,0,0,.3);
                    put('sphere',x+2.1,y+2.7,z,.83,.5,.56,0xdfc89e);
                    put('box',x,y+.46,z-3.9,3.2,.7,.25,trim);
                }else if(v==='fountain'){
                    put('cyl',x,y+.18,z,3.7,.40,3.7,stone);put('cyl',x,y+.40,z,3.2,.18,3.2,0x4e9d9a);
                    put('cyl',x,y+.92,z,.82,1.0,.82,stone);put('sphere',x,y+1.65,z,.63,.35,.63,0xa6d8d0);
                    for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5])plant(x+Math.cos(a)*4,y,z+Math.sin(a)*4,1.1);
                }else if(v==='lodge'){
                    put('box',x,y+.35,z,7.8,.55,7.4,stone);put('box',x,y+1.65,z,6.6,2.6,5.4,0xc8b99c);
                    put('roof',x,y+3.15,z,7.65,1.55,6.4,trim,0,Math.PI/4);
                    for(let j=0;j<3;j++){put('box',x-2.25+j*2.25,y+1.68,z+2.73,1.4,1.35,.10,glass);put('cyl',x-3+j*3,y+1.22,z+3.75,.12,2.0,.12,wood);}
                    put('box',x,y+.23,z+3.65,7.1,.28,1.62,path);
                }else if(v==='conservatory'){
                    put('box',x,y+.34,z,8.25,.6,7.3,stone);put('box',x,y+1.65,z,7.1,2.6,5.8,glass);
                    put('roof',x,y+3.0,z,7.6,2.4,6.4,glass,0,Math.PI/4);
                    for(let j=0;j<4;j++){put('box',x-3.5+j*2.33,y+2.02,z+2.95,.13,3.30,.16,trim);put('box',x-3.5+j*2.33,y+2.02,z-2.95,.13,3.30,.16,trim);}
                    for(let j=0;j<2;j++){put('box',x,y+.95+j*1.35,z+2.97,7.12,.13,.16,trim);put('box',x,y+.95+j*1.35,z-2.97,7.12,.13,.16,trim);}
                    put('box',x,y+1.0,z+3.05,1.6,1.65,.2,trim);
                }
            }
            // Invisible pick mesh includes locked land. Purchases are always
            // validated by the existing adjacent-land and funds logic.
            const pick=new T.Mesh(pickGeo,pickMat);
            pick.rotation.x=-Math.PI/2;pick.position.set(x,y+.18,z);pick.userData.parcel=p;group.add(pick);picks.push(pick);
        }
        for(const [k,points] of Object.entries(outlines))if(points.length){const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));group.add(new T.LineSegments(geometry,new T.LineBasicMaterial({color:k==='available'?0xe2b36b:0x8de1c0,transparent:true,opacity:.85})));}
        const q=EnvironmentPBR.presets[quality]||EnvironmentPBR.presets.medium,sh=!!q.shadow;
        batch(T,group,new T.BoxGeometry(1,1,1),material(T,0xffffff),shapes.box,'Building masonry and paths',sh);
        batch(T,group,new T.CylinderGeometry(1,1,1,24),material(T,0xffffff),shapes.cyl,'Fountain and structural details',sh);
        batch(T,group,new T.SphereGeometry(1,12,8),material(T,0xffffff),shapes.sphere,'Planted decor and fossil displays',sh);
        batch(T,group,new T.ConeGeometry(.72,1,4),material(T,0xffffff,{roughness:.5}),shapes.roof,'Architectural roofs',sh);
        return {group,picks,key:stateKey(s)};
    }
    function createWorld(T,s,quality='medium'){
        quality=EnvironmentPBR.validQuality(quality);const q=EnvironmentPBR.presets[quality],scene=new T.Scene();
        const lights=EnvironmentPBR.lighting(T,scene,{sky:0xaacbd7,ground:0x657c61,water:0x77b7b0},0,q);
        scene.background=new T.Color(0xa9c8d1);scene.fog=new T.Fog(0xa9c8d1,440,1050);
        lights.sun.position.set(-140,190,120);lights.sun.target.position.set(0,0,0);lights.sun.intensity=2.6;lights.hemi.intensity=1.1;
        if(q.shadow){Object.assign(lights.sun.shadow.camera,{left:-195,right:195,top:150,bottom:-150,near:10,far:570});lights.sun.shadow.camera.updateProjectionMatrix();lights.sun.shadow.normalBias=.20;lights.sun.shadow.bias=-.00025;}
        scene.add(terrain(T,q,quality),water(T,q));
        const treeCount=addForest(T,scene,q,quality),development=buildDevelopment(T,s,quality);scene.add(development.group);
        const selection=new T.Group();scene.add(selection);
        const outline=lineLoop(T,selection,0,0,0,TILE/2+.3,0xffedaa);outline.material.depthTest=false;outline.renderOrder=10;
        return {scene,quality,treeCount,development,selection,lights};
    }
    function sync(T,w,s,z,i){
        let changed=false;const key=stateKey(s);
        if(w.development.key!==key){w.scene.remove(w.development.group);dispose(w.development.group);w.development=buildDevelopment(T,s,w.quality);w.scene.add(w.development.group);changed=true;}
        const p=parcel(z,i);if(p&&(w.selection.position.x!==p.x||w.selection.position.z!==p.z||w.selection.position.y!==p.y+.30)){w.selection.position.set(p.x,p.y+.30,p.z);changed=true;}
        return changed;
    }
    const cameraPose=(T,camera,view)=>{
        const {yaw,pitch,distance,target}=view;
        camera.position.set(target.x+Math.sin(yaw)*Math.cos(pitch)*distance,target.y+Math.sin(pitch)*distance,target.z+Math.cos(yaw)*Math.cos(pitch)*distance);
        camera.lookAt(target);camera.updateMatrixWorld();
    };

    // Event-driven viewer. No persistent animation loop, no game-state writes.
    let session=null,frame=null,failed=false,mode='3d',quality='medium',bound=false,base2D=null,last2D='',drag=null;
    const cameraState={yaw:.20,pitch:.96,distance:345,target:null,overview:true};
    function ui(id){return document.getElementById(id);}
    function status(msg){if(typeof text==='function')text('islandStatus',msg);}
    function active(){return ui('parkMap')?.classList.contains('active')&&parkMapMode==='build'&&!ui('islandViewer')?.hidden;}
    function requestRender(){if(!active()||frame!==null)return;frame=requestAnimationFrame(()=>{frame=null;if(active())render();});}
    function select(z,i){if(!valid(z,i))return;developmentZone=z;developmentTile=i;refreshDevelopment();}
    function setDisplay(next){
        const canvas=ui('islandCanvas'),map=ui('islandFlatCanvas');
        if(canvas)canvas.hidden=next!=='3d';if(map)map.hidden=next!=='map';
        if(ui('islandViewMode'))ui('islandViewMode').value=next;if(ui('islandQuality'))ui('islandQuality').disabled=next!=='3d';
        if(ui('island3dControls'))ui('island3dControls').hidden=next!=='3d';if(ui('islandDistrictPins'))ui('islandDistrictPins').hidden=next!=='3d'||!ui('islandLabelToggle')?.checked;
    }
    function stop(){
        if(frame!==null){cancelAnimationFrame(frame);frame=null;}
        if(session){if(session.world)dispose(session.world.scene);session.renderer.renderLists.dispose();session.renderer.dispose();session=null;}
        drag=null;base2D=null;last2D='';
    }
    function handleFailure(){
        failed=true;stop();mode='map';setDisplay('map');status('3D graphics unavailable · live planning map active.');requestRender();
    }
    function initialize(){
        const T=window.THREE;if(!T)throw Error('No 3D engine');
        const canvas=ui('islandCanvas'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
        renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
        session={T,renderer,camera:new T.PerspectiveCamera(47,1,.5,1200),world:null,key:null,width:0,height:0,ratio:0,textureState:null};
        if(!cameraState.target)cameraState.target=new T.Vector3(0,2,20);
    }
    function render3D(){
        if(!session)initialize();const v=session,{T,renderer,camera}=v,q=EnvironmentPBR.presets[quality];
        const textureState=EnvironmentPBR.state().key,key=quality+'|'+textureState;
        if(!v.world||v.key!==key){
            if(v.world)dispose(v.world.scene);
            v.world=createWorld(T,parkDevelopment,quality);v.key=key;
            renderer.shadowMap.enabled=!!q.shadow;renderer.shadowMap.type=T.PCFSoftShadowMap;
            renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=!!q.shadow;
        }
        const width=Math.max(320,Math.min(q.width,ui('islandCanvas').clientWidth||800)),height=Math.max(220,Math.round(width*9/16)),ratio=Math.min(window.devicePixelRatio||1,q.dpr);
        if(width!==v.width||height!==v.height||ratio!==v.ratio){renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();Object.assign(v,{width,height,ratio});}
        if(sync(T,v.world,parkDevelopment,developmentZone,developmentTile))renderer.shadowMap.needsUpdate=!!q.shadow;
        cameraPose(T,camera,cameraState);renderer.render(v.world.scene,camera);
        const s=ParkDevelopment.stats(parkDevelopment);status(s.land+' / 128 parcels owned · '+s.built+' constructed improvements · '+q.label+' graphics');
        setDisplay('3d');projectPins(T,camera);
    }
    function projectPins(T,camera){
        const layer=ui('islandDistrictPins');if(!layer)return;
        layer.hidden=!ui('islandLabelToggle')?.checked;
        if(layer.hidden)return;
        for(let i=0;i<districts.length;i++){const d=districts[i],p=new T.Vector3(d.x,d.ground+5,d.z-24).project(camera),el=ui('worldDistrict'+i);
            if(!el)continue;el.hidden=p.z<-1||p.z>1||Math.abs(p.x)>.94||Math.abs(p.y)>.90||(!cameraState.overview&&i!==developmentZone);
            if(!el.hidden){el.style.left=(p.x*.5+.5)*100+'%';el.style.top=(-p.y*.5+.5)*100+'%';el.classList.toggle('selected',i===developmentZone);}
        }
    }
    function chooseDistrict(z){if(!Number.isInteger(z)||z<0||z>7)return;select(z,ParkDevelopment.entry);focus();}
    function toggleLabels(){requestRender();}
    const flatSize={w:1000,h:640};
    function toMap(x,z){return [(x/SIZE_X+.5)*flatSize.w,(z/SIZE_Z+.5)*flatSize.h];}
    function fromMap(x,y){return [(x/flatSize.w-.5)*SIZE_X,(y/flatSize.h-.5)*SIZE_Z];}
    function nearestParcel(x,z){
        for(const p of allParcels)if(Math.abs(x-p.x)<=TILE/2&&Math.abs(z-p.z)<=TILE/2)return p;return null;
    }
    function flatBase(){
        if(base2D)return base2D;
        const c=document.createElement('canvas');c.width=500;c.height=320;
        const ctx=c.getContext('2d'),pixel=ctx.createImageData(c.width,c.height),T=window.THREE;
        for(let row=0;row<c.height;row++)for(let col=0;col<c.width;col++){
            const [x,z]=fromMap((col+.5)*2,(row+.5)*2),h=height(x,z),slope=clamp(.96+(height(x+1.2,z-1.2)-h)*.13,.63,1.19);
            let r,g,b;if(h<.1){const t=smooth(0,16,-h);r=mix(123,27,t);g=mix(196,91,t);b=mix(187,125,t);}else if(h<2.2){r=211;g=193;b=149;}else{
                if(T){const color=tint(T,x,z,h).convertLinearToSRGB();r=color.r*255;g=color.g*255;b=color.b*255;}else {const color=districts[districtAt(x,z)].color;r=(color>>16)&255;g=(color>>8)&255;b=color&255;}
                const detail=.91+.09*Math.sin(x*.65+z*.24)+.05*Math.cos(x*.91-z*.8);r*=slope*detail;g*=slope*detail;b*=slope*detail;
            }
            const i=(row*c.width+col)*4;pixel.data[i]=r;pixel.data[i+1]=g;pixel.data[i+2]=b;pixel.data[i+3]=255;
        }
        ctx.putImageData(pixel,0,0);
        const tree=vegetation('medium');for(const t of tree){const [x,z]=toMap(t.x,t.z),r=t.scale*.65;ctx.fillStyle='rgba(20,38,30,.35)';ctx.beginPath();ctx.ellipse(x/2+r*.4,z/2+r*.3,r,r*.76,0,0,7);ctx.fill();ctx.fillStyle=t.type==='pine'?'#42625a':t.type==='acacia'?'#7d8655':'#466b46';ctx.beginPath();ctx.ellipse(x/2,z/2,r*.82,r*.70,0,0,7);ctx.fill();}
        base2D=c;return c;
    }
    function flatRender(){
        setDisplay('map');const s=ParkDevelopment.stats(parkDevelopment);status(s.land+' / 128 parcels owned · '+s.built+' constructed improvements · live planning map');
        // Unit test DOM fixture does not provide a real browser canvas.
        const c=ui('islandFlatCanvas');if(!window.HTMLCanvasElement||!c)return;
        const key=stateKey(parkDevelopment)+'|'+developmentZone+'|'+developmentTile;if(key===last2D)return;
        const ctx=c.getContext('2d');if(!ctx)return;
        c.width=flatSize.w;c.height=flatSize.h;ctx.drawImage(flatBase(),0,0,c.width,c.height);
        for(const p of allParcels){const [x,y]=toMap(p.x,p.z),w=TILE/SIZE_X*flatSize.w,h=TILE/SIZE_Z*flatSize.h,status=tileState(parkDevelopment,p.district,p.tile),v=parkDevelopment.districts[p.district][p.tile];
            ctx.fillStyle=status==='built'?'rgba(208,195,145,.82)':status==='owned'?'rgba(142,217,180,.34)':status==='available'?'rgba(223,178,104,.19)':'rgba(14,35,30,.10)';ctx.fillRect(x-w/2,y-h/2,w,h);
            ctx.strokeStyle=status==='locked'?'rgba(221,234,217,.23)':status==='available'?'#e7b468':'#b8efd1';ctx.lineWidth=1.2;ctx.strokeRect(x-w/2,y-h/2,w,h);
            if(v&&ParkDevelopment.catalog[v]){ctx.fillStyle='#213b3b';ctx.fillRect(x-w*.31,y-h*.28,w*.62,h*.56);ctx.fillStyle='#e8d8aa';ctx.fillRect(x-w*.29,y-h*.29,w*.58,h*.19);ctx.fillStyle='#fff3d3';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillText(ParkDevelopment.catalog[v].name.split(' ')[0][0],x,y+5);}
            if(p.district===developmentZone&&p.tile===developmentTile){ctx.strokeStyle='#fff2b1';ctx.lineWidth=3;ctx.strokeRect(x-w/2-1,y-h/2-1,w+2,h+2);}
        }
        ctx.font='600 16px system-ui';ctx.textAlign='center';
        for(const d of districts){const [x,y]=toMap(d.x,d.z-26);const width=ctx.measureText(d.name).width+18;ctx.fillStyle='rgba(17,34,32,.85)';ctx.fillRect(x-width/2,y-20,width,25);ctx.fillStyle='#e9f6e8';ctx.fillText(d.name,x,y-2);}
        last2D=key;
    }
    function render(){if(mode==='map'||failed){try{flatRender();}catch(e){status('Planning artwork unavailable · use the parcel controls below.');}return;}try{render3D();}catch(e){console.warn('Island 3D unavailable:',e);handleFailure();}}
    function update(){
        if(!active())return;
        if(!window.HTMLCanvasElement){status('Use the parcel controls to plan your island.');return;}
        if(mode==='map'&&last2D===stateKey(parkDevelopment)+'|'+developmentZone+'|'+developmentTile)return;
        if(mode==='3d'&&session?.world&&session.key===quality+'|'+EnvironmentPBR.state().key&&session.world.development.key===stateKey(parkDevelopment)){
            const p=parcel(developmentZone,developmentTile);if(session.world.selection.position.x===p.x&&session.world.selection.position.z===p.z)return;
        }
        requestRender();
    }
    function open(){
        if(!ui('islandViewer'))return;ui('islandViewer').hidden=false;
        if(!bound&&window.HTMLCanvasElement){bound=true;quality=EnvironmentPBR.loadQuality();ui('islandQuality').value=quality;bind();}
        setDisplay(mode);update();
    }
    function close(){stop();}
    function setMode(value){if(!['3d','map'].includes(value))return;mode=value;failed=false;stop();setDisplay(mode);update();}
    function setQuality(value){quality=EnvironmentPBR.validQuality(value);if(ui('islandQuality'))ui('islandQuality').value=quality;requestRender();}
    function rotate(step){cameraState.yaw+=Number(step)||0;requestRender();}
    function zoom(step){cameraState.distance=clamp(cameraState.distance*(Number(step)||1),52,430);requestRender();}
    function overview(){cameraState.yaw=.20;cameraState.pitch=.96;cameraState.distance=345;cameraState.overview=true;if(cameraState.target)cameraState.target.set(0,2,20);requestRender();}
    function focus(){if(!session)return;const d=districts[developmentZone];cameraState.target.set(d.x,d.ground,d.z);cameraState.distance=105;cameraState.overview=false;requestRender();}
    function rayPick(event){
        if(!session?.world)return;const {T,camera,world}=session,rect=ui('islandCanvas').getBoundingClientRect();
        const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),camera);
        const hit=ray.intersectObjects(world.development.picks,false)[0];if(hit){const p=hit.object.userData.parcel;select(p.district,p.tile);}
    }
    function bind(){
        const canvas=ui('islandCanvas'),flat=ui('islandFlatCanvas');
        canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();handleFailure();});
        canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,originX:e.clientX,originY:e.clientY,moved:false};});
        canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved=drag.moved||Math.hypot(e.clientX-drag.originX,e.clientY-drag.originY)>5;if(drag.moved){cameraState.yaw-=dx*.007;cameraState.pitch=clamp(cameraState.pitch+dy*.005,.38,1.48);requestRender();}drag.x=e.clientX;drag.y=e.clientY;});
        canvas.addEventListener('pointerup',e=>{if(drag&&!drag.moved)rayPick(e);drag=null;});
        for(const name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>drag=null);
        canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.10:.90);},{passive:false});
        flat.addEventListener('click',e=>{const r=flat.getBoundingClientRect(),[x,z]=fromMap((e.clientX-r.left)/r.width*flatSize.w,(e.clientY-r.top)/r.height*flatSize.h),p=nearestParcel(x,z);if(p)select(p.district,p.tile);});
        window.addEventListener('resize',()=>requestRender(),{passive:true});
    }
    return {districts,allParcels,parcel,height,coastal,districtAt,tint,vegetation,tileState,createWorld,buildDevelopment,dispose,sync,cameraPose,nearestParcel,toMap,fromMap,open,close,update,setMode,setQuality,rotate,zoom,overview,focus,chooseDistrict,toggleLabels};
})();
