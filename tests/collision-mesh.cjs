const fs=require('fs'),vm=require('vm'),path=require('path'),root=path.resolve(__dirname,'..'),T=require(root+'/vendor/three.min.js');
const ctx=vm.createContext({console,THREE:T});for(const n of ['behavior','specimen-art','rig-catalog','refined-brachiosaurus','creature-rigs'])vm.runInContext(fs.readFileSync(root+'/js/'+n+'.js','utf8'),ctx);
const R=vm.runInContext('CreatureRigs',ctx),C=vm.runInContext('RigCatalog.profiles',ctx),E=vm.runInContext('Ecology',ctx),assert=require('node:assert/strict');let checks=0;
const ground=()=>0;
for(const s of Object.values(C)){
 const rig=R.create(T,s),attr=rig.mesh.geometry.attributes.position,v=new T.Vector3();
 let radius=0;
 const cases=[['walk',1,0],['run',1,0],['stalk',.75,0],['rest',0,1],['graze',0,1],['drink',0,1],['feed',0,1],['display',0,1]];
 for(const [action,moving,restBlend] of cases)for(let k=0;k<4;k++){
   const t=k*.91,pose={x:0,y:.08,z:0,yaw:0,moving,restBlend,runBlend:action==='run'?1:0,stride:k*1.51,phase:0,action,postureBlend:action==='stalk'?1:0,groundHeight:ground,terrainZone:0};
   rig.animate(pose,'Adult',t);rig.group.updateMatrixWorld(true);rig.mesh.skeleton.update();
   for(let j=0;j<attr.count;j+=5){v.fromBufferAttribute(attr,j);(rig.mesh.applyBoneTransform||rig.mesh.boneTransform).call(rig.mesh,j,v);rig.mesh.localToWorld(v);radius=Math.max(radius,Math.hypot(v.x,v.z));}
 }
 assert.ok(radius*1.10+.18<=E.adultRadii[s.id]+1e-6,s.name+' exceeds measured envelope');rig.dispose();checks++;console.log('PASS',s.name,radius.toFixed(2),'<=',E.adultRadii[s.id]);
}
console.log(checks+' measured mesh envelope profiles passed.');
