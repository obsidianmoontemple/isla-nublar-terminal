// Export exact original geometry and material colors for offline catalogue rendering.
const fs=require('fs'),vm=require('vm'),T=require('../vendor/three.min.js');const c=vm.createContext({T});
for(const f of ['canopy-models','canopy-plan'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+f+'.js','utf8'),c);
const pack=vm.runInContext(`(()=>{const m=CanopyModels.materials(T,'medium',false);return {colors:Object.fromEntries(Object.entries(m).map(([k,v])=>[k,[v.color.r,v.color.g,v.color.b,v.roughness,v.metalness,v.opacity]])),models:Object.fromEntries(CanopyPlan.keys.map(k=>[k,CanopyModels.create(T,k,m).children.map(x=>[x.name,Array.from(x.geometry.attributes.position.array,v=>Math.round(v*10000)/10000)])])),sample:CanopyPlan.sample().canopy.items}})()`,c);
fs.writeFileSync(process.argv[2],JSON.stringify(pack));
