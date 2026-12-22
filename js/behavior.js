// Deterministic autonomous visual behavior. Uses the park clock and needs,
// never mutates the simulation, awards resources, or consumes another animal.
const CreatureBehavior=(()=>{
    const tau=Math.PI*2;
    const smooth=x=>x*x*(3-2*x);
    function hash(value){let n=2166136261;for(const c of String(value))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
    function pose(a,type,zone,seconds,ground,diet){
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
        const angle=phase+tau*(cycle+progress)/3;
        const radius=4+seed%4;
        const x=3+radius*Math.cos(angle)+.65*Math.cos(2*angle+phase);
        const z=3+radius*.70*Math.sin(angle)+.42*Math.sin(3*angle+phase);
        const dx=-radius*Math.sin(angle)-1.30*Math.sin(2*angle+phase);
        const dz=radius*.70*Math.cos(angle)+1.26*Math.cos(3*angle+phase);
        const moving=mobile?1:part<travel?4*u*(1-u):0;
        // Only peak speed during the moving portion is treated as a run.
        const runBlend=runner?smooth(Math.max(0,Math.min(1,(moving-.70)/.27))):0;
        const restBlend=mobile?0:smooth(Math.min(1,Math.max(0,(part-travel)/.07)))*smooth(Math.min(1,(1-part)/.045));
        let activity,action;
        if(air){activity=stressed?'WATCHFUL FLIGHT':type==='insect_flyer'?'FLUTTERING':Math.sin(t*.13+phase)>.25?'SOARING':'GLIDING';action='fly';}
        else if(water){activity=crawl?'PADDLING':hungry?'SEARCHING FOR FOOD':'SWIMMING';action='swim';}
        else if(part<travel){activity=runBlend>.64?(stressed?'RUNNING / ALERT':'TROTTING'):stressed?'PACING':hungry?'FORAGING':crawl?'CRAWLING':'ROAMING';action=runBlend>.64?'run':'walk';}
        else if(stressed){activity='KEEPING WATCH';action='alert';}
        else if(weak){activity='RESTING';action='rest';}
        else if(hungry){activity=diet==='Carnivore'?'SCANNING FOR FOOD':diet==='Detritivore'?'SIFTING LITTER':'GRAZING';action=diet==='Carnivore'?'alert':'graze';}
        else {action=['rest','alert','graze'][(cycle+seed)%3];if(diet==='Carnivore'&&action==='graze')action='alert';activity=action==='rest'?'RESTING':action==='graze'?'BROWSING':'SURVEYING';}
        const y=air?7+Math.sin(angle*2)*1.35:water?(crawl?-3.3:.15+Math.sin(angle)*1.35):ground(zone,x,z)+.08;
        // Stride phase is tied to distance along the route, not wall-time:
        // limb animation naturally stops when the animal stops.
        const strides=['tiny_ceratopsian','swarm','arthropod','small_flyer','insect_flyer'].includes(type)?15:['raptor','frilled_raptor','tundra','flocky','ice_predator'].includes(type)?9:type==='longneck'||type==='mammoth'?4:6;
        const stride=(cycle+progress)*tau*strides;
        return {x,y,z,airborne:air,aquatic:water,heading:dx,yaw:Math.atan2(-dz,dx),moving,runBlend,restBlend,stride,activity,action,phase,terrainZone:zone,groundHeight:ground};
    }
    return {pose};
})();
