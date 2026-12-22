// v9.2 original environmental texture library and quality presets.
// Surface colors and foliage are locally shipped original artwork; normal /
// roughness maps are derived approximations, not scanned physical measurements.
const EnvironmentPBR = (() => {
    const presets=Object.freeze({
        low:Object.freeze({label:'Low',width:720,dpr:.85,groundSegments:44,leafCards:2,plantDensity:.42,plantCards:1,normal:false,shadow:0,anisotropy:1,sky:false}),
        medium:Object.freeze({label:'Medium',width:1100,dpr:1,groundSegments:64,leafCards:3,plantDensity:.72,plantCards:2,normal:true,shadow:0,anisotropy:2,sky:true}),
        high:Object.freeze({label:'High',width:1350,dpr:1.25,groundSegments:80,leafCards:4,plantDensity:1,plantCards:2,normal:true,shadow:1024,anisotropy:4,sky:true}),
        ultra:Object.freeze({label:'Ultra',width:1600,dpr:1.6,groundSegments:96,leafCards:5,plantDensity:1,plantCards:3,normal:true,shadow:2048,anisotropy:8,sky:true})
    });
    const preferenceKey='isla-optics-quality-v92';
    function validQuality(name){return Object.prototype.hasOwnProperty.call(presets,name)?name:'medium';}
    function loadQuality(){try{return validQuality(localStorage.getItem(preferenceKey));}catch(_){return 'medium';}}
    function saveQuality(name){try{localStorage.setItem(preferenceKey,validQuality(name));}catch(_){}}
    const surfaces=typeof Image==='undefined'?null:new Image(), foliage=typeof Image==='undefined'?null:new Image();
    if(surfaces)surfaces.src='assets/pbr-surface-atlas.webp';
    if(foliage)foliage.src='assets/pbr-foliage-atlas.webp';
    const isReady=img=>Boolean(img?.complete&&img.naturalWidth&&img.naturalHeight);
    const sourceCache=new Map(), normalCache=new Map(), dataCache=new Map();
    function state(){
        const surface=isReady(surfaces),plants=isReady(foliage);
        return {surface,plants,key:(surface?'s':'-')+(plants?'f':'-'),label:surface&&plants?'PBR TEXTURES':(surfaces?.complete&&!surface||foliage?.complete&&!plants)?'MATERIAL FALLBACK':'TEXTURES LOADING'};
    }
    const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
    function crop(img,cols,rows,index,size,trim=false) {
        if(!isReady(img)||typeof document==='undefined')return null;
        const key=(trim?'f':'s')+index+'-'+size;
        if(sourceCache.has(key))return sourceCache.get(key);
        try{
            const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
            const ctx=canvas.getContext('2d',{willReadFrequently:true});
            if(!ctx)return null;
            const cw=img.naturalWidth/cols,ch=img.naturalHeight/rows,margin=trim?1:2;
            ctx.drawImage(img,index%cols*cw+margin,Math.floor(index/cols)*ch+margin,cw-2*margin,ch-2*margin,0,0,size,size);
            const image=ctx.getImageData(0,0,size,size);
            if(!image?.data?.length)return null;
            let result={canvas,data:image.data,width:size,height:size};
            if(trim){
                let l=size,r=-1,t=size,b=-1;
                for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                    if(image.data[(y*size+x)*4+3]>24){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
                }
                if(r>l&&b>t){
                    l=Math.max(0,l-2);t=Math.max(0,t-2);r=Math.min(size-1,r+2);b=Math.min(size-1,b+2);
                    const trimmed=document.createElement('canvas');trimmed.width=r-l+1;trimmed.height=b-t+1;
                    const c=trimmed.getContext('2d');c.drawImage(canvas,l,t,trimmed.width,trimmed.height,0,0,trimmed.width,trimmed.height);
                    result={canvas:trimmed,width:trimmed.width,height:trimmed.height};
                }
            }
            sourceCache.set(key,result);return result;
        }catch(_){return null;}
    }
    function noise(x,y,seed){const p=Math.sin(x*127.1+y*311.7+seed*17.9)*43758.5453;return p-Math.floor(p);}
    function rgbaTexture(T,data,w,h,color=false){
        const tex=new T.DataTexture(data,w,h,T.RGBAFormat);
        tex.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;
        tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
        return tex;
    }
    function wrap(T,texture,repeat,quality,mirror=true){
        texture.wrapS=texture.wrapT=mirror?T.MirroredRepeatWrapping:T.RepeatWrapping;
        texture.repeat.set(repeat,repeat);texture.anisotropy=quality.anisotropy;
        texture.needsUpdate=true;return texture;
    }
    const palette=[0x69573e,0x9b896f,0xb09b51,0x514b46,0x625442,0xc3b18e,0x9d9983,0xe4edf0,0x806047];
    function fallbackSurface(T,index){
        const key='s'+index;let data=dataCache.get(key),size=128;
        if(!data){
            const col=palette[index]??palette[0],r=(col>>16)&255,g=(col>>8)&255,b=col&255;
            data=new Uint8Array(size*size*4);
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                const fine=noise(x,y,index),coarse=(Math.sin(x*.15+y*.21+index)+Math.cos(x*.3-y*.11))/2;
                const shade=.80+fine*.27+coarse*.09+(index===8?Math.sin(x*.37+Math.sin(y*.09))*.12:0);
                const i=(y*size+x)*4;data[i]=clamp(r*shade,0,255);data[i+1]=clamp(g*shade,0,255);data[i+2]=clamp(b*shade,0,255);data[i+3]=255;
            }dataCache.set(key,data);
        }
        return rgbaTexture(T,data,size,size,true);
    }
    function surfaceTexture(T,index,quality,repeat){
        const src=crop(surfaces,3,3,index,384);
        const texture=src?new T.CanvasTexture(src.canvas):fallbackSurface(T,index);
        texture.colorSpace=T.SRGBColorSpace;return {texture:wrap(T,texture,repeat,quality),src};
    }
    // Extract a low-resolution lighting microstructure map from the albedo.
    // Luminance is a useful artistic height approximation; it is not scanned depth.
    function derivedMaps(T,index,src,quality,repeat){
        const key=index+'-'+Boolean(src),size=128;
        let cached=normalCache.get(key);
        if(!cached){
            let height=new Float32Array(size*size);
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                let level=noise(x,y,index);
                if(src){
                    const sx=Math.floor((x+.5)*src.width/size),sy=Math.floor((y+.5)*src.height/size),i=(sy*src.width+sx)*4;
                    level=(src.data[i]*.2126+src.data[i+1]*.7152+src.data[i+2]*.0722)/255;
                }
                height[y*size+x]=level*.85+noise(x+71,y-21,index)*.15;
            }
            const normal=new Uint8Array(size*size*4),rough=new Uint8Array(size*size*4);
            const at=(x,y)=>height[((y+size)%size)*size+(x+size)%size];
            const strength=index===8?3.2:index===3?3.5:index===7?.65:1.8;
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                const dx=(at(x+1,y)-at(x-1,y))*strength,dy=(at(x,y+1)-at(x,y-1))*strength,L=Math.hypot(dx,dy,1),i=(y*size+x)*4;
                normal[i]=Math.round(127.5-127.5*dx/L);normal[i+1]=Math.round(127.5+(src?1:-1)*127.5*dy/L);normal[i+2]=Math.round(127.5+127.5/L);normal[i+3]=255;
                const base=index===4?.66:index===7?.83:.86,g=Math.round(clamp(base+(at(x,y)-.5)*.22,.4,1)*255);
                rough[i]=g;rough[i+1]=g;rough[i+2]=g;rough[i+3]=255;
            }
            cached={normal,rough};normalCache.set(key,cached);
        }
        const normalMap=rgbaTexture(T,cached.normal,size,size),roughnessMap=rgbaTexture(T,cached.rough,size,size);
        // Match CanvasTexture's vertical UV convention for image-derived maps.
        normalMap.flipY=roughnessMap.flipY=Boolean(src);
        return {normalMap:wrap(T,normalMap,repeat,quality),roughnessMap:wrap(T,roughnessMap,repeat,quality)};
    }
    function surfaceMaterial(T,index,quality,repeat=26,options={}){
        const {texture,src}=surfaceTexture(T,index,quality,repeat);
        const maps=quality.normal?derivedMaps(T,index,src,quality,repeat):{};
        const mat=new T.MeshStandardMaterial({map:texture,...maps,metalness:0,roughness:index===4?.80:.96,envMapIntensity:.40,normalScale:new T.Vector2(.6,.6),...options});
        return mat;
    }
    // If an image cannot be loaded, retain a lightweight original alpha-cutout
    // using analytic leaf ellipses/stems instead of dropping the entire biome.
    function fallbackPlant(T,kind){
        const key='plant'+kind,size=96;let data=dataCache.get(key);
        if(!data){
            data=new Uint8Array(size*size*4);
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                const u=(x+.5)/size*2-1,v=(y+.5)/size,idx=(y*size+x)*4;
                let hit=false;
                if(kind===3||kind===4||kind===2){
                    for(let n=0;n<13;n++){
                        const end=(n/12-.5)*1.45,h=.30+.65*noise(n,4,kind);
                        const t=(1-v)/h;if(t<0||t>1)continue;
                        if(Math.abs(u-end*t*t)<(.015+.032*(1-t)))hit=true;
                    }
                }else{
                    for(let n=0;n<22;n++){
                        const cx=(noise(n,12,kind)-.5)*1.65,cy=.12+.76*noise(n,52,kind),rx=.10+.15*noise(n,91,kind),ry=.06+.11*noise(n,5,kind);
                        if(((u-cx)/rx)**2+((v-cy)/ry)**2<1)hit=true;
                    }
                }
                const n=noise(x,y,kind);
                data[idx]=Math.round(46+n*37);data[idx+1]=Math.round(83+n*43);data[idx+2]=Math.round(28+n*25);data[idx+3]=hit?255:0;
            }
            dataCache.set(key,data);
        }
        return rgbaTexture(T,data,size,size,true);
    }
    function foliageMaterial(T,kind,quality) {
        const src=crop(foliage,3,2,kind,384,true);
        const tex=src?new T.CanvasTexture(src.canvas):fallbackPlant(T,kind);
        tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=quality.anisotropy;tex.needsUpdate=true;
        const mat=new T.MeshStandardMaterial({map:tex,alphaTest:.40,side:T.DoubleSide,transparent:false,roughness:.89,metalness:0,envMapIntensity:.32});
        // Very subtle leaf/grass movement, in object-local units, with independent
        // per-instance phases. Alpha cutouts still write depth.
        const wind={value:0};mat.userData.wind=wind;
        if(quality.leafCards>2){
            mat.onBeforeCompile=shader=>{
                shader.uniforms.habitatWindTime=wind;
                shader.vertexShader='uniform float habitatWindTime;\n'+shader.vertexShader;
                shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
                    float plantPhase = 0.0;
                    #ifdef USE_INSTANCING
                        plantPhase = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.21;
                    #endif
                    transformed.x += sin(habitatWindTime * 1.3 + plantPhase) * 0.026 * clamp(position.y + 0.5, 0.0, 1.0);
                    transformed.z += cos(habitatWindTime * 1.1 + plantPhase) * 0.014 * clamp(position.y + 0.5, 0.0, 1.0);`);
            };
            mat.customProgramCacheKey=()=> 'habitat-wind-v92';
        }
        return mat;
    }
    function waveNormal(T,quality,repeat){
        const size=128,key='wave';let normal=dataCache.get(key);
        if(!normal){
            normal=new Uint8Array(size*size*4);
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                const u=x/size*Math.PI*2,v=y/size*Math.PI*2;
                const dx=.26*Math.cos(u*4+v*2)+.15*Math.cos(u*3-v*5),dy=.28*Math.cos(v*4-u*2)-.13*Math.sin(u*5+v*3),L=Math.hypot(dx,dy,1),i=(y*size+x)*4;
                normal[i]=Math.round(127.5+127.5*dx/L);normal[i+1]=Math.round(127.5+127.5*dy/L);normal[i+2]=Math.round(127.5+127.5/L);normal[i+3]=255;
            }dataCache.set(key,normal);
        }
        return wrap(T,rgbaTexture(T,normal,size,size),repeat,quality,false);
    }
    function waterMaterial(T,profile,underwater,quality){
        const normalMap=waveNormal(T,quality,underwater?10:4);
        return new T.MeshPhysicalMaterial({color:profile.water,normalMap,normalScale:new T.Vector2(.8,.8),roughness:.18,metalness:0,ior:1.333,
            clearcoat:quality.normal?.65:.2,clearcoatRoughness:.24,envMapIntensity:.94,transparent:true,opacity:underwater?.30:.83,depthWrite:false,side:T.DoubleSide});
    }
    // Original gradient sky and sun glow, used as an equirectangular environment
    // map for PBR lighting / water reflections (not real-time scene reflections).
    function skyTexture(T,profile,index) {
        const w=256,h=128,key='sky'+index;let data=dataCache.get(key);
        if(!data){
            data=new Uint8Array(w*h*4);
            const rgb=hex=>[(hex>>16)&255,(hex>>8)&255,hex&255],horizon=rgb(profile.sky),zenith=rgb(index===6?0x1d586b:index===3?0x746b67:0x608dae),ground=rgb(profile.ground);
            for(let y=0;y<h;y++)for(let x=0;x<w;x++){
                const theta=y/(h-1)*Math.PI,phi=x/(w-1)*Math.PI*2,elevation=Math.cos(theta),t=Math.pow(Math.abs(elevation),.65);
                const base=elevation>=0?zenith:ground;
                const sun=Math.pow(Math.max(0,Math.cos(phi-2.0)*Math.sin(theta)*.8+elevation*.60),90);
                const clouds=index===6?0:clamp((Math.sin(phi*8+theta*12)+Math.sin(phi*13-theta*22)*.55+.40)*.20)*Math.max(0,1-Math.abs(elevation-.35)*2.6);
                const i=(y*w+x)*4;
                for(let k=0;k<3;k++){
                    const light=k===2?220:255;
                    data[i+k]=Math.round(clamp((horizon[k]*(1-t)+base[k]*t)*(1-clouds*.45)+clouds*.45*236+sun*light*.7,0,255));
                }
                data[i+3]=255;
            }dataCache.set(key,data);
        }
        const tex=rgbaTexture(T,data,w,h,true);tex.mapping=T.EquirectangularReflectionMapping;tex.flipY=true;tex.needsUpdate=true;return tex;
    }
    function lighting(T,scene,profile,index,quality){
        const underwater=index===6;
        if(quality.sky){const sky=skyTexture(T,profile,index);scene.background=sky;scene.environment=sky;}
        else scene.background=new T.Color(profile.sky);
        const hemi=new T.HemisphereLight(underwater?0x94ccd8:0xe1edff,profile.ground,underwater?1.4:1.15);
        const sun=new T.DirectionalLight(underwater?0xb4f4ff:0xffe2b9,underwater?1.7:2.7);
        sun.position.set(-23,37,16);scene.add(hemi,sun);sun.target.position.set(3,0,3);scene.add(sun.target);
        sun.castShadow=quality.shadow>0&&!underwater;
        if(sun.castShadow){
            sun.shadow.mapSize.set(quality.shadow,quality.shadow);
            Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:.5,far:95});
            sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00035;sun.shadow.normalBias=.035;sun.shadow.radius=2;
        }
        return {hemi,sun,dayHemi:hemi.intensity,daySun:sun.intensity};
    }
    function animate(world,seconds,night){
        world.hemi.intensity=night?.34:world.dayHemi;
        world.sun.intensity=night?.12:world.daySun;
        if(world.night!==night){
            world.night=night;
            world.scene.backgroundIntensity=night?.15:1;
            world.scene.traverse(obj=>{
                const mat=obj.material;
                if(mat?.isMeshStandardMaterial){
                    mat.userData.dayEnvironment??=mat.envMapIntensity;
                    mat.envMapIntensity=mat.userData.dayEnvironment*(night?.14:1);
                }
            });
        }
        for(const material of world.windMaterials)if(material.userData.wind)material.userData.wind.value=seconds;
        if(world.waterMap){world.waterMap.offset.set(seconds*.021,seconds*-.013);}
    }
    return {presets,preferenceKey,validQuality,loadQuality,saveQuality,state,surfaceMaterial,foliageMaterial,waterMaterial,lighting,animate};
})();
