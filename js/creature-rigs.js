// v9.5: Original weighted meshes for the full immutable species catalog.
// Families share construction and animation tools, not a single generic sprite.
// Coordinates are +X forward, +Y up. Invertebrate "bones" are exoskeletal joints.
const CreatureRigs=(()=>{
    const maturity=stage=>stage==='Adult'?1:stage==='Adolescent'?.73:.47;
    const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
    const ease=x=>x*x*(3-2*x),lerp=(a,b,t)=>a+(b-a)*t;
    const cache=new Map();
    function hash(x,y,z){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
    function noise(x,y,z){
        const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z),u=ease(x-a),v=ease(y-b),w=ease(z-c);
        const plane=z=>lerp(lerp(hash(a,b,z),hash(a+1,b,z),u),lerp(hash(a,b+1,z),hash(a+1,b+1,z),u),v);
        return lerp(plane(c),plane(c+1),w);
    }
    // Original procedural material microstructure, cached by integument class.
    // These are artistic maps, not scanned physical material measurements.
    function textures(T,kind){
        const size=256,cells=kind==='hide'?19:kind==='scale'?22:16;let data=cache.get(kind);
        if(!data){
            const height=new Float32Array(size*size),albedo=new Uint8Array(size*size*4),normal=new Uint8Array(size*size*4),rough=new Uint8Array(size*size*4);
            const wrap=x=>(x%cells+cells)%cells;
            const cell=(x,y,k)=>hash(wrap(x),wrap(y),k);
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                const u=x/size*cells,v=y/size*cells,ix=Math.floor(u),iy=Math.floor(v);
                let a=100,b=100,shade=0;
                for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
                    const cx=ix+i,cy=iy+j,dx=u-cx-.18-.64*cell(cx,cy,1),dy=v-cy-.18-.64*cell(cx,cy,2),d=dx*dx+dy*dy;
                    if(d<a){b=a;a=d;shade=cell(cx,cy,3);}else if(d<b)b=d;
                }
                const gap=Math.sqrt(b)-Math.sqrt(a),plate=ease(clamp(gap*6.3)),fine=hash(x,y,9);
                const fold=.5+.5*Math.sin(v*5.8+.8*Math.sin(u*1.7));
                const grain=noise(u*3.6,v*4.1,5.7),crevice=ease(clamp(gap*8.5)),pore=hash(x>>1,y>>1,11);
                let h=.15+.47*plate+.15*crevice+.10*fold+.07*fine+.06*grain,r=.84;
                if(kind==='hide')h=.19+.35*plate+.24*fold+.09*pore+.09*grain;
                if(kind==='marine'){h=.46+.055*plate+.075*fold+.025*fine+.07*grain;r=.47;}
                if(kind==='chitin'){h=.24+.36*plate+.21*fold+.08*grain+.035*fine;r=.53;}
                if(kind==='membrane'){const vein=Math.pow(.5+.5*Math.sin(u*2.1+2.7*Math.sin(v*.75)),14);h=.35+.08*plate+.18*fold+.11*vein+.04*fine;r=.71;}
                if(kind==='fur'||kind==='feather'){
                    const strands=.5+.5*Math.sin(v*38.3+1.1*Math.sin(u*.8)+.6*Math.sin(u*3.5));
                    const barb=.5+.5*Math.sin(v*16.5+u*11.4+1.2*Math.sin(u*.7)),tuft=noise(u*2.1,v*.75,13.2);
                    h=.16+.36*strands+.13*barb+.18*tuft+.08*fine;r=.91;
                }
                height[y*size+x]=h;const k=(y*size+x)*4,val=Math.round(clamp(191+45*h+13*shade+7*grain+5*fine,0,255));
                albedo[k]=albedo[k+1]=albedo[k+2]=val;albedo[k+3]=255;
                rough[k]=rough[k+1]=rough[k+2]=Math.round(clamp(r+(h-.5)*.19,.25,.98)*255);rough[k+3]=255;
            }
            const at=(x,y)=>height[((y+size)%size)*size+(x+size)%size];
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                const dx=(at(x+1,y)-at(x-1,y))*2.25,dy=(at(x,y+1)-at(x,y-1))*2.25,L=Math.hypot(dx,dy,1),i=(y*size+x)*4;
                normal[i]=Math.round(127.5-127.5*dx/L);normal[i+1]=Math.round(127.5-127.5*dy/L);normal[i+2]=Math.round(127.5+127.5/L);normal[i+3]=255;
            }
            data={albedo,normal,rough};cache.set(kind,data);
        }
        const map=(bytes,color=false)=>{
            const t=new T.DataTexture(bytes,size,size);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;
            t.repeat.set(kind==='fur'||kind==='feather'?1.1:1.25,kind==='marine'?1.6:2.8);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
        };
        return {map:map(data.albedo,true),normalMap:map(data.normal),roughnessMap:map(data.rough)};
    }
    // Extract only high-frequency surface detail from opaque interior regions
    // of the existing original specimen artwork. No flat silhouette, background,
    // face or directional baked lighting is used as the 3D skin. Seamlessly
    // blend sampled patches into a periodic detail tile; procedural materials
    // remain the fallback when image data is unavailable.
    const artCache=new Map();
    function artDetail(pixels,width,height,id,size=256){
        if(!pixels||pixels.length!==width*height*4||width<24||height<24)return null;
        const luminance=new Float32Array(width*height),detail=new Float32Array(width*height);
        const alpha=new Uint32Array((width+1)*(height+1)),light=new Float64Array(alpha.length),pitch=width+1;
        for(let y=0;y<height;y++)for(let x=0;x<width;x++){
            const i=y*width+x,k=i*4;
            luminance[i]=(pixels[k]*.2126+pixels[k+1]*.7152+pixels[k+2]*.0722)/255;
            const a=(y+1)*pitch+x+1;alpha[a]=alpha[a-1]+alpha[a-pitch]-alpha[a-pitch-1]+(pixels[k+3]<247?1:0);light[a]=light[a-1]+light[a-pitch]-light[a-pitch-1]+luminance[i];
        }
        for(let y=4;y<height-4;y++)for(let x=4;x<width-4;x++){
            const l=x-4,r=x+5,t=y-4,b=y+5,average=(light[b*pitch+r]-light[b*pitch+l]-light[t*pitch+r]+light[t*pitch+l])/81;
            const i=y*width+x;detail[i]=clamp((luminance[i]-average)*2.0,-.23,.23);
        }
        const candidates=[];let rad=Math.min(22,Math.floor(Math.min(width,height)/6));
        for(;rad>=8&&!candidates.length;rad-=4){
        for(let y=rad+4;y<height-rad-4;y+=7)for(let x=rad+4;x<width-rad-4;x+=7){
            const l=x-rad,r=x+rad+1,t=y-rad,b=y+rad+1;
            if(alpha[b*pitch+r]-alpha[b*pitch+l]-alpha[t*pitch+r]+alpha[t*pitch+l])continue;
            let energy=0,avg=0,n=0;
            for(let dy=-rad;dy<=rad;dy+=5)for(let dx=-rad;dx<=rad;dx+=5){const i=(y+dy)*width+x+dx;energy+=Math.abs(detail[i]);avg+=luminance[i];n++;}
            energy/=n;avg/=n;
            // Exclude nearly black/white areas and prefer torso-like central
            // patches instead of eyes, extremities and narrow feature edges.
            if(avg<.16||avg>.88)continue;
            const central=1-.45*Math.abs(x/width-.47)-.26*Math.abs(y/height-.57);
            candidates.push({x,y,score:central*(.015+Math.min(energy,.115))});
        }
        if(candidates.length)break;
        }
        candidates.sort((a,b)=>b.score-a.score);
        if(!candidates.length)return null;
        const samples=candidates.slice(0,Math.min(16,candidates.length)),tile=32,n=Math.max(1,Math.round(size/tile)),out=new Float32Array(size*size);
        const wrap=k=>(k%n+n)%n;
        const sample=(gx,gy,x,y)=>{
            const a=wrap(gx),b=wrap(gy),p=samples[Math.floor(hash(a,b,id)*samples.length)%samples.length];
            const flip=hash(a,b,id+19)>.5?-1:1,flipY=hash(a,b,id+33)>.5?-1:1;
            const scale=(rad-4)/tile;
            const sx=Math.round(p.x+(x-gx*tile)*scale*flip),sy=Math.round(p.y+(y-gy*tile)*scale*flipY);
            return detail[sy*width+sx];
        };
        for(let y=0;y<size;y++)for(let x=0;x<size;x++){
            const gx=Math.floor(x/tile),gy=Math.floor(y/tile),tx=ease(x/tile-gx),ty=ease(y/tile-gy);
            out[y*size+x]=lerp(lerp(sample(gx,gy,x,y),sample(gx+1,gy,x,y),tx),lerp(sample(gx,gy+1,x,y),sample(gx+1,gy+1,x,y),tx),ty);
        }
        return out;
    }
    function addArtworkDetail(c,maps){
        const map=maps.map,normal=maps.normalMap;
        if(!map?.image?.data||!normal?.image?.data||typeof SpecimenArt==='undefined'||typeof document==='undefined')return ()=>{};
        const size=map.image.width;
        if(size!==256||map.image.height!==size)return ()=>{};
        const art=SpecimenArt.lookup(c),image=art&&SpecimenArt.requestSheet(art.sheet);
        if(!image)return ()=>{};
        let disposed=false,done=false;
        function apply(){
            if(disposed||done||!SpecimenArt.ready(image)||image.naturalWidth!==art.cols*art.size||image.naturalHeight!==art.rows*art.size)return;
            try{
                let d=artCache.get(c.id);
                if(d===undefined){
                    const canvas=document.createElement('canvas');canvas.width=canvas.height=art.size;
                    const ctx=canvas.getContext('2d',{willReadFrequently:true});
                    if(!ctx||typeof ctx.getImageData!=='function')return;
                    ctx.drawImage(image,art.cell%art.cols*art.size,Math.floor(art.cell/art.cols)*art.size,art.size,art.size,0,0,art.size,art.size);
                    d=artDetail(ctx.getImageData(0,0,art.size,art.size).data,art.size,art.size,c.id,size);
                    artCache.set(c.id,d);
                }
                if(!d)return;
                // Copy before modifying: cached procedural byte arrays are
                // shared, but each species receives its own texture data.
                const color=new Uint8Array(map.image.data),norm=new Uint8Array(normal.image.data),at=(x,y)=>d[((y+size)%size)*size+(x+size)%size];
                for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                    const i=(y*size+x)*4,val=at(x,y);
                    for(let k=0;k<3;k++)color[i+k]=Math.round(clamp(color[i+k]+val*100,0,255));
                    const nx=(norm[i]/127.5-1)-(at(x+1,y)-at(x-1,y))*.48;
                    const ny=(norm[i+1]/127.5-1)-(at(x,y+1)-at(x,y-1))*.48;
                    const nz=norm[i+2]/127.5-1,mag=Math.hypot(nx,ny,nz)||1;
                    norm[i]=Math.round(127.5+nx/mag*127.5);norm[i+1]=Math.round(127.5+ny/mag*127.5);norm[i+2]=Math.round(127.5+nz/mag*127.5);
                }
                map.image.data=color;normal.image.data=norm;map.userData.artDetail=c.id;normal.userData.artDetail=c.id;map.needsUpdate=true;normal.needsUpdate=true;done=true;
            }catch(_){/* Image decode/canvas failure must never break live optics. */}
        }
        if(SpecimenArt.ready(image))apply();
        else if(typeof image.addEventListener==='function')image.addEventListener('load',apply,{once:true});
        return ()=>{disposed=true;if(typeof image.removeEventListener==='function')image.removeEventListener('load',apply);};
    }
    function builder(T,c){
        const root=new T.Group();root.name=c.name+' · original skeletal model';
        const bones=[],bind=[],pos=[],col=[],uv=[],si=[],sw=[],faces=[[],[],[],[]],seams=[];
        const primary=new T.Color(c.color),belly=new T.Color(c.belly),accent=new T.Color(c.accent);
        const v=(x,y,z)=>new T.Vector3(x,y,z);
        const limbs=[],arms=[],paddles=[],wings=[],tails=[],extras=[],lids=[];
        let pelvis=0,spine=0,neck=-1,neck2=-1,head=-1,jaw=-1,swimOffset=0,grounded=true;
        // Body rings are the canonical attachment surface. Features sample
        // the same bind-space positions AND blended weights as the skin.
        let bodyRings=null;
        const attachments=[],features={feathers:[],sail:[],skull:null,forelimbs:[],crest:null};
        function bone(name,parent,x,y,z=0){
            const b=new T.Bone(),p=v(x,y,z),i=bones.length;b.name=name;b.position.copy(p);
            if(parent!=null){b.position.sub(bind[parent]);bones[parent].add(b);}
            bones.push(b);bind.push(p);return i;
        }
        function rigBody(y,shoulderY,tailPoints,hipX=-.58,shoulderX=.56){
            pelvis=bone('pelvis',null,hipX,y);
            spine=bone('spine',pelvis,shoulderX,shoulderY);
            let parent=pelvis;
            for(let i=0;i<tailPoints.length;i++){const p=tailPoints[i];parent=bone('tail '+(i+1),parent,...p);tails.push(parent);}
        }
        function neckHead(n1,n2,h,j){
            neck=bone('neck',spine,...n1);neck2=bone('upper neck',neck,...n2);head=bone('head',neck2,...h);jaw=bone('jaw',head,...j);
        }
        function shade(p,dorsal,base=null){
            if(base!==null)return new T.Color(base);
            const n=noise(p.x*1.65+c.id*.071,p.y*1.8,p.z*2.5)+.26*(noise(p.x*5.4,p.y*5.4,p.z*5.4)-.5);
            let pattern=ease(clamp((n-.44)/.24));
            if(c.pattern==='barred')pattern=ease(clamp((.5+.5*Math.sin(p.x*4.1+p.y*.7+2*noise(p.x*1.8,p.y*1.8,p.z*1.5))-.44)/.38));
            if(c.pattern==='dappled')pattern=ease(clamp((noise(p.x*3.7+c.id*.11,p.y*4.7,p.z*4.7)-.54)/.23));
            const intensity=clamp(pattern*(.67+.35*dorsal),0,.96);
            const countershade=ease(clamp((-dorsal+.12)/1.12));
            const micro=noise(p.x*9,p.y*9,p.z*9),large=noise(p.x*.72,p.y*.91,p.z*.86);
            return primary.clone().lerp(belly,countershade*.90).lerp(accent,intensity*.91).multiplyScalar(.85+.13*micro+.14*large-.10*intensity+.04*countershade);
        }
        function vertex(p,a,b,t,color,u,w){
            const i=pos.length/3;pos.push(p.x,p.y,p.z);col.push(color.r,color.g,color.b);uv.push(u,w);
            si.push(a,b,0,0);sw.push(1-t,t,0,0);return i;
        }
        const P=(x,y,z,ry,rz,bone)=>[x,y,z,ry,rz,bone];
        // Monotone cubic interpolation for radius avoids the repeated
        // pinched bands produced by forcing every control ring to zero slope.
        function radiusAt(points,k,t,axis){
            const a=points[k][axis],b=points[k+1][axis],d=b-a;
            const slope=(x,y)=>x*y>0?2*x*y/(x+y):0;
            const m0=k?slope(a-points[k-1][axis],d):d;
            const m1=k+2<points.length?slope(d,points[k+2][axis]-b):d;
            return Math.max(.004,(2*t*t*t-3*t*t+1)*a+(t*t*t-2*t*t+t)*m0+(-2*t*t*t+3*t*t)*b+(t*t*t-t*t)*m1);
        }
        function tube(points,{color=null,mat=0,segments=20,steps=5,attachment=null}={}){
            const main=bodyRings===null&&c.family!=='arthropod'&&pos.length===0;
            if(main){segments+=10;steps+=3;bodyRings=[];}
            else if(segments>=13){segments+=4;steps+=1;}
            const curve=new T.CatmullRomCurve3(points.map(p=>v(...p.slice(0,3)))),from=pos.length/3,count=(points.length-1)*steps;
            const isSoft=mat===0&&color===null;
            let arc=0,previous=null;
            for(let j=0;j<=count;j++){
                const f=j/count,k=Math.min(points.length-2,Math.floor(f*(points.length-1))),t=f*(points.length-1)-k,a=points[k],b=points[k+1],center=curve.getPoint(f),tangent=curve.getTangent(f);
                if(previous)arc+=center.distanceTo(previous);previous=center;
                let side=v(0,0,1).addScaledVector(tangent,-tangent.z);
                if(side.lengthSq()<.025)side=v(0,1,0).addScaledVector(tangent,-tangent.y);
                side.normalize();const top=side.clone().cross(tangent).normalize();
                const ry=radiusAt(points,k,t,3),rz=radiusAt(points,k,t,4),w=attachment||{a:a[5],b:b[5],t};
                if(main)bodyRings.push({center,top,side,ry,rz,w,from:from+j*(segments+1),segments});
                for(let i=0;i<=segments;i++){
                    const theta=i/segments*Math.PI*2,d=Math.cos(theta),sin=Math.sin(theta);
                    // Slight asymmetric living tissue variation; never perturb
                    // accessory attachments or pinched tips.
                    const shoulder=main&&c.family==='biped'?Math.exp(-(((center.x-.48)/.58)**2))*Math.pow(Math.abs(sin),3)*(.055+.018*Math.cos(theta*2)):0;
                    const hip=main&&c.family==='biped'?Math.exp(-(((center.x+.62)/.63)**2))*Math.pow(Math.abs(sin),4)*.070:0;
                    const shape=isSoft?1+.036*(noise(center.x*3.1+d,center.y*2.7+sin,center.z*2.4+c.id*.31)-.5)+.027*Math.sin(theta*3+arc*.78)+shoulder+hip:1;
                    const p=center.clone().addScaledVector(top,d*ry*shape).addScaledVector(side,sin*rz*shape);
                    vertex(p,w.a,w.b,w.t,shade(p,d,color),arc*.58,i/segments);
                    if(i&&j){const x=from+(j-1)*(segments+1)+i-1,y=x+segments+1;faces[mat].push(x,x+1,y,y,x+1,y+1);}
                }
                seams.push([from+j*(segments+1),from+j*(segments+1)+segments]);
            }
        }
        // Exact sampled ring vertex nearest the requested dorsal position.
        // Using its weight pair keeps base anchors embedded as the tail/neck bends.
        function dorsal(x,z=0,inset=.13){
            if(!bodyRings?.length)throw Error('Missing dorsal attachment surface');
            let best=null,score=Infinity;
            for(const ring of bodyRings){
                if(Math.abs(ring.center.x-x)>.75)continue;
                for(let i=0;i<=ring.segments;i++){
                    const theta=i/ring.segments*Math.PI*2;if(Math.cos(theta)<.05)continue;
                    const ix=(ring.from+i)*3,dx=pos[ix]-x,dz=pos[ix+2]-z,d=dx*dx+dz*dz;
                    if(d<score){score=d;best={p:v(pos[ix],pos[ix+1],pos[ix+2]),ring,vertex:ring.from+i};}
                }
            }
            if(!best){const ring=bodyRings.reduce((a,b)=>Math.abs(b.center.x-x)<Math.abs(a.center.x-x)?b:a);const ix=ring.from*3;best={p:v(pos[ix],pos[ix+1],pos[ix+2]),ring,vertex:ring.from};}
            const n=best.p.clone().sub(best.ring.center).normalize(),point=best.p.clone().addScaledVector(n,-Math.min(inset,best.ring.ry*.35));
            return {...best,point,w:best.ring.w};
        }
        function attachPlate(x,z,width,height,color,shape='plate'){
            const rear=dorsal(x-width*.48,z,.15),front=dorsal(x+width*.48,z,.15),mid=dorsal(x,z,.13);
            const points=[rear.point.toArray(),[rear.point.x-.10,mid.p.y+height*.51,mid.p.z],[mid.p.x-.09,mid.p.y+height,mid.p.z],[front.point.x+.04,mid.p.y+height*.61,mid.p.z],front.point.toArray()];
            const begin=pos.length/3;
            plate(points,mid.w.a,color,shape==='spine'?.07:.13,0,[rear.w,mid.w,mid.w,mid.w,front.w]);
            attachments.push({kind:'plate',vertices:[begin+1,begin+5],surface:[rear.vertex,front.vertex]});
        }
        function attachSpike(x,z,dx,height,dz,r,color){
            const d=dorsal(x,z,.16),a=d.point.toArray(),b=[d.p.x+dx,d.p.y+height,d.p.z+dz],m=a.map((q,i)=>lerp(q,b[i],.52));m[1]+=.045;
            const begin=pos.length/3;
            tube([P(...a,r,r*.78,d.w.a),P(...m,r*.56,r*.49,d.w.a),P(...b,.006,.006,d.w.a)],{color,mat:1,segments:11,steps:5,attachment:d.w});
            attachments.push({kind:'spike',vertices:[begin],surface:[d.vertex]});
        }
        function surfaceRing(ring,i,inset=.04){
            const ix=(ring.from+i)*3,p=v(pos[ix],pos[ix+1],pos[ix+2]),normal=p.clone().sub(ring.center).normalize();
            return {p,normal,point:p.clone().addScaledVector(normal,-Math.min(inset,ring.ry*.3)),w:ring.w,vertex:ring.from+i};
        }
        // Sparse tapered coat clumps lie along the deforming surface rather
        // than lining up as a second ridge of spheres on the animal's back.
        function coatTuft(x,theta,length,width,relief,color=null){
            const ring=bodyRings.reduce((a,b)=>Math.abs(b.center.x-x)<Math.abs(a.center.x-x)?b:a);
            const i=Math.round(((theta/(Math.PI*2)%1+1)%1)*ring.segments),d=surfaceRing(ring,i,.025);
            const tangent=v(-1,-.14,0).addScaledVector(d.normal,-v(-1,-.14,0).dot(d.normal)).normalize();
            let side=d.normal.clone().cross(tangent).normalize();if(side.lengthSq()<.01)side=v(0,0,1);
            const p=d.point,mid=p.clone().addScaledVector(tangent,length*.47).addScaledVector(d.normal,relief),tip=p.clone().addScaledVector(tangent,length).addScaledVector(d.normal,relief*.4);
            const points=[p,mid.clone().addScaledVector(side,width),mid.clone().addScaledVector(d.normal,relief*.28),mid.clone().addScaledVector(side,-width),tip],from=pos.length/3;
            for(let k=0;k<points.length;k++){const q=points[k];vertex(q,d.w.a,d.w.b,d.w.t,shade(q,Math.cos(theta),color),k===0?0:k===4?1:.5,k===1?0:k===3?1:.5);}
            faces[3].push(from,from+1,from+2,from,from+2,from+3,from+2,from+1,from+4,from+3,from+2,from+4);
        }
        // One row per actual body ring avoids jagged duplicate samples and
        // gives the continuous sail exactly the deforming skin's weights.
        function dorsalSail(x0,x1,height,color){
            const rings=bodyRings.filter(r=>r.center.x>=x0&&r.center.x<=x1).sort((a,b)=>a.center.x-b.center.x);
            if(rings.length<2)return;
            const count=rings.length-1,rows=8,from=pos.length/3;
            for(let j=0;j<=count;j++){
                const f=j/count,d=surfaceRing(rings[j],0,.15),rise=height*Math.pow(Math.sin(Math.PI*f),.62);
                for(let k=0;k<=rows;k++){
                    const q=k/rows,point=d.point.clone().add(v(-.065*Math.sin(f*Math.PI)*q,(rise+.05)*q,.035*Math.sin(q*Math.PI)*Math.sin(f*Math.PI)));
                    const band=.5+.5*Math.sin(f*count*.77),pig=new T.Color(color).lerp(accent,clamp(q*.58+band*.17));
                    vertex(point,d.w.a,d.w.b,d.w.t,pig,f,q);
                    if(j&&k){const a=from+(j-1)*(rows+1)+k-1,b=a+rows+1;faces[0].push(a,b,a+1,b,b+1,a+1);}
                }
                attachments.push({kind:'sail',vertices:[from+j*(rows+1)],surface:[d.vertex]});
            }
        }
        function oval(x,y,z,sx,sy,sz,b,color=null,mat=0,rx=0,ry=0,rz=0,detail=14){
            const g=new T.SphereGeometry(1,detail,Math.max(7,Math.round(detail*.65)));
            g.scale(sx,sy,sz);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
            const p=g.attributes.position,u=g.attributes.uv,offset=pos.length/3;
            for(let i=0;i<p.count;i++){const point=v(p.getX(i),p.getY(i),p.getZ(i));vertex(point,b,b,0,shade(point,clamp((point.y-y)/Math.max(sy,.01),-1,1),color),u.getX(i),u.getY(i));}
            for(const ix of g.index.array)faces[mat].push(ix+offset);
            const rows=Math.max(7,Math.round(detail*.65));
            for(let j=1;j<rows;j++)seams.push([offset+j*(detail+1),offset+j*(detail+1)+detail]);
            g.dispose();
        }
        function spike(a,b,r,boneId,color=0xc9b69a,curve=.0){
            const m=[lerp(a[0],b[0],.55),lerp(a[1],b[1],.55)+curve,lerp(a[2],b[2],.55)];
            tube([P(...a,r,r*.8,boneId),P(...m,r*.53,r*.48,boneId),P(...b,.008,.008,boneId)],{color,mat:1,segments:10,steps:4});
        }
        // A thick-edged silhouette plate for frills, sails, fins and osteoderms.
        function plate(points,b,color=c.accent,thickness=.07,mat=1,weights=null){
            const n=points.length,center=points.reduce((s,p)=>s.add(v(...p)),v(0,0,0)).multiplyScalar(1/n);
            const a=pos.length/3;
            for(const side of [-1,1]){
                const w=weights?.[Math.floor(n/2)]||{a:b,b,t:0};
                vertex(center.clone().add(v(0,0,side*thickness*.6)),w.a,w.b,w.t,shade(center,0,color),.5,.5);
                for(let i=0;i<n;i++){const p=v(...points[i]),q=weights?.[i]||{a:b,b,t:0};p.z+=side*thickness*.5;vertex(p,q.a,q.b,q.t,shade(p,0,color),i/n,1);}
            }
            for(let i=0;i<n;i++){const j=(i+1)%n,e=a+1+i,f=a+1+j,g=e+n+1,h=f+n+1;
                faces[mat].push(a,f,e,a+n+1,g,h,e,f,g,f,h,g);}
        }
        function eyePair(x,y,z,r,h=head,color=0xb38a4b,slit=false){
            for(const side of [-1,1]){
                oval(x,y,z*side,r*1.22,r*.91,r*.43,h,0x30251e,1,0,0,0,16);
                oval(x+.009,y,z*side+side*r*.17,r*.72,r*.65,r*.38,h,color,2,0,0,0,16);
                oval(x+.014,y,z*side+side*r*.43,r*(slit?.23:.43),r*.54,r*.19,h,0x171711,2,0,0,0,16);
                oval(x-r*.04,y+r*.57,z*side+side*r*.10,r*1.15,r*.25,r*.31,h,null,0,0,0,.08,14);
            }
        }
        function nostrils(x,y,z,r,b=head){
            for(const side of [-1,1]){
                oval(x,y,z*side,r*1.22,r*.66,r*.28,b,null,0,0,0,-.18,12);
                oval(x+.009,y+.004,z*side+side*r*.19,r*.68,r*.35,r*.16,b,0x40302a,1,0,0,-.18,12);
            }
        }
        // Individually authored upper and lower cranial skins. The mouth seam
        // is a contour, not an oval stuck beneath a generic cylindrical head.
        // Teeth and gums follow the lip profile and deform with the jaw bone.
        function sculptFace({hx,hh,depth,length,rows,eye=.18,eyeX=.025,beak=false,iris=0xc49a58,slit=false,noseX=.78,jawWidth=.91,showTeeth=!beak,showNostrils=true,mammal=false}){
            const from=pos.length/3,segments=32,steps=9,count=(rows.length-1)*steps;
            const signed=(k,t,j)=>{
                const a=rows[k][j],b=rows[k+1][j],d=b-a,slope=(x,y)=>x*y>0?2*x*y/(x+y):0;
                const m0=k?slope(a-rows[k-1][j],d):d,m1=k+2<rows.length?slope(d,rows[k+2][j]-b):d;
                return (2*t*t*t-3*t*t+1)*a+(t*t*t-2*t*t+t)*m0+(-2*t*t*t+3*t*t)*b+(t*t*t-t*t)*m1;
            };
            const sample=f=>{
                f=clamp(f,rows[0][0],rows.at(-1)[0]);let k=0;
                while(k<rows.length-2&&f>rows[k+1][0])k++;
                const t=(f-rows[k][0])/(rows[k+1][0]-rows[k][0]);
                return {x:hx+f*length,top:hh+signed(k,t,1)*depth,lip:hh+signed(k,t,2)*depth,w:Math.max(.01,signed(k,t,3)*depth),mand:Math.max(.013,signed(k,t,4)*depth)};
            };
            const first=rows[0][0],last=rows.at(-1)[0],gum=new T.Color(0x623833),oral=new T.Color(0x382522),hornColor=new T.Color(0x776044);
            for(const lower of [false,true]){
                const start=pos.length/3,boneId=lower?jaw:head;
                for(let j=0;j<=count;j++){
                    const f=lerp(first,last,j/count),p=sample(f);
                    for(let k=0;k<=segments;k++){
                        const theta=k/segments*Math.PI*2,co=Math.cos(theta),sn=Math.sin(theta);
                        const q=co>=0?Math.pow(co,.68):-Math.pow(-co,.75);
                        const width=lower?p.w*jawWidth:p.w;
                        const cheek=Math.exp(-(((f+.11)/.26)**2))*Math.pow(Math.abs(sn),2);
                        const snoutShape=mammal?1+.09*cheek:1+.035*cheek;
                        const z=Math.sign(sn)*Math.pow(Math.abs(sn),.86)*width*snoutShape;
                        const y=lower?p.lip-depth*.07+(q>0?q*depth*.055:q*p.mand):p.lip+(q>0?q*(p.top-p.lip):q*depth*.065);
                        const point=v(p.x,y,z);
                        let pigment=shade(point,lower?-.65+.30*q:.35+.65*q);
                        if(!lower){
                            // Localized orbital and snout markings; they do
                            // not inherit the torso's exact pigment pattern.
                            const orbit=Math.exp(-(((f-eyeX)/.23)**2)-((q-.48)/.43)**2);
                            pigment.lerp(accent,.27*orbit);
                            if(beak&&f>.56)pigment.lerp(hornColor,ease(clamp((f-.56)/.28))*.87);
                            if(q<-.18)pigment.lerp(oral,ease(clamp((-q-.18)/.6))*.92);
                        }else{
                            if(beak&&f>.58)pigment.lerp(hornColor,ease(clamp((f-.58)/.27))*.83);
                            if(q>.19)pigment.lerp(gum,ease(clamp((q-.19)/.58))*.86);
                        }
                        vertex(point,boneId,boneId,0,pigment,(f-first)*1.15,k/segments);
                        if(j&&k){const a=start+(j-1)*(segments+1)+k-1,b=a+segments+1;faces[0].push(a,a+1,b,b,a+1,b+1);}
                    }
                    seams.push([start+j*(segments+1),start+j*(segments+1)+segments]);
                }
                for(const end of [0,count]){
                    const p=sample(end===0?first:last),point=v(p.x,lower?p.lip-p.mand*.46:(p.top+p.lip)*.50,0),center=vertex(point,boneId,boneId,0,shade(point,lower?-.6:.35),0.5,0.5),ring=start+end*(segments+1);
                    for(let k=0;k<segments;k++)if(end===0)faces[0].push(center,ring+k+1,ring+k);else faces[0].push(center,ring+k,ring+k+1);
                }
            }
            const socket=sample(eyeX),eyeY=socket.lip+(socket.top-socket.lip)*.57,eyeZ=socket.w*.94,r=depth*eye;
            for(const side of [-1,1]){
                const z=side*eyeZ;
                // Shallow socket, iris and individually sculpted lids.
                oval(socket.x,eyeY,z,r*1.18,r*1.02,r*.25,head,0x30261f,1,0,0,-.10,18);
                oval(socket.x+.008,eyeY,z+side*r*.14,r*.79,r*.74,r*.29,head,iris,2,0,0,0,20);
                oval(socket.x+.020,eyeY,z+side*r*.33,r*(slit?.25:.43),r*.59,r*.16,head,0x151410,2,0,0,0,18);
                const lid=bone('upper eyelid '+side,head,socket.x-.009,eyeY+r*.65,z+side*r*.07);
                oval(socket.x-.009,eyeY+r*.65,z+side*r*.07,r*1.25,r*.30,r*.32,lid,null,0,0,0,-.09,16);
                lids.push({b:lid,r,base:bind[lid].clone().sub(bind[head])});
                oval(socket.x+.014,eyeY-r*.68,z+side*r*.04,r*1.02,r*.21,r*.21,head,null,0,0,0,.08,14);
            }
            const nostril=sample(noseX),nr=depth*.11;
            if(showNostrils)nostrils(nostril.x,nostril.lip+(nostril.top-nostril.lip)*.54,nostril.w*.94,nr,head);
            if(showTeeth&&!beak){
                const teethCount=Math.max(5,Math.min(18,Math.round(length*11)));
                for(let j=0;j<teethCount;j++){
                    const f=lerp(.12,.94,(j+.35)/teethCount),p=sample(f),r=depth*(.12+.07*Math.sin(Math.PI*j/teethCount));
                    for(const side of [-1,1]){
                        const z=p.w*.75*side;
                        spike([p.x,p.lip-depth*.03,z],[p.x+.017,p.lip-r*1.13,z*.98],r*.25,head,0xd2c5a5,.008);
                        if(j%2===0)spike([p.x+length*.02,p.lip-depth*.095,z*.88],[p.x+length*.035,p.lip+depth*.027,z*.87],r*.19,jaw,0xc3b697,.004);
                    }
                }
            }
            features.skull={rings:rows,from,to:pos.length/3,eyeX,eyeDepth:eye,beak};
            return {sample,socket};
        }
        // Pennaceous feather blades are tapered, cambered and weighted to an
        // explicit limb or tail region. They do not cross over into unfeathered
        // species or form a generic dorsal ridge.
        function featherBlade(a,b,width,normal,boneId,region,band=0,weight=null){
            const along=b.clone().sub(a),side=normal.clone().cross(along).normalize();
            if(side.lengthSq()<.001)return;
            const from=pos.length/3,w=weight||{a:boneId,b:boneId,t:0},rows=7;
            for(let j=0;j<=rows;j++){
                const f=j/rows,p=a.clone().lerp(b,f).addScaledVector(normal,Math.sin(f*Math.PI)*width*.27),ww=width*Math.pow(Math.sin(Math.PI*f),.72)*(.95-.25*f);
                const tone=band?ease(clamp((Math.sin(f*12+band)+.65)/1.8)):f*.28;
                for(let k=-1;k<=1;k++){
                    const point=p.clone().addScaledVector(side,k*ww).addScaledVector(normal,k===0?width*.12:0),pig=shade(point,.18).lerp(accent,tone*.64);
                    if(k===0)pig.multiplyScalar(1.09);
                    vertex(point,w.a,w.b,w.t,pig,f,(k+1)/2);
                    if(j&&k>-1){const x=from+(j-1)*3+k,y=x+3;faces[3].push(x,x+1,y,y,x+1,y+1);}
                }
            }
            features.feathers.push({region,from,to:pos.length/3});
        }
        // A sculpted, closed cross-section dorsal sail: broad fleshy base,
        // thin rounded crown, asymmetrical profile and radial pigmentation.
        // Spinosaurus has ONLY this back sail; its tail is a regular skin loft.
        function sculptSail(x0,x1,peak,color,kind){
            const rings=bodyRings.filter(r=>r.center.x>=x0&&r.center.x<=x1).sort((a,b)=>a.center.x-b.center.x);
            if(rings.length<3)return;
            const from=pos.length/3,n=rings.length-1,seg=24;
            const heights=kind==='spinosaur'?[0,.27,.61,.87,1,.96,.77,.40,.13,0]:[0,.45,.85,1,.70,.22,0];
            for(let j=0;j<=n;j++){
                const f=j/n,g=f*(heights.length-1),k=Math.min(heights.length-2,Math.floor(g)),t=g-k,h=lerp(heights[k],heights[k+1],ease(t));
                const d=surfaceRing(rings[j],0,.18),height=.035+peak*h,baseWidth=(kind==='spinosaur'?.17:.24)*(.30+.70*h);
                for(let i=0;i<=seg;i++){
                    const theta=i/seg*Math.PI*2,co=Math.cos(theta),sin=Math.sin(theta),q=(co+1)*.5;
                    const scallop=kind==='spinosaur'?Math.sin(f*Math.PI*16)*.035*h*q*q:0;
                    const radialRib=kind==='spinosaur'?1+.12*Math.cos(f*40-q*1.35)*Math.sin(Math.PI*q):1;
                    const point=d.point.clone().add(v(-.11*Math.sin(f*Math.PI)*q,height*q+scallop,Math.sign(sin)*Math.pow(Math.abs(sin),.82)*baseWidth*(1-.64*q)*radialRib));
                    const rib=.5+.5*Math.cos(f*40-q*1.35),shadeColor=new T.Color(color).lerp(primary,(1-ease(clamp(q/.40)))*.75).lerp(accent,.27*rib*q+.25*q);
                    shadeColor.multiplyScalar(.89+.18*rib+.085*noise(point.x*4,point.y*5,c.id));
                    if(kind==='spinosaur')shadeColor.lerp(new T.Color(0xb78c52),Math.pow(q,2)*.23);
                    vertex(point,d.w.a,d.w.b,d.w.t,shadeColor,f*1.6,i/seg);
                    if(j&&i){const a=from+(j-1)*(seg+1)+i-1,b=a+seg+1;faces[0].push(a,a+1,b,b,a+1,b+1);}
                }
                seams.push([from+j*(seg+1),from+j*(seg+1)+seg]);
                attachments.push({kind:'sail',vertices:[from+j*(seg+1)+seg/2],surface:[d.vertex]});
            }
            for(const j of [0,n]){
                const ring=from+j*(seg+1),d=surfaceRing(rings[j],0,.18),center=v(0,0,0);
                for(let i=0;i<seg;i++)center.add(v(pos[(ring+i)*3],pos[(ring+i)*3+1],pos[(ring+i)*3+2]));
                center.multiplyScalar(1/seg);
                const ci=vertex(center,d.w.a,d.w.b,d.w.t,new T.Color(color).lerp(primary,.65),j/n,.5);
                for(let i=0;i<seg;i++)if(j===0)faces[0].push(ci,ring+i+1,ring+i);else faces[0].push(ci,ring+i,ring+i+1);
            }
            features.sail.push({kind,from,to:pos.length/3,x0,x1,closed:true});
        }
        function teeth(x0,x1,y,z,count,jawBone=head,large=.075){
            for(const side of [-1,1])for(let i=0;i<count;i++){
                const x=lerp(x0,x1,(i+.3)/count),r=large*(1-.40*i/count);
                spike([x,y,z*side],[x+.012,y-r*1.55,z*side],r*.34,jawBone,0xc8bba0);
            }
        }
        function leg(label,x,y,z,footX,r,{parent=x<0?pelvis:spine,biped=false,claws=false,hoof=false,phase=(x<0?Math.PI:0)+(z<0?Math.PI:0),sickle=false,toeScale=1}={}){
            const a=bone(label+' upper',parent,x,y,z);
            const kneeX=x+(biped?.37:x<0?-.27:.21),kneeY=y*.52,k=bone(label+' knee',a,kneeX,kneeY,z);
            const ankleX=footX-(biped?.18:0),ankleY=biped?y*.19:.24,ank=bone(label+' ankle',k,ankleX,ankleY,z);
            const foot=bone(label+' toes',ank,footX,.14,z);
            tube([P(x,y+.18,z*.48,.035,.035,parent),P(x,y+.09,z*.76,r*1.04,r*.96,parent),P(x,y-.12,z,r*.95,r*.85,a),P(kneeX,kneeY,z,r*.65,r*.57,k),P(ankleX,ankleY,z,r*.41,r*.43,ank),P(footX+.07,.17,z,r*.60,r*.58,foot),P(footX+.08,.045,z,r*.51,r*.49,foot),P(footX+.08,.041,z,.01,.01,foot)],{segments:16,steps:5});
            const digits=hoof?2:3;
            for(let i=0;i<digits;i++){
                const zz=z+(i-(digits-1)/2)*r*.48;
                if(claws){
                    const reach=((i===1?.34:.27)+r*.32)*toeScale;
                    oval(footX+.11+reach*.36,.115,zz,reach*.55,.078,r*.22,foot,null,0,0,0,-.10,12);
                    if(sickle&&i===(z>0?0:2)){
                        tube([P(footX+.11+reach*.63,.14,zz,r*.25,r*.22,foot),P(footX+.30+reach*.62,.31,zz,r*.18,r*.13,foot),P(footX+.39+reach*.62,.27,zz,.009,.008,foot)],{mat:1,color:0x4f4034,segments:10,steps:5});
                    }else spike([footX+.11+reach*.70,.126,zz],[footX+.11+reach,.062,zz+(i-1)*r*.12],r*.17,foot,0x594b3a,.027);
                }
                else oval(footX+.12+r*.46,.09,zz,r*.21,.074,r*.18,foot,hoof?0x504437:0x8c7b61,1,0,0,0,10);
            }
            limbs.push({a,k,ank,foot,phase,biped});
        }
        function forearm(side,x,y,z,length,thick,{longClaw=false,feathers=false,tiny=false}={}){
            const from=pos.length/3;
            const a=bone('arm '+side,spine,x,y,z*side),elbow=bone('elbow '+side,a,x-.13,y-length*.55,z*side*1.2),wrist=bone('wrist '+side,elbow,x+length*.34,y-length*.73,z*side*1.32);
            tube([P(x,y+.06,z*side*.70,thick*.78,thick*.78,spine),P(x,y+.04,z*side,thick,thick,a),P(x-.13,y-length*.55,z*side*1.2,thick*.70,thick*.62,elbow),P(x+length*.34,y-length*.73,z*side*1.32,thick*.45,thick*.38,wrist),P(x+length*.46,y-length*.67,z*side*1.32,.015,.02,wrist)],{segments:13});
            for(let i=0;i<(tiny?2:3);i++){
                const zz=z*side*1.32+side*i*.055,claw=longClaw?.64:tiny?.09:.17;
                spike([x+length*.37,y-length*.70,zz],[x+length*.43+claw*.65,y-length*.8-claw*.7,zz],thick*.20,wrist,0x57493a,.04);
            }
            if(feathers){
                const count=feathers==='shortwing'?7:feathers==='ostrich'?9:13,span=feathers==='shaggy'?.77:feathers==='cryo'?.56:feathers==='shortwing'?.36:feathers==='ostrich'?.34:.53;
                for(let i=0;i<count;i++){
                    const f=i/(count-1),b=f<.46?elbow:wrist,p=bind[b],start=v(p.x+.03+f*.12,p.y-.03,p.z+side*thick*.60);
                    const end=start.clone().add(v(-span*(.62+.38*Math.sin(f*Math.PI)), -span*(.27+.3*f),side*span*.31));
                    featherBlade(start,end,.058+span*.04,v(0,.42,side*.9).normalize(),b,'forelimb',i%3*1.4);
                }
            }
            features.forelimbs.push({side,from,to:pos.length/3,bones:[a,elbow,wrist],digits:tiny?2:3});
            arms.push({a,elbow,wrist,phase:side*Math.PI*.5});
        }
        function paddle(side,x,y,z,span,width,parent=x<0?pelvis:spine){
            const a=bone('paddle '+x+' '+side,parent,x,y,side*z),tip=bone('paddle tip '+x+' '+side,a,x-.22,y-.05,side*(z+span*.62));
            tube([P(x,y,side*z,.14,width*.61,a),P(x-.12,y-.06,side*(z+span*.38),.105,width,a),P(x-.35,y-.09,side*(z+span*.72),.075,width*.65,tip),P(x-.69,y-.10,side*(z+span),.012,.02,tip)],{segments:16});
            paddles.push({a,tip,side,phase:(x<0?Math.PI:0)+(side<0?Math.PI:0)});
        }
        function wing(side,span,cord,feathered=false,insect=false,offset=0){
            const z0=insect?.10:.27,x0=.45+offset,y0=insect?.06:.17;
            const a=bone('wing root '+side+' '+offset,spine,x0,y0,side*z0);
            const e=bone('wing elbow '+side+' '+offset,a,x0+.13,y0,side*(z0+span*.35));
            const w=bone('wing wrist '+side+' '+offset,e,x0+.05,y0-.02,side*(z0+span*.68));
            const tip=bone('wing tip '+side+' '+offset,w,x0-.65,y0-.09,side*(z0+span));
            const rows=[
                [v(x0,y0,side*z0),v(x0-cord*.60,y0-.04,side*z0),a],
                [v(x0+.13,y0,side*(z0+span*.35)),v(x0-cord,y0-.07,side*(z0+span*.35)),e],
                [v(x0+.05,y0-.02,side*(z0+span*.68)),v(x0-cord*.76,y0-.12,side*(z0+span*.68)),w],
                [v(x0-.65,y0-.09,side*(z0+span)),v(x0-.68,y0-.10,side*(z0+span)),tip]
            ];
            // A cambered skin patch sharing joint weights at each span joint.
            const N=15,M=9,start=pos.length/3,mat=insect?3:feathered?3:0;
            for(let j=0;j<=N;j++){
                const f=j/N,k=Math.min(rows.length-2,Math.floor(f*(rows.length-1))),t=f*(rows.length-1)-k;
                const p=rows[k],q=rows[k+1],leading=p[0].clone().lerp(q[0],t),trailing=p[1].clone().lerp(q[1],t);
                for(let i=0;i<=M;i++){
                    const u=i/M,point=leading.clone().lerp(trailing,u);point.y+=Math.sin(u*Math.PI)*.10*Math.sin(f*Math.PI);
                    vertex(point,p[2],q[2],t,shade(point,.2,insect?0xb7a68a:null),f,u);
                    if(i&&j){const s=start+(j-1)*(M+1)+i-1,t=s+M+1;faces[mat].push(s,t,s+1,t,t+1,s+1);}
                }
            }
            // Rigid visual spars are weighted to the actual hinge hierarchy.
            tube([P(x0,y0,side*z0,insect?.032:.12,insect?.032:.12,a),P(x0+.13,y0,side*(z0+span*.35),insect?.023:.08,insect?.022:.07,e),P(x0+.05,y0-.02,side*(z0+span*.68),.042,.045,w),P(x0-.65,y0-.09,side*(z0+span),.007,.009,tip)],{segments:10,steps:5,color:insect?0x6c6650:null});
            if(feathered)for(let i=0;i<14;i++){
                const f=.12+.85*i/13,b=f<.35?a:f<.68?e:w;
                const zz=side*(z0+span*f),xx=x0-cord*(.55+.28*Math.sin(Math.PI*f)),length=.28+cord*.43*Math.sin(Math.PI*f);
                const start=v(xx+.14,y0-.005,zz-side*.06),end=v(xx-length,y0-.10,zz+side*(.16+.18*f));
                featherBlade(start,end,.10+.05*f,v(0,1,0),b,'wing',i%3*.95);
            }
            if(insect)for(let i=1;i<5;i++){
                const f=i/5,b=f<.35?a:f<.68?e:w,zz=side*(z0+span*f);
                tube([P(x0,y0,zz,.013,.013,b),P(x0-cord*.72,y0-.03,zz,.006,.006,b)],{segments:6,steps:2,color:0x867b61,mat:1});
            }
            wings.push({a,e,w,tip,side,insect,offset});
        }
        function biped(){
            // Distinct proportions and head dimensions matched to the original
            // illustrations. Hip, chest and neck are independent rather than
            // translating the same model in three axes.
            const forms={
                velociraptor:[1.65,1.61,.45,.29,.65,.61,3.45,.83,'raptor'],
                atrociraptor:[1.56,1.60,.51,.36,.51,.54,3.07,.70,'raptor'],
                utahraptor:[1.94,1.97,.70,.48,.82,.63,3.57,1.04,'raptor'],
                cryoraptor:[1.81,1.87,.64,.39,.68,.78,3.33,.85,'raptor'],
                troodon:[1.62,1.52,.37,.30,.43,.90,2.98,.77,'raptor'],
                tyrannosaur:[2.46,2.30,.94,.77,1.16,.48,3.92,.33,'heavy'],
                albertosaur:[2.49,2.14,.70,.55,.99,.53,3.75,.35,'heavy'],
                giganotosaur:[2.48,2.22,.89,.69,1.30,.44,4.21,.68,'brow'],
                tyrannotitan:[2.48,2.25,.95,.70,1.17,.46,3.99,.65,'brow'],
                allosaur:[2.33,1.99,.65,.54,1.02,.51,3.75,.92,'brow'],
                metriacanthosaur:[2.16,1.91,.69,.50,.94,.49,3.48,.82,'ridge'],
                carnotaur:[2.43,2.01,.64,.64,.68,.38,3.75,.24,'horns'],
                ceratosaur:[2.30,1.96,.69,.60,.96,.49,3.63,.65,'nosehorn'],
                concavenator:[2.12,1.89,.62,.49,.86,.52,3.59,.70,'hump'],
                baryonyx:[2.08,1.93,.67,.40,1.49,.53,3.70,1.14,'croc'],
                suchomimus:[2.19,1.98,.68,.41,1.58,.58,3.83,1.08,'lowSail'],
                spinosaur:[1.39,1.56,.70,.45,1.68,.62,4.28,1.07,'sail'],
                dilophosaur:[2.17,1.99,.48,.38,.93,.78,3.45,.99,'doublecrest'],
                proceratosaur:[1.84,1.65,.41,.34,.71,.71,3.15,.77,'nosecrest'],
                gallimimus:[2.53,1.75,.40,.25,.47,1.39,3.28,1.09,'beak'],
                archaeornithomimus:[2.36,1.70,.38,.24,.41,1.24,3.10,.99,'beak'],
                dryosaur:[1.83,1.46,.43,.27,.43,.65,3.40,.65,'beak'],
                pachycephalosaur:[1.92,1.65,.59,.41,.41,.61,3.22,.57,'dome'],
                compsognathus:[1.38,1.13,.28,.20,.43,.65,3.32,.52,'slender'],
                therizinosaur:[2.37,2.57,.91,.32,.44,1.26,2.27,1.57,'scythe']
            };
            const f=forms[c.variant];if(!f||!c.cranial||!c.bodyDesign)throw Error('Missing biped morphology '+c.variant);
            const [hy,sy,bulk,skull,snout,rise,tailLen,armLen,feature]=f;
            const [hipFactor,shoulderFactor,chest,hipWidth,neckWidth,legWidth,toeScale,eye,coat]=c.bodyDesign,beak=['beak','dome','scythe'].includes(feature);
            const px=-.58*hipFactor,sx=.56*shoulderFactor,tx=-1.53*hipFactor,nx=sx+.44*shoulderFactor,ny=sy+.35*neckWidth,hx=nx+.57*shoulderFactor,hh=sy+rise,neckMid=lerp(nx,hx,.56);
            const tailRise=feature==='beak'?.14:feature==='sail'?.08:feature==='raptor'?.02:-.09;
            rigBody(hy,sy,[[tx,hy-.08],[-tailLen*.72,hy-.17+tailRise],[-tailLen+.18,hy-.30+tailRise]],px,sx);
            neckHead([nx,ny],[neckMid,hh-.24],[hx,hh],[hx-snout*.21,hh-skull*.30]);
            tube([
                P(-tailLen,hy-.36+tailRise,0,.012,.012,tails[2]),
                P(-tailLen*.83,hy-.20+tailRise,0,bulk*.13,bulk*.16,tails[1]),
                P(tx,hy-.04,0,bulk*.49,bulk*.48,tails[0]),
                P(px,hy+.06,0,bulk*.95,bulk*.86*hipWidth,pelvis),
                P(lerp(px,sx,.55),lerp(hy,sy,.55)+.05,0,bulk*(.85+.09*chest),bulk*.77*(hipWidth+chest)/2,spine),
                P(sx,sy+.08,0,bulk*.82*chest,bulk*.70*chest,spine),
                P(nx,ny,0,bulk*.45*neckWidth,bulk*.42*neckWidth,neck),
                P(neckMid,hh-.24,0,skull*.68,skull*.62,neck2),
                P(hx-snout*.12,hh-.10*skull,0,skull*.58,skull*.58,head),
                P(hx+snout*.06,hh-.11*skull,0,.025,.025,head)
            ],{segments:30,steps:8});
            const face=sculptFace({hx,hh,depth:skull,length:snout,rows:c.cranial,eye,eyeX:feature==='croc'||feature==='sail'?-.10:.025,beak,slit:feature==='croc'||feature==='sail',noseX:feature==='sail'?.85:.82,iris:feature==='raptor'?0xd6ae64:feature==='heavy'?0xae813d:0xc79d57});
            // Shape-specific cranial growth, not inherited generic ridge.
            if(feature==='horns')for(const side of [-1,1]){
                const p=face.sample(-.10),z=side*p.w*.67;
                spike([p.x-.03,p.top-skull*.22,z],[p.x-.21,p.top+skull*.61,z*1.37],skull*.25,head,0x957355,.05);
            }
            if(['brow','heavy'].includes(feature))for(const side of [-1,1]){
                const p=face.sample(.09),z=side*p.w*.71;
                oval(p.x,p.top-skull*.15,z,skull*(feature==='heavy'?.54:.38),skull*.16,skull*.23,head,null,0,0,0,-.11,16);
            }
            if(feature==='nosehorn'||feature==='nosecrest'){
                const p=face.sample(feature==='nosehorn'?.63:.35);
                spike([p.x,p.top-skull*.14,0],[p.x+(feature==='nosehorn'?.06:-.11),p.top+skull*(feature==='nosehorn'?.69:.51),0],skull*.23,head,feature==='nosehorn'?0x997852:0x9a563c,.04);
            }
            if(feature==='doublecrest')for(const side of [-1,1]){
                const a=face.sample(-.18),b=face.sample(.49),z=side*skull*.42;
                plate([[a.x,a.top-skull*.15,z],[a.x+.13,a.top+skull*.68,z],[lerp(a.x,b.x,.66),b.top+skull*.83,z],[b.x,b.top-skull*.09,z]],head,0xaa6746,.075,0);
            }
            if(feature==='dome'){
                const p=face.sample(-.12);
                oval(p.x+.07,p.top-skull*.23,0,skull*.95,skull*.53,skull*.77,head,0xaa9275,1,0,0,0,24);
                for(const side of [-1,1])for(let j=0;j<4;j++)oval(p.x-.24+j*.10,p.top-skull*.50,side*skull*.68,.055,.05,.055,head,c.accent,1,0,0,0,10);
            }
            features.headEnd=pos.length/3;
            if(feature==='sail')sculptSail(tx+.19,sx+.14,1.76,0xa4643c,'spinosaur');
            else if(feature==='hump')sculptSail(tx+.18,px+.29,.65,c.accent,'hump');
            else if(feature==='lowSail')sculptSail(tx+.18,sx+.07,.21,c.color,'lowridge');
            else if(feature==='ridge')sculptSail(tx+.24,sx-.14,.25,c.color,'lowridge');
            for(const side of [-1,1]){
                const z=side*bulk*.55*hipWidth;
                leg('hind '+side,px,hy,z,px+.21,bulk*.46*legWidth,{biped:true,claws:!beak||feature==='scythe',sickle:['raptor','shortwing','cryo','owl'].includes(coat),toeScale});
                const shortArm=armLen<.45;
                // Arm sockets sit on the lateral chest, not inside its loft.
                // Tyrannosaurs retain short, visible two-fingered forelimbs.
                const shoulderX=sx+(shortArm?.15:.04),shoulderY=sy-bulk*(shortArm?.28:.10),lateral=bulk*chest*(shortArm?.79:.63);
                forearm(side,shoulderX,shoulderY,lateral,shortArm?Math.max(armLen,.43):armLen,Math.max(shortArm?.105:.072,bulk*(shortArm?.135:.17)*legWidth),{longClaw:feature==='scythe',feathers:coat==='bare'?false:coat,tiny:shortArm});
            }
            if(coat!=='bare'){
                // Raptor and ostrich-type integument: no row of feathers
                // sticking up along the spine. Long feathers occur on actual
                // tail and forelimb regions; shaggy/cryo receive short coats.
                const plume=coat==='shaggy'?.32:coat==='cryo'?.58:coat==='ostrich'?.35:coat==='shortwing'?.39:.59;
                for(const side of [-1,1])for(let j=0;j<9;j++){
                    const x=-tailLen*.70-j*tailLen*.022,d=dorsal(x,side*.060,.035),start=d.point.clone();
                    const end=start.clone().add(v(-plume*(.78+.22*j/9),.01,side*plume*(.18+.15*j/9)));
                    featherBlade(start,end,.065+plume*.036,v(0,1,side*.20).normalize(),d.w.a,'tail',j%3*.8,d.w);
                }
                if(['shaggy','cryo','ostrich','owl'].includes(coat))for(let j=0;j<18;j++)for(let k=-3;k<=3;k++){
                    const x=lerp(tx+.13,nx,j/17),theta=k*.60;
                    coatTuft(x,theta,.12+.07*hash(j,k,c.id),.031,.018,null);
                }
            }
            if(['spinosaur','baryonyx','suchomimus'].includes(c.variant))swimOffset=hy;
        }
        function ceratops(){
            // [hip, shoulder, body bulk, length, frill height, frill width,
            //  horn length, nose horn, facial depth, muzzle length, rim shape].
            const d={
                triceratops:[1.63,1.83,1.03,1.12,1.16,1.24,1.17,.48,.56,.86,'round'],
                pentaceratops:[1.61,1.85,.91,1.08,1.79,1.20,1.29,.41,.54,.97,'tall'],
                sinoceratops:[1.43,1.59,.94,1.00,1.09,1.19,0,.82,.51,.76,'crown'],
                torosaur:[1.69,1.87,.99,1.16,1.67,1.55,1.37,.42,.56,1.01,'wide'],
                chasmosaur:[1.51,1.65,.88,1.03,1.65,1.07,.62,.45,.49,.92,'square'],
                zuniceratops:[1.26,1.43,.76,.84,.81,.88,.83,0,.44,.74,'round'],
                microceratus:[1.02,1.11,.50,.71,.53,.58,0,0,.29,.53,'small']
            }[c.variant];
            const [hy,sy,bulk,len,fh,fw,horns,noseHorn,depth,faceLen,rim]=d,hx=1.83*len+.18,hh=sy-.08;
            const px=-.62*len,sx=.60*len,tailLen=3.1*len,neckX=1.13*len;
            rigBody(hy,sy,[[-1.57*len,hy-.10],[-tailLen*.73,hy-.32],[-tailLen*.94,hy-.68]],px,sx);
            neckHead([neckX,sy],[hx-.35,hh+.05],[hx,hh],[hx-faceLen*.21,hh-depth*.31]);
            tube([P(-tailLen-.12,hy-.74,0,.012,.014,tails[2]),P(-tailLen*.75,hy-.40,0,.19*bulk,.24*bulk,tails[1]),P(-1.55*len,hy-.04,0,.51*bulk,.52*bulk,tails[0]),P(px,hy+.10,0,.83*bulk,.92*bulk,pelvis),P(sx,sy+.07,0,.89*bulk,.89*bulk,spine),P(neckX,sy,0,.57*bulk,.61*bulk,neck),P(hx-.35,hh+.04,0,.62*depth,.76*depth,neck2),P(hx+faceLen*.04,hh-.04,0,.045,.045,head)],{segments:28,steps:8});
            const shape=[
                [-.48,.54,-.26,.74,.30],[-.19,.93,-.29,.96,.37],[.12,.77,-.32,.90,.36],[.45,.48,-.36,.72,.32],[.73,.25,-.43,.57,.28],[.94,.12,-.48,.44,.26],[1.07,-.12,-.46,.16,.12]
            ].map((q,j)=>[q[0],q[1]*(rim==='small'?.80:rim==='crown'?1.05:1),q[2]-(rim==='tall'||rim==='square'?j*.012:0),q[3]*(rim==='wide'?1.12:rim==='small'?.84:1),q[4]]);
            const face=sculptFace({hx,hh,depth,length:faceLen,rows:shape,eye:.18,eyeX:.035,beak:true,iris:0xc2a06a,noseX:.79});
            // Rounded fleshy shield with individually profiled top, lateral
            // lobes and rim. The cap follows skull weights, not a flat disk.
            const cx=hx-.29,cy=hh+.26,n=52,m=11,start=pos.length/3,rimPoints=[];
            function profile(theta){
                const co=Math.cos(theta),sn=Math.sin(theta);
                const top=co>0?Math.pow(co,rim==='square'?.45:rim==='tall'?.7:.82):co*.26;
                const side=Math.sign(sn)*Math.pow(Math.abs(sn),rim==='square'?.64:rim==='tall'?.88:.90);
                const scallop=1+(rim==='crown'?.09:rim==='tall'?.055:rim==='square'?.065:.025)*Math.cos(theta*(rim==='crown'?10:rim==='square'?8:6));
                return [top*fh*scallop,side*fw*scallop];
            }
            const colourA=new T.Color(c.accent),colourB=new T.Color(rim==='crown'?0xc3784d:rim==='tall'?0xa87959:rim==='square'?0xb68a5e:0x9b845c);
            for(const back of [false,true]){
                const off=pos.length/3;
                for(let j=0;j<=m;j++)for(let k=0;k<=n;k++){
                    const t=j/m,theta=k/n*Math.PI*2,[y,z]=profile(theta),sweep=(rim==='tall'?.48:rim==='wide'?.40:.32)*t*t;
                    const p=v(cx-sweep-(back?.085:-.035)+.13*Math.sin(t*Math.PI),cy+y*t,z*t);
                    let pigment=shade(p,.20).lerp(colourB,(.34+.39*Math.sin(t*Math.PI))*t);
                    const eyeSpot=Math.exp(-((t-.69)*(t-.69)/.027)-Math.pow((Math.abs(Math.sin(theta))-.57)/.24,2));
                    if(rim!=='small')pigment.lerp(colourA,eyeSpot*(rim==='crown'?.8:.5));
                    pigment.lerp(colourA,ease(clamp((t-.86)/.14))*.60);
                    vertex(p,head,head,0,pigment,t,k/n);
                    if(j&&k){const a=off+(j-1)*(n+1)+k-1,b=a+n+1;faces[0].push(...(back?[a,b,a+1,b,b+1,a+1]:[a,a+1,b,b,a+1,b+1]));}
                    if(!back&&j===m&&k<n)rimPoints.push(p);
                }
                for(let j=0;j<=m;j++)seams.push([off+j*(n+1),off+j*(n+1)+n]);
            }
            const off=(m+1)*(n+1);
            for(let k=0;k<n;k++){const a=start+m*(n+1)+k,b=a+off;faces[0].push(a,a+1,b,b,a+1,b+1);}
            if(rim!=='small'){
                const count=rim==='crown'?14:rim==='tall'?12:rim==='square'?10:9;
                for(let j=0;j<count;j++){
                    const theta=lerp(-1.46,1.46,j/(count-1)),k=(Math.round((theta<0?theta+Math.PI*2:theta)/(Math.PI*2)*n)%n+n)%n,p=rimPoints[k];
                    const h=rim==='crown'?.25:rim==='tall'?.20:rim==='square'?.18:.07;
                    if(rim==='crown'||rim==='tall'||rim==='square')spike([p.x,p.y-.055*Math.cos(theta),p.z-.055*Math.sin(theta)],[p.x-.08,p.y+Math.cos(theta)*h,p.z+Math.sin(theta)*h],.073,head,0xc0a681,.035);
                    else oval(p.x,p.y,p.z,.065,.073,.069,head,c.accent,1,0,0,0,12);
                }
            }
            if(horns>0)for(const side of [-1,1]){
                const q=face.sample(-.03),z=side*q.w*.63,forward=horns*(rim==='square'?.59:rim==='tall'?.72:.83);
                tube([P(q.x,q.top-depth*.26,z,.165,.14,head),P(q.x+forward*.45,q.top+horns*.24,z+side*.10,.105,.09,head),P(q.x+forward,q.top+horns*.55,z+side*.23,.009,.009,head)],{color:0xc8b69a,mat:1,segments:16,steps:7});
            }
            if(noseHorn>0){const q=face.sample(.67);spike([q.x,q.top-.08,0],[q.x+noseHorn*.48,q.top+noseHorn*.85,0],depth*.26,head,0xc6b294,.045);}
            if(rim==='tall')for(const side of [-1,1]){const q=face.sample(-.02);spike([q.x,q.lip+.05,side*q.w*.72],[q.x-.10,q.lip+.16,side*(q.w+.42)],.13,head,0xb79e80,.03);}
            features.headEnd=pos.length/3;
            for(const side of [-1,1]){leg('front '+side,.87*len,sy,side*.57*bulk,.96*len,.32*bulk);leg('rear '+side,-.85*len,hy,side*.66*bulk,-.91*len,.41*bulk);}
        }
        function hadrosaur(){
            const parasaur=c.variant==='parasaur',cory=c.variant==='corythosaur';
            const hy=parasaur?2.07:cory?1.92:1.74,sy=parasaur?1.46:cory?1.55:1.64,bulk=parasaur?.82:cory?.78:.99,len=parasaur?1.07:cory?.99:1.18;
            const hx=parasaur?1.98:cory?1.78:2.22,hh=parasaur?2.69:cory?2.60:2.29,depth=parasaur?.35:cory?.39:.45,faceLen=parasaur?.87:cory?.70:1.0,tl=3.76*len;
            rigBody(hy,sy,[[-1.70*len,hy-.04],[-tl*.67,hy-.22],[-tl*.89,hy-.38]],-.58*len,.58*len);
            neckHead([1.02*len,sy+.35],[hx-.45,hh-.28],[hx,hh],[hx-faceLen*.25,hh-depth*.33]);
            tube([P(-tl,hy-.44,0,.015,.018,tails[2]),P(-tl*.65,hy-.19,0,.25,.30,tails[1]),P(-1.69*len,hy,0,.48*bulk,.61*bulk,tails[0]),P(-.58*len,hy+.11,0,bulk,.82*bulk,pelvis),P(.58*len,sy+.18,0,.80*bulk,.83*bulk,spine),P(1.02*len,sy+.35,0,.49,.43,neck),P(hx-.45,hh-.27,0,.32,.30,neck2),P(hx+faceLen*.04,hh-.04,0,.04,.04,head)],{segments:26,steps:8});
            const rows=[
                [-.41,.52,-.25,.60,.31],[-.15,.89,-.27,.87,.35],[.12,.74,-.30,.83,.31],[.44,.38,-.34,.72,.26],[.74,.18,-.40,.86,.25],[.94,.08,-.38,.80,.22],[1.03,-.12,-.31,.38,.13]
            ].map((q,i)=>[q[0],q[1]*(cory?1.12:parasaur?.91:.86),q[2],q[3]*(parasaur?.87:cory?.93:1.13),q[4]]);
            const face=sculptFace({hx,hh,depth,length:faceLen,rows,eye:.19,eyeX:.015,beak:true,iris:0xbca06a});
            const crown=face.sample(-.07);
            if(parasaur){
                const from=pos.length/3;
                // Broad, continuous skin-covered tubular crest with a swept,
                // gently rounded terminal end — not an upright conical horn.
                tube([P(crown.x+.20,crown.top-.12,0,.22,.20,head),
                      P(crown.x+.01,crown.top+.14,0,.27,.21,head),
                      P(crown.x-.32,crown.top+.40,0,.235,.19,head),
                      P(crown.x-.70,crown.top+.51,0,.195,.15,head),
                      P(crown.x-1.05,crown.top+.53,0,.15,.12,head),
                      P(crown.x-1.37,crown.top+.50,0,.105,.083,head),
                      P(crown.x-1.48,crown.top+.47,0,.055,.048,head),
                      P(crown.x-1.52,crown.top+.45,0,.005,.006,head)],{segments:30,steps:9});
                features.crest={from,to:pos.length/3,kind:'swept tubular cranial crest'};
            }
            if(cory){
                const p=face.sample(-.12);
                oval(p.x-.04,p.top+.17,0,.43,.60,.18,head,0xa66b45,0,0,0,.22,26);
                oval(p.x+.05,p.top+.03,0,.30,.36,.16,head,c.color,0,0,0,.25,20);
            }
            features.headEnd=pos.length/3;
            for(const side of [-1,1]){leg('hind '+side,-.76*len,hy,side*.55*bulk,-.48*len,.40*bulk,{biped:true});leg('fore '+side,.73*len,sy,side*.53*bulk,1.00*len,.29*bulk);}
        }
        function armored(){
            const stego=['stegosaur','kentrosaur','tuojiangosaur','wuerhosaur'].includes(c.variant);
            const designs={stegosaur:[1.99,1.24,.87,1.13,1.03,.26,.64],kentrosaur:[1.67,1.12,.69,.88,.64,.23,.55],tuojiangosaur:[1.76,1.22,.78,1.0,.91,.24,.59],wuerhosaur:[1.58,1.19,.94,1.03,.50,.25,.64],ankylosaur:[1.12,1.05,1.07,1.13,0,.37,.83],euoplocephalus:[1.26,1.12,.97,1.04,0,.36,.70],sauropelta:[1.20,1.07,.90,1.08,0,.30,.78]};
            const [hy,sy,bulk,len,tall,depth,faceLen]=designs[c.variant],hx=1.83*len,hh=sy-.14,tailLen=3.55*len;
            rigBody(hy,sy,[[-1.55*len,hy-.15],[-2.50*len,1.03],[-3.22*len,.74]],-.58*len,.56*len);
            neckHead([1.02*len,sy],[1.43*len,hh+.03],[hx,hh],[hx-faceLen*.22,hh-depth*.35]);
            tube([P(-tailLen,.62,0,.025,.02,tails[2]),P(-2.50*len,1.0,0,.20,.24,tails[1]),P(-1.55*len,hy-.10,0,.44,.49,tails[0]),P(-.58*len,hy+.07,0,stego?.88:.74,bulk,pelvis),P(.56*len,sy+.22,0,stego?.80:.72,bulk*(stego?.96:1.14),spine),P(1.09*len,sy,.0,.49,.54,neck),P(1.47*len,hh+.02,0,.60*depth,.84*depth,neck2),P(hx+faceLen*.03,hh-.07,0,.03,.03,head)],{segments:26,steps:8});
            const rows=(stego?[
                [-.40,.42,-.24,.53,.26],[-.17,.77,-.28,.68,.29],[.12,.63,-.30,.60,.24],[.44,.38,-.32,.47,.20],[.74,.20,-.33,.40,.17],[.94,.06,-.30,.31,.14],[1.03,-.09,-.24,.10,.06]
            ]:[
                [-.42,.43,-.29,.74,.35],[-.15,.74,-.33,1.02,.39],[.12,.63,-.36,1.04,.35],[.45,.40,-.36,.83,.29],[.74,.31,-.40,.73,.27],[.94,.14,-.38,.54,.22],[1.03,-.10,-.28,.21,.11]
            ]).map(q=>[q[0],q[1],q[2],q[3]*(c.variant==='ankylosaur'?1.14:c.variant==='sauropelta'?.85:1),q[4]]);
            const face=sculptFace({hx,hh,depth,length:faceLen,rows,eye:stego?.19:.16,beak:true,iris:0xb49755});
            if(!stego)for(const side of [-1,1]){const q=face.sample(-.08);spike([q.x-.04,q.lip+.04,side*q.w*.72],[q.x-.16,q.lip+.10,side*(q.w+.27)],.09,head,c.accent,.02);}
            features.headEnd=pos.length/3;
            for(const side of [-1,1]){leg('rear '+side,-.82*len,hy,side*.62*bulk,-.85*len,stego?.40:.34*bulk);leg('front '+side,.81*len,sy,side*.62*bulk,1.0*len,stego?.29:.33*bulk);}
            if(stego){
                const n=c.variant==='kentrosaur'?9:11;
                for(let i=0;i<n;i++){
                    const x=lerp(-2.12*len,.92*len,i/(n-1)),ht=(.37+.68*Math.sin((i+.6)/(n+1)*Math.PI))*tall,z=(i%2===0?-.20:.20)*bulk;
                    if(c.variant==='kentrosaur'&&i<6)attachSpike(x,z,-.28,ht+.47,z*.9,.13,c.accent);
                    else attachPlate(x,z,c.variant==='wuerhosaur'?.59:c.variant==='stegosaur'?.49:.36,ht,c.variant==='stegosaur'?0x9c6747:c.variant==='wuerhosaur'?0x94704f:c.accent);
                }
                for(const side of [-1,1])for(let i=0;i<2;i++)spike([(-3.02-i*.22)*len,.86-i*.13,side*.14],[(-3.48-i*.27)*len,1.19-i*.07,side*.70],.11,tails[2],0x9c8869);
                if(c.variant==='kentrosaur')for(const side of [-1,1])spike([.45,sy+.45,side*.68],[.15,sy+.76,side*1.42],.18,spine,0xad9372);
            }else{
                for(let r=0;r<5;r++)for(let j=0;j<6;j++){
                    const x=-1.48+j*.53,z=(r-2)*.32,d=dorsal(x,z,.05),p=d.point;
                    tube([P(p.x+.11,p.y-.025,p.z,.115,.166,d.w.a),P(p.x-.015,p.y+.055,p.z,.12,.15,d.w.a),P(p.x-.25,p.y+.11,p.z,.018,.045,d.w.a)],{color:c.accent,mat:1,segments:12,steps:4,attachment:d.w});
                }
                for(const side of [-1,1])for(let i=0;i<5;i++){
                    const x=-1.25+i*.51,y=lerp(hy,sy,clamp((x+.6)/1.3))+.28;
                    spike([x,y,side*.78],[x-.15,y+.16,side*(c.variant==='sauropelta'&&i>=3?1.43:1.08)],.16,x<-.45?pelvis:spine,c.accent);
                }
                if(c.variant!=='sauropelta'){oval(-3.45*len,.71,0,c.variant==='ankylosaur'?.65:.45,.27,c.variant==='ankylosaur'?.56:.38,tails[2],c.accent,1,0,0,.09,24);oval(-3.70*len,.71,0,.25,.23,.32,tails[2],c.color,1);}
            }
        }
        function sauropod(){
            const dipl=c.variant==='diplodocus',mamen=c.variant==='mamenchisaur',amarga=c.variant==='amargasaur';
            const hy=dipl?2.19:2.22,sy=dipl?2.14:2.59,len=dipl?5.1:4.23,neckH=dipl?4.82:mamen?7.03:5.21,hx=dipl?3.40:mamen?2.82:2.56;
            rigBody(hy,sy,[[-1.65,hy],[-len*.60,hy-.36],[-len*.84,hy-.66]]);
            neckHead([1.12,sy+.42],[1.76,sy+(neckH-sy)*.57],[hx,neckH],[hx+.10,neckH-.16]);
            // Broad body with smoothly narrowing neck and tail, independently weighted.
            tube([P(-len,hy-.88,0,.012,.014,tails[2]),P(-len*.81,hy-.55,0,.12,.12,tails[2]),P(-len*.60,hy-.30,0,.24,.27,tails[1]),P(-1.65,hy+.06,0,.56,.64,tails[0]),P(-.58,hy+.18,0,.99,.85,pelvis),P(.56,sy+.03,0,.91,.90,spine),P(1.12,sy+.45,0,.64,.53,neck),P(1.76,sy+(neckH-sy)*.56,0,.36,.34,neck2),P(hx-.35,neckH-.46,0,.27,.27,neck2),P(hx-.08,neckH-.03,0,.27,.26,head),P(hx+.04,neckH-.06,0,.035,.035,head)],{segments:26,steps:8});
            const faceLen=dipl?.77:mamen?.58:.52,depth=dipl?.26:mamen?.28:.34;
            const rows=[[-.41,.42,-.20,.53,.20],[-.15,.83,-.25,.72,.25],[.12,.64,-.28,.67,.23],[.44,.35,-.30,.54,.22],[.74,.22,-.32,.52,.17],[.94,.11,-.29,.42,.13],[1.03,-.05,-.22,.15,.08]].map(q=>[q[0],q[1]*(amarga?1.13:1),q[2],q[3]*(dipl?.82:1),q[4]]);
            sculptFace({hx,hh:neckH,depth,length:faceLen,rows,eye:.19,beak:true,iris:0x9a7f4f});
            features.headEnd=pos.length/3;
            for(const side of [-1,1]){leg('fore '+side,.85,sy,side*.62,.96,.43);leg('rear '+side,-.97,hy,side*.63,-1.02,.47);}
            if(amarga)for(let i=0;i<8;i++){
                const f=i/8,x=lerp(.95,hx-.27,f),y=lerp(sy+.65,neckH-.42,f);
                for(const side of [-1,1])attachSpike(x,side*.17,-.26,.62*(1-f*.45),side*.24,.084,c.accent);
            }
        }
        function marine(){
            grounded=false;
            const elas=c.variant==='elasmosaur',ich=c.variant==='ichthyosaur',dunk=c.variant==='dunkleosteus',hel=c.variant==='helicoprion',plio=c.variant==='liopleurodon';
            const tailLen=elas?2.50:ich?3.32:dunk?3.14:hel?3.65:plio?3.42:4.32;
            const hx=elas?5.12:ich?1.97:dunk?1.78:hel?1.78:plio?1.82:2.04;
            const nose=elas?5.75:ich?3.29:dunk?2.85:hel?2.95:plio?3.42:3.87;
            const bulk=elas?.69:ich?.76:dunk?.94:hel?.76:plio?1.0:.80;
            const hsize=elas?.29:ich?.43:dunk?.79:hel?.53:plio?.67:.50;
            rigBody(0,0,[[-1.56,0],[-tailLen*.68,0],[-tailLen*.86,0]]);
            neckHead([1.13,.02],[elas?3.02:1.52,elas?.38:0],[hx,elas?.70:0],[hx+.08,elas?.55:-hsize*.38]);
            const path=[P(-tailLen,0,0,.016,.012,tails[2]),P(-tailLen*.82,0,0,.21,.17,tails[2]),P(-tailLen*.65,0,0,.37,.31,tails[1]),P(-1.56,0,0,.58*bulk,.55*bulk,tails[0]),P(-.58,0,0,bulk,.74*bulk,pelvis),P(.56,0,0,bulk*.94,.75*bulk,spine),P(1.13,.02,0,elas?.34:hsize*.98,elas?.32:hsize*.96,neck)];
            if(elas)path.push(P(2.22,.17,0,.29,.26,neck),P(3.02,.38,0,.235,.22,neck2),P(4.26,.58,0,.20,.19,neck2),P(hx-(nose-hx)*.16,.64,0,.21,.21,head),P(hx+(nose-hx)*.04,.63,0,.025,.025,head));
            else path.push(P(hx-(nose-hx)*.13,0,0,hsize*.69,hsize*.70,head),P(hx+(nose-hx)*.04,-hsize*.07,0,.035,.035,head));
            tube(path,{segments:26,steps:8});
            const face=sculptFace({hx,hh:elas?.70:0,depth:hsize,length:nose-hx,rows:c.cranial,eye:ich?.28:elas?.23:dunk?.14:.17,eyeX:-.07,slit:!ich,iris:ich?0xb89a54:0x9a8058,showTeeth:!hel&&!dunk,showNostrils:!hel&&!dunk,noseX:elas?.62:.72});
            const facialEnd=pos.length/3;
            if(!elas&&!plio){
                const x=-tailLen*.84,b=tails[2],span=ich?1.23:hel?1.32:dunk?.9:.94;
                plate([[x+.18,.11,0],[x+.02,span*.72,0],[x-.57,span,0],[x-.28,.0,0],[x-.66,-span*.80,0],[x-.34,-span*.62,0],[x+.20,-.06,0]],b,c.accent,.075,0);
            }
            if(ich||hel||dunk)plate([[-.63,bulk*.84,0],[-.03,bulk+1.02,0],[-.75,bulk+.77,0],[-1.10,bulk*.65,0]],spine,c.accent,.078,0);
            for(const side of [-1,1]){
                paddle(side,.66,-.16,.40,elas?1.61:plio?1.72:ich?1.13:hel?1.10:1.29,.34);
                if(!hel&&!dunk)paddle(side,-1.0,-.19,.43,elas?1.44:plio?1.53:ich?.76:1.20,.27);
            }
            if(dunk){
                for(const side of [-1,1])oval(hx-.06,.09,side*hsize*.45,.66,.58,.25,head,c.accent,1,0,0,.08,18);
                oval(hx+.49,.29,0,.52,.35,.48,head,c.color,1);
                for(const side of [-1,1])spike([hx+.35,-.31,side*.36],[hx+.71,-.60,side*.31],.16,jaw,0xb49f80);
            }
            if(hel){
                const sideWidth=bulk*.68;
                for(const side of [-1,1])for(let g=0;g<5;g++){
                    const gx=.91-g*.115,gy=.07+g*.01,z=side*sideWidth;
                    tube([P(gx,gy+.25,z*.83,.013,.012,spine),P(gx-.075,gy,z,.014,.013,spine),P(gx-.035,gy-.25,z*.88,.009,.009,spine)],{color:0x374a50,mat:1,segments:8,steps:4});
                }
                // Distinct jaw whorl approximation: many points follow a
                // spiral, attach to the lower jaw, and open with it.
                const rings=1.24;
                for(let i=0;i<24;i++){
                    const t=i/23,a=t*Math.PI*2*rings,r=.035+.38*t,x=hx+.35+r*Math.cos(a),y=-.45+r*Math.sin(a);
                    spike([x,y,0],[x+.09*Math.cos(a),y+.09*Math.sin(a),0],.04,jaw,0xc4b596);
                }
            }
        }
        function flyer(){
            grounded=false;const bird=c.family==='bird',quetz=c.variant==='quetzalcoatlus',dim=c.variant==='dimorphodon',rham=c.variant==='rhamphorhynchus',ptera=c.variant==='pteranodon',arche=c.variant==='archaeopteryx',arg=c.variant==='argentavis';
            const span=quetz?4.0:arg?3.55:ptera?3.45:arche?2.55:dim?2.55:rham?2.76:3.08;
            const neckH=quetz?.70:dim?.25:arche?.19:.33,hx=quetz?1.47:dim?1.12:1.08,nose=quetz?2.56:dim?1.73:arg?1.68:arche?1.52:ptera?2.17:2.08;
            const bulk=quetz?.49:arg?.58:arche?.43:.43;
            const tailLen=rham?2.47:arche?2.03:arg?1.46:1.32;
            rigBody(0,.03,[[-.98,0],[-Math.max(1.16,tailLen*.68),-.04],[-Math.max(1.37,tailLen*.89),-.08]]);
            neckHead([.82,.16],[hx-.21,neckH-.07],[hx,neckH],[hx+.10,neckH-.15]);
            tube([P(-tailLen,-.12,0,.018,.025,tails[2]),P(-1.10,-.04,0,.20,.24,tails[0]),P(-.58,0,0,bulk*.91,bulk*.83,pelvis),P(.56,.05,0,bulk,bulk*.77,spine),P(.82,.17,0,bulk*.50,bulk*.51,neck),P(hx-.21,neckH-.05,0,.24,.23,neck2),P(hx-(nose-hx)*.12,neckH-.03,0,dim?.23:.19,dim?.21:.17,head),P(hx+(nose-hx)*.035,neckH-.055,0,.018,.023,head)],{segments:22,steps:7});
            const depth=dim?.34:arg?.32:quetz?.27:arche?.22:.25;
            const face=sculptFace({hx,hh:neckH,depth,length:nose-hx,rows:c.cranial,eye:dim?.24:arg?.19:.24,eyeX:0,beak:ptera||quetz||arg,iris:arg?0xd7a858:0xc6a56c,showTeeth:dim||rham||arche||c.variant==='cearadactylus'});
            // Pteranodon's swept blade and Quetzalcoatlus' compact crest do
            // not share the same triangular silhouette.
            if(ptera)tube([P(hx-.08,neckH+.15,0,.15,.105,head),P(hx-.29,neckH+.39,0,.18,.075,head),P(hx-.63,neckH+.63,0,.125,.045,head),P(hx-.98,neckH+.80,0,.009,.008,head)],{segments:22,steps:8});
            if(quetz)tube([P(hx-.02,neckH+.16,0,.13,.105,head),P(hx-.19,neckH+.38,0,.15,.079,head),P(hx-.43,neckH+.47,0,.009,.008,head)],{segments:20,steps:8});
            if(rham)plate([[-tailLen+.43,-.09,0],[-tailLen+.10,.22,0],[-tailLen-.08,-.10,0],[-tailLen+.10,-.36,0]],tails[2],c.accent,.035,0);
            if(bird){
                for(let i=0;i<9;i++){const z=(i-4)*.075;featherBlade(v(-tailLen+.55,-.085,z*.45),v(-tailLen-(arche?.20:.43),-.14,z*1.8),.095,v(0,1,0),tails[1],'tail',i%3*.85);}
                
            }
            for(const side of [-1,1]){
                wing(side,span,quetz?1.31:arg?1.56:arche?.95:1.11,bird);
                const leg=bone('hind leg '+side,pelvis,-.55,-.19,side*.22),foot=bone('hind foot '+side,leg,-.99,-.51,side*.25);
                tube([P(-.55,-.19,side*.22,.10,.11,leg),P(-.98,-.48,side*.25,.055,.05,foot),P(-1.21,-.47,side*.27,.02,.025,foot)],{segments:10});
                for(let i=0;i<3;i++)spike([-1.11,-.49,side*.25+i*.035],[-1.29,-.51,side*.25+i*.035],.022,foot,0x524634);
            }
        }
        function mammal(){
            const mammoth=c.variant==='mammoth',rhino=c.variant==='rhino',cat=c.variant==='smilodon',sloth=c.variant==='megatherium',deer=c.variant==='megaloceros';
            const hy=mammoth?2.27:rhino?1.64:cat?1.32:sloth?2.04:2.25,sy=mammoth?2.80:rhino?1.96:cat?1.57:sloth?2.19:2.32,bulk=mammoth?1.10:rhino?.96:cat?.61:sloth?1.02:.65;
            const hx=mammoth?1.62:rhino?1.96:cat?1.62:sloth?1.34:1.75,hh=mammoth?2.83:rhino?1.82:cat?1.86:sloth?2.75:3.28,hs=mammoth?.62:rhino?.47:cat?.43:sloth?.44:.34;
            const tl=cat?1.76:sloth?2.58:deer?1.51:mammoth?1.85:1.62;
            rigBody(hy,sy,[[-1.43,hy-.15],[-Math.max(1.54,tl*.78),hy-.38],[-Math.max(1.65,tl*.95),hy-.62]]);
            neckHead([.97,sy+.17],[hx-.28,hh-.17],[hx,hh],[hx+.15,hh-hs*.48]);
            tube([P(-tl,hy-.69,0,.018,.022,tails[2]),P(-1.48,hy-.21,0,sloth?.33:.15,sloth?.33:.15,tails[0]),P(-.58,hy+.1,0,bulk*.88,bulk*.76,pelvis),P(.56,sy+.01,0,bulk,bulk*.80,spine),P(.97,sy+.17,0,bulk*.61,bulk*.52,neck),P(hx-.28,hh-.17,0,hs*.78,hs*.72,neck2),P(hx-.10,hh-.02,0,hs*.67,hs*.62,head),P(hx+.045,hh-hs*.18,0,.035,.035,head)],{segments:26,steps:7});
            const ml=mammoth?.48:rhino?.78:cat?.55:sloth?.58:.74;
            const face=sculptFace({hx,hh,depth:hs,length:ml,rows:c.cranial,eye:cat?.21:deer?.24:.15,eyeX:cat?.21:-.04,iris:cat?0xcaa450:deer?0x93682d:0x62472d,mammal:true,showTeeth:false,showNostrils:false});
            const nose=face.sample(.94);
            if(!mammoth){
                const color=cat?0x46322b:deer?0x332b26:0x5b4c40;
                oval(nose.x+.035,nose.lip+(nose.top-nose.lip)*.54,0,hs*.13,hs*.13,nose.w*.90,head,color,1,0,0,-.12,20);
                nostrils(nose.x+.028,nose.lip+(nose.top-nose.lip)*.54,nose.w*.83,hs*.105,head);
            }
            for(const side of [-1,1]){
                const z=side*bulk*.57,r=mammoth?.48:rhino?.40:cat?.28:sloth?.55:.23;
                leg('rear '+side,-.81,hy,z,-.87,r,{claws:cat||sloth,hoof:deer});leg('front '+side,.82,sy,z,.93,r*.92,{claws:cat||sloth,hoof:deer});
                const e=bone('ear '+side,head,hx-.15,hh+hs*.32,side*hs*.65);
                oval(hx-.16,hh+hs*(mammoth?.23:.51),side*hs*(mammoth?1.0:.70),mammoth?.24:.13,mammoth?.33:.25,mammoth?.11:.10,e,c.accent,0,side*.13,0,-.21,14);
                extras.push({b:e,type:'ear',side});
            }

            if(mammoth){
                const trunk=bone('trunk base',head,hx+.28,hh-.16,0),mid=bone('trunk mid',trunk,hx+.52,hh-.97,0),tip=bone('trunk tip',mid,hx+.60,hh-1.91,0);
                tube([P(hx+.24,hh-.10,0,.25,.25,trunk),P(hx+.48,hh-.68,0,.21,.20,trunk),P(hx+.52,hh-.97,0,.17,.17,mid),P(hx+.60,hh-1.73,0,.13,.13,tip),P(hx+.82,hh-1.99,0,.084,.09,tip)],{segments:22,steps:8});
                for(const side of [-1,1])tube([P(hx+.18,hh-.36,side*.34,.17,.16,head),P(hx+.67,hh-.80,side*.53,.12,.11,head),P(hx+1.30,hh-.83,side*.62,.07,.065,head),P(hx+1.64,hh-.49,side*.58,.009,.008,head)],{color:0xd4c2a2,mat:1,segments:14,steps:6});
                extras.push({b:trunk,type:'trunk',side:1},{b:mid,type:'trunk',side:-1},{b:tip,type:'trunk',side:1});
            }
            if(rhino){spike([hx+.44,hh+.02,0],[hx+1.05,hh+.83,0],.19,head,0x8c806c,.13);spike([hx+.06,hh+.31,0],[hx+.26,hh+.77,0],.13,head,0x887866,.10);}
            if(cat)for(const side of [-1,1]){
                spike([hx+.37,hh-.17,side*.24],[hx+.36,hh-.71,side*.24],.105,head,0xd3c1a6,-.1);
                for(let i=0;i<5;i++){
                    const q=face.sample(.71+i*.03),start=v(q.x,q.lip+.04-i*.014,side*q.w*.87);
                    const end=start.clone().add(v(-.09-i*.025,-.08+i*.03,side*(.19+i*.025)));
                    tube([P(start.x,start.y,start.z,.009,.009,head),P(end.x,end.y,end.z,.002,.002,head)],{segments:6,steps:3,color:0xc8b591,mat:1});
                }
            }
            if(deer)for(const side of [-1,1]){
                const az=side*.29;
                tube([P(hx-.05,hh+.24,az,.095,.09,head),P(hx-.17,hh+.77,side*.59,.073,.068,head),P(hx-.38,hh+1.02,side*1.02,.055,.05,head),P(hx-.74,hh+1.15,side*1.35,.012,.012,head)],{color:0xb6a18a,mat:1,segments:10});
                for(let j=0;j<4;j++)spike([hx-.18-j*.13,hh+.70+j*.10,side*(.58+j*.21)],[hx-.13-j*.18,hh+1.18+j*.12,side*(.71+j*.23)],.069,head,0xb9a58e,.09);
            }
            if(sloth)for(const side of [-1,1])for(let i=0;i<3;i++)spike([1.05,.18,side*bulk*.57+i*.10],[1.35,.065,side*bulk*.57+i*.10],.075,limbs.find(l=>Math.abs(bind[l.foot].z-side*bulk*.57)<.01&&bind[l.foot].x>0).foot,0x7b6953,.08);
            // Fur silhouette accents along the shoulder, cheek and back.
            if(mammoth||rhino||sloth)for(let i=0;i<32;i++)for(let j=-4;j<=4;j++){
                const x=lerp(-1.24,1.04,i/31)+(j%2)*.036,theta=j*.41+(hash(i,j,c.id)-.5)*.16;
                const len=(mammoth||sloth?.22:.15)*(.75+.6*hash(i,j,c.id+3));
                coatTuft(x,theta,len,.027+.021*hash(i,j,c.id+4),.021+.026*hash(i,j,c.id+5),null);
            }

        }
        function arthropod(){
            const dragon=c.variant==='meganeura',mill=c.variant==='arthropleura',scorpion=c.variant==='scorpion',eur=c.variant==='eurypterus';
            grounded=!dragon&&!eur;
            const cy=grounded?.40:0;
            // Each articulated exoskeleton section carries its own visible shell
            // and leg attachments. Adjacent segments bend rather than sliding as a sprite.
            pelvis=bone('thorax',null,.0,cy);spine=bone('front body',pelvis,.74,cy+.02);head=bone('head',spine,1.14,cy+.03);jaw=bone('mouth parts',head,1.37,cy-.02);neck=spine;neck2=head;
            const count=dragon?9:mill?14:scorpion?6:10;
            const part=mill?.245:dragon?.29:eur?.25:.22,parts=[];
            let parent=pelvis;
            for(let i=0;i<count;i++){
                const x=-.30-i*part,y=cy+(scorpion?.04*i:0),r=mill?.39*(1-.30*i/count):dragon?.18*(1-.46*i/count):scorpion?.38*(1-.55*i/count):.42*(1-.75*i/count);
                const b=bone('exoskeleton segment '+(i+1),parent,x,y,0);parts.push(b);parent=b;tails.push(b);
                oval(x,y,0,part*.60,r*.65,r,b,i%3===0?c.accent:c.color,0,0,0,0,16);
                if(mill||eur)oval(x,y+r*.38,0,part*.57,r*.31,r*.97,b,c.accent,1,0,0,0,12);
            }
            oval(.45,cy+.01,0,dragon?.51:.65,dragon?.26:.33,dragon?.28:.44,spine,c.color,0,0,0,0,20);
            oval(1.09,cy+.04,0,.36,.28,dragon?.31:.37,head,c.accent,0,0,0,0,18);
            for(const side of [-1,1]){
                const z=side*(dragon?.24:.25);
                oval(1.21,cy+.14,z,dragon?.17:.087,dragon?.19:.09,.13,head,dragon?0x746a38:0x25201b,2,0,0,0,14);
                if(dragon){
                    for(let j=0;j<5;j++)for(let k=0;k<5;k++){
                        const a=(j-2)*.34,b=(k-2)*.31;
                        oval(1.22+.145*Math.sin(a)*Math.cos(b),cy+.14+.17*Math.sin(b),z+side*.125*Math.cos(a)*Math.cos(b),.027,.028,.022,head,(j+k)%3===0?0x9b8c52:0x625c38,2,0,0,0,8);
                    }
                }
                if(mill){
                    const a=bone('antenna '+side,head,1.32,cy+.16,side*.18),b=bone('antenna tip '+side,a,1.55,cy+.31,side*.30);
                    tube([P(1.32,cy+.16,side*.18,.035,.035,a),P(1.55,cy+.31,side*.30,.022,.020,b),P(1.88,cy+.38,side*.42,.008,.008,b)],{segments:8,steps:6,color:c.accent});
                    extras.push({b:a,type:'antenna',side});
                }
                spike([1.33,cy+.05,z*.85],[1.52,cy+.015,z*.72],.048,jaw,0x6b5842);
            }
            function jointLeg(label,parent,x,y,side,z,span,phase,paddleLeg=false){
                const a=bone(label+' coxa',parent,x,y,side*z),k=bone(label+' knee',a,x-.10,y+.16,side*(z+span*.56)),ank=bone(label+' shin',k,x-.20,grounded?.09:y-.12,side*(z+span)),foot=bone(label+' tip',ank,x-.28,grounded?.055:y-.16,side*(z+span*1.07));
                tube([P(x,y,side*z,.066,.067,a),P(x-.10,y+.16,side*(z+span*.56),.047,.053,k),P(x-.20,grounded?.09:y-.12,side*(z+span),.032,.034,ank),P(x-.28,grounded?.055:y-.16,side*(z+span*1.07),.013,.013,foot)],{segments:9,steps:3});
                if(paddleLeg)oval(x-.25,y-.12,side*(z+span),.25,.045,.12,ank,c.accent,0,0,side*.45,0,12);
                limbs.push({a,k,ank,foot,phase,arthro:true,side});
            }
            if(dragon){
                for(const side of [-1,1]){
                    wing(side,2.25,.63,false,true,.27);wing(side,2.05,.69,false,true,-.28);
                    for(let i=0;i<3;i++)jointLeg('flight leg '+side+' '+i,spine,.43-i*.25,cy-.08,side,.16,.32,i*.65+side*Math.PI);
                    spike([1.24,cy+.25,side*.11],[1.53,cy+.37,side*.19],.018,head,0x4f4738);
                }
            }else{
                const n=mill?count:scorpion?4:5;
                for(const side of [-1,1])for(let i=0;i<n;i++){
                    const x=mill?-.30-i*part:.65-i*.29,p=mill?parts[i]:i<2?spine:parts[Math.min(i-2,parts.length-1)];
                    jointLeg('leg '+side+' '+i,p,x,cy-.04,side,mill?.27:.33,mill?.32:scorpion?.62:.54,i*.78+side*Math.PI,eur&&i===4);
                }
            }
            if(scorpion){
                // Tail arcs up over the body, each section follows the prior.
                let x=-1.60,y=cy+.12,parent=parts.at(-1);
                const curve=[[-1.76,cy+.44],[-1.76,cy+.80],[-1.60,cy+1.13],[-1.31,cy+1.31],[-.98,cy+1.34]];
                for(let i=0;i<curve.length;i++){const [tx,ty]=curve[i],b=bone('stinger section '+i,parent,x,y,0);tube([P(x,y,0,.11-i*.013,.11-i*.013,b),P(tx,ty,0,.093-i*.012,.093-i*.012,b)],{segments:11,steps:4});tails.push(b);parent=b;x=tx;y=ty;}
                spike([x,y,0],[x+.18,y-.29,0],.07,parent,0x534231);
                for(const side of [-1,1]){
                    const a=bone('pedipalp '+side,spine,.78,cy,side*.34),e=bone('pincer '+side,a,1.48,cy-.05,side*.72),f=bone('pincer finger '+side,e,1.68,cy-.04,side*.72);
                    tube([P(.78,cy,side*.34,.13,.13,a),P(1.10,cy+.03,side*.72,.11,.10,a),P(1.48,cy-.05,side*.72,.17,.14,e)],{segments:13});
                    for(const sign of [-1,1])spike([1.57,cy-.04,side*.72+sign*.09],[1.93,cy-.03,side*.72+sign*.02],.096,sign<0?f:e,c.accent,.01);
                    arms.push({a,elbow:e,wrist:f,phase:side*Math.PI*.5});
                }
            }
            if(eur){const last=parts.at(-1);spike([-2.55,cy,0],[-3.28,cy-.03,0],.085,last,c.accent);}
        }
        const makers={biped,ceratops,hadrosaur,armored,sauropod,marine,pterosaur:flyer,bird:flyer,mammal,arthropod};
        const make=makers[c.family];if(!make)throw Error('Unknown rig family '+c.family);make();
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));
        let off=0;for(let i=0;i<faces.length;i++){if(faces[i].length)geo.addGroup(off,faces[i].length,i);off+=faces[i].length;}
        geo.setIndex(faces.flat());geo.computeVertexNormals();
        const normal=geo.attributes.normal;
        for(const [a,b] of seams){const n=v(0,0,0).fromBufferAttribute(normal,a).add(v(0,0,0).fromBufferAttribute(normal,b)).normalize();normal.setXYZ(a,n.x,n.y,n.z);normal.setXYZ(b,n.x,n.y,n.z);}
        geo.computeBoundingBox();
        const box=geo.boundingBox,skinMaps=textures(T,c.surface),releaseArt=addArtworkDetail(c,skinMaps);
        const materials=[
            new T.MeshStandardMaterial({vertexColors:true,...skinMaps,normalScale:new T.Vector2(.83,.83),roughness:c.surface==='marine'?.54:c.surface==='chitin'?.65:c.surface==='scale'?.86:.93,metalness:0,side:T.DoubleSide}),
            new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:0,side:T.DoubleSide,normalMap:skinMaps.normalMap,normalScale:new T.Vector2(.22,.22)}),
            new T.MeshStandardMaterial({vertexColors:true,roughness:.25,metalness:0,side:T.DoubleSide,envMapIntensity:1.2}),
            new T.MeshStandardMaterial({vertexColors:true,map:skinMaps.map,normalMap:skinMaps.normalMap,normalScale:new T.Vector2(.48,.48),roughness:c.variant==='meganeura'?.4:.94,metalness:0,side:T.DoubleSide,transparent:c.variant==='meganeura',opacity:c.variant==='meganeura'?.83:1,depthWrite:c.variant!=='meganeura'})
        ];
        const headBones=new Set();
        bones[head]?.traverse(b=>{const index=bones.indexOf(b);if(index>=0)headBones.add(index);});
        features.headVertices=[];
        for(let i=0;i<pos.length/3;i++)if((sw[i*4]>.55&&headBones.has(si[i*4]))||(sw[i*4+1]>.55&&headBones.has(si[i*4+1])))features.headVertices.push(i);
        // Ensure skull ranges remain useful to geometry tests; actual close-ups
        // use the weight-derived selection, not a range spanning fins/legs.
        if(features.skull&&!(features.headEnd>=features.skull.to))features.headEnd=features.skull.to;
        const mesh=new T.SkinnedMesh(geo,materials);mesh.name=c.name+' weighted skin';mesh.add(bones[0]);mesh.bind(new T.Skeleton(bones));mesh.normalizeSkinWeights();mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
        const canFly=c.family==='pterosaur'||c.family==='bird'||c.variant==='meganeura',isMarine=c.family==='marine'||c.variant==='eurypterus',crawler=c.family==='arthropod'&&!canFly;
        const scale=stage=>maturity(stage)*c.size;
        const width=2*Math.max(Math.abs(box.min.x),Math.abs(box.max.x))+(c.family==='sauropod'?2.0:.55);
        const depth=Math.max(2*Math.max(-box.min.z,box.max.z)+.42,width*(isMarine?.42:.20));
        const maxY=Math.max(box.max.y+.42,canFly?depth*.35:0),minY=Math.min(box.min.y-.22,canFly?-depth*.39:0);
        function swimAmount(pose){return clamp(pose.swimBlend??(pose.aquatic?1:0));}
        function immersion(pose,size){
            if(!swimOffset||pose.submerged)return 0;
            const desired=swimOffset*size*swimAmount(pose);
            return pose.amphibious?Math.min(desired,Math.max(0,pose.y-pose.bed-.08)):desired;
        }
        let lastPose=null,coastalLift=0,coastalPitch=0,postureDrop=0,postureRise=0;
        function frame(stage,pose={}){
            const s=scale(stage),lift=pose===lastPose?coastalLift:0,pitch=pose===lastPose?coastalPitch:0;
            const offset=(immersion(pose,s)-lift)/s,pitchPadding=Math.abs(Math.sin(pitch))*width*.40;
            const settled=pose===lastPose?postureDrop:0,rise=pose===lastPose?postureRise:0;
            // Feet stay on the ground; the torso and head lower into the
            // frame. Keep extra room for animated necks, jaws and displays.
            const floor=minY-offset-pitchPadding,ceil=Math.max(maxY*.52,maxY-offset+pitchPadding-settled*.66+rise);
            return {width:width*s,depth:depth*s,height:(ceil-floor)*s,anchor:-floor/(ceil-floor),flyer:canFly};
        }
        function setTrait(trait){materials[0].emissive.set(trait==='Bioluminescent Chromatophores'?0x126f55:0x000000);materials[0].emissiveIntensity=.45;}
        // Analytic planar two-link leg solve. A foot moves backward close to
        // the ground during stance and lifts during the swing. Sample the
        // actual terrain under each foot; clamp to reachable joint lengths.
        // This is visual IK, not terrain collision or physics.
        const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
        function plantLeg(l,pose,size,wave,move,run,bob,fold=0){
            const a=wave+l.phase,A=bind[l.a],K=bind[l.k],B=bind[l.ank],F=bind[l.foot];
            const U=K.clone().sub(A),L=B.clone().sub(K),u=U.length(),v=L.length();
            const long=Math.hypot(F.x-A.x,F.y-A.y);
            const swing=Math.max(0,Math.sin(a)),stride=move*long*(l.biped?.23:.17)*(1+.41*run);
            // cos(a) travels forward->back during swing; reverse phase so
            // stance travels backward as the animal advances along its route.
            const offset=-Math.cos(a)*stride+(l.biped?long*.34:(A.x-F.x)*.42)*fold;
            const lift=swing*move*long*(l.biped?.12:.09)*(1+.42*run);
            const localX=F.x+offset,localZ=F.z,yaw=pose.yaw||0;
            const wx=pose.x+size*(Math.cos(yaw)*localX+Math.sin(yaw)*localZ);
            const wz=pose.z+size*(-Math.sin(yaw)*localX+Math.cos(yaw)*localZ);
            const ground=typeof pose.groundHeight==='function'&&Number.isInteger(pose.terrainZone)?pose.groundHeight(pose.terrainZone,wx,wz)+.08:pose.y;
            const groundOffset=clamp((ground-pose.y)/size,-.40,.40);
            const goalX=B.x+offset-A.x,goalY=B.y+lift+groundOffset-bob-A.y;
            const distance=Math.max(Math.abs(u-v)+1e-4,Math.min(u+v-1e-4,Math.hypot(goalX,goalY)));
            const direction=Math.atan2(goalY,goalX),restDir=Math.atan2(B.y-A.y,B.x-A.x),restU=Math.atan2(U.y,U.x),restL=Math.atan2(L.y,L.x);
            const sign=wrapAngle(restU-restDir)<0?-1:1;
            const theta=direction+sign*Math.acos(clamp((u*u+distance*distance-v*v)/(2*u*distance),-1,1));
            const gx=Math.cos(direction)*distance,gy=Math.sin(direction)*distance;
            const lower=Math.atan2(gy-Math.sin(theta)*u,gx-Math.cos(theta)*u);
            const hip=wrapAngle(theta-restU),knee=wrapAngle(lower-restL-hip);
            bones[l.a].rotation.z=hip;bones[l.k].rotation.z=knee;bones[l.ank].rotation.z=-hip-knee;bones[l.foot].rotation.z=0;
        }
        function animate(pose,stage,t){
            const size=scale(stage),move=pose.moving??0,rest=pose.restBlend??0,phase=t+(pose.phase??0),wave=pose.stride??0;
            const swim=swimAmount(pose)*(isMarine||swimOffset>0?1:0),swimming=swim>.005,run=pose.runBlend??(pose.action==='run'?.8:0);
            const articulatedWalk=grounded&&swim<.999&&!crawler&&limbs.length>0;
            const bob=articulatedWalk?Math.sin(wave*2)*move*(.035+.04*run)*(1-swim):0;
            lastPose=pose;coastalLift=0;coastalPitch=0;postureDrop=0;postureRise=0;
            const settled=grounded&&!pose.airborne&&swim<.05&&pose.action==='rest'?clamp(rest):0;
            const eating=(pose.submerged||pose.aviary)&&pose.action==='feed'?.65:grounded&&!pose.airborne&&swim<.05&&['graze','feed','drink'].includes(pose.action)?clamp(rest):0;
            const stalk=grounded&&!pose.airborne&&swim<.05&&pose.action==='stalk'?clamp(pose.postureBlend??1):0;
            const display=grounded&&!pose.airborne&&swim<.05&&pose.action==='display'?clamp(rest):0;
            const hip=limbs.length?Math.min(...limbs.map(l=>bind[l.a].y)):0;
            const biped=c.family==='biped';
            // Fold leg joints against terrain as the pelvis moves down, not
            // a standing idle or a globally scaled-down animal.
            let drop=hip*(settled*(crawler?.24:biped?.65:.48)+eating*(pose.action==='drink'?.26:pose.action==='feed'?.20:.07)+stalk*.20);
            postureDrop=drop;postureRise=display*maxY*.12;
            if(pose.amphibious&&swimOffset>0&&typeof pose.groundHeight==='function'){
                const r=2.2*size,cos=Math.cos(pose.yaw),sin=Math.sin(pose.yaw);
                const f=pose.groundHeight(pose.terrainZone??6,pose.x+r*cos,pose.z-r*sin),b=pose.groundHeight(pose.terrainZone??6,pose.x-r*cos,pose.z+r*sin);
                // Nose follows the bank on entry/exit, then returns to near
                // level in the deep channel. The same pitch expands framing.
                const blend=clamp(1-Math.max(0,pose.waterDepth-2.2)/4.0);
                coastalPitch=clamp(Math.atan2(f-b,2*r)*blend,-.55,.55);
            }
            root.position.set(pose.x,pose.y-immersion(pose,size)+(bob-drop)*size,pose.z);root.rotation.set(0,pose.yaw||0,(pose.aviary||pose.aquatic&&!pose.amphibious)&&Number.isFinite(pose.pitch)?pose.pitch:coastalPitch);root.scale.setScalar(size);
            for(const b of bones)b.rotation.set(0,0,0);
            const longneck=c.family==='sauropod',drink=pose.action==='drink',feed=pose.action==='feed';
            // Family-specific performance: relaxed head, deliberate bites,
            // lowered muzzle, focused stalk and a raised threat display.
            const dip=eating*(longneck?(drink?.94:.48):biped?(drink?.66:feed?.52:.50):drink?.42:.32);
            const chew=eating*(.5+.5*Math.sin(phase*(drink?3.2:5.1)));
            const roar=display*(.30+.70*Math.pow(Math.max(0,Math.sin(phase*1.4)),2));
            if(neck>=0&&neck!==head){
                bones[neck].rotation.z=Math.sin(phase*1.2)*.027*(1-settled)-dip-settled*(longneck?.40:c.family==='armored'?.08:.24)-stalk*.22+display*(longneck?.10:.20);
                if(neck2>=0&&neck2!==head){
                    bones[neck2].rotation.y=Math.sin(phase*.72)*.067*(1-settled);
                    bones[neck2].rotation.z=-dip*(longneck?.82:.46)-settled*(c.family==='armored'?.025:.12)-stalk*.08+display*.14;
                }
            }
            bones[head].rotation.y=Math.sin(phase*.79)*(.06+(pose.action==='alert'?.25*rest:0))*(1-settled);
            bones[head].rotation.z=-dip*.27-settled*(c.family==='armored'?.06:.15)-stalk*.10+display*.21+(pose.action==='alert'?rest*.15:Math.sin(phase*.83)*.018)*(1-settled);
            bones[jaw].rotation.z=settled>0?-.007*(1-settled):eating>0?-eating*(drink?.025+.045*chew:feed?.09+.25*chew:.035+.095*chew):display>0?-roar*(features.skull&&!features.skull.beak?.76:.27):pose.action==='alert'?-rest*.06:-.018*(1+Math.sin(phase*1.4));
            for(let i=0;i<tails.length;i++){
                const b=bones[tails[i]],a=swimming?phase*2.5:wave;
                if(crawler){b.rotation.y=Math.sin((swimming?phase*2.4:wave)-i*.65)*(c.variant==='scorpion'?.026:.035)*(swimming?1:.35+.65*move);if(c.variant==='scorpion'&&i>=6)b.rotation.z=Math.sin(phase*1.1-i*.5)*.032;}
                else {
                    b.rotation.y=(.095+Math.min(i,3)*.039)*lerp(Math.sin(wave-i*.74)*(.25+.75*move)*(1-settled),Math.sin(phase*2.5-i*.74)*1.65,swim);
                    if(settled){b.rotation.y+=settled*(i===0?.20:.12);b.rotation.z-=settled*(i===0?.13:.035);}
                    if(display)b.rotation.y+=display*Math.sin(phase*1.9-i*.7)*.10;
                }
            }
            if(swimming)bones[spine].rotation.y=Math.sin(phase*2.4)*.053*swim;
            // Small breathing pulse at the torso; avoid scaling bones, which
            // would move all attached feet away from terrain.
            if(!articulatedWalk&&!swimming&&!wings.length)bones[spine].rotation.z=Math.sin(phase*.85)*.009;
            for(const l of limbs){
                const a=(swimming?phase*2.5:wave)+l.phase,m=swimming?.87:move;
                if(l.arthro){bones[l.a].rotation.y=Math.sin(a)*m*.27;bones[l.k].rotation.x=l.side*(Math.max(0,Math.cos(a))*m*.34+settled*.29);bones[l.ank].rotation.y=-Math.sin(a)*m*.18;bones[l.ank].rotation.x=-l.side*settled*.18;}
                else if(articulatedWalk){
                    plantLeg(l,pose,size,wave,move*(1-swim),run,bob-drop,settled);
                    if(swimOffset>0&&swim>0){
                        // The feet fold back and sweep gently as buoyancy takes
                        // over; they do not continue a land walking cycle.
                        const stroke=Math.sin(phase*1.85+l.phase);
                        bones[l.a].rotation.z=lerp(bones[l.a].rotation.z,-.53+.12*stroke,swim);
                        bones[l.k].rotation.z=lerp(bones[l.k].rotation.z,.87-.14*stroke,swim);
                        bones[l.ank].rotation.z=lerp(bones[l.ank].rotation.z,-.47,swim);
                        bones[l.foot].rotation.z=lerp(bones[l.foot].rotation.z,.18,swim);
                    }
                }
                else if(swimOffset>0&&swimming&&!isMarine){
                    const stroke=Math.sin(phase*1.85+l.phase);
                    bones[l.a].rotation.z=-.53+.12*stroke;
                    bones[l.k].rotation.z=.87-.14*stroke;
                    bones[l.ank].rotation.z=-.47;bones[l.foot].rotation.z=.18;
                }
                else{
                    bones[l.a].rotation.z=Math.sin(a)*m*(l.biped?.36:.23);
                    bones[l.k].rotation.z=-Math.max(0,Math.cos(a))*m*(l.biped?.40:.26);
                    bones[l.ank].rotation.z=-bones[l.a].rotation.z*.46-bones[l.k].rotation.z*.58;
                    bones[l.foot].rotation.z=-bones[l.a].rotation.z-bones[l.k].rotation.z-bones[l.ank].rotation.z;
                }
            }
            for(const l of arms){
                bones[l.a].rotation.z=lerp(Math.sin(wave+l.phase)*move*.15+rest*.055*Math.sin(phase),swimOffset>0?-.27+Math.sin(phase*1.65+l.phase)*.12:Math.sin(phase*2.1+l.phase)*move*.15,swim);
                bones[l.a].rotation.z+=settled*.24+display*.16-stalk*.12;
                bones[l.elbow].rotation.z=Math.sin(phase*1.13+l.phase)*.085*(1-settled)+settled*.24;
                bones[l.wrist].rotation.y=Math.sin(phase*1.4+l.phase)*.075*(1-settled);
            }
            for(const l of paddles){
                bones[l.a].rotation.x=l.side*Math.sin(phase*1.9+l.phase)*.38;
                bones[l.a].rotation.y=Math.cos(phase*1.9+l.phase)*.17;
                bones[l.tip].rotation.x=l.side*Math.sin(phase*1.9+l.phase-.7)*.16;
            }
            if(wings.length){
                const f=c.variant==='meganeura'?13.8:c.variant==='archaeopteryx'?5.1:c.variant==='argentavis'?2.3:c.variant==='quetzalcoatlus'?2.0:3.5;
                const flap=c.variant==='meganeura'?1:.34+.66*(.5+.5*Math.sin(phase*.44));
                const fold=pose.aviary?clamp(pose.wingFold??0):0,glide=pose.aviary?(pose.glide??0):0;
                for(const l of wings){
                    const a=phase*f+l.offset*2.8,active=flap*(1-glide*.90),restSweep=l.insect?0:-l.side*.90;
                    bones[l.a].rotation.x=l.side*lerp(Math.sin(a)*active*(l.insect?.54:.56)+.06,0,fold);
                    bones[l.a].rotation.y=lerp(0,restSweep,fold);
                    bones[l.e].rotation.x=lerp(l.side*Math.sin(a-.46)*active*.28,0,fold);
                    bones[l.e].rotation.y=lerp(0,l.insect?0:-l.side*.42,fold);
                    bones[l.w].rotation.x=lerp(l.side*Math.sin(a-.9)*active*.24,0,fold);
                    bones[l.w].rotation.y=lerp(0,l.insect?0:l.side*.34,fold);
                    bones[l.tip].rotation.y=lerp(l.side*.07*Math.sin(a-.9)*(1-glide*.9),0,fold);
                }
                root.rotation.x=Math.sin(phase*.61)*.07*(1-fold);
            }
            // Slow autonomous, species-seeded blink; lids are independently
            // weighted to the head and close over the iris rather than
            // swapping a sprite or blinking the entire mesh.
            const blinkCycle=4.8+(c.id%9)*.31,blinkPhase=((phase+c.id*.079)%blinkCycle+blinkCycle)%blinkCycle;
            const blink=Math.max(settled*.94,blinkPhase<.24?Math.sin(Math.PI*blinkPhase/.24)**2:0);
            for(const l of lids){const b=bones[l.b];b.position.copy(l.base);b.position.y-=l.r*.47*blink;b.scale.set(1,1+2.0*blink,1+.16*blink);}
            for(const x of extras){
                if(x.type==='trunk'){bones[x.b].rotation.y=Math.sin(phase*.91+x.side)*.12;bones[x.b].rotation.z=(eating*(drink?.23:.12))+Math.sin(phase*.63+x.side)*.075*(1-settled);}
                else bones[x.b].rotation.y=x.side*Math.sin(phase*1.6)*.045;
            }
            root.updateMatrixWorld(true);
            if(pose.amphibious&&swimOffset>0&&typeof pose.groundHeight==='function'){
                // Check actual posed skin against the bank along the elongated
                // animal. Only this amphibious species pays for sampled
                // clearance; the ordinary visual gaits remain unchanged.
                mesh.skeleton.update();const pt=v(0,0,0);let clearance=Infinity;
                for(let i=0;i<geo.attributes.position.count;i+=13){
                    mesh.getVertexPosition(i,pt).applyMatrix4(mesh.matrixWorld);
                    clearance=Math.min(clearance,pt.y-pose.groundHeight(pose.terrainZone??6,pt.x,pt.z));
                }
                coastalLift=Math.max(0,.025-clearance);
                if(coastalLift){root.position.y+=coastalLift;root.updateMatrixWorld(true);}
            }
            if((settled||eating||stalk||display)&&grounded&&!pose.amphibious){
                const pt=v(0,0,0);
                const ground=typeof pose.groundHeight==='function'&&Number.isInteger(pose.terrainZone)?(x,z)=>pose.groundHeight(pose.terrainZone,x,z):()=>pose.y-.08;
                function clearance(){
                    mesh.skeleton.update();let min=Infinity;
                    // Resting knee folds are small, so sample the skin more
                    // densely than broad-body camera bounds.
                    const step=settled?7:13;
                    for(let i=0;i<geo.attributes.position.count;i+=step){mesh.getVertexPosition(i,pt).applyMatrix4(mesh.matrixWorld);min=Math.min(min,pt.y-ground(pt.x,pt.z));}
                    return min;
                }
                let lift=Math.max(0,.005*size-clearance());
                // Re-solve planted joints if a deep crouch would bury a knee;
                // don't merely lift the whole animal, which floats its feet.
                if(settled&&articulatedWalk&&lift>0){
                    for(let i=0;i<2&&lift>.025*size;i++){
                        const reduction=Math.min(drop,lift/size*1.2);drop-=reduction;root.position.y+=reduction*size;postureDrop=drop;
                        for(const l of limbs)plantLeg(l,pose,size,wave,0,0,bob-drop,settled);
                        root.updateMatrixWorld(true);lift=Math.max(0,.005*size-clearance());
                    }
                }
                if(lift){root.position.y+=lift;postureDrop=Math.max(0,drop-lift/size);root.updateMatrixWorld(true);}
            }
            // Mild stance compensation: keep the lowest foot at its bind height.
            // Full per-foot IK/terrain collision remains future work.
            if(grounded&&!swimming&&!articulatedWalk&&limbs.length&&!settled){
                let lowest=Infinity;for(const l of limbs)lowest=Math.min(lowest,bones[l.foot].getWorldPosition(v(0,0,0)).y);
                const footY=crawler?.055:.14;
                root.position.y-=clamp(lowest-(pose.y+footY*size),-.32*size,.44*size);root.updateMatrixWorld(true);
            }
        }
        function dispose(){releaseArt();mesh.skeleton.dispose();geo.dispose();for(const mat of materials)mat.dispose();for(const tex of Object.values(skinMaps))tex.dispose();}
        return {group:root,mesh,bones,frame,setTrait,animate,dispose,profile:c,attachments,features,contactFeet:grounded&&!crawler?limbs.map(l=>({bone:l.foot,phase:l.phase})):[]};
    }
    function supports(species){return Boolean(RigCatalog.resolve(species));}
    function create(T,species){
        const c=RigCatalog.resolve(species);if(!c)return null;
        if(c.id===1){
            const rig=RefinedBrachiosaurusRig.create(T,1);
            // This exact contour loft and art-referenced palette was reviewed in
            // the standalone preview. Keep it intact.
            rig.group.name=c.name+' · refined skeletal model';rig.profile=c;
            const b=rig.mesh.skeleton.bones,headSet=new Set(),h=b.find(x=>/head/i.test(x.name));
            h?.traverse(x=>{const i=b.indexOf(x);if(i>=0)headSet.add(i);});
            const si=rig.mesh.geometry.attributes.skinIndex,sw=rig.mesh.geometry.attributes.skinWeight;
            rig.features={headVertices:[]};
            for(let i=0;i<si.count;i++)if((sw.getX(i)>.55&&headSet.has(si.getX(i)))||(sw.getY(i)>.55&&headSet.has(si.getY(i))))rig.features.headVertices.push(i);
            rig.frame=(stage,pose)=>({width:11.4*maturity(stage),height:Math.max(5.6,7.7-(rig.postureDrop?.()??0)*.66)*maturity(stage),depth:4.1*maturity(stage),anchor:.035,flyer:false});
            rig.setTrait=trait=>{rig.mesh.material.emissive.set(trait==='Bioluminescent Chromatophores'?0x126f55:0x000000);rig.mesh.material.emissiveIntensity=.45;};
            const release=addArtworkDetail(c,rig.mesh.material),dispose=rig.dispose;
            rig.dispose=()=>{release();dispose();};
            return typeof GeneticEnterprise==='undefined'?rig:GeneticEnterprise.wrapRig(T,rig,species);
        }
        const rig=builder(T,c);return typeof GeneticEnterprise==='undefined'?rig:GeneticEnterprise.wrapRig(T,rig,species);
    }
    return {supports,create,scaleFor:maturity,catalog:RigCatalog.profiles,artDetail};
})();
