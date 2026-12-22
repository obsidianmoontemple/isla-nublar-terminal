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
        const limbs=[],arms=[],paddles=[],wings=[],tails=[],extras=[];
        let pelvis=0,spine=0,neck=-1,neck2=-1,head=-1,jaw=-1,swimOffset=0,grounded=true;
        // Body rings are the canonical attachment surface. Features sample
        // the same bind-space positions AND blended weights as the skin.
        let bodyRings=null;
        const attachments=[];
        function bone(name,parent,x,y,z=0){
            const b=new T.Bone(),p=v(x,y,z),i=bones.length;b.name=name;b.position.copy(p);
            if(parent!=null){b.position.sub(bind[parent]);bones[parent].add(b);}
            bones.push(b);bind.push(p);return i;
        }
        function rigBody(y,shoulderY,tailPoints){
            pelvis=bone('pelvis',null,-.58,y);
            spine=bone('spine',pelvis,.56,shoulderY);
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
                    const shape=isSoft?1+.026*(noise(center.x*3.1+d,center.y*2.7+sin,center.z*2.4+c.id*.31)-.5)+.021*Math.sin(theta*3+arc*.78):1;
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
        function teeth(x0,x1,y,z,count,jawBone=head,large=.075){
            for(const side of [-1,1])for(let i=0;i<count;i++){
                const x=lerp(x0,x1,(i+.3)/count),r=large*(1-.40*i/count);
                spike([x,y,z*side],[x+.012,y-r*1.55,z*side],r*.34,jawBone,0xc8bba0);
            }
        }
        function leg(label,x,y,z,footX,r,{parent=x<0?pelvis:spine,biped=false,claws=false,hoof=false,phase=(x<0?Math.PI:0)+(z<0?Math.PI:0)}={}){
            const a=bone(label+' upper',parent,x,y,z);
            const kneeX=x+(biped?.37:x<0?-.27:.21),kneeY=y*.52,k=bone(label+' knee',a,kneeX,kneeY,z);
            const ankleX=footX-(biped?.18:0),ankleY=biped?y*.19:.24,ank=bone(label+' ankle',k,ankleX,ankleY,z);
            const foot=bone(label+' toes',ank,footX,.14,z);
            tube([P(x,y+.18,z*.48,.035,.035,parent),P(x,y+.09,z*.76,r*1.04,r*.96,parent),P(x,y-.12,z,r*.95,r*.85,a),P(kneeX,kneeY,z,r*.65,r*.57,k),P(ankleX,ankleY,z,r*.41,r*.43,ank),P(footX+.07,.17,z,r*.60,r*.58,foot),P(footX+.08,.045,z,r*.51,r*.49,foot),P(footX+.08,.041,z,.01,.01,foot)],{segments:16,steps:5});
            const digits=hoof?2:3;
            for(let i=0;i<digits;i++){
                const zz=z+(i-(digits-1)/2)*r*.48;
                if(claws){
                    const reach=(i===1?.34:.27)+r*.32;
                    oval(footX+.11+reach*.36,.115,zz,reach*.55,.078,r*.22,foot,null,0,0,0,-.10,12);
                    spike([footX+.11+reach*.70,.126,zz],[footX+.11+reach,.062,zz+(i-1)*r*.12],r*.17,foot,0x594b3a,.027);
                }
                else oval(footX+.12+r*.46,.09,zz,r*.21,.074,r*.18,foot,hoof?0x504437:0x8c7b61,1,0,0,0,10);
            }
            limbs.push({a,k,ank,foot,phase,biped});
        }
        function forearm(side,x,y,z,length,thick,{longClaw=false,feathers=false,tiny=false}={}){
            const a=bone('arm '+side,spine,x,y,z*side),elbow=bone('elbow '+side,a,x-.13,y-length*.55,z*side*1.2),wrist=bone('wrist '+side,elbow,x+length*.34,y-length*.73,z*side*1.32);
            tube([P(x,y+.06,z*side*.70,thick*.78,thick*.78,spine),P(x,y+.04,z*side,thick,thick,a),P(x-.13,y-length*.55,z*side*1.2,thick*.70,thick*.62,elbow),P(x+length*.34,y-length*.73,z*side*1.32,thick*.45,thick*.38,wrist),P(x+length*.46,y-length*.67,z*side*1.32,.015,.02,wrist)],{segments:13});
            for(let i=0;i<(tiny?2:3);i++){
                const zz=z*side*1.32+side*i*.055,claw=longClaw?.64:tiny?.09:.17;
                spike([x+length*.37,y-length*.70,zz],[x+length*.43+claw*.65,y-length*.8-claw*.7,zz],thick*.20,wrist,0x57493a,.04);
            }
            if(feathers)for(let i=0;i<6;i++)oval(x-.13-i*.045,y-length*.42-i*.04,z*side*1.25,.18,.06,.035,elbow,c.accent,3,0,side*.4,-.45,10);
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
                oval(xx-.17,y0-.035,zz,length,.045,.13,b,i%3===0?c.accent:c.color,3,0,side*.62,0,10);
            }
            if(insect)for(let i=1;i<5;i++){
                const f=i/5,b=f<.35?a:f<.68?e:w,zz=side*(z0+span*f);
                tube([P(x0,y0,zz,.013,.013,b),P(x0-cord*.72,y0-.03,zz,.006,.006,b)],{segments:6,steps:2,color:0x867b61,mat:1});
            }
            wings.push({a,e,w,tip,side,insect,offset});
        }
        function biped(){
            // [hip height, shoulder height, body bulk, skull bulk, snout length,
            //  neck rise, tail length, arm length, brow/crest feature]
            const forms={
                velociraptor:[1.72,1.75,.52,.31,.56,.67,3.20,.72,'raptor'],
                atroci:[1.66,1.70,.57,.37,.47,.59,2.95,.69,'raptor'],
                utahraptor:[1.83,1.83,.68,.42,.69,.66,3.32,.85,'raptor'],
                cryoraptor:[1.82,1.86,.65,.39,.59,.69,3.09,.72,'raptor'],
                troodon:[1.70,1.69,.44,.26,.38,.74,2.85,.69,'raptor'],
                tyrannosaur:[2.26,2.27,.86,.59,.92,.49,3.55,.38,'heavy'],
                albertosaur:[2.37,2.24,.73,.48,.83,.54,3.51,.40,'heavy'],
                giganotosaur:[2.36,2.30,.80,.53,1.02,.55,3.77,.64,'brow'],
                tyrannotitan:[2.43,2.29,.85,.55,.96,.57,3.62,.62,'brow'],
                allosaur:[2.28,2.13,.73,.45,.86,.50,3.45,.84,'brow'],
                metriacanthosaur:[2.20,2.05,.70,.45,.75,.50,3.38,.77,'ridge'],
                carnotaur:[2.29,2.08,.72,.53,.59,.45,3.50,.29,'horns'],
                ceratosaur:[2.21,2.08,.71,.49,.74,.49,3.43,.61,'nosehorn'],
                concavenator:[2.17,2.01,.67,.43,.76,.49,3.45,.64,'hump'],
                baryonyx:[2.00,1.97,.73,.41,1.13,.51,3.40,.97,'croc'],
                suchomimus:[2.16,2.03,.70,.40,1.21,.49,3.49,.93,'lowSail'],
                spinosaur:[1.88,1.84,.75,.43,1.29,.50,3.79,.95,'sail'],
                dilophosaur:[2.13,2.06,.53,.34,.82,.65,3.24,.87,'doublecrest'],
                proceratosaur:[1.88,1.77,.48,.34,.60,.58,3.13,.71,'nosecrest'],
                gallimimus:[2.35,2.01,.51,.24,.38,1.02,3.23,.95,'beak'],
                archaeornithomimus:[2.24,1.91,.49,.22,.35,.93,3.08,.91,'beak'],
                dryosaur:[1.89,1.58,.52,.26,.33,.51,3.22,.61,'beak'],
                pachycephalosaur:[1.94,1.73,.60,.33,.35,.55,3.08,.55,'dome'],
                compsognathus:[1.56,1.51,.40,.24,.47,.56,3.21,.51,'slender'],
                therizinosaur:[2.47,2.72,.97,.33,.39,1.13,2.41,1.34,'scythe']
            };
            const f=forms[c.variant==='atrociraptor'?'atroci':c.variant];if(!f)throw Error('Missing biped morphology '+c.variant);
            const [hy,sy,bulk,skull,snout,rise,tailLen,armLen,feature]=f,feather=c.surface==='feather';
            const nx=.94,ny=sy+.31,hx=1.53,hh=sy+rise,tip=hx+snout;
            rigBody(hy,sy,[[-1.63,hy-.10],[-tailLen*.72,hy-.20],[-tailLen+.22,hy-.36]]);
            neckHead([nx,ny],[1.31,hh-.16],[hx,hh],[hx+.10,hh-skull*.52]);
            tube([P(-tailLen,hy-.40,0,.012,.012,tails[2]),P(-tailLen*.79,hy-.21,0,.15*bulk,.19*bulk,tails[1]),P(-1.64,hy-.04,0,bulk*.48,bulk*.50,tails[0]),P(-.58,hy+.09,0,bulk,bulk*.86,pelvis),P(.56,sy+.08,0,bulk*.86,bulk*.73,spine),P(nx,ny,0,bulk*.52,bulk*.45,neck),P(1.31,hh-.14,0,skull*.82,skull*.72,neck2),P(hx,hh,0,skull,skull*.78,head),P(hx+snout*.56,hh-.04,0,skull*.66,skull*.66,head),P(tip,hh-skull*.19,0,.05+skull*.14,.09+skull*.20,head),P(tip+.07,hh-skull*.23,0,.015,.025,head)],{segments:24,steps:7});
            const beak=['beak','dome','scythe'].includes(feature);
            oval(hx+snout*.57,hh-skull*.60,0,snout*.53,skull*.27,skull*.62,jaw,beak?0x6c5941:c.accent,beak?1:0,0,0,-.05,18);
            eyePair(hx+.07,hh+skull*.27,skull*.67,skull*.16,head,0xd4a662,feature==='raptor'||feature==='croc');
            nostrils(hx+snout*.81,hh+skull*.055,skull*.47,skull*.13);
            if(!beak)oval(hx+snout*.56,hh-skull*.41,0,snout*.49,skull*.071,skull*.55,jaw,0x41302b,1,0,0,-.06,16);
            if(!beak)teeth(hx+snout*.25,tip-.03,hh-skull*.39,skull*.48,Math.max(5,Math.round(snout*12)),head,skull*.20);
            else oval(tip-.08,hh-skull*.22,0,.16,skull*.22,skull*.40,jaw,0x67543c,1);
            // Sculpted brow ridges, horns, crests and distinct vertebral structures.
            if(feature==='horns')for(const z of [-skull*.49,skull*.49])spike([hx-.04,hh+skull*.55,z],[hx+.02,hh+skull*1.29,z*1.33],.16,head,0xa58464);
            if(['brow','heavy','raptor','horns'].includes(feature))for(const z of [-skull*.65,skull*.65])oval(hx+.08,hh+skull*.49,z,skull*.48,skull*.17,skull*.23,head,c.accent,0,0,0,.15,14);
            if(feature==='nosehorn'||feature==='nosecrest')spike([hx+snout*.58,hh+skull*.39,0],[hx+snout*.7,hh+skull*1.19,0],skull*.25,head,c.accent,.05);
            if(feature==='doublecrest')for(const side of [-1,1])plate([[hx-.12,hh+skull*.32,side*.18],[hx+.07,hh+skull*.98,side*.23],[hx+snout*.44,hh+skull*.71,side*.23],[hx+snout*.63,hh+skull*.26,side*.16]],head,0x986447,.075,0);
            if(feature==='dome')oval(hx+.03,hh+skull*.42,0,.39,.32,.30,head,0x97806a,1,0,0,0,20);
            if(['sail','lowSail','hump','ridge'].includes(feature)){
                const sail=feature==='sail'?1.54:feature==='hump'?.68:feature==='ridge'?.39:.32;
                const a=feature==='hump'?-1.62:-1.98,b=feature==='hump'?-.48:1.0;
                dorsalSail(a,b,sail,feature==='sail'?0x90614b:c.accent);
                if(feature==='sail')dorsalSail(-tailLen*.91,-1.62,.66,c.accent);
            }
            for(const side of [-1,1]){
                const z=side*bulk*.58;
                leg('hind '+side,-.59,hy,z,-.38,bulk*.47,{biped:true,claws:true});
                forearm(side,.53,sy,bulk*.51,armLen,Math.max(.10,bulk*.22),{longClaw:feature==='scythe',feathers:feather,tiny:armLen<.45});
            }
            if(feather){
                // Flattened overlapping pennaceous shapes follow different body
                // sections; not texture-only "feathers" on an unchanging mesh.
                for(let i=0;i<21;i++)for(let j=-2;j<=2;j++){
                    const x=lerp(-1.52,.88,i/20)+.045*(j%2),theta=j*.49+(hash(i,j,c.id)-.5)*.20;
                    const len=.19+.09*hash(i,j,c.id+1);
                    coatTuft(x,theta,len,.036+.018*hash(i,j,c.id+2),.027+(j===0?.012:0),null);
                }
                for(let i=0;i<10;i++){
                    const d=dorsal(-tailLen*.72-i*.075,0,.05),p=d.point;
                    tube([P(p.x,p.y,p.z,.045,.10,d.w.a),P(p.x-.21,p.y+.04,p.z,.029,.10,d.w.a),P(p.x-.38,p.y+.017,p.z,.004,.012,d.w.a)],{color:i%2?c.color:c.accent,mat:3,segments:8,steps:3,attachment:d.w});
                }
            }
            if(feature==='sail'){swimOffset=hy;}// Spinosaurus can paddle in its lagoon.
        }
        function ceratops(){
            const f={triceratops:[1.0,1.0,3],pentaceratops:[1.16,1.32,5],sinoceratops:[.92,.93,1],torosaur:[1.12,1.52,3],chasmosaur:[1.01,1.40,3],zuniceratops:[.86,.77,2],microceratus:[.76,.57,0]}[c.variant];
            const [bulk,frill,horns]=f,hy=1.52*bulk,sy=1.72*bulk,hx=2.05;
            rigBody(hy,sy,[[-1.55,hy],[-2.32,hy-.26],[-3.1,hy-.65]]);
            neckHead([1.12,sy],[1.56,sy+.06],[hx,sy-.02],[2.33,sy-.29]);
            tube([P(-3.24,hy-.70,0,.012,.012,tails[2]),P(-2.3,hy-.38,0,.23,.25,tails[1]),P(-1.56,hy,0,.52*bulk,.54*bulk,tails[0]),P(-.58,hy+.12,0,.83*bulk,.83*bulk,pelvis),P(.56,sy+.04,0,.93*bulk,.83*bulk,spine),P(1.15,sy,0,.61*bulk,.63*bulk,neck),P(1.78,sy+.02,0,.57*bulk,.54*bulk,neck2),P(hx,sy-.07,0,.53*bulk,.46*bulk,head),P(2.65,sy-.15,0,.31,.30,head),P(3.1,sy-.37,0,.06,.12,head)],{segments:24,steps:7});
            const fy=sy+.48,fs=frill*.97;
            oval(1.46,fy,0,.22,fs,fs*1.02,head,c.accent,0,0,0,-.23,24);
            oval(1.55,fy+.02,0,.16,fs*.87,fs*.88,head,c.color,0,0,0,-.23,22);
            for(let i=0;i<12;i++){
                const a=Math.PI*i/11,yy=fy+Math.sin(a)*fs*.91,z=Math.cos(a)*fs*.94;
                if(c.variant==='pentaceratops'||c.variant==='chasmosaur'||c.variant==='sinoceratops')spike([1.49,yy,z],[1.47,yy+.15*Math.sin(a),z+.15*Math.cos(a)],.07,head,0x9e8869);
                else oval(1.5,yy,z,.085,.09,.09,head,c.accent,1,0,0,0,10);
            }
            if(horns>=2)for(const side of [-1,1])spike([2.05,sy+.34,side*.36],[2.96+(c.variant==='torosaur'?.20:0),sy+.96,side*.48],.16,head,0xc8b497,.10);
            if(horns===1||horns>=3)spike([2.72,sy+.12,0],[3.10,sy+.59,0],.13,head,0xc3b190);
            if(horns===5)for(const side of [-1,1])spike([2.02,sy+.03,side*.52],[2.30,sy+.16,side*.86],.10,head,0xb4a082);
            oval(2.94,sy-.36,0,.33,.17,.24,jaw,0x554638,1,0,0,-.09);
            eyePair(2.16,sy+.19,.42*bulk,.102,head,0xb99a5f);
            for(const side of [-1,1]){leg('front '+side,.89,sy,side*.60*bulk,.98,.36*bulk);leg('rear '+side,-.83,hy,side*.60*bulk,-.91,.45*bulk);}
        }
        function hadrosaur(){
            const parasaur=c.variant==='parasaur',cory=c.variant==='corythosaur',hy=1.83,sy=1.42,hx=1.83,hh=2.32;
            rigBody(hy,sy,[[-1.65,hy-.02],[-2.50,hy-.19],[-3.38,hy-.35]]);
            neckHead([.96,1.78],[1.43,2.17],[hx,hh],[2.01,hh-.23]);
            tube([P(-3.78,hy-.41,0,.018,.018,tails[2]),P(-2.48,hy-.15,0,.24,.29,tails[1]),P(-1.65,hy+.01,0,.52,.58,tails[0]),P(-.58,hy+.11,0,.88,.74,pelvis),P(.56,sy+.22,0,.73,.64,spine),P(.96,1.79,0,.46,.41,neck),P(1.45,2.17,0,.27,.29,neck2),P(hx,hh,0,.34,.32,head),P(2.45,hh-.20,0,.17,.32,head),P(2.72,hh-.24,0,.06,.22,head)],{segments:24,steps:7});
            oval(2.42,hh-.32,0,.35,.105,.27,jaw,0x8a745e,1);
            eyePair(1.92,hh+.06,.277,.088);
            if(parasaur)tube([P(1.90,hh+.24,0,.23,.22,head),P(1.54,hh+.77,0,.16,.16,head),P(.80,hh+.90,0,.12,.10,head),P(.32,hh+.72,0,.02,.03,head)],{color:c.accent,segments:16});
            if(cory){oval(1.73,hh+.48,0,.43,.55,.16,head,c.accent,0,0,0,.22,20);oval(1.88,hh+.42,0,.25,.37,.17,head,c.color,0,0,0,.2,16);}
            for(const side of [-1,1]){leg('hind '+side,-.72,hy,side*.49,-.45,.39,{biped:true,claws:false});leg('fore '+side,.68,sy,side*.42,.94,.23);}
        }
        function armored(){
            const stego=['stegosaur','kentrosaur','tuojiangosaur','wuerhosaur'].includes(c.variant);
            const tall=c.variant==='stegosaur'?1.02:c.variant==='kentrosaur'?.70:c.variant==='tuojiangosaur'?.86:.56;
            const hy=stego?1.82:1.16,sy=stego?1.22:1.10,bulk=stego?.83:.91;
            rigBody(hy,sy,[[-1.55,hy-.14],[-2.50,1.11],[-3.25,.76]]);
            neckHead([1.03,sy+.02],[1.47,sy-.05],[1.92,sy-.10],[2.10,sy-.27]);
            tube([P(-3.58,.64,0,.025,.02,tails[2]),P(-2.50,1.0,0,.20,.24,tails[1]),P(-1.55,hy-.1,0,.44,.49,tails[0]),P(-.58,hy+.07,0,.83,bulk,pelvis),P(.56,sy+.23,0,.81,bulk,spine),P(1.11,sy+.02,0,.53,.55,neck),P(1.48,sy-.03,0,.30,.34,neck2),P(1.92,sy-.10,0,.28,.30,head),P(2.50,sy-.22,0,.06,.17,head)],{segments:24,steps:7});
            oval(2.31,sy-.31,0,.24,.10,.19,jaw,0x675540,1);eyePair(1.96,sy+.02,.259,.081);
            for(const side of [-1,1]){leg('rear '+side,-.83,hy,side*.59,-.83,stego?.43:.34);leg('front '+side,.81,sy,side*.59,1.0,stego?.29:.33);}
            if(stego){
                const n=c.variant==='kentrosaur'?9:11;
                for(let i=0;i<n;i++){
                    const x=lerp(-2.13,.95,i/(n-1)),ht=(.37+.68*Math.sin((i+.6)/(n+1)*Math.PI))*tall,z=(i%2===0?-.20:.20);
                    if(c.variant==='kentrosaur'&&i<4)attachSpike(x,z,-.24,ht+.33,z*.8,.14,c.accent);
                    else attachPlate(x,z,.43,ht,c.variant==='stegosaur'?0x9c6747:c.accent);
                }
                for(const side of [-1,1])for(let i=0;i<2;i++)spike([-3.02-i*.22,.86-i*.13,side*.14],[-3.48-i*.27,1.19-i*.07,side*.70],.11,tails[2],0x9c8869);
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
                if(c.variant!=='sauropelta'){oval(-3.48,.73,0,.49,.27,.43,tails[2],c.accent,1,0,0,.10,20);oval(-3.72,.73,0,.25,.23,.32,tails[2],c.color,1);}
            }
        }
        function sauropod(){
            const dipl=c.variant==='diplodocus',mamen=c.variant==='mamenchisaur',amarga=c.variant==='amargasaur';
            const hy=dipl?2.19:2.22,sy=dipl?2.14:2.59,len=dipl?5.1:4.23,neckH=dipl?4.82:mamen?7.03:5.21,hx=dipl?3.40:mamen?2.82:2.56;
            rigBody(hy,sy,[[-1.65,hy],[-len*.60,hy-.36],[-len*.84,hy-.66]]);
            neckHead([1.12,sy+.42],[1.76,sy+(neckH-sy)*.57],[hx,neckH],[hx+.10,neckH-.16]);
            // Broad body with smoothly narrowing neck and tail, independently weighted.
            tube([P(-len,hy-.88,0,.012,.014,tails[2]),P(-len*.81,hy-.55,0,.12,.12,tails[2]),P(-len*.60,hy-.30,0,.24,.27,tails[1]),P(-1.65,hy+.06,0,.56,.64,tails[0]),P(-.58,hy+.18,0,.99,.85,pelvis),P(.56,sy+.03,0,.91,.90,spine),P(1.12,sy+.45,0,.64,.53,neck),P(1.76,sy+(neckH-sy)*.56,0,.36,.34,neck2),P(hx-.35,neckH-.46,0,.27,.27,neck2),P(hx,neckH,0,.32,.29,head),P(hx+.52,neckH-.09,0,.14,.19,head),P(hx+.64,neckH-.12,0,.018,.04,head)],{segments:26,steps:8});
            oval(hx+.37,neckH-.18,0,.35,.09,.21,jaw,c.color,0);eyePair(hx+.05,neckH+.10,.258,.086);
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
            if(elas)path.push(P(2.22,.17,0,.29,.26,neck),P(3.02,.38,0,.235,.22,neck2),P(4.26,.58,0,.20,.19,neck2),P(hx,.70,0,.28,.25,head),P(nose,.61,0,.048,.10,head));
            else path.push(P(hx,.02,0,hsize,hsize*.79,head),P(lerp(hx,nose,.56),0,0,hsize*.67,hsize*.62,head),P(nose,-hsize*.13,0,.05,.11,head));
            tube(path,{segments:26,steps:8});
            oval(lerp(hx,nose,.53),(elas?.55:0)-hsize*.40,0,(nose-hx)*.55,hsize*.26,hsize*.61,jaw,c.belly,0,0,0,-.06,18);
            eyePair(hx+.10,elas?.77:hsize*.27,hsize*.71,hsize*.17,head,0xb9a275,true);
            if(!hel)teeth(hx+.13,nose-.12,(elas?.55:0)-hsize*.29,hsize*.51,elas?5:9,head,elas?.045:dunk?.12:.09);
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
            tube([P(-tailLen,-.12,0,.018,.025,tails[2]),P(-1.10,-.04,0,.20,.24,tails[0]),P(-.58,0,0,bulk*.91,bulk*.83,pelvis),P(.56,.05,0,bulk,bulk*.77,spine),P(.82,.17,0,bulk*.50,bulk*.51,neck),P(hx-.21,neckH-.05,0,.24,.23,neck2),P(hx,neckH,0,dim?.35:.27,dim?.30:.23,head),P(nose,neckH-.1,0,.04,.055,head)],{segments:22,steps:7});
            oval(lerp(hx,nose,.59),neckH-.18,0,(nose-hx)*.53,.095,.13,jaw,bird?0x6f6049:c.accent,1,0,0,-.045);
            eyePair(hx+.03,neckH+.10,dim?.265:.21,.072,head,0xbfa16a);
            if(ptera||quetz)plate([[hx-.11,neckH+.21,0],[hx-.49,neckH+.75,0],[hx-.98,neckH+.64,0],[hx-.42,neckH+.16,0]],head,c.accent,.09,0);
            if(dim||rham||c.variant==='cearadactylus')teeth(hx+.10,nose-.07,neckH-.13,.12,6,head,.05);
            if(rham)plate([[-tailLen+.43,-.09,0],[-tailLen+.10,.22,0],[-tailLen-.08,-.10,0],[-tailLen+.10,-.36,0]],tails[2],c.accent,.035,0);
            if(bird){
                for(let i=0;i<7;i++)oval(-tailLen+.30,-.09,(i-3)*.10,.43,.04,.09,tails[1],i%2?c.color:c.accent,3,0,(i-3)*.15,0,10);
                if(arg)oval(nose-.07,neckH-.17,0,.18,.12,.12,jaw,0x89744c,1);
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
            tube([P(-tl,hy-.69,0,.018,.022,tails[2]),P(-1.48,hy-.21,0,sloth?.33:.15,sloth?.33:.15,tails[0]),P(-.58,hy+.1,0,bulk*.88,bulk*.76,pelvis),P(.56,sy+.01,0,bulk,bulk*.80,spine),P(.97,sy+.17,0,bulk*.61,bulk*.52,neck),P(hx-.28,hh-.17,0,hs*.78,hs*.72,neck2),P(hx,hh,0,hs,hs*.84,head),P(hx+(mammoth?.20:rhino?.63:cat?.42:sloth?.39:.54),hh-hs*.28,0,hs*.38,hs*.51,head)],{segments:26,steps:7});
            for(const side of [-1,1]){
                const z=side*bulk*.57,r=mammoth?.48:rhino?.40:cat?.28:sloth?.55:.23;
                leg('rear '+side,-.81,hy,z,-.87,r,{claws:cat||sloth,hoof:deer});leg('front '+side,.82,sy,z,.93,r*.92,{claws:cat||sloth,hoof:deer});
                const e=bone('ear '+side,head,hx-.15,hh+hs*.32,side*hs*.65);
                oval(hx-.16,hh+hs*(mammoth?.23:.51),side*hs*(mammoth?1.0:.70),mammoth?.24:.13,mammoth?.33:.25,mammoth?.11:.10,e,c.accent,0,side*.13,0,-.21,14);
                extras.push({b:e,type:'ear',side});
            }
            oval(hx+.32,hh-hs*.45,0,hs*.54,hs*.23,hs*.45,jaw,c.belly,0);
            eyePair(hx+.10,hh+hs*.18,hs*.75,hs*.17,head,cat?0xba8b39:0x6d4b26);
            if(mammoth){
                const trunk=bone('trunk base',head,hx+.28,hh-.16,0),mid=bone('trunk mid',trunk,hx+.52,hh-.97,0),tip=bone('trunk tip',mid,hx+.60,hh-1.91,0);
                tube([P(hx+.24,hh-.10,0,.25,.25,trunk),P(hx+.48,hh-.68,0,.21,.20,trunk),P(hx+.52,hh-.97,0,.17,.17,mid),P(hx+.60,hh-1.73,0,.13,.13,tip),P(hx+.82,hh-1.99,0,.084,.09,tip)],{segments:22,steps:8});
                for(const side of [-1,1])tube([P(hx+.18,hh-.36,side*.34,.17,.16,head),P(hx+.67,hh-.80,side*.53,.12,.11,head),P(hx+1.30,hh-.83,side*.62,.07,.065,head),P(hx+1.64,hh-.49,side*.58,.009,.008,head)],{color:0xd4c2a2,mat:1,segments:14,steps:6});
                extras.push({b:trunk,type:'trunk',side:1},{b:mid,type:'trunk',side:-1},{b:tip,type:'trunk',side:1});
            }
            if(rhino){spike([hx+.44,hh+.02,0],[hx+1.05,hh+.83,0],.19,head,0x8c806c,.13);spike([hx+.06,hh+.31,0],[hx+.26,hh+.77,0],.13,head,0x887866,.10);}
            if(cat)for(const side of [-1,1])spike([hx+.37,hh-.17,side*.24],[hx+.36,hh-.71,side*.24],.105,head,0xd3c1a6,-.1);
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
            new T.MeshStandardMaterial({vertexColors:true,...skinMaps,normalScale:new T.Vector2(.72,.72),roughness:c.surface==='marine'?.62:.93,metalness:0,side:T.DoubleSide}),
            new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:0,side:T.DoubleSide,normalMap:skinMaps.normalMap,normalScale:new T.Vector2(.22,.22)}),
            new T.MeshStandardMaterial({vertexColors:true,roughness:.25,metalness:0,side:T.DoubleSide,envMapIntensity:1.2}),
            new T.MeshStandardMaterial({vertexColors:true,map:skinMaps.map,normalMap:skinMaps.normalMap,normalScale:new T.Vector2(.48,.48),roughness:c.variant==='meganeura'?.4:.94,metalness:0,side:T.DoubleSide,transparent:c.variant==='meganeura',opacity:c.variant==='meganeura'?.83:1,depthWrite:c.variant!=='meganeura'})
        ];
        const mesh=new T.SkinnedMesh(geo,materials);mesh.name=c.name+' weighted skin';mesh.add(bones[0]);mesh.bind(new T.Skeleton(bones));mesh.normalizeSkinWeights();mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
        const canFly=c.family==='pterosaur'||c.family==='bird'||c.variant==='meganeura',isMarine=c.family==='marine'||c.variant==='eurypterus',crawler=c.family==='arthropod'&&!canFly;
        const scale=stage=>maturity(stage)*c.size;
        const width=2*Math.max(Math.abs(box.min.x),Math.abs(box.max.x))+(c.family==='sauropod'?2.0:.55);
        const depth=Math.max(2*Math.max(-box.min.z,box.max.z)+.42,width*(isMarine?.42:.20));
        const maxY=Math.max(box.max.y+.42,canFly?depth*.35:0),minY=Math.min(box.min.y-.22,canFly?-depth*.39:0);
        function frame(stage,pose={}){
            const s=scale(stage),floor=minY-(pose.aquatic&&swimOffset?swimOffset:0),ceil=maxY-(pose.aquatic&&swimOffset?swimOffset:0);
            return {width:width*s,depth:depth*s,height:(ceil-floor)*s,anchor:-floor/(ceil-floor),flyer:canFly};
        }
        function setTrait(trait){materials[0].emissive.set(trait==='Bioluminescent Chromatophores'?0x126f55:0x000000);materials[0].emissiveIntensity=.45;}
        // Analytic planar two-link leg solve. A foot moves backward close to
        // the ground during stance and lifts during the swing. Sample the
        // actual terrain under each foot; clamp to reachable joint lengths.
        // This is visual IK, not terrain collision or physics.
        const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
        function plantLeg(l,pose,size,wave,move,run,bob){
            const a=wave+l.phase,A=bind[l.a],K=bind[l.k],B=bind[l.ank],F=bind[l.foot];
            const U=K.clone().sub(A),L=B.clone().sub(K),u=U.length(),v=L.length();
            const long=Math.hypot(F.x-A.x,F.y-A.y);
            const swing=Math.max(0,Math.sin(a)),stride=move*long*(l.biped?.23:.17)*(1+.41*run);
            // cos(a) travels forward->back during swing; reverse phase so
            // stance travels backward as the animal advances along its route.
            const offset=-Math.cos(a)*stride;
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
            const swimming=pose.aquatic&&(isMarine||swimOffset>0),run=pose.runBlend??(pose.action==='run'?.8:0);
            const articulatedWalk=grounded&&!swimming&&!crawler&&limbs.length>0;
            const bob=articulatedWalk?Math.sin(wave*2)*move*(.035+.04*run):0;
            root.position.set(pose.x,pose.y-(swimming?swimOffset*size:0)+bob*size,pose.z);root.rotation.set(0,pose.yaw||0,0);root.scale.setScalar(size);
            for(const b of bones)b.rotation.set(0,0,0);
            if(neck>=0&&neck!==head){
                bones[neck].rotation.z=Math.sin(phase*1.2)*.027;
                if(pose.action==='graze')bones[neck].rotation.z-=rest*(c.family==='sauropod'?.49:c.family==='mammal'?.24:.29);
                if(pose.action==='rest')bones[neck].rotation.z-=rest*.09;
                if(neck2>=0&&neck2!==head)bones[neck2].rotation.y=Math.sin(phase*.72)*.067;
            }
            bones[head].rotation.y=Math.sin(phase*.79)*(.06+(pose.action==='alert'?.15*rest:0));
            bones[head].rotation.z=pose.action==='graze'?-rest*.10:pose.action==='alert'?rest*.10:Math.sin(phase*.83)*.018;
            bones[jaw].rotation.z=pose.action==='graze'?-rest*(.04+.04*Math.sin(phase*4)):pose.action==='alert'?-rest*(.035+.04*Math.max(0,Math.sin(phase*1.5))):-.012*(1+Math.sin(phase*1.4));
            for(let i=0;i<tails.length;i++){
                const b=bones[tails[i]],a=swimming?phase*2.5:wave;
                if(crawler){b.rotation.y=Math.sin((swimming?phase*2.4:wave)-i*.65)*(c.variant==='scorpion'?.026:.035)*(swimming?1:.35+.65*move);if(c.variant==='scorpion'&&i>=6)b.rotation.z=Math.sin(phase*1.1-i*.5)*.032;}
                else b.rotation.y=Math.sin(a-i*.74)*(.095+Math.min(i,3)*.039)*(swimming?1.65:.25+.75*move);
            }
            if(swimming)bones[spine].rotation.y=Math.sin(phase*2.4)*.053;
            // Small breathing pulse at the torso; avoid scaling bones, which
            // would move all attached feet away from terrain.
            if(!articulatedWalk&&!swimming&&!wings.length)bones[spine].rotation.z=Math.sin(phase*.85)*.009;
            for(const l of limbs){
                const a=(swimming?phase*2.5:wave)+l.phase,m=swimming?.87:move;
                if(l.arthro){bones[l.a].rotation.y=Math.sin(a)*m*.27;bones[l.k].rotation.x=l.side*Math.max(0,Math.cos(a))*m*.34;bones[l.ank].rotation.y=-Math.sin(a)*m*.18;}
                else if(articulatedWalk)plantLeg(l,pose,size,wave,move,run,bob);
                else{
                    bones[l.a].rotation.z=Math.sin(a)*m*(l.biped?.36:.23);
                    bones[l.k].rotation.z=-Math.max(0,Math.cos(a))*m*(l.biped?.40:.26);
                    bones[l.ank].rotation.z=-bones[l.a].rotation.z*.46-bones[l.k].rotation.z*.58;
                    bones[l.foot].rotation.z=-bones[l.a].rotation.z-bones[l.k].rotation.z-bones[l.ank].rotation.z;
                }
            }
            for(const l of arms){
                bones[l.a].rotation.z=Math.sin((swimming?phase*2.1:wave)+l.phase)*move*.15+rest*.055*Math.sin(phase);
                bones[l.elbow].rotation.z=Math.sin(phase*1.13+l.phase)*.085; bones[l.wrist].rotation.y=Math.sin(phase*1.4+l.phase)*.075;
            }
            for(const l of paddles){
                bones[l.a].rotation.x=l.side*Math.sin(phase*1.9+l.phase)*.38;
                bones[l.a].rotation.y=Math.cos(phase*1.9+l.phase)*.17;
                bones[l.tip].rotation.x=l.side*Math.sin(phase*1.9+l.phase-.7)*.16;
            }
            if(wings.length){
                const f=c.variant==='meganeura'?13.8:c.variant==='archaeopteryx'?5.1:c.variant==='argentavis'?2.3:c.variant==='quetzalcoatlus'?2.0:3.5;
                const flap=c.variant==='meganeura'?1:.34+.66*(.5+.5*Math.sin(phase*.44));
                for(const l of wings){
                    const a=phase*f+l.offset*2.8;
                    bones[l.a].rotation.x=l.side*(Math.sin(a)*flap*(l.insect?.54:.56)+.06);
                    bones[l.e].rotation.x=l.side*Math.sin(a-.46)*flap*.28;
                    bones[l.w].rotation.x=l.side*Math.sin(a-.86)*flap*.16;
                    bones[l.tip].rotation.y=l.side*.07*Math.sin(a-.9);
                }
                root.rotation.x=Math.sin(phase*.61)*.07;
            }
            for(const x of extras){
                if(x.type==='trunk'){bones[x.b].rotation.y=Math.sin(phase*.91+x.side)*.12;bones[x.b].rotation.z=(pose.action==='graze'?rest*.12:0)+Math.sin(phase*.63+x.side)*.075;}
                else bones[x.b].rotation.y=x.side*Math.sin(phase*1.6)*.045;
            }
            root.updateMatrixWorld(true);
            // Mild stance compensation: keep the lowest foot at its bind height.
            // Full per-foot IK/terrain collision remains future work.
            if(grounded&&!swimming&&!articulatedWalk&&limbs.length){
                let lowest=Infinity;for(const l of limbs)lowest=Math.min(lowest,bones[l.foot].getWorldPosition(v(0,0,0)).y);
                const footY=crawler?.055:.14;
                root.position.y-=clamp(lowest-(pose.y+footY*size),-.32*size,.44*size);root.updateMatrixWorld(true);
            }
        }
        function dispose(){releaseArt();mesh.skeleton.dispose();geo.dispose();for(const mat of materials)mat.dispose();for(const tex of Object.values(skinMaps))tex.dispose();}
        return {group:root,mesh,bones,frame,setTrait,animate,dispose,profile:c,attachments,contactFeet:grounded&&!crawler?limbs.map(l=>({bone:l.foot,phase:l.phase})):[]};
    }
    function supports(species){return Boolean(RigCatalog.resolve(species));}
    function create(T,species){
        const c=RigCatalog.resolve(species);if(!c)return null;
        if(c.id===1){
            const rig=RefinedBrachiosaurusRig.create(T,1);
            // This exact contour loft and art-referenced palette was reviewed in
            // the standalone preview. Keep it intact.
            rig.group.name=c.name+' · refined skeletal model';rig.profile=c;
            rig.frame=stage=>({width:11.4*maturity(stage),height:7.7*maturity(stage),depth:4.1*maturity(stage),anchor:.035,flyer:false});
            rig.setTrait=trait=>{rig.mesh.material.emissive.set(trait==='Bioluminescent Chromatophores'?0x126f55:0x000000);rig.mesh.material.emissiveIntensity=.45;};
            const release=addArtworkDetail(c,rig.mesh.material),dispose=rig.dispose;
            rig.dispose=()=>{release();dispose();};
            return rig;
        }
        return builder(T,c);
    }
    return {supports,create,scaleFor:maturity,catalog:RigCatalog.profiles,artDetail};
})();
