// Original procedural, vertex-weighted skeletal models. Positive X is forward.
// Approved contour/color study retained for the starter species.
const RefinedBrachiosaurusRig=(()=>{
    const configs={1:{kind:'sauropod',color:0xb29a7e,belly:0xd8c0a1,frame:[9.6,7.7,.015]}};
    const scaleFor=stage=>stage==='Adult'?1:stage==='Adolescent'?.73:.47;
    function supports(id){return Object.hasOwn(configs,id);}
    function frame(id,stage){const [width,height,anchor]=configs[id].frame,s=scaleFor(stage);return {width:width*s,height:height*s,anchor};}
    function create(T,id){
        const c=configs[id];if(!c)return null;
        const bones=[],bind=[],names={},positions=[],colors=[],uvs=[],indices=[],weights=[],faces=[];
        const group=new T.Group();group.name='Articulated '+c.kind;
        const primary=new T.Color(c.color),belly=new T.Color(c.belly);
        const bone=(name,parent,x,y,z=0)=>{
            const b=new T.Bone(),i=bones.length,p=new T.Vector3(x,y,z);b.name=name;
            b.position.copy(p);if(parent!==null){b.position.sub(bind[parent]);bones[parent].add(b);}
            bones.push(b);bind.push(p);names[name]=i;return i;
        };
        function vertex(x,y,z,one,two,w,color,u,v){
            const i=positions.length/3;positions.push(x,y,z);colors.push(color.r,color.g,color.b);
            indices.push(one,two,0,0);weights.push(1-w,w,0,0);uvs.push(u,v);return i;
        }
        // Ring-based spline mesh, interpolating adjacent bone weights.
        // The neck, torso and tail are a continuous skin surface.
        function tube(points,base=primary,under=belly,segments=32){
            const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p.slice(0,3))));
            const start=positions.length/3,steps=(points.length-1)*9;
            for(let j=0;j<=steps;j++){
                const f=j/steps,k=Math.min(points.length-2,Math.floor(f*(points.length-1))),t=f*(points.length-1)-k;
                const p=points[k],q=points[k+1],center=curve.getPoint(f),tan=curve.getTangent(f);
                let side=new T.Vector3(0,0,1).addScaledVector(tan,-tan.z);
                if(side.lengthSq()<.015)side=new T.Vector3(0,1,0).addScaledVector(tan,-tan.y);
                side.normalize();const up=side.clone().cross(tan).normalize();
                const ry=p[3]+(q[3]-p[3])*t,rz=p[4]+(q[4]-p[4])*t;
                for(let i=0;i<=segments;i++){
                    const angle=i/segments*Math.PI*2,v=Math.cos(angle),s=Math.sin(angle);
                    const point=center.clone().addScaledVector(up,v*ry).addScaledVector(side,s*rz);
                    const mottles=Math.sin(center.x*2.8+center.y*1.1+Math.sin(angle*3)*.8)+.42*Math.sin(center.x*5.1+Math.cos(angle*7)*1.7+center.y*.4);
                    const mask=Math.max(0,Math.min(1,(mottles+.2)*.64))*(.6+.4*Math.max(0,v));
                    const shade=base.clone().lerp(under,Math.pow(Math.max(0,-v),.9)*.88).multiplyScalar(1-mask*.29-.10*Math.max(0,v)+.025*Math.cos(j*.31+i*.74));
                    vertex(point.x,point.y,point.z,p[5],q[5],t,c.kind==='sauropod'&&base===primary?pigment(point,v*.55):shade,f*points.length,i/segments);
                    if(j&&i){const a=start+(j-1)*(segments+1)+i-1,b=a+segments+1;faces.push(a,a+1,b,b,a+1,b+1);}
                }
            }
        }
        // Smooth coherent pigment noise. The palette is modeled after the
        // original Brachiosaurus illustration: warm tan, charcoal-brown
        // dorsal blotches, and a lighter buff underside.
        const hash=(x,y,z)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
        const ease=t=>t*t*(3-2*t);
        const lerp=(a,b,t)=>a+(b-a)*t;
        function noise3(x,y,z){
            const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),fx=ease(x-ix),fy=ease(y-iy),fz=ease(z-iz);
            const plane=k=>lerp(lerp(hash(ix,iy,k),hash(ix+1,iy,k),fx),lerp(hash(ix,iy+1,k),hash(ix+1,iy+1,k),fx),fy);
            return lerp(plane(iz),plane(iz+1),fz);
        }
        function pigment(point,dorsal){
            const n=noise3(point.x*1.8+.8,point.y*2.1,point.z*2.8)+.30*(noise3(point.x*5.9,point.y*5.9,point.z*6.1)-.5);
            const mask=ease(Math.max(0,Math.min(1,(n-.47)/.19)))*Math.max(.03,.77+.43*dorsal);
            const shade=primary.clone().lerp(belly,Math.pow(Math.max(0,-dorsal),1.5)*.82)
                .lerp(new T.Color(0x66564b),Math.min(1,mask*.93));
            return shade.multiplyScalar(.93+.14*noise3(point.x*10,point.y*10,point.z*10));
        }
        // The old tube followed a tangent frame with a large torso radius.
        // At the tight shoulder/neck bend, inside rings folded over one
        // another. Instead explicitly sculpt *both* outer contours and loft
        // between them with continuous, separate splines. No folded elbow.
        function contourLoft(rings){
            const top=new T.CatmullRomCurve3(rings.map(r=>new T.Vector3(r[0],r[1],0)),false,'centripetal');
            const bottom=new T.CatmullRomCurve3(rings.map(r=>new T.Vector3(r[2],r[3],0)));
            const count=(rings.length-1)*11,segments=40,start=positions.length/3;
            for(let j=0;j<=count;j++){
                const f=j/count,k=Math.min(rings.length-2,Math.floor(f*(rings.length-1))),t=f*(rings.length-1)-k;
                const a=rings[k],b=rings[k+1],d=top.getPoint(f),v=bottom.getPoint(f),center=d.clone().add(v).multiplyScalar(.5),vertical=d.clone().sub(v).multiplyScalar(.5);
                const width=lerp(a[4],b[4],ease(t));
                for(let i=0;i<=segments;i++){
                    const theta=i/segments*Math.PI*2,co=Math.cos(theta),si=Math.sin(theta);
                    const point=center.clone().addScaledVector(vertical,co);point.z=width*si;
                    const shade=pigment(point,co);
                    vertex(point.x,point.y,point.z,a[5],b[5],t,shade,f*rings.length,i/segments);
                    if(j&&i){const a=start+(j-1)*(segments+1)+i-1,b=a+segments+1;faces.push(a,a+1,b,b,a+1,b+1);}
                }
            }
            // Keep ring seam normals smooth; otherwise lighting can expose a
            // longitudinal crease at the duplicate UV-border vertices.
            return {start,count,segments};
        }
        let mainLoft=null;
        function oval(x,y,z,sx,sy,sz,b,color,rz=0){
            const g=new T.SphereGeometry(1,28,20);g.scale(sx,sy,sz);g.rotateZ(rz);g.translate(x,y,z);
            const p=g.attributes.position,u=g.attributes.uv,offset=positions.length/3,col=new T.Color(color);
            for(let i=0;i<p.count;i++)vertex(p.getX(i),p.getY(i),p.getZ(i),b,b,0,col,u.getX(i),u.getY(i));
            for(const ix of g.index.array)faces.push(offset+ix);g.dispose();
        }
        const p=(x,y,z,ry,rz,b)=>[x,y,z,ry,rz,b];
        const pelvis=bone('pelvis',null,-.65,c.kind==='marine'?0:c.kind==='sauropod'?2.3:c.kind==='raptor'?1.3:1.65);
        const h=bind[pelvis].y,spine=bone('spine',pelvis,.65,h+.08);
        const tail=bone('tail1',pelvis,-1.65,h),tail2=bone('tail2',tail,-2.55,h-.1),tail3=bone('tail3',tail2,-3.45,h-.18);
        let head,jaw,neck,neck2;
        const limbs=[];
        function leg(label,x,y,z,footX,thick,length){
            const upper=bone(label, x<0?pelvis:spine,x,y,z),knee=bone(label+'Knee',upper,x+(x<0?-.24:.16),length*.50,z),foot=bone(label+'Foot',knee,footX,.20,z);
            tube([p(x,y+.24,z*.48,.028,.028,upper),p(x,y+.13,z*.76,thick*.82,thick*.72,upper),p(x,y-.13,z,thick*.97,thick*.81,upper),p(bind[knee].x,bind[knee].y,z,thick*.59,thick*.54,knee),p(footX,.31,z,thick*.50,thick*.48,foot),p(footX+.07,.15,z,thick*.64,thick*.61,foot),p(footX+.07,.045,z,thick*.55,thick*.52,foot),p(footX+.07,.04,z,.02,.02,foot)]);
            if(c.kind!=='sauropod')oval(footX+.12,.16,z,thick*.89,.145,thick*.67,foot,c.color);
            for(let i=-1;i<=1;i++){
                const toeZ=z+i*thick*.41;
                oval(footX+.08+thick*.56,.097,toeZ,thick*.17,.059,thick*.16,foot,0x8b7a62);
                if(c.kind==='raptor')tube([p(footX+.19,.19,toeZ,.058,.042,foot),p(footX+.33,.22,toeZ,.044,.031,foot),p(footX+.43,.10,toeZ,.004,.004,foot)],new T.Color(0x3c3b31),new T.Color(0x3c3b31),8);
            }
            limbs.push({upper,knee,foot,phase:(x<0?Math.PI:0)+(z<0?Math.PI:0)});
        }
        function eyes(x,y,z,r){
            for(const side of [-1,1]){
                oval(x,y,z*side,r,r*.85,r*.43,head,0x272b21);
                oval(x+.017,y,z*side+side*r*.22,r*.65,r*.62,r*.47,head,0xd7ab50);
                oval(x+.027,y,z*side+side*r*.58,r*.23,r*.54,r*.22,head,0x131712);
            }
        }
        function horn(x,y,z,ex,ey,ez,r){
            const col=new T.Color(0xc7b99c);
            tube([p(x,y,z,r,r,head),p(x+(ex-x)*.55,y+(ey-y)*.55,z+(ez-z)*.55,r*.59,r*.59,head),p(ex,ey,ez,.005,.005,head)],col,col,12);
        }
        if(c.kind==='sauropod'){
            neck=bone('neck1',spine,1.12,3.01);neck2=bone('neck2',neck,1.80,4.85);head=bone('head',neck2,2.22,6.68);jaw=bone('jaw',head,2.25,6.53);
            // Dorsal and ventral edge positions independently follow an
            // anatomical silhouette. The high shoulders flow into the neck.
            mainLoft=contourLoft([
                [-4.52,1.15,-4.52,1.12,.012,tail3],
                [-3.58,1.93,-3.66,1.60,.19,tail3],
                [-2.60,2.56,-2.65,1.76,.40,tail2],
                [-1.72,3.13,-1.66,1.68,.65,tail],
                [-.67,3.52,-.65,1.52,.91,pelvis],
                [.12,3.76,.57,1.58,1.01,spine],
                [.70,4.02,1.58,1.94,.79,neck],
                [1.12,4.56,1.96,2.93,.54,neck],
                [1.43,5.27,2.18,4.17,.39,neck2],
                [1.66,5.94,2.30,5.20,.31,neck2],
                [1.91,6.46,2.47,6.07,.27,head],
                [2.30,6.92,2.49,6.46,.35,head],
                [2.73,6.91,2.80,6.50,.29,head],
                [3.06,6.70,3.06,6.65,.052,head]
            ]);
            oval(2.72,6.515,0,.34,.09,.23,jaw,0x9e846b);eyes(2.48,6.77,.310,.073);
            for(const side of [-1,1]){oval(2.87,6.73,side*.195,.045,.024,.022,head,0x4d3b2c,.1);oval(2.47,6.85,side*.298,.115,.026,.046,head,0x876d55,.13);}
            for(const z of [-.65,.65]){leg('front'+z,.86,2.78,z,.94,.43,2.78);leg('rear'+z,-1.0,2.42,z,-1.05,.49,2.42);}
        }
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
        g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));g.setIndex(faces);g.computeVertexNormals();
        if(mainLoft){const normal=g.attributes.normal;for(let j=0;j<=mainLoft.count;j++){const i=mainLoft.start+j*(mainLoft.segments+1),k=i+mainLoft.segments;const n=new T.Vector3().fromBufferAttribute(normal,i).add(new T.Vector3().fromBufferAttribute(normal,k)).normalize();normal.setXYZ(i,n.x,n.y,n.z);normal.setXYZ(k,n.x,n.y,n.z);}normal.needsUpdate=true;}
        // Original procedural reptilian microstructure, with separate albedo,
        // tangent-space normals and roughness. Irregular cells rather than a
        // repeated circular stamp; grayscale map preserves the color markings.
        const size=256,cells=19,heights=new Float32Array(size*size),albedo=new Uint8Array(size*size*4),normals=new Uint8Array(size*size*4),rough=new Uint8Array(size*size*4);
        const rand=(x,y,k)=>{const a=Math.sin(((x%cells+cells)%cells)*127.1+((y%cells+cells)%cells)*311.7+k*45.13)*43758.5453;return a-Math.floor(a);};
        for(let y=0;y<size;y++)for(let x=0;x<size;x++){
            const ux=x/size*cells,uy=y/size*cells,ix=Math.floor(ux),iy=Math.floor(uy);
            let best=100,second=100,shade=0;
            for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
                const cx=ix+dx,cy=iy+dy,ex=cx+.18+.64*rand(cx,cy,1),ey=cy+.18+.64*rand(cx,cy,2),d=(ex-ux)**2+(ey-uy)**2;
                if(d<best){second=best;best=d;shade=rand(cx,cy,3);}else if(d<second)second=d;
            }
            const gap=Math.sqrt(second)-Math.sqrt(best),edge=Math.max(0,Math.min(1,gap*6.8)),plate=edge*edge*(3-2*edge),fine=rand(x,y,4),fold=.5+.5*Math.sin((ux+.20*Math.sin(uy*.8))*3.4);
            const i=y*size+x;heights[i]=.18+.57*plate+.08*fold+.065*fine+.09*shade;
            const k=i*4,v=Math.round(218+23*plate+8*shade+5*fine);
            albedo[k]=v;albedo[k+1]=v;albedo[k+2]=Math.max(0,v-2);albedo[k+3]=255;
            rough[k]=rough[k+1]=rough[k+2]=Math.round(192+27*(1-plate)+19*fine);rough[k+3]=255;
        }
        const at=(x,y)=>heights[((y+size)%size)*size+(x+size)%size];
        for(let y=0;y<size;y++)for(let x=0;x<size;x++){
            const dx=(at(x+1,y)-at(x-1,y))*2.0,dy=(at(x,y+1)-at(x,y-1))*2.0,L=Math.hypot(dx,dy,1),i=(y*size+x)*4;
            normals[i]=Math.round(127.5-dx/L*127.5);normals[i+1]=Math.round(127.5-dy/L*127.5);normals[i+2]=Math.round(127.5+127.5/L);normals[i+3]=255;
        }
        function map(data,color=false){const t=new T.DataTexture(data,size,size);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1.25,4.5);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;}
        const skinMap=map(albedo,true),normalMap=map(normals),roughnessMap=map(rough);
        const material=new T.MeshStandardMaterial({vertexColors:true,map:skinMap,normalMap,roughnessMap,normalScale:new T.Vector2(.82,.82),roughness:.95,metalness:0,side:T.DoubleSide});
        const mesh=new T.SkinnedMesh(g,material);mesh.name='Weighted skin';mesh.add(bones[0]);mesh.bind(new T.Skeleton(bones));mesh.normalizeSkinWeights();mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
        let postureDrop=0;
        function foldLeg(l,drop,pose,size){
            const A=bind[l.upper],K=bind[l.knee],F=bind[l.foot],U=K.clone().sub(A),L=F.clone().sub(K),a=U.length(),b=L.length(),dx=F.x-A.x,dy=F.y-A.y+drop;
            const dist=Math.max(Math.abs(a-b)+1e-5,Math.min(a+b-1e-5,Math.hypot(dx,dy))),dir=Math.atan2(dy,dx),ref=Math.atan2(U.y,U.x),base=Math.atan2(F.y-A.y,F.x-A.x);
            const sign=Math.atan2(Math.sin(ref-base),Math.cos(ref-base))<0?-1:1;
            const theta=dir+sign*Math.acos(Math.max(-1,Math.min(1,(a*a+dist*dist-b*b)/(2*a*dist))));
            const phi=Math.atan2(Math.sin(dir)*dist-a*Math.sin(theta),Math.cos(dir)*dist-a*Math.cos(theta));
            const hip=theta-ref,knee=phi-Math.atan2(L.y,L.x)-hip;
            bones[l.upper].rotation.z=hip;bones[l.knee].rotation.z=knee;bones[l.foot].rotation.z=-hip-knee;
        }
        function animate(pose,stage,seconds){
            group.position.set(pose.x,pose.y,pose.z);group.rotation.y=pose.yaw;group.scale.setScalar(scaleFor(stage));
            for(const b of bones)b.rotation.set(0,0,0);
            const wave=pose.stride,move=pose.moving,rest=pose.restBlend,t=seconds+pose.phase;
            const settle=pose.action==='rest'?rest:0,eat=['graze','drink','feed'].includes(pose.action)?rest:0,display=pose.action==='display'?rest:0;
            postureDrop=settle*1.12+eat*(pose.action==='drink'?.58:.10);
            group.position.y-=postureDrop*scaleFor(stage);
            const n1=bones[neck],n2=bones[neck2],hb=bones[head];
            n1.rotation.z=Math.sin(t*1.2)*.028;n2.rotation.y=Math.sin(t*.72)*.09;
            hb.rotation.y=Math.sin(t*.8)*(.06+(pose.action==='alert'?.15*rest:0));
            if(eat){const drink=pose.action==='drink';n1.rotation.z-=eat*(drink?1.0:.55);n2.rotation.z-=eat*(drink?1.1:.48);hb.rotation.z-=eat*.19;bones[jaw].rotation.z=-eat*(.045+.085*(.5+.5*Math.sin(t*4)));}
            if(settle){n1.rotation.z-=settle*.47;n2.rotation.z-=settle*.35;hb.rotation.z=-settle*.12;hb.rotation.y*=1-settle;}
            if(pose.action==='alert'||display){hb.rotation.z=rest*.18+display*.12;hb.rotation.y=Math.sin(t*.8)*.22; bones[jaw].rotation.z=-display*.20*(.5+.5*Math.sin(t*1.4));}
            for(const [i,b] of [tail,tail2,tail3].entries())bones[b].rotation.y=Math.sin((c.kind==='marine'?t*2.3:wave)-i*.8)*(.10+i*.045)*(c.kind==='marine'?1.8:(.30+.70*move));
            if(c.kind==='marine'){
                bones[spine].rotation.y=Math.sin(t*2.3)*.055;
                for(const l of limbs){bones[l.upper].rotation.x=l.side*Math.sin(t*1.8+l.phase)*.22;bones[l.upper].rotation.y=Math.cos(t*1.8+l.phase)*.16;}
            }else{
                for(const l of limbs){
                    const a=wave+l.phase;
                    if(postureDrop>.001){foldLeg(l,postureDrop,pose,scaleFor(stage));continue;}
                    bones[l.upper].rotation.z=Math.sin(a)*move*(c.kind==='raptor'?.38:.21);
                    bones[l.knee].rotation.z=-Math.max(0,Math.cos(a))*move*(c.kind==='raptor'?.42:.21);
                    bones[l.foot].rotation.z=-bones[l.upper].rotation.z*.55-bones[l.knee].rotation.z*.7;
                }
                bones[pelvis].rotation.x=Math.sin(wave)*move*.018;
            }
            group.updateMatrixWorld(true);
            if(c.kind==='sauropod'&&postureDrop<.001){let lowest=Infinity;for(const l of limbs)lowest=Math.min(lowest,bones[l.foot].getWorldPosition(new T.Vector3()).y);
                group.position.y-=lowest-(pose.y+.175*scaleFor(stage));group.updateMatrixWorld(true);}
            if(postureDrop>.001){
                mesh.skeleton.update();const p=new T.Vector3();let clearance=Infinity;const size=scaleFor(stage);
                for(let i=0;i<g.attributes.position.count;i+=Math.max(1,Math.floor(g.attributes.position.count/360))){
                    mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld);
                    const ground=typeof pose.groundHeight==='function'?pose.groundHeight(pose.terrainZone,p.x,p.z):pose.y-.08;
                    clearance=Math.min(clearance,p.y-ground);
                }
                const lift=Math.max(0,-.055*size-clearance);if(lift){group.position.y+=lift;postureDrop=Math.max(0,postureDrop-lift/size);group.updateMatrixWorld(true);}
            }
        }
        function dispose(){mesh.skeleton.dispose();g.dispose();material.dispose();skinMap.dispose();normalMap.dispose();roughnessMap.dispose();}
        return {group,mesh,bones,animate,dispose,postureDrop:()=>postureDrop};
    }
    return {supports,create,frame,scaleFor};
})();
