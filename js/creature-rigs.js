// Original procedural, vertex-weighted skeletal models. Positive X is forward.
// Exact genome IDs only: hybrids and unrigged species keep their distinct art.
const CreatureRigs=(()=>{
    const configs={
        1:{kind:'sauropod',color:0x827d5b,belly:0xbdb28a,frame:[9.6,7.7,.015]},
        2:{kind:'raptor',color:0x766745,belly:0xd4b58b,frame:[6.2,2.9,.015]},
        3:{kind:'ceratopsian',color:0x82766d,belly:0xb5a18a,frame:[7.5,3.8,.015]},
        14:{kind:'marine',color:0x536d77,belly:0x98afb0,frame:[10.1,3.2,.5]}
    };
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
        function tube(points,base=primary,under=belly,segments=16){
            const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p.slice(0,3))));
            const start=positions.length/3,steps=(points.length-1)*5;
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
                    const shade=base.clone().lerp(under,Math.max(0,-v)*.82).multiplyScalar(.94+.065*Math.sin(j*2.7+i*3.1)+.035*Math.sin(i*1.7+j*.9));
                    vertex(point.x,point.y,point.z,p[5],q[5],t,shade,f*points.length,i/segments);
                    if(j&&i){const a=start+(j-1)*(segments+1)+i-1,b=a+segments+1;faces.push(a,a+1,b,b,a+1,b+1);}
                }
            }
        }
        function oval(x,y,z,sx,sy,sz,b,color,rz=0){
            const g=new T.SphereGeometry(1,16,12);g.scale(sx,sy,sz);g.rotateZ(rz);g.translate(x,y,z);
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
            tube([p(x,y+.12,z,thick*.95,thick*.95,upper),p(x,y,z,thick,thick*.83,upper),p(bind[knee].x,bind[knee].y,z,thick*.59,thick*.54,knee),p(footX,.24,z,thick*.47,thick*.48,foot),p(footX+.16,.16,z,.13,thick*.52,foot)]);
            oval(footX+.16,.18,z,thick*.9,.17,thick*.69,foot,c.color);
            for(let i=-1;i<=1;i++){
                const toeZ=z+i*thick*.41;
                oval(footX+thick*.65,.14,toeZ,thick*.36,.09,thick*.24,foot,0x48453a);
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
            tube([p(-4.48,1.24,0,.015,.015,tail3),p(-3.45,1.76,0,.16,.17,tail3),p(-2.55,2.1,0,.36,.36,tail2),p(-1.65,2.35,0,.62,.67,tail),p(-.65,2.58,0,1.08,.88,pelvis),p(.65,2.69,0,1.10,.91,spine),p(1.12,3.18,0,.72,.58,neck),p(1.62,4.14,0,.45,.37,neck2),p(1.80,4.85,0,.36,.30,neck2),p(2.22,6.45,0,.25,.25,head),p(2.34,6.73,0,.36,.31,head),p(2.88,6.69,0,.21,.26,head),p(3.04,6.66,0,.035,.08,head)]);
            oval(2.67,6.51,0,.39,.125,.22,jaw,c.color);eyes(2.40,6.80,.26,.092);
            for(const z of [-.65,.65]){leg('front'+z,.86,2.78,z,.94,.43,2.78);leg('rear'+z,-1.0,2.42,z,-1.05,.49,2.42);}
        }else if(c.kind==='ceratopsian'){
            neck=bone('neck1',spine,1.15,1.8);neck2=bone('neck2',neck,1.53,1.9);head=bone('head',neck2,2.03,1.75);jaw=bone('jaw',head,2.2,1.48);
            tube([p(-3.35,.79,0,.02,.02,tail3),p(-2.50,1.22,0,.25,.27,tail2),p(-1.65,1.65,0,.54,.56,tail),p(-.65,1.77,0,.87,.88,pelvis),p(.65,1.84,0,.95,.87,spine),p(1.26,1.86,0,.70,.64,neck),p(1.90,1.75,0,.59,.50,head),p(2.6,1.66,0,.38,.34,head),p(3.12,1.43,0,.13,.19,head),p(3.29,1.4,0,.02,.04,head)]);
            // Broad, textured frill and distinct three-horn silhouette.
            oval(1.45,2.32,0,.25,1.13,1.10,head,0x917d6d,-.27);oval(1.59,2.37,0,.23,.88,.89,head,0x6f5c51,-.27);
            for(const z of [-.42,.42])horn(2.02,2.12,z,3.08,2.91,z*1.18,.19);
            horn(2.76,1.84,0,3.16,2.41,0,.14);
            oval(2.94,1.39,0,.36,.18,.23,jaw,0x544b40);eyes(2.18,1.96,.42,.105);
            for(const z of [-.63,.63]){leg('front'+z,.91,1.83,z,1.00,.37,1.83);leg('rear'+z,-.85,1.70,z,-.91,.48,1.7);}
        }else if(c.kind==='raptor'){
            neck=bone('neck1',spine,.86,1.72);neck2=bone('neck2',neck,1.19,1.98);head=bone('head',neck2,1.49,2.14);jaw=bone('jaw',head,1.56,1.99);
            tube([p(-2.95,1.28,0,.012,.012,tail3),p(-2.15,1.45,0,.12,.12,tail2),p(-1.65,1.46,0,.23,.25,tail),p(-.65,1.46,0,.49,.48,pelvis),p(.65,1.51,0,.40,.35,spine),p(.86,1.73,0,.27,.23,neck),p(1.19,1.98,0,.18,.18,neck2),p(1.49,2.14,0,.29,.25,head),p(1.95,2.10,0,.20,.19,head),p(2.32,2.04,0,.08,.13,head),p(2.40,2.03,0,.02,.03,head)]);
            oval(1.93,1.96,0,.40,.10,.15,jaw,0x65543e);eyes(1.62,2.24,.208,.080);
            for(const z of [-.115,.115])for(let i=0;i<6;i++){const x=1.86+i*.075;oval(x,1.96,z,.022,.054,.019,head,0xc1ba9f,-.14);}
            for(const z of [-.34,.34]){
                leg('rear'+z,-.55,1.47,z,-.33,.27,1.47);
                const arm=bone('arm'+z,spine,.57,1.49,z),elbow=bone('elbow'+z,arm,.70,1.04,z*1.3);
                tube([p(.57,1.53,z,.13,.13,arm),p(.7,1.04,z*1.3,.1,.08,elbow),p(1.15,1.23,z*1.35,.048,.05,elbow)]);
                for(let i=0;i<3;i++)oval(1.13,1.21+i*.039,z*1.35,.14,.023,.028,elbow,0x514938);
            }
            // Feather-like quills: original, stylized paleontological reconstruction.
            for(let i=0;i<16;i++){const x=-1.5+i*.15,y=1.82+.10*Math.sin(i*.3);oval(x,y,0,.23,.11,.09,i<6?tail:spine,0x534e38,.52);}
        }else{
            neck=bone('neck1',spine,1.18,0);neck2=bone('neck2',neck,1.60,0);head=bone('head',neck2,2.10,0);jaw=bone('jaw',head,2.13,-.27);
            tube([p(-4.65,0,0,.018,.015,tail3),p(-3.45,0,0,.27,.14,tail3),p(-2.55,0,0,.42,.28,tail2),p(-1.65,0,0,.64,.52,tail),p(-.65,0,0,.81,.66,pelvis),p(.65,0,0,.78,.66,spine),p(1.6,0,0,.61,.52,neck2),p(2.10,.02,0,.5,.45,head),p(2.75,.02,0,.33,.35,head),p(3.55,-.14,0,.22,.25,head),p(3.85,-.15,0,.04,.07,head)]);
            oval(3.0,-.29,0,.86,.18,.28,jaw,0x6c8290);eyes(2.24,.24,.39,.105);
            for(const z of [-.21,.21])for(let i=0;i<8;i++){const x=2.65+i*.13;oval(x,-.22,z,.034,.075,.025,head,0xd0c9af,-.12);}
            // Vertical tail fin and independently articulated paired paddles.
            oval(-3.93,.40,0,.61,.68,.09,tail3,0x46646f,.58);oval(-4.20,-.38,0,.44,.50,.07,tail3,0x46646f,-.58);
            for(const x of [-1.0,.88])for(const z of [-1,1]){
                const flipper=bone('flipper'+x+'|'+z,x<0?pelvis:spine,x,-.24,z*.46);
                tube([p(x,-.23,z*.44,.16,.29,flipper),p(x-.25,-.36,z*1.04,.12,.37,flipper),p(x-.76,-.40,z*1.54,.08,.21,flipper),p(x-1.06,-.40,z*1.75,.01,.025,flipper)],primary,belly,12);
                limbs.push({upper:flipper,phase:(x<0?Math.PI:0)+(z<0?Math.PI:0),side:z});
            }
        }
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
        g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));g.setIndex(faces);g.computeVertexNormals();
        const image=new Uint8Array(64*64*4);
        for(let y=0;y<64;y++)for(let x=0;x<64;x++){
            const u=(x+(Math.floor(y/8)%2)*4)%8-4,v=y%8-4,n=Math.round(122+87*Math.exp(-(u*u+v*v)/8)+10*Math.sin(x*15.7+y*11.2)),i=(y*64+x)*4;
            image[i]=image[i+1]=image[i+2]=n;image[i+3]=255;
        }
        const bump=new T.DataTexture(image,64,64);bump.wrapS=bump.wrapT=T.RepeatWrapping;bump.repeat.set(2,5);bump.magFilter=T.LinearFilter;bump.minFilter=T.LinearFilter;bump.needsUpdate=true;
        const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,bumpMap:bump,bumpScale:.06,side:T.DoubleSide});
        const mesh=new T.SkinnedMesh(g,material);mesh.name='Weighted skin';mesh.add(bones[0]);mesh.bind(new T.Skeleton(bones));mesh.normalizeSkinWeights();mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
        function animate(pose,stage,seconds){
            group.position.set(pose.x,pose.y,pose.z);group.rotation.y=pose.yaw;group.scale.setScalar(scaleFor(stage));
            for(const b of bones)b.rotation.set(0,0,0);
            const wave=pose.stride,move=pose.moving,rest=pose.restBlend,t=seconds+pose.phase;
            const n1=bones[neck],n2=bones[neck2],hb=bones[head];
            n1.rotation.z=Math.sin(t*1.2)*.028;n2.rotation.y=Math.sin(t*.72)*.09;
            hb.rotation.y=Math.sin(t*.8)*(.06+(pose.action==='alert'?.15*rest:0));
            if(pose.action==='graze'){n1.rotation.z-=rest*(c.kind==='sauropod'?.64:.25);n2.rotation.z-=rest*.22;bones[jaw].rotation.z=-rest*(.045+.045*Math.sin(t*4));}
            if(pose.action==='rest'){n1.rotation.z-=rest*.09;hb.rotation.z=-rest*.11;}
            if(pose.action==='alert'){hb.rotation.z=rest*.11;if(c.kind==='raptor')bones[jaw].rotation.z=-rest*(.07+.08*Math.max(0,Math.sin(t*1.8)));}
            for(const [i,b] of [tail,tail2,tail3].entries())bones[b].rotation.y=Math.sin((c.kind==='marine'?t*2.3:wave)-i*.8)*(.10+i*.045)*(c.kind==='marine'?1.8:(.30+.70*move));
            if(c.kind==='marine'){
                bones[spine].rotation.y=Math.sin(t*2.3)*.055;
                for(const l of limbs){bones[l.upper].rotation.x=l.side*Math.sin(t*1.8+l.phase)*.22;bones[l.upper].rotation.y=Math.cos(t*1.8+l.phase)*.16;}
            }else{
                for(const l of limbs){
                    const a=wave+l.phase;
                    bones[l.upper].rotation.z=Math.sin(a)*move*(c.kind==='raptor'?.38:.21);
                    bones[l.knee].rotation.z=-Math.max(0,Math.cos(a))*move*(c.kind==='raptor'?.42:.21);
                    bones[l.foot].rotation.z=-bones[l.upper].rotation.z*.55-bones[l.knee].rotation.z*.7;
                }
                bones[pelvis].rotation.x=Math.sin(wave)*move*.018;
            }
            group.updateMatrixWorld(true);
        }
        function dispose(){mesh.skeleton.dispose();g.dispose();material.dispose();bump.dispose();}
        return {group,mesh,bones,animate,dispose};
    }
    return {supports,create,frame,scaleFor};
})();
