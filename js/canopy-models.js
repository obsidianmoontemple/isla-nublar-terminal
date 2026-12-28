// Original dimensioned architectural models. Geometry is batched by material.
// X/Z are metres, Y is height. Models share materials; no third-party meshes.
const CanopyModels=(()=>{
 function materials(T,quality='medium',textured=true){
   const m={}; const make=(key,color,roughness=.8,metalness=0)=>m[key]=new T.MeshStandardMaterial({color,roughness,metalness});
   [['stone',0xb6aa90],['darkstone',0x827c6c],['sand',0xd6c39e],['wood',0x8e603c],['darkwood',0x533926],['roof',0x424f43],['tile',0x9b5538],['white',0xe2dfd0],['glass',0x4c8585,.21,.18],['frame',0x374d46,.5,.35],['metal',0x7d8173,.33,.65],['bronze',0x98805a,.46,.68],['water',0x388b90,.16,.12],['trunk',0x806341],['leaf',0x3e6f35],['leaflight',0x678747],['leafdark',0x254a32],['flower',0xe6a5ba],['gold',0xd5a850],['bone',0xe3d7b9],['cloth',0xe1d1aa],['soil',0x655c43],['light',0xf9e1a3]].forEach(a=>make(...a));
   m.glass.transparent=true;m.glass.opacity=.72;m.glass.depthWrite=false;m.glass.side=T.DoubleSide;
   for(const k of ['leaf','leaflight','leafdark','flower','cloth'])m[k].side=T.DoubleSide;
   if(textured&&typeof EnvironmentPBR!=='undefined'){
     // Texture maps from the game's original environment atlas, not stock building art.
     try{for(const [k,index,repeat,tint] of [['soil',0,1,0xc2c1a4],['wood',8,1,0xd5b494],['darkwood',8,1,0x9b8065],['trunk',8,2,0xc4ac83],['stone',5,1,0xe4ddc7],['darkstone',3,1,0xb1a99b],['sand',5,1,0xeadebd],['roof',3,1,0xa6b5a6]]){const p=EnvironmentPBR.surfaceMaterial(T,index,quality,repeat);m[k].map=p.map;m[k].normalMap=p.normalMap;m[k].roughnessMap=p.roughnessMap;m[k].color.setHex(tint);p.dispose();}}catch(_){}
   }
   return m;
 }
 function create(T,key,m){
   const batches=new Map(),v=(x,y,z)=>new T.Vector3(x,y,z),rng=(()=>{let s=key.split('').reduce((a,k)=>a+k.charCodeAt(0),412);return()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;})();
   function add(mat,g,x=0,y=0,z=0,rx=0,ry=0,rz=0){
     if(g.index){const n=g.toNonIndexed();g.dispose();g=n;}
     const matrix=new T.Matrix4().compose(v(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),v(1,1,1));g.applyMatrix4(matrix);
     if(!batches.has(mat))batches.set(mat,{p:[],n:[],u:[]});const b=batches.get(mat),a=g.attributes;
     for(const [k,attr] of [['p',a.position],['n',a.normal],['u',a.uv]])for(const value of attr.array)b[k].push(value);g.dispose();
   }
   const box=(mat,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>add(mat,new T.BoxGeometry(w,h,d),x,y,z,rx,ry,rz);
   const ell=(mat,x,y,z,w,h,d)=>{const g=new T.SphereGeometry(1,6,4);g.scale(w,h,d);add(mat,g,x,y,z);};
   function beam(mat,a,b,r=.09,top=r,segments=7){
     const A=v(...a),B=v(...b),delta=B.clone().sub(A),g=new T.CylinderGeometry(top,r,delta.length(),segments);
     g.applyQuaternion(new T.Quaternion().setFromUnitVectors(v(0,1,0),delta.normalize()));const p=A.add(B).multiplyScalar(.5);add(mat,g,p.x,p.y,p.z);
   }
   const cyl=(mat,x,y,z,r,h,rt=r,seg=20)=>add(mat,new T.CylinderGeometry(rt,r,h,seg),x,y,z);
   function roof(w,d,y,pitch=.43,z=0,x=0,mat='roof'){
     const rise=Math.tan(pitch)*d/2,len=Math.hypot(d/2,rise);
     for(const sign of [-1,1]){
       box(mat,x,y+rise/2,z+sign*d/4,w,.14,len,sign*pitch);
       box('darkwood',x,y-.05,z+sign*d/2,w+.08,.16,.12);
       for(let i=-w/2+.16;i<w/2;i+=.34)box('darkwood',x+i,y+rise/2+.09,z+sign*d/4,.032,.045,len,sign*pitch);
     }
     box('darkwood',x,y+rise+.1,z,w+.12,.18,.19);
     for(const side of [-1,1]){
       const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([x+side*w/2,y,z-d/2,x+side*w/2,y+rise,z,x+side*w/2,y,z+d/2,x+side*w/2,y,z+d/2,x+side*w/2,y+rise,z,x+side*w/2,y,z-d/2],3));g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute([0,0,.5,1,1,0,1,0,.5,1,0,0],2));add('wood',g);
     }
   }
   function railing(x,z,y,w,d){for(const side of [-1,1]){for(let i=-w/2;i<=w/2+.01;i+=Math.max(.4,w/Math.ceil(w/.9)))box('darkwood',x+i,y+.42,z+side*d/2,.09,.84,.09);box('wood',x,y+.85,z+side*d/2,w+.1,.12,.15);}
     for(const side of [-1,1]){for(let i=-d/2;i<=d/2+.01;i+=Math.max(.4,d/Math.ceil(d/.9)))box('darkwood',x+side*w/2,y+.42,z+i,.09,.84,.09);box('wood',x+side*w/2,y+.85,z,.15,.12,d+.1);}}
   function windows(w,d,y,h){const z=d/2+.025;for(const sign of [-1,1])for(let x=-w/2+.62;x<w/2-.3;x+=1.23){box('frame',x,y,sign*z,1.03,h,.1);box('glass',x,y,sign*(z+.065),.9,h-.14,.04);box('frame',x,y,sign*(z+.09),.045,h,.06);box('frame',x,y,sign*(z+.09),1.03,.055,.06);}}
   function posts(w,d,y,h){for(const x of [-w/2,w/2])for(const z of [-d/2,d/2]){box('stone',x,.22,z,.46,.44,.46);box('darkwood',x,y,z,.21,h,.21);box('wood',x,y+h/2-.14,z,.35,.2,.35);}}
   function deck(x,z,w,d,y=.24){box('stone',x,y/2,z,w,y,d);for(let a=-d/2+.09;a<d/2;a+=.19)box('wood',x,y+.035,z+a,w,.07,.174);}
   function steps(x,z,w,y,n=3){for(let i=0;i<n;i++)box('stone',x,(i+1)*y/(2*n),z-i*.25,w,(i+1)*y/n,.28);}
   function leaf(a,b,width,mat='leaf'){
     const A=v(...a),B=v(...b),mid=A.clone().lerp(B,.45);mid.y+=width*.35;const s=v(B.z-A.z,0,A.x-B.x).normalize().multiplyScalar(width);const C=mid.clone().add(s),D=mid.clone().sub(s);
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...A.toArray(),...C.toArray(),...B.toArray(),...A.toArray(),...B.toArray(),...D.toArray()],3));g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute([0,.5,.45,0,1,.5,0,.5,1,.5,.45,1],2));add(mat,g);
   }
   function palm(x,z,s=1){
     const h=3.6*s,base=[x,0,z],top=[x+.26*s,h,z+.13*s];beam('trunk',base,top,.16*s,.095*s,11);
     for(let y=.22;y<h-.08;y+=.22*s)cyl('darkwood',x+.26*s*y/h,y,z+.13*s*y/h,.16*s-.045*y/h,.027*s,.16*s-.045*y/h,10);
     for(let j=0;j<10;j++){const a=j*2.4,dx=Math.cos(a),dz=Math.sin(a),len=(1.4+rng()*.32)*s;let prev=top;
       for(let i=1;i<=9;i++){const t=i/9,p=[top[0]+dx*len*t,h+Math.sin(t*Math.PI)*.48*s-t*t*.6*s,top[2]+dz*len*t];beam('leaflight',prev,p,.018*s,.009*s,4);for(const sign of [-1,1])leaf(p,[p[0]+dx*.27*s+sign*dz*.51*s*Math.sin(Math.PI*t),p[1]-.16*s,p[2]+dz*.27*s-sign*dx*.51*s*Math.sin(Math.PI*t)],.079*s,j%3?'leaf':'leaflight');prev=p;}
     }
   }
   function plant(x,z,s=1,flowers=false,y=0){for(let i=0;i<12;i++){const a=i*2.399,len=(.25+rng()*.48)*s,h=(.18+rng()*.4)*s;leaf([x,y+.03,z],[x+Math.cos(a)*len,y+h,z+Math.sin(a)*len],(.075+rng()*.05)*s,i%3?'leaf':'leaflight');}
     if(flowers)for(let i=0;i<3;i++){const a=rng()*6.28,px=x+Math.cos(a)*.24*s,pz=z+Math.sin(a)*.24*s,py=y+(.35+rng()*.33)*s;beam('leafdark',[x,y,z],[px,py,pz],.014*s);for(let p=0;p<5;p++){const t=p*Math.PI*2/5;ell(i%2?'flower':'gold',px+Math.cos(t)*.075*s,py,pz+Math.sin(t)*.075*s,.063*s,.035*s,.063*s);}ell('gold',px,py+.025*s,pz,.04*s,.03*s,.04*s);}}
   function tree(x,z,s=1){beam('trunk',[x,0,z],[x-.13*s,3.4*s,z],.27*s,.12*s,9);
     for(let j=0;j<9;j++){const a=j*2.399,r=(1.1+rng()*.65)*s,y=(2.9+rng()*1.6)*s,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;beam('trunk',[x,1.9*s,z],[px,y,pz],.11*s,.035*s,6);for(let i=0;i<56;i++){const t=rng()*6.28,rad=Math.sqrt(rng())*.95*s,xx=px+Math.cos(t)*rad,zz=pz+Math.sin(t)*rad,yy=y+(rng()-.5)*.82*s;leaf([xx,yy,zz],[xx+Math.cos(t)*.48*s,yy+(rng()-.45)*.37*s,zz+Math.sin(t)*.48*s], .23*s,['leaf','leaflight','leafdark'][i%3]);}}}
   function paving(w,d){box('darkstone',0,.055,0,w,.11,d);for(let z=-d/2+.3;z<d/2-.1;z+=.6)for(let x=-w/2+.3;x<w/2-.1;x+=.6)box((Math.round((x+z)*9)%5===0?'stone':'sand'),x,.13,z,.575,.08,.575);}
   function bench(x=0,z=0,y=0){for(const a of [-.82,.82])box('stone',x+a,y+.24,z,.26,.48,.6);for(let i=0;i<4;i++)box('wood',x,y+.5,z-.27+i*.17,2.2,.09,.145);for(const a of [-.85,.85])box('darkwood',x+a,y+.77,z-.29,.09,.65,.09);for(let i=0;i<3;i++)box('wood',x,y+.7+i*.16,z-.3,2.2,.12,.09);}
   function lantern(){cyl('stone',0,.1,0,.35,.2,.29);cyl('bronze',0,1.1,0,.065,2.1,.045);box('bronze',0,2.2,0,.42,.08,.42);box('light',0,2.45,0,.28,.44,.28);for(const x of [-.17,.17])for(const z of [-.17,.17])box('bronze',x,2.45,z,.045,.52,.045);cyl('bronze',0,2.75,0,.31,.22,.07,4);}
   function skeleton(statue=false){const mat=statue?'bronze':'bone';box('stone',0,.18,0,5,.36,2.9);const pts=[[-2.1,.9,0],[-1.5,1.15,0],[-.7,1.65,0],[0,1.7,0],[.6,1.8,0],[1,2.35,0],[1.25,3,0],[1.55,3.45,0],[1.95,3.5,0]];
     for(let i=1;i<pts.length;i++)beam(mat,pts[i-1],pts[i],statue?.18:.08,statue?.12:.065,8);ell(mat,1.93,3.48,0,.27,.14,.15);
     if(statue)ell(mat,-.1,1.54,0,.88,.53,.4);else for(let i=0;i<7;i++){const x=-.83+i*.22;for(const sign of [-1,1]){beam(mat,[x,1.68,0],[x+.05,1.39,sign*.42],.042);beam(mat,[x+.05,1.39,sign*.42],[x+.13,1.08,sign*.24],.038);}}
     for(const x of [-.65,.6])for(const z of [-.29,.29]){beam(mat,[x,1.55,z],[x-.08,.95,z*1.35],statue?.17:.07);beam(mat,[x-.08,.95,z*1.35],[x+.12,.4,z*1.35],statue?.14:.055);ell(mat,x+.13,.4,z*1.35,.17,.085,.13);}
   }
   switch(key){
    case 'trail':paving(2.6,7.8);for(const x of [-1.3,1.3])box('stone',x,.13,0,.15,.15,7.8);break;
    case 'plaza':paving(6.2,6.2);for(const x of [-3.05,3.05])box('stone',x,.16,0,.19,.16,6.2);for(const z of [-3.05,3.05])box('stone',0,.16,z,6.2,.16,.19);break;
    case 'garden':paving(7.6,7.6);for(const x of [-2.15,2.15])for(const z of [-2.15,2.15]){box('stone',x,.18,z,2.55,.32,2.55);box('soil',x,.35,z,2.34,.09,2.34);for(let i=0;i<9;i++)plant(x+(i%3-1)*.7,z+(Math.floor(i/3)-1)*.7,.7,true,.42);}break;
    case 'lodge':deck(0,0,8.6,7.6);box('stone',0,.62,-.5,7,.65,4.5);box('wood',0,2.15,-.5,7,2.6,4.5);windows(7,4.5,2.1,1.65);posts(7.65,6.6,1.86,3.2);roof(8.8,7.65,3.55,.37);steps(0,3.78,2,.24);for(const x of [-3.15,3.15]){bench(x,3,.32);box('wood',x,.74,3.6,1.27,.12,.12);}break;
    case 'visitor':deck(0,0,11.3,7.7);box('stone',0,1.45,-1.95,9.8,2.4,2.8);box('wood',0,2.85,-1.95,10.1,.5,2.8);windows(9.8,2.8,1.88,1.32);posts(10.5,6.6,1.95,3.35);for(let x=-4;x<=4;x+=2)box('wood',x,3.52,0,.16,.18,6.9);roof(11.65,8,3.72,.3);for(let x of [-4.5,4.5]){box('stone',x,.49,2.5,1.1,.48,1.1);plant(x,2.5,1,true,.75);}steps(0,3.85,3.5,.24);break;
    case 'cafe':deck(0,0,8.6,8);box('wood',0,1.7,-1.65,7.6,2.9,4);windows(7.6,4,1.95,1.65);roof(8.5,4.9,3.3,.35,-1.48,0,'tile');for(let x of [-2.6,0,2.6]){cyl('darkwood',x,.93,2.2,.08,1.4);cyl('wood',x,1,2.2,.64,.11);cyl('cloth',x,2.75,2.2,1,.32,.06,12);beam('wood',[x,1,2.2],[x,2.8,2.2],.04);for(const sign of [-1,1]){box('wood',x+sign*.91,.66,2.2,.42,.1,.43);for(const z of [1.99,2.41])beam('metal',[x+sign*.91,.3,z],[x+sign*.91,.65,z],.035);}}break;
    case 'museum':deck(0,0,11.8,9.4);box('stone',0,2.3,-.6,10.8,4,6.9);windows(10.8,6.9,2.45,2.3);box('white',0,4.4,-.6,11.5,.5,7.6);box('glass',0,5,-.6,4.7,.7,5.6);roof(5.2,6,5.35,.26,-.6,0,'frame');for(let x=-4.8;x<=4.85;x+=1.6){cyl('stone',x,2.05,3.82,.23,3.55,.18,12);cyl('white',x,.55,3.82,.33,.23);cyl('white',x,3.93,3.82,.3,.22);}box('white',0,4.2,3.82,11.65,.45,1.1);steps(0,4.65,5,.24);break;
    case 'lab':deck(0,0,10.2,7);box('white',0,1.9,0,9.6,3.15,6.2);windows(9.6,6.2,1.85,1.6);box('darkstone',0,3.57,0,10.45,.37,7.2);for(let x=-3.9;x<4;x+=.44)box('wood',x,1.91,3.43,.12,2.6,.21);box('glass',0,2,3.54,1.75,2.6,.12);for(const x of [-2.9,3]){box('metal',x,4.02,-1.1,1.45,.75,1.55);for(let i=0;i<7;i++)box('frame',x-.6+i*.2,4.04,-.305,.055,.52,.05);}break;
    case 'hotel':deck(0,0,12.1,10.2);for(const y of [1.8,4.65]){box('wood',0,y,-.6,11.2,2.65,7.6);windows(11.2,7.6,y,1.75);box('stone',0,y-1.38,.25,11.9,.25,9.5);railing(0,.25,y-1.24,11.85,9.4);}posts(11.4,9.2,3,5.5);roof(12.45,10.5,6.13,.33,0);steps(0,5.05,3.3,.24);break;
    case 'conservatory':deck(0,0,10.1,8);for(const x of [-4.65,4.65]){box('glass',x,1.62,0,.06,2.55,7.55);for(let z=-3.75;z<=3.8;z+=1.25)box('frame',x,1.62,z,.13,2.82,.13);}for(const z of [-3.75,3.75]){box('glass',0,1.61,z,9.3,2.55,.07);for(let x=-4.65;x<=4.65;x+=1.55)box('frame',x,1.64,z,.12,2.7,.12);}
      for(let i=0;i<12;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12,A=[4.65*Math.cos(a),2.93+2.35*Math.sin(a)],B=[4.65*Math.cos(b),2.93+2.35*Math.sin(b)],dx=B[0]-A[0],dy=B[1]-A[1];box('glass',(A[0]+B[0])/2,(A[1]+B[1])/2,0,Math.hypot(dx,dy)+.025,.07,7.5,0,0,Math.atan2(dy,dx));for(let z=-3.75;z<=3.8;z+=1.25)beam('frame',[...A,z],[...B,z],.075);beam('frame',[A[0],A[1],-3.75],[A[0],A[1],3.75],.07);
        for(const z of [-3.75,3.75]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([A[0],A[1],z,B[0],B[1],z,A[0],2.93,z,A[0],2.93,z,B[0],B[1],z,B[0],2.93,z],3));g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,0,0,0,0,1,1,1,0],2));add('glass',g);} }
      for(let i=-3;i<=3;i++)for(let z of [-2,2])plant(i*1.2,z,1.1,true,.32);break;
    case 'tower':for(let x of [-2.05,2.05])for(let z of [-2.05,2.05]){beam('darkwood',[x,0,z],[x,6.9,z],.15,.13,4);box('stone',x,.23,z,.55,.46,.55);}for(let y of [1.6,3.1,4.6])for(const x of [-2.05,2.05])beam('wood',[x,y,-2.05],[x,y+1.5,2.05],.09,.09,4);
      box('darkwood',0,5.15,0,5.4,.25,5.4);for(let z=-2.6;z<2.7;z+=.2)box('wood',0,5.32,z,5.3,.09,.19);
      railing(0,0,5.32,5.1,5.1);roof(5.65,5.65,7.05,.34);
      for(let i=0;i<14;i++)box('wood',0,.24+i*.35,2.45-i*.34,1.08,.17,.39);break;
    case 'pergola':paving(5.3,4.5);posts(4.75,4,1.55,2.7);for(let x=-2.55;x<=2.6;x+=.42)box('wood',x,2.99,0,.11,.2,4.55);for(let z of [-1.95,1.95])box('darkwood',0,2.83,z,5.25,.24,.2);bench(0,-1.3);for(const x of [-2.25,2.25]){for(let y=.4;y<2.8;y+=.32)plant(x,-1.8,.64,true,y);}break;
    case 'bench':bench();break;case 'lamp':lantern();break;case 'palm':palm(0,0);break;case 'tree':tree(0,0);break;
    case 'flowers':box('soil',0,.11,0,3.65,.22,2.05);for(let i=0;i<12;i++)plant((i%4-1.5)*.83,(Math.floor(i/4)-1)*.55,.82,true,.23);break;
    case 'pond':{const g=new T.CylinderGeometry(1,1,.12,34);g.scale(3.82,1,3.02);add('water',g,0,.08,0);for(let i=0;i<34;i++){const a=i*6.28/34,r=1+rng()*.05;ell(i%3?'stone':'darkstone',Math.cos(a)*3.86*r,.19,Math.sin(a)*3.02*r,.43,.23+rng()*.13,.45);if(i%3===0)plant(Math.cos(a)*3.7,Math.sin(a)*2.95,.63,false,.15);}for(let i=0;i<8;i++){const a=rng()*6.28,r=rng()*2.3;cyl('leaflight',Math.cos(a)*r,.16,Math.sin(a)*r,.25,.045,.25,12);if(i%2===0)ell('flower',Math.cos(a)*r,.23,Math.sin(a)*r,.13,.08,.13);}break;}
    case 'fountain':cyl('darkstone',0,.12,0,3.28,.24,3.2);cyl('stone',0,.39,0,2.52,.47,2.61);cyl('water',0,.65,0,2.43,.055);cyl('stone',0,.99,0,.62,.72,.43);cyl('stone',0,1.4,0,1.24,.24,1.34);cyl('water',0,1.55,0,1.19,.05);cyl('stone',0,1.84,0,.32,.58,.18);ell('bronze',0,2.19,0,.21,.21,.21);for(let i=0;i<24;i++){const a=i*Math.PI/12;plant(Math.cos(a)*2.95,Math.sin(a)*2.95,.49,true,.24);if(i%3===0)beam('water',[Math.cos(a)*1.12,1.54,Math.sin(a)*1.12],[Math.cos(a)*1.42,.66,Math.sin(a)*1.42],.016,.024,5);}break;
    case 'bridge':for(let z=-4;z<=4;z+=.23){const y=.26+Math.cos(z/4*Math.PI/2)*.83;box('wood',0,y,z,3.16,.13,.219);for(let x of [-1.48,1.48]){if(Math.round((z+4)/.23)%4===0)box('darkwood',x,y+.43,z,.13,.86,.13);const nz=z+.23,ny=.26+Math.cos(nz/4*Math.PI/2)*.83;beam('wood',[x,y+.88,z],[x,ny+.88,nz],.075,.075,4);}}break;
    case 'fence':for(let z=-3.6;z<=3.6;z+=1.2){box('stone',0,.12,z,.32,.24,.32);box('darkwood',0,.69,z,.17,1.25,.17);}for(let y of [.43,1.01])box('wood',0,y,0,.13,.17,7.5);break;
    case 'fossil':skeleton(false);break;case 'statue':skeleton(true);break;
    case 'islet':cyl('soil',0,.15,0,2.5,.3,2.35,23);palm(-.7,.3,.86);palm(.85,-.4,.62);for(let i=0;i<15;i++){const a=i*6.28/15;ell('stone',Math.cos(a)*2.26,.17,Math.sin(a)*2.26,.35,.24,.34);plant(Math.cos(a)*1.65,Math.sin(a)*1.65,.84,i%3===0,.3);}break;
    case 'bp_gallery':{
      deck(0,0,9.7,7.5);posts(8.6,6.4,2,3.55);roof(9.65,7.6,3.9,.4);for(const x of [-4.25,4.25])for(const z of [-2.45,0,2.45]){box('glass',x,2,z,.08,2.55,2.25);box('frame',x,3.3,z,.17,.17,2.3);}skeleton(false);for(const x of [-3.5,3.5])bench(x,2.7,.32);break;}
    case 'bp_geode':{
      paving(6,6);cyl('darkstone',0,.4,0,2.45,.48,2.4,12);for(let i=0;i<7;i++){const a=i*2.399,r=i?1.42:0,x=Math.cos(a)*r,z=Math.sin(a)*r,h=i?1.4+(i%3)*.42:3.2;
        add(i%2?'bronze':'darkstone',new T.CylinderGeometry(.17,.43,h,5),x,.6+h/2,z,0,a,.13*Math.sin(i));add('gold',new T.OctahedronGeometry(.43),x,.6+h,z,.12,a,0);}
      for(let i=0;i<8;i++){const a=i*Math.PI/4;ell('stone',Math.cos(a)*2.72,.27,Math.sin(a)*2.72,.27,.24,.33);}break;}
    case 'bp_tidal':{
      deck(0,0,10,8);for(const x of [-4.45,4.45]){box('glass',x,2.05,0,.09,3.3,6.8);for(const z of [-3.4,-1.7,0,1.7,3.4])box('frame',x,2.05,z,.14,3.45,.14);}
      for(let i=0;i<12;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12,A=[4.45*Math.cos(a),3.65+1.8*Math.sin(a)],B=[4.45*Math.cos(b),3.65+1.8*Math.sin(b)];box('glass',(A[0]+B[0])/2,(A[1]+B[1])/2,0,Math.hypot(B[0]-A[0],B[1]-A[1])+.04,.10,7.1,0,0,Math.atan2(B[1]-A[1],B[0]-A[0]));for(const z of [-3.5,3.5])beam('frame',[...A,z],[...B,z],.07);}
      cyl('stone',0,.55,-.3,1.75,.4,1.7);for(let i=0;i<13;i++){const a=i*.54,r=.22+i*.105;ell('white',Math.cos(a)*r,.85+i*.12,Math.sin(a)*r-.3,.38,.31,.29);}for(const x of [-3,3])bench(x,2.8,.32);break;}
    case 'bp_frost':{
      paving(7.3,7.3);for(const x of [-2.25,2.25])for(const z of [-2.25,2.25]){box('stone',x,.28,z,2.3,.32,2.3);for(let i=0;i<5;i++){const a=i*2.399,h=.65+rng()*1.45;add(i%2?'glass':'white',new T.CylinderGeometry(0,.22,h,5),x+.67*Math.cos(a),.48+h/2,z+.67*Math.sin(a),.15*Math.sin(a),a,.13*Math.cos(a));}for(let i=0;i<4;i++)plant(x+(i%2-.5)*1.6,z+(Math.floor(i/2)-.5)*1.6,.65,false,.46);}
      bench(0,2.6,.2);break;}
    case 'bp_sky':{
      deck(0,0,8.0,8.0);for(const x of [-2.7,2.7])for(const z of [-2.7,2.7]){beam('metal',[x,.25,z],[x*.74,4.6,z*.74],.21,.15,6);beam('frame',[x,.25,z],[-x*.74,4.6,z*.74],.075);}
      box('stone',0,4.58,0,7.25,.3,7.25);railing(0,0,4.73,7.1,7.1);for(let i=0;i<14;i++)box('wood',0,.35+i*.31,3.35-i*.44,1.6,.15,.39);
      beam('bronze',[-2.6,5.65,0],[0,7.2,-.25],.12);beam('bronze',[0,7.2,-.25],[2.6,5.65,0],.12);leaf([0,7.15,-.25],[-2.65,5.7,.05],.55,'bronze');leaf([0,7.15,-.25],[2.65,5.7,.05],.55,'bronze');break;}
    case 'bp_amber':{
      cyl('darkstone',0,.15,0,2.62,.30,2.62,24);cyl('stone',0,.34,0,2.22,.18,2.2,24);
      for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.cos(a)*1.7,z=Math.sin(a)*1.7;beam('bronze',[x,.4,z],[x*.7,3.05,z*.7],.07);add('light',new T.OctahedronGeometry(.37),x*.7,2.93,z*.7,0,a,0);for(let j=0;j<3;j++)plant(x+.34*Math.cos(a+j*2),z+.34*Math.sin(a+j*2),.7,true,.45);}
      cyl('bronze',0,1.4,0,.16,2.2,.12);add('gold',new T.OctahedronGeometry(.66),0,2.65,0);break;}
    default:throw Error('Unknown Canopy model '+key);
   }
   const group=new T.Group();group.name=key;
   for(const [k,b] of batches){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));g.computeBoundingSphere();const mesh=new T.Mesh(g,m[k]);mesh.name=k;mesh.castShadow=!['glass','water'].includes(k);mesh.receiveShadow=true;group.add(mesh);}
   return group;
 }
 return {materials,create};
})();
