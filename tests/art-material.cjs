// Browser-independent confirmation of the image-decode lifecycle and real
// DataTexture updates, using a deterministic synthetic opaque skin sample.
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..'),T=require(path.join(root,'vendor/three.min.js')),images=[];
class MockImage{
    constructor(){this.complete=false;this.naturalWidth=this.naturalHeight=0;this.listeners=new Set();images.push(this);}
    addEventListener(type,fn){if(type==='load')this.listeners.add(fn);}
    removeEventListener(type,fn){if(type==='load')this.listeners.delete(fn);}
    finish(w,h){Object.assign(this,{complete:true,naturalWidth:w,naturalHeight:h});this.onload?.();for(const fn of [...this.listeners])fn();}
}
const pixels=new Uint8ClampedArray(384*384*4);
for(let y=0;y<384;y++)for(let x=0;x<384;x++){
    const i=(y*384+x)*4,lum=Math.round(128+28*Math.sin(x*1.3)+18*Math.cos(y*1.9));
    pixels[i]=lum;pixels[i+1]=lum+2;pixels[i+2]=lum-5;pixels[i+3]=255;
}
const ctx=vm.createContext({console,Image:MockImage,document:{querySelectorAll:()=>[],createElement:()=>({getContext:()=>({drawImage(){},getImageData(){return {data:pixels}}})})}});
for(const f of ['specimen-art','rig-catalog','refined-brachiosaurus','creature-rigs'])vm.runInContext(fs.readFileSync(path.join(root,'js',f+'.js'),'utf8'),ctx);
const R=vm.runInContext('CreatureRigs',ctx);
const a=R.create(T,4),b=R.create(T,6),am=a.mesh.material[0].map,bm=b.mesh.material[0].map;
assert.equal(am.image.data,bm.image.data,'procedural bytes are safely shared before artwork loads');
const first=am.image.data.slice(),initialNormal=a.mesh.material[0].normalMap.image.data.slice();
assert.equal(am.userData.artDetail,undefined);
b.dispose();
const sheet=images.find(x=>x.src==='assets/specimens-1.webp');assert.ok(sheet);sheet.finish(1152,1152);
assert.equal(am.userData.artDetail,4);assert.equal(bm.userData.artDetail,undefined,'disposed rig must not receive an image callback');
assert.notDeepEqual(am.image.data,first);assert.deepEqual(bm.image.data,first,'mutating one texture must not contaminate cached procedural bytes');
assert.notDeepEqual(a.mesh.material[0].normalMap.image.data,initialNormal);
const again=R.create(T,4);assert.equal(again.mesh.material[0].map.userData.artDetail,4);assert.deepEqual(again.mesh.material[0].map.image.data,am.image.data);
const brach=R.create(T,1);assert.equal(brach.mesh.material.map.userData.artDetail,1);
const ga=R.create(T,10),bad=images.find(x=>x.src==='assets/specimens-2.webp');bad.finish(200,200);assert.equal(ga.mesh.material[0].map.userData.artDetail,undefined);
a.dispose();again.dispose();brach.dispose();ga.dispose();
console.log('PASS late image arrival, per-species material isolation, cache reuse, Brachiosaurus art detail, invalid atlas fallback and disposal.');
