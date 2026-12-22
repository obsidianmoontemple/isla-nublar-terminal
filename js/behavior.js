// Deterministic autonomous visual behavior. Uses the park clock and needs,
// never mutates the simulation, awards resources, or consumes another animal.
const CreatureBehavior=(()=>{
    const tau=Math.PI*2;
    const smooth=x=>x*x*(3-2*x);
    function hash(value){let n=2166136261;for(const c of String(value))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
    // Coastal loop: one dry plateau, two shallow crossings and a deep-water
    // leg of the circuit. Center/body depth is continuous at the waterline;
    // the rig blends from planted feet into buoyant tail propulsion.
    const waterline=7.5;
    // Game-world units, not a claim about historical territory sizes.
    const layouts=Object.freeze([78,65,104,78,91,91,91,104].map((extent,zone)=>{
        const pools=zone===6?[]:[[-.70*extent,-.65*extent,(zone===4?.20:zone===1||zone===3?.11:.16)*extent,(zone===4?.16:.12)*extent]];
        if(zone===4)pools.push([.71*extent,.60*extent,.125*extent,.09*extent]);
        return Object.freeze({extent,width:extent*2,scale:extent/26,roof:zone===5?40:null,pools:Object.freeze(pools.map(Object.freeze))});
    }));
    const reserve=zone=>layouts[zone]||layouts[0];
    function routeClearance(zone,x,z){
        const e=reserve(zone).extent;
        if(zone===6)return x>-e*.88&&Math.abs(z)<e*.73?0:e*.12;
        const r=Math.hypot(x-e*.045,(z-e*.045)/.74);
        return Math.max(0,Math.max(e*.42-r,r-e*.54)-e*.045)*.74;
    }
    function coastalPose(a,seconds,ground,manual='auto'){
        const seed=hash(a.id),phase=(seed%360)*tau/360,t=Math.max(0,Number.isFinite(seconds)?seconds:0);
        const scale=reserve(6).scale,speed=t/((74+seed%12)*scale)*tau,cycle=phase+speed;
        // Review controls select a bounded portion of the SAME coastal route.
        // Autonomous movement itself uses the continuous full circuit.
        let shore=1.1;
        if(manual==='wade'){
            let lo=0,hi=Math.PI;
            for(let i=0;i<30;i++){const a=(lo+hi)/2;if(ground(6,(-12.1-8.4*Math.cos(a))*scale,(3+5.4*Math.sin(a))*scale)>waterline-1.1)lo=a;else hi=a;}
            shore=(lo+hi)/2;
        }
        const angle=manual==='walk'?.25*Math.sin(speed*1.3):manual==='swim'?Math.PI+.68*Math.sin(speed):manual==='wade'?shore+.035*Math.sin(speed):cycle;
        const x=(-12.1-8.4*Math.cos(angle))*scale,z=(3+5.4*Math.sin(angle))*scale;
        const direction=manual==='auto'?1:Math.cos(speed*(manual==='walk'?1.3:1))>=0?1:-1;
        const dx=8.4*Math.sin(angle)*direction,dz=5.4*Math.cos(angle)*direction;
        const bed=ground(6,x,z),depth=Math.max(0,waterline-bed);
        const blend=smooth(Math.min(1,Math.max(0,(depth-.24)/2.30)));
        const y=bed+.08+(waterline-.35-bed-.08)*blend;
        const action=blend>.82?'swim':depth>.08?'wade':'walk';
        return {x,y,z,airborne:false,aquatic:blend>.5,amphibious:true,swimBlend:blend,waterDepth:depth,waterline,bed,
            heading:dx,yaw:Math.atan2(-dz,dx),moving:1,runBlend:0,restBlend:0,stride:cycle*7*scale,
            activity:action==='swim'?'SWIMMING · TAIL PROPULSION':action==='wade'?'WADING THE SHALLOWS':'WALKING THE SHORE',
            action,phase,terrainZone:6,groundHeight:ground};
    }
    function pose(a,type,zone,seconds,ground,diet){
        if(type==='spinosaurus'&&zone===6)return coastalPose(a,seconds,ground);
        const seed=hash(a.id),phase=(seed%360)*tau/360;
        const air=['pterosaur','small_flyer','insect_flyer'].includes(type)&&zone===5;
        const water=['aquatic','sea_arthropod','spinosaurus'].includes(type)&&zone===6;
        const crawl=['arthropod','sea_arthropod'].includes(type);
        const hungry=(a.hunger??20)>=65,stressed=(a.stress??0)>=65,weak=(a.health??100)<45;
        const t=Math.max(0,Number.isFinite(seconds)?seconds:0);
        // Faster running-capable animals travel in shorter deterministic cycles.
        // Vitals influence the activity label, not teleportation or clock speed.
        const runner=['raptor','frilled_raptor','flocky','tundra','ice_predator','swarm','trex','large_carnivore','small_carnivore'].includes(type)&&!air&&!water;
        const period=(type==='longneck'?64:air?43:water?48:crawl?54:runner?29:42)+(seed%15);
        const clock=t/period+((seed>>>8)%100)/100;
        const cycle=Math.floor(clock),part=clock-cycle;
        // Pause at a waypoint rather than slide in place. The route is a
        // continuous closed path and ease-in/ease-out eliminates position jumps.
        const mobile=air||water,travel=mobile?1:.72;
        const u=Math.min(1,part/travel),progress=mobile?part:smooth(u);
        const e=reserve(zone).extent,oldRadius=4+seed%4;
        const radius=water?e*(.23+.015*(seed%4)):e*(.42+.04*(seed%4));
        const waypoints=Math.max(6,Math.round(3*radius/oldRadius));
        const angle=phase+tau*(cycle+progress)/waypoints;
        const cx=water?e*.41:e*.045,cz=water?0:e*.045,rz=water?e*.54:radius*.74;
        const x=cx+radius*Math.cos(angle)+(water?0:e*.022*Math.cos(2*angle+phase));
        const z=cz+rz*Math.sin(angle)+(water?0:e*.018*Math.sin(3*angle+phase));
        const dx=-radius*Math.sin(angle)-(water?0:e*.044*Math.sin(2*angle+phase));
        const dz=rz*Math.cos(angle)+(water?0:e*.054*Math.cos(3*angle+phase));
        const moving=mobile?1:part<travel?4*u*(1-u):0;
        // Only peak speed during the moving portion is treated as a run.
        const runBlend=runner?smooth(Math.max(0,Math.min(1,(moving-.70)/.27))):0;
        const restBlend=mobile?0:smooth(Math.min(1,Math.max(0,(part-travel)/.07)))*smooth(Math.min(1,(1-part)/.045));
        let activity,action;
        if(air){activity=stressed?'WATCHFUL FLIGHT':type==='insect_flyer'?'FLUTTERING':Math.sin(t*.13+phase)>.25?'SOARING':'GLIDING';action='fly';}
        else if(water){activity=crawl?'PADDLING':hungry?'SEARCHING FOR FOOD':'SWIMMING';action='swim';}
        else if(part<travel&&runner&&diet==='Carnivore'&&hungry&&!stressed&&moving>.20&&moving<.68&&(cycle+seed)%3===0){activity='STALKING / SEARCHING';action='stalk';}
        else if(part<travel){activity=runBlend>.64?(stressed?'RUNNING / ALERT':'TROTTING'):stressed?'PACING':hungry?'FORAGING':crawl?'CRAWLING':'ROAMING';action=runBlend>.64?'run':'walk';}
        else if(stressed){activity=(cycle+seed)%3===0?'THREAT DISPLAY':'KEEPING WATCH';action=(cycle+seed)%3===0?'display':'alert';}
        else if(weak){activity='RESTING';action='rest';}
        else if(hungry){activity=diet==='Carnivore'?'SCANNING FOR FOOD':diet==='Detritivore'?'SIFTING LITTER':'GRAZING';action=diet==='Carnivore'?'alert':'graze';}
        else {action=['rest','alert','graze'][(cycle+seed)%3];if(diet==='Carnivore'&&action==='graze')action='alert';activity=action==='rest'?'RESTING':action==='graze'?'BROWSING':'SURVEYING';}
        const y=air?23+Math.sin(angle*2)*4.2:water?(crawl?ground(zone,x,z)+1.8:-2.2+Math.sin(angle)*2.8):ground(zone,x,z)+.08;
        // Stride phase is tied to distance along the route, not wall-time:
        // limb animation naturally stops when the animal stops.
        const strides=['tiny_ceratopsian','swarm','arthropod','small_flyer','insect_flyer'].includes(type)?15:['raptor','frilled_raptor','tundra','flocky','ice_predator'].includes(type)?9:type==='longneck'||type==='mammoth'?4:6;
        const stride=(cycle+progress)*tau*strides;
        return {x,y,z,postureBlend:action==='stalk'?smooth(Math.min(1,(moving-.20)/.16))*smooth(Math.min(1,(.68-moving)/.16)):0,airborne:air,aquatic:water,heading:dx,yaw:Math.atan2(-dz,dx),moving,runBlend,restBlend,stride,activity,action,phase,terrainZone:zone,groundHeight:ground};
    }
    // Rank visual activity only. The camera does not alter needs or gameplay.
    function actionScore(pose){
        return pose.action==='display'?6.2:pose.action==='stalk'?4.8:pose.action==='run'?5+pose.runBlend:pose.action==='wade'?4.5:pose.action==='swim'?3.8:pose.action==='fly'?3.5:pose.action==='walk'?2+pose.moving:pose.action==='alert'?1.5:1;
    }
    function actionTarget(candidates,currentId,seconds,lastSwitch){
        if(!candidates.length)return null;
        const current=candidates.find(c=>c.id===currentId);
        if(current&&seconds>=lastSwitch&&seconds-lastSwitch<12)return current;
        return candidates.reduce((best,c)=>!best||actionScore(c.pose)>actionScore(best.pose)?c:best,null);
    }
    return {pose,coastalPose,waterline,reserve,routeClearance,actionScore,actionTarget};
})();
