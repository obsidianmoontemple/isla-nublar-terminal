// Deterministic autonomous visual behavior. Uses the park clock and needs,
// never mutates the simulation, awards resources, or consumes another animal.
// Shared analytic terrain: the renderer and ecology sample the same sloping
// bank and deep basin. Logical X/Z scale with the reserve, depth is in metres.
const WetlandHabitat=(()=>{
    const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=t=>t*t*(3-2*t);
    const edge=a=>1+.055*Math.sin(3*a+.8)+.035*Math.cos(5*a-1);
    function shape(radius,depth){return {radius,depth,level:-.14,x:radius*.115,z:-radius*.075,rx:radius*.535,rz:radius*.45};}
    function radial(h,x,z){const X=(x-h.x)/h.rx,Z=(z-h.z)/h.rz,a=Math.atan2(Z,X);return Math.hypot(X,Z)/edge(a);}
    function point(h,q,a){const k=q*edge(a);return {x:h.x+Math.cos(a)*h.rx*k,z:h.z+Math.sin(a)*h.rz*k};}
    function bed(h,x,z){const q=radial(h,x,z);return -h.depth*smooth(clamp((1-q)/.61));}
    function waterRadius(h){let lo=0,hi=1;for(let i=0;i<24;i++){const m=(lo+hi)/2;if(-h.depth*smooth(clamp((1-m)/.61))<h.level)lo=m;else hi=m;}return (lo+hi)/2;}
    const waterDepth=(h,x,z)=>Math.max(0,h.level-bed(h,x,z));
    function transition(h,x,z,size){const floor=bed(h,x,z),depth=waterDepth(h,x,z),blend=smooth(clamp((depth-.20*size)/(2.25*size)));
        return {bed:floor,waterDepth:depth,waterline:h.level,swimBlend:blend,y:floor+.08+(h.level-.35*size-floor-.08)*blend,
            action:blend>.82?'swim':depth>.08?'wade':'walk'};}
    function sites(h){const R=h.radius;return {water:point(h,1.07,Math.PI*.78),food:point(h,1.20,Math.PI*.62),fish:point(h,1.03,Math.PI*.62),ration:{x:-R*.58,z:R*.26},shelter:{x:-R*.56,z:-R*.44}};}
    function goals(h,id,tick){const R=h.radius,i=Math.floor((tick+id*19)/64)%4;
        return [{x:-R*.56,z:R*.38},point(h,.29,-Math.PI*.58),point(h,.73,Math.PI*.14),{x:R*.15,z:R*.74}][i];}
    function obstacles(h){const R=h.radius;return [{id:'wetland-tree',kind:'tree',x:-R*.65,z:-R*.14,radius:3.1},{id:'wetland-rock',kind:'rock',x:R*.46,z:R*.53,radius:2.15}];}
    return {shape,radial,point,bed,waterRadius,waterDepth,transition,sites,goals,obstacles};
})();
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
        // Broad deep lakes stay beyond the land navigation disk; a separate
        // gently sloped, shallow natural watering basin is reachable on foot.
        // [centerX, centerZ, radiusX, radiusZ, depth, waterLevel]
        const pools=zone===6?[]:[[0,-.72*extent,(zone===0||zone===4?.34:.28)*extent,.19*extent,zone===0||zone===4?4.4:2.8,-.26]];
        if(zone!==5&&zone!==6)pools.push([.225*extent,-.19*extent,.115*extent,.088*extent,.48,-.12]);
        if(zone===4)pools.push([.71*extent,.60*extent,.15*extent,.115*extent,2.5,-.26]);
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
        return ({breach:12,guided:8.5,secure:7.8,pursuit:10,flee:9,stalk:8,display:7,drink:6.6,feed:6.5,graze:6.4,rest:5.5}[pose.interaction]??0)|| (pose.action==='display'?6.2:pose.action==='stalk'?4.8:pose.action==='run'?5+pose.runBlend:pose.action==='wade'?4.5:pose.action==='swim'?3.8:pose.action==='fly'?3.5:pose.action==='walk'?2+pose.moving:pose.action==='alert'?1.5:1);
    }
    function actionTarget(candidates,currentId,seconds,lastSwitch){
        if(!candidates.length)return null;
        const current=candidates.find(c=>c.id===currentId);
        if(current&&seconds>=lastSwitch&&seconds-lastSwitch<12&&!candidates.some(c=>actionScore(c.pose)>=9&&actionScore(current.pose)<8))return current;
        return candidates.reduce((best,c)=>!best||actionScore(c.pose)>actionScore(best.pose)?c:best,null);
    }
    return {pose,coastalPose,waterline,reserve,routeClearance,actionScore,actionTarget};
})();

// v9.7 — authoritative, bounded ground ecosystem. This engine is independent
// of the renderer; cameras only interpolate already-computed simulation poses.
const Ecology=(()=>{
    const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
    const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
    const tau=Math.PI*2, dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
    const hash=value=>{let n=2166136261;for(const c of String(value))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
    const defaults=Object.freeze({enabled:true,pursuit:true,injuries:false,forage:true,hydration:true,mixedStress:true,territoryStress:true,isolationStress:true,crowdStress:true,habitatStress:true,hungerHarm:true,stressHarm:true,waterStress:false});
    const presets=Object.freeze({
        sanctuary:Object.freeze({...defaults,pursuit:false,mixedStress:false,territoryStress:false,isolationStress:false,crowdStress:false,habitatStress:false,hungerHarm:false,stressHarm:false}),
        wildlife:defaults,
        survival:Object.freeze({...defaults,injuries:true,waterStress:true})
    });
    const keys=Object.keys(defaults),states=['hide','breach','guided','secure','roam','herd','water','drink','food','graze','ration','feed','shelter','rest','stalk','pursuit','flee','display','recover','courtship','fishseek','fish'];
    function settings(value){
        if(value==null)return {...defaults};
        if(typeof value!=='object'||Array.isArray(value)||keys.some(k=>typeof value[k]!=='boolean'))throw Error('Invalid ecology settings.');
        return Object.fromEntries(keys.map(k=>[k,value[k]]));
    }
    const groundAnimal=r=>r&&Number.isInteger(r.zone)&&r.zone>=0&&r.zone<8&&r.zone!==5&&r.zone!==6;
    const extent=z=>CreatureBehavior.reserve(z).extent;
    // An expanded, foliage-cleared navigation meadow: still well inside
    // fence, shoreline and service structures.
    const radius=z=>extent(z)*.45;
    const clearance=(zone,x,z)=>zone===5||zone===6?Infinity:Math.max(0,Math.hypot(x,z)-radius(zone));
    const body=r=>clamp(r.size??1,.18,2.5);
    // Adult horizontal swept-envelope radii in game units, measured from
    // weighted mesh poses (walk/run/stalk/rest/feed/drink/graze/display),
    // including neck/tail/limb reach plus 10% and .18 units of margin.
    const adultRadii=Object.freeze({"1":5.51,"2":2.39,"3":4.18,"4":5.71,"5":5.24,"6":3.15,"7":4.61,"8":4.92,"9":2.53,"10":1.32,"11":1.23,"12":4.08,"13":1.81,"14":5.32,"15":4.18,"16":3.25,"17":6.5,"18":4.44,"19":4.07,"20":4.04,"21":6.28,"22":1.98,"23":5.36,"24":3.91,"25":6.16,"26":3.05,"27":3.59,"28":6.05,"29":2.24,"30":4.42,"31":2.09,"32":3.69,"33":3.49,"34":4.65,"35":3.44,"36":4.87,"37":2.03,"38":4.02,"39":5.67,"40":3.61,"41":4.2,"42":1.92,"43":4.02,"44":3.86,"45":2.34,"46":2.47,"47":3.1,"48":3.82,"49":3.95,"50":3.58,"1001":4.42,"1002":3.24,"1003":1.84,"1004":3.02,"1005":3.16,"1006":6.85,"1007":3.07,"1008":3.49,"1009":4.42,"1010":3.75,"1011":6.3,"1012":1.96,"1013":1.62,"1014":4.41,"1015":1.72,"1016":2.87,"1017":1.3,"1018":2.31});
    const gap=.12,epsilon=1e-7;
    function footprint(r){
        const ad=adultRadii[r.baseId??r.speciesId];
        const age=Number.isFinite(r.maturity)?clamp(r.maturity,.35,1):1;
        return Math.max(.35,ad?ad*age:5.5*body(r));
    }
    // Same logical obstacles are generated for the simulator and renderer,
    // independent of graphics quality. Perimeter greenery, pools, fence and
    // buildings remain outside the cleared disk. These two are deliberate
    // solid obstacles INSIDE the meadow, with conservative full crown bounds.
    function obstacles(zone,paddock){
        if(zone===5||zone===6)return [];
        const e=extent(zone),seed=hash(zone+'|'+paddock),flip=seed%2?1:-1;
        const original=[{id:'meadow-rock',kind:'rock',x:e*.09*flip,z:e*.195,radius:2.3,size:1.55},
            {id:'meadow-tree',kind:zone===3?'rock':'tree',x:-e*.13*flip,z:-e*.18,radius:zone===3?2.6:4.0,size:zone===3?1.8:3.4}];
        // Searchable, persistent terrain cover. Keep both gate lanes and care sites clear.
        const cover=zone===4?[[-.26,.29],[.28,-.26],[.08,-.34],[-.07,.34]].map(([x,z],i)=>({id:'field-cover-'+i,kind:i%2?'rock':'tree',x:e*x*flip,z:e*z*flip,radius:i%2?2.5:3.5,size:i%2?1.9:3.1})):[];
        return [...original,...cover];
    }
    const solidsFor=r=>r.shore?WetlandHabitat.obstacles(r.shore):obstacles(r.zone,r.paddock);
    const sitesFor=r=>r.shore?WetlandHabitat.sites(r.shore):sites(r.zone);
    // Minimum distance between two centers moving along simultaneous linear
    // segments: exact analytic closest approach, not an endpoint or sampled
    // test. Rendering shares the same linear alpha, so every inter-tick frame
    // stays separated as well as the authoritative endpoints.
    function sweptDistance(a,b,c,d){
        const x=a.x-c.x,z=a.z-c.z,dx=(b.x-a.x)-(d.x-c.x),dz=(b.z-a.z)-(d.z-c.z),vv=dx*dx+dz*dz;
        const t=vv>epsilon?clamp(-(x*dx+z*dz)/vv):0;
        return Math.hypot(x+dx*t,z+dz*t);
    }
    function centerLimit(r){return Math.max(1,radius(r.zone)-footprint(r)-gap);}
    function inLane(r,p){
        return (r.corridor===1||r.corridor===-1)&&r.corridor*p.x>=centerLimit(r)-2.1&&r.corridor*p.x<=extent(r.zone)+epsilon&&Math.abs(p.z)<=1.35;
    }
    function inDisk(r,p){return Math.hypot(p.x,p.z)<=centerLimit(r)+epsilon;}
    function inBounds(r,p){return r.navigation?r.navigation.valid(p,footprint(r)+gap):inDisk(r,p)||inLane(r,p);}
    function clearPath(r,a,b,neighbors,solids){
        if(r.navigation){if(!r.navigation.clear(a,b,footprint(r)+gap))return false;}else if(!inBounds(r,a)||!inBounds(r,b)||(!inDisk(r,a)||!inDisk(r,b))&&!(inLane(r,a)&&inLane(r,b)))return false;
        const rr=footprint(r);
        for(const obs of solids)if(sweptDistance(a,b,obs,obs)+epsilon<rr+obs.radius+gap)return false;
        for(const n of neighbors)if(sweptDistance(a,b,n.start,n.end)+epsilon<rr+n.radius+gap)return false;
        return true;
    }
    function limitCenter(r,p){
        if(r.navigation)return r.navigation.nearest(p,footprint(r)+gap);
        if(inLane(r,p))return {x:p.x,z:p.z};
        const lim=centerLimit(r),len=Math.hypot(p.x,p.z);
        return len>lim?{x:p.x*lim/len,z:p.z*lim/len}:{x:p.x,z:p.z};
    }
    function findVacancy(r,preferred,placed,solids){
        const first=limitCenter(r,preferred),valid=p=>clearPath(r,p,p,placed,solids);
        if(valid(first))return first;
        const a=hash(r.id+'|vacancy')%6283/1000,lim=centerLimit(r);
        // Start close to the existing pose (hatching, transfer, aging, or
        // an old overlapping save), then search the full bounded reserve.
        for(let ring=1;ring<=Math.ceil(lim*2);ring++){
            const count=Math.max(12,Math.ceil(tau*ring/1.8));
            for(let i=0;i<count;i++){
                const theta=a+i*tau/count,p={x:first.x+Math.cos(theta)*ring,z:first.z+Math.sin(theta)*ring};
                if(valid(p))return p;
            }
        }
        return null;
    }
    function settlePaddocks(engine,records){
        const groups=new Map();
        for(const r of records.filter(groundAnimal)){const key=location(r);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
        for(const group of groups.values()){
            // Place large individuals first; stable ID order breaks ties.
            const ordered=[...group].sort((a,b)=>footprint(b)-footprint(a)||a.id-b.id),solids=solidsFor(group[0]),placed=[];
            let repaired=false;
            for(const r of ordered){
                const s=engine.items.get(r.id),safe=findVacancy(r,s,placed,solids);
                if(!safe)throw Error('No collision-safe space in '+r.paddock+'; separate the residents into another paddock.');
                if(dist(s,safe)>epsilon){s.x=safe.x;s.z=safe.z;repaired=true;}
                placed.push({start:{x:s.x,z:s.z},end:{x:s.x,z:s.z},radius:footprint(r),id:r.id});
            }
            // An imported v9.7.0 path can cross another animal even if
            // both final positions are safe. A size change can also invalidate
            // its previous endpoint. Snap only on repair/migration, never
            // interpolate an invalid path through a body or fixed obstacle.
            for(const r of ordered){
                const s=engine.items.get(r.id),prev={x:s.px,z:s.pz};
                const neighbors=ordered.filter(q=>q.id!==r.id).map(q=>{const n=engine.items.get(q.id);return {start:{x:n.px,z:n.pz},end:n,radius:footprint(q)};});
                if(!clearPath(r,prev,s,neighbors,solids)){repaired=true;break;}
            }
            if(repaired)for(const r of ordered){const s=engine.items.get(r.id);s.px=s.x;s.pz=s.z;s.pyaw=s.yaw;s.pstride=s.stride;s.pmoving=s.moving=0;s.prun=s.run=0;s.prest=s.rest;}
        }
    }
    function safeMove(r,start,target,speed,neighbors,solids){
        if(r.navigation)target=r.navigation.waypoint(start,target,footprint(r)+gap,solids);
        // Polygon projections are for goals, never for movement endpoints:
        // a projected endpoint may be across a notch or further than speed.
        const candidate=p=>r.navigation?p:limitCenter(r,p);
        const dx=target.x-start.x,dz=target.z-start.z,len=Math.hypot(dx,dz);
        if(len<=.08)return {x:start.x,z:start.z};
        const m=Math.min(len,speed),a=Math.atan2(dz,dx),sign=r.id%2?1:-1;
        const direct=candidate({x:start.x+dx*m/len,z:start.z+dz*m/len});
        if(clearPath(r,start,direct,neighbors,solids))return direct;
        // Steer around a resting animal or a tree; choose the legal move with
        // the best progress, preferring a consistent side on ties. If every
        // direction is blocked, wait instead of clipping/teleporting.
        let best={x:start.x,z:start.z},score=-Infinity;
        for(const off of [0,sign*.35,-sign*.35,sign*.70,-sign*.70,sign*1.05,-sign*1.05,sign*1.57,-sign*1.57,sign*2.1,-sign*2.1,Math.PI]){
            for(const scale of [1,.65,.35]){
                const p=candidate({x:start.x+Math.cos(a+off)*m*scale,z:start.z+Math.sin(a+off)*m*scale}),moved=dist(start,p);
                if(moved<=.06||!clearPath(r,start,p,neighbors,solids))continue;
                const value=(len-dist(p,target))+.14*moved-.04*Math.abs(off)-.001*(off*sign<0);
                if(value>score){best=p;score=value;}
            }
        }
        return best;
    }
    // Reserved common wildlife meadow and managed care sites, all bounded
    // inside the shared ground navigation disk. Trees/large rocks are kept
    // outside this disk plus body clearance by the scene builder.
    function sites(zone){
        const e=extent(zone);
        return {water:{x:e*.225,z:-e*.19},food:{x:-e*.20,z:-e*.175},ration:{x:e*.20,z:e*.17},shelter:{x:-e*.215,z:e*.20}};
    }
    function within(zone,p){
        const r=radius(zone)-1,d=Math.hypot(p.x,p.z);
        return d>r?{x:p.x*r/d,z:p.z*r/d}:{x:p.x,z:p.z};
    }
    function roamGoal(r,tick){
        if(r.shore)return limitCenter(r,WetlandHabitat.goals(r.shore,r.id,tick));
        if(r.navigation)return r.navigation.goal(hash(r.id+'|territory|'+Math.floor(tick/90)),footprint(r)+gap,obstacles(r.zone,r.paddock));
        const n=hash(r.id+'|'+Math.floor(tick/32)),a=n%6283/1000,d=radius(r.zone)*(.30+(n>>>12)%45/100);
        return {x:Math.cos(a)*d,z:Math.sin(a)*d};
    }
    // Marine motion is in genuine local metres, including the vertical axis.
    // Bounding spheres conservatively include the articulated bodies.
    const marineRadius=r=>footprint(r)+.6;
    const marineDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
    function marineSweep(a,b,c,d){
        const x=a.x-c.x,y=a.y-c.y,z=a.z-c.z,dx=b.x-a.x-d.x+c.x,dy=b.y-a.y-d.y+c.y,dz=b.z-a.z-d.z+c.z,v=dx*dx+dy*dy+dz*dz;
        const t=v>epsilon?clamp(-(x*dx+y*dy+z*dz)/v):0;
        return Math.hypot(x+dx*t,y+dy*t,z+dz*t);
    }
    function marineLimit(r,p){const m=marineRadius(r)+1,h=r.marine.half-m;return {x:clamp(p.x,-h,h),y:clamp(p.y,-r.marine.depth+m,-m),z:clamp(p.z,-h,h)};}
    const marineInside=(r,p)=>marineDistance(p,marineLimit(r,p))<=epsilon;
    function marineClear(r,a,b,neighbors){return marineInside(r,a)&&marineInside(r,b)&&neighbors.every(n=>marineSweep(a,b,n.start,n.end)+epsilon>=marineRadius(r)+n.radius+gap);}
    const marinePrev=s=>({x:s.px,y:s.py,z:s.pz});
    function marineGroups(records){const groups=new Map();for(const r of records.filter(r=>r.marine)){const key=location(r);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}return groups;}
    function settleMarine(engine,records){
        for(const group of marineGroups(records).values()){
            const placed=[],ordered=[...group].sort((a,b)=>marineRadius(b)-marineRadius(a)||a.id-b.id);let repaired=false;
            for(const r of ordered){
                const s=engine.items.get(r.id);let p=marineLimit(r,s);
                if(!marineClear(r,p,p,placed)){
                    let best=null,dist=Infinity;const m=marineRadius(r)+1,h=r.marine.half-m;
                    for(let y=-r.marine.depth+m;y<=-m+epsilon;y+=3)for(let x=-h;x<=h+epsilon;x+=4)for(let z=-h;z<=h+epsilon;z+=4){const q={x,y,z},d=marineDistance(s,q);if(d<dist&&marineClear(r,q,q,placed)){best=q;dist=d;}}
                    if(!best)throw Error('No safe swimming space in '+r.paddock);p=best;
                }
                if(marineDistance(s,p)>epsilon){Object.assign(s,p);repaired=true;}
                placed.push({start:p,end:p,radius:marineRadius(r)});
            }
            for(const r of ordered){const s=engine.items.get(r.id),ns=ordered.filter(q=>q.id!==r.id).map(q=>{const n=engine.items.get(q.id);return {start:marinePrev(n),end:n,radius:marineRadius(q)};});if(!marineClear(r,marinePrev(s),s,ns)){repaired=true;break;}}
            if(repaired)for(const r of ordered){const s=engine.items.get(r.id);Object.assign(s,{px:s.x,py:s.y,pz:s.z,pyaw:s.yaw,ppitch:s.pitch,pstride:s.stride,pmoving:0,moving:0});}
        }
    }
    function marineGoal(r,s){
        const m=r.marine,n=hash(r.id+'|swim|'+s.waypoint),unit=k=>((n>>>k)&255)/255;
        return marineLimit(r,s.waypoint%3===0?{x:-m.sign*(m.half-15),y:-m.depth*.34,z:(unit(16)-.5)*14}:{x:(unit(0)-.5)*m.half*1.55,y:-m.depth*(.27+unit(8)*.46),z:(unit(16)-.5)*m.half*1.55});
    }
    function stepMarine(engine,records,old,tick){
        for(const group of marineGroups(records).values()){
            const accepted=new Map();
            for(const r of [...group].sort((a,b)=>a.id-b.id)){
                const s=engine.items.get(r.id),prev=old.get(r.id);
                let goal=marineGoal(r,s);if(marineDistance(prev,goal)<1||tick-s.goalSince>80){s.waypoint++;s.goalSince=tick;goal=marineGoal(r,s);}
                const partner=group.find(q=>q.id===r.courtship),feeding=prev.ration||prev.mode==='feed'&&prev.until>tick;if(partner&&!feeding)goal=old.get(partner.id);
                const ns=group.filter(q=>q.id!==r.id).map(q=>({start:old.get(q.id),end:accepted.get(q.id)||old.get(q.id),radius:marineRadius(q)}));
                const dx=goal.x-prev.x,dy=goal.y-prev.y,dz=goal.z-prev.z,az=Math.atan2(dz,dx),len=marineDistance(prev,goal),speed=Math.min(1.65,len);
                let best={x:prev.x,y:prev.y,z:prev.z},score=-Infinity;
                for(const off of [0,.45,-.45,.9,-.9,1.5,-1.5,2.2,-2.2,Math.PI])for(const lift of [0,.45,-.45,.85,-.85]){
                    const v=clamp(dy/Math.max(len,.01)+lift,-.65,.65),h=Math.sqrt(1-v*v),p=marineLimit(r,{x:prev.x+Math.cos(az+off)*speed*h,y:prev.y+v*speed,z:prev.z+Math.sin(az+off)*speed*h});
                    if(!marineClear(r,prev,p,ns))continue;const quality=len-marineDistance(p,goal)+.12*marineDistance(prev,p)-Math.abs(off)*.03-Math.abs(lift)*.02;
                    if(quality>score){best=p;score=quality;}
                    if(off===0&&lift===0&&quality>0)break;
                }
                const moved=marineDistance(prev,best);
                if(prev.ration){s.since=tick;s.until=tick+5;}
                Object.assign(s,{px:prev.x,py:prev.y,pz:prev.z,pyaw:prev.yaw,ppitch:prev.pitch,pstride:prev.stride,pmoving:prev.moving,thirst:0,ration:false,moving:clamp(moved/1.65),mode:feeding?'feed':partner?'courtship':'roam'});
                if(moved>epsilon){s.yaw=Math.atan2(-(best.z-prev.z),best.x-prev.x);s.pitch=clamp(Math.atan2(best.y-prev.y,Math.hypot(best.x-prev.x,best.z-prev.z)),-.34,.34);s.stride+=moved*2;Object.assign(s,best);}
                accepted.set(r.id,s);
            }
        }
    }
    // The roof and walls of the occupied aviary define an actual volume.
    // Air traffic uses the same exact synchronized 3D swept distance as the
    // marine simulation. Ground nesting pads have no solid obstacles.
    const flightRadius=r=>footprint(r)+.75;
    const landingHeight=r=>(r.type==='insect_flyer'?.28:.54)*body(r)+.02;
    function flightLimit(r,p){const m=flightRadius(r)+1,h=r.aviary.half-m;return {x:clamp(p.x,-h,h),y:clamp(p.y,landingHeight(r),r.aviary.height-m),z:clamp(p.z,-h,h)};}
    const flightInside=(r,p)=>marineDistance(p,flightLimit(r,p))<=epsilon;
    const flightClear=(r,a,b,neighbors)=>flightInside(r,a)&&flightInside(r,b)&&neighbors.every(n=>marineSweep(a,b,n.start,n.end)+epsilon>=flightRadius(r)+n.radius+gap);
    // Five separate, widely spaced landing/feeding clearings are in the same
    // coordinates as the actual 3D nests. The largest resident fits each.
    function flightNests(half){return Array.from({length:5},(_,i)=>{const a=-Math.PI/2+i*tau/5;return {x:Math.cos(a)*half*.56,z:Math.sin(a)*half*.56};});}
    function flightGroups(records){const groups=new Map();for(const r of records.filter(r=>r.aviary)){const key=location(r);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}return groups;}
    function settleFlight(engine,records){
        for(const group of flightGroups(records).values()){
            const ordered=[...group].sort((a,b)=>flightRadius(b)-flightRadius(a)||a.id-b.id),placed=[];let repaired=false;
            for(const r of ordered){
                const s=engine.items.get(r.id);let p=flightLimit(r,s);
                if(!flightClear(r,p,p,placed)){
                    let best=null,bestDist=Infinity;const h=r.aviary.half-flightRadius(r)-1;
                    for(let y=landingHeight(r);y<=r.aviary.height-flightRadius(r)-1+epsilon;y+=4)for(let x=-h;x<=h+epsilon;x+=4)for(let z=-h;z<=h+epsilon;z+=4){const q={x,y,z},d=marineDistance(s,q);if(d<bestDist&&flightClear(r,q,q,placed)){best=q;bestDist=d;}}
                    if(!best)throw Error('No safe flight space in '+r.paddock);p=best;
                }
                if(marineDistance(s,p)>epsilon){Object.assign(s,p);s.mode='roam';s.since=engine.time;repaired=true;}
                placed.push({start:p,end:p,radius:flightRadius(r)});
            }
            for(const r of ordered){const s=engine.items.get(r.id),ns=ordered.filter(q=>q.id!==r.id).map(q=>{const n=engine.items.get(q.id);return {start:marinePrev(n),end:n,radius:flightRadius(q)};});if(!flightClear(r,marinePrev(s),s,ns)){repaired=true;break;}}
            if(repaired)for(const r of ordered){const s=engine.items.get(r.id);Object.assign(s,{px:s.x,py:s.y,pz:s.z,pyaw:s.yaw,ppitch:s.pitch,pstride:s.stride,pmoving:0,moving:0});}
        }
    }
    function flightGoal(r,s){
        const m=r.aviary,n=hash(r.id+'|flight|'+s.waypoint),unit=k=>((n>>>k)&255)/255;
        return flightLimit(r,s.waypoint%3===0?{x:(unit(16)-.5)*28,y:m.height*.42,z:m.half-16}:{x:(unit(0)-.5)*m.half*1.55,y:m.height*(.40+unit(8)*.47),z:(unit(16)-.5)*m.half*1.55});
    }
    function flyToward(r,prev,goal,ns,speed){
        const dx=goal.x-prev.x,dy=goal.y-prev.y,dz=goal.z-prev.z,len=marineDistance(prev,goal);
        if(len<epsilon)return {x:prev.x,y:prev.y,z:prev.z};
        const m=Math.min(speed,len),direct=flightLimit(r,{x:prev.x+dx*m/len,y:prev.y+dy*m/len,z:prev.z+dz*m/len});
        if(flightClear(r,prev,direct,ns))return direct;
        const az=Math.atan2(dz,dx);let best={x:prev.x,y:prev.y,z:prev.z},score=-Infinity;
        for(const off of [0,.5,-.5,1,-1,1.6,-1.6,2.2,-2.2,Math.PI])for(const lift of [0,.45,-.45,.85,-.85]){
            const v=clamp(dy/len+lift,-1,1),h=Math.sqrt(1-v*v),p=flightLimit(r,{x:prev.x+Math.cos(az+off)*m*h,y:prev.y+v*m,z:prev.z+Math.sin(az+off)*m*h});
            if(!flightClear(r,prev,p,ns))continue;
            const value=len-marineDistance(p,goal)+.10*marineDistance(prev,p)-Math.abs(off)*.04-Math.abs(lift)*.02;
            if(value>score){best=p;score=value;}
        }return best;
    }
    function stepFlight(engine,records,old,tick,prefs){
        for(const group of flightGroups(records).values()){
            const accepted=new Map(),ordered=[...group].sort((a,b)=>a.id-b.id),nests=flightNests(group[0].aviary.half);
            for(let i=0;i<ordered.length;i++){
                const r=ordered[i],s=engine.items.get(r.id),prev=old.get(r.id),nest={...nests[i%nests.length],y:landingHeight(r)},ns=ordered.filter(q=>q.id!==r.id).map(q=>({start:old.get(q.id),end:accepted.get(q.id)||old.get(q.id),radius:flightRadius(q)}));
                let mode=prev.mode,energy=prev.energy,goal=flightGoal(r,s),ration=prev.ration;
                const landed=marineDistance(prev,nest)<.13,resting=mode==='rest'||mode==='feed';
                if(landed&&(ration||resting&&prev.until>tick)){
                    if(ration){mode='feed';s.since=tick;s.until=tick+12;ration=false;}
                    goal=nest;energy=clamp(energy+3,0,100);
                }else if(prefs.enabled&&(ration||energy<55||mode==='shelter')){
                    mode='shelter';goal=nest;
                    if(landed){mode=ration?'feed':'rest';s.since=tick;s.until=tick+22;ration=false;}
                }else{
                    if(mode!=='roam'&&mode!=='courtship'){mode='roam';s.since=tick;s.waypoint++;s.goalSince=tick;goal=flightGoal(r,s);}
                    if(marineDistance(prev,goal)<1||tick-s.goalSince>90){s.waypoint++;s.goalSince=tick;goal=flightGoal(r,s);}
                    // Rise vertically first, then cruise. Keep wings folded
                    // until there is sufficient floor clearance.
                    const partner=ordered.find(q=>q.id===r.courtship);mode=partner?'courtship':'roam';if(partner)goal=old.get(partner.id);
                    if(prev.y<flightRadius(r)+1.5)goal={x:prev.x,y:flightRadius(r)+2,z:prev.z};
                    energy=clamp(energy-(prefs.enabled?.29:0),0,100);
                }
                const speed=mode==='shelter'?1.9:r.type==='insect_flyer'?2.2:2.8;
                const best=flyToward(r,prev,goal,ns,speed),moved=marineDistance(prev,best);
                Object.assign(s,{px:prev.x,py:prev.y,pz:prev.z,pyaw:prev.yaw,ppitch:prev.pitch,pstride:prev.stride,pmoving:prev.moving,thirst:0,ration,energy,moving:clamp(moved/speed),mode});
                if(moved>epsilon){if(Math.hypot(best.x-prev.x,best.z-prev.z)>.02)s.yaw=Math.atan2(-(best.z-prev.z),best.x-prev.x);s.pitch=clamp(Math.atan2(best.y-prev.y,Math.hypot(best.x-prev.x,best.z-prev.z)),-.34,.34);s.stride+=moved*1.8;Object.assign(s,best);}else s.pitch=0;
                accepted.set(r.id,s);
            }
        }
    }
    const location=r=>r.zone+'|'+r.paddock;
    function fresh(r,tick){
        const seed=hash(r.id+'|'+location(r)),a=seed%6283/1000,d=radius(r.zone)*(.28+(seed>>>12)%44/100);
        const spawn=r.spawn&&inBounds(r,r.spawn)?r.spawn:null;
        const x=spawn?spawn.x:Math.cos(a)*d,z=spawn?spawn.z:Math.sin(a)*d,yaw=spawn?(r.corridor===1?Math.PI:0):-a;
        return {id:r.id,key:location(r),x,z,yaw,px:x,pz:z,pyaw:yaw,...(r.marine?{x:0,z:0,px:0,pz:0,y:-r.marine.depth/2,py:-r.marine.depth/2,pitch:0,ppitch:0,waypoint:seed%7,goalSince:tick}:r.aviary?{x:0,z:0,px:0,pz:0,y:r.aviary.height*.55,py:r.aviary.height*.55,pitch:0,ppitch:0,waypoint:seed%7,goalSince:tick}:{}),stride:0,pstride:0,mode:'roam',since:tick,until:0,cooldown:0,targetId:0,related:0,thirst:r.marine||r.aviary?0:20+seed%20,energy:80+seed%20,rest:0,prest:0,moving:0,pmoving:0,run:0,prun:0,ration:false,event:'',eventUntil:0};
    }
    const create=(tick=0)=>({time:tick,items:new Map()});
    function sync(engine,records,tick){
        // A transfer, re-seat or other explicit sync invalidates the presentation history.
        engine.previous=null;
        const valid=new Set();
        for(const r of records){if(!groundAnimal(r)&&!r.marine&&!r.aviary)continue;valid.add(r.id);const old=engine.items.get(r.id);if(!old||old.key!==location(r))engine.items.set(r.id,fresh(r,tick));}
        for(const id of engine.items.keys())if(!valid.has(id))engine.items.delete(id);
        settlePaddocks(engine,records);settleMarine(engine,records);settleFlight(engine,records);
        return engine;
    }
    function requestRation(engine,id){const s=engine?.items.get(id);if(s)s.ration=true;}
    function siteGoal(r,kind,group=[],old=new Map()){
        const p=sitesFor(r)[kind],a=hash(r.id)%6283/1000,spread=r.shore?Math.max(1,footprint(r)*.65):Math.max(kind==='shelter'?5.0:4.5,footprint(r)+2.5);
        const solids=solidsFor(r);
        if(r.shore&&['water','fish'].includes(kind)){
            // Choose several shore stations on the dry rim; never position a
            // drink/fishing performance in deep water, even with a full group.
            const phase=kind==='fish'?.62:.78,peers=group.filter(q=>q.id!==r.id).map(q=>({start:old.get(q.id),end:old.get(q.id),radius:footprint(q)}));
            for(let i=0;i<18;i++){const off=i===0?0:(i%2?1:-1)*Math.ceil(i/2)*.14;const g=limitCenter(r,WetlandHabitat.point(r.shore,1.035,phase*Math.PI+off));
                if(WetlandHabitat.waterDepth(r.shore,g.x,g.z)<.08&&clearPath(r,g,g,peers,solids))return g;}
        }
        const peers=group.filter(q=>q.id!==r.id).map(q=>({start:old.get(q.id),end:old.get(q.id),radius:footprint(q)}));
        let fallback=null;
        // Try separated serving bays around a site instead of repeatedly
        // targeting an occupied trough or a rock. The rendered serving is
        // placed locally at the settled muzzle, so each bay remains usable.
        for(let i=0;i<20;i++){
            const b=a+i*tau/20,g=limitCenter(r,{x:p.x+Math.cos(b)*spread,z:p.z+Math.sin(b)*spread});
            if((!r.shore||WetlandHabitat.waterDepth(r.shore,g.x,g.z)<.08)&&clearPath(r,g,g,[],solids)){fallback??=g;if(clearPath(r,g,g,peers,solids))return g;}
        }
        return fallback||findVacancy(r,p,[],solids)||limitCenter(r,p);
    }
    const holding=new Set(['hide','secure','drink','graze','feed','rest','display','recover','fish']);
    const modeAction={hide:'rest',breach:'run',guided:'walk',secure:'rest',roam:'walk',courtship:'walk',fishseek:'walk',fish:'feed',herd:'walk',water:'walk',drink:'drink',food:'walk',graze:'graze',ration:'walk',feed:'feed',shelter:'walk',rest:'rest',stalk:'stalk',pursuit:'run',flee:'run',display:'display',recover:'alert'};
    const activity={hide:'TIRED · SHELTERING',breach:'CONTAINMENT BREACH · MOVING TO GATE',guided:'RECOVERY ESCORT · RETURNING HOME',secure:'SECURED · RECOVERY HOLD',roam:'ROAMING',courtship:'COURTSHIP · APPROACHING PARTNER',fishseek:'SEEKING FISH · SHORELINE',fish:'FISHING · BANK STRIKE',herd:'FOLLOWING HERD',water:'SEEKING WATER',drink:'DRINKING AT WATER SITE',food:'SEEKING FORAGE',graze:'BROWSING / CHEWING',ration:'APPROACHING FEED STATION',feed:'FEEDING ON RATION',shelter:'SEEKING REST CLEARING',rest:'RESTING · BODY LOWERED',stalk:'STALKING PREY',pursuit:'PURSUING PREY',flee:'FLEEING PREDATOR',display:'TERRITORIAL / THREAT DISPLAY',recover:'WATCHFUL / RECOVERING'};
    function step(engine,records,tick,prefs=defaults,extraSolids=new Map()){
        // A duplicate tick must never apply a meal or an injury twice.
        if(tick<=engine.time)return {events:[],effects:[]};
        sync(engine,records,tick);
        const effects=[],events=[],byId=new Map(records.filter(groundAnimal).map(r=>[r.id,r]));
        const old=new Map([...engine.items].map(([id,s])=>[id,{...s}]));
        const groups=new Map();
        for(const r of byId.values()){const key=location(r);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
        // Build a single deterministic decision snapshot. All targets refer
        // to OLD positions, not order-dependent already-moved neighbors.
        const decisions=new Map(),hunters=new Map();
        if(prefs.enabled&&prefs.pursuit){
            for(const group of groups.values())for(const r of group){
                const s=old.get(r.id);if(r.control||r.drill||r.diet!=='Carnivore'||r.hunger<55||r.health<35||s.cooldown>tick||s.ration||s.thirst>78||holding.has(s.mode)&&s.until>tick)continue;
                const prey=group.filter(p=>!p.control&&!p.drill&&p.diet!=='Carnivore'&&p.health>10&&old.get(p.id).cooldown<=tick)
                    .map(p=>({r:p,s:old.get(p.id)})).filter(p=>dist(s,p.s)<Math.min(30,radius(r.zone)*1.5))
                    .sort((a,b)=>dist(s,a.s)-dist(s,b.s)||a.r.id-b.r.id)[0];
                if(prey){hunters.set(r.id,prey.r.id);}
            }
        }
        for(const group of groups.values())for(const r of group){
            const s=old.get(r.id),site=sitesFor(r);
            let mode='roam',target=roamGoal(r,tick),targetId=0,related=0,until=0;
            const pick=(m,g,targetID=0,rel=0,hold=0)=>{mode=m;target=g;targetId=targetID;related=rel;until=hold;};
            if(r.control){
                const c=r.control;decisions.set(r.id,{mode:c.mode,target:c.goal||s,related:0,targetId:0,until:['secure','hide'].includes(c.mode)?tick+4:0});continue;
            }
            const mate=group.find(p=>p.id===r.courtship&&!p.control&&!p.drill);
            if(!prefs.enabled){decisions.set(r.id,mate?{mode:'courtship',target:old.get(mate.id),related:mate.id,targetId:mate.id,until:0}:{mode:'roam',target,related:0,targetId:0,until:0});continue;}
            const threat=group.filter(p=>hunters.get(p.id)===r.id||prefs.pursuit&&r.diet!=='Carnivore'&&s.eventUntil>=tick&&s.event==='ESCAPING ENCOUNTER'&&s.related===p.id||p.diet==='Carnivore'&&hunters.has(p.id)&&r.diet!=='Carnivore'&&dist(s,old.get(p.id))<9)
                .map(p=>({r:p,s:old.get(p.id)})).filter(p=>dist(s,p.s)<(old.get(p.r.id).mode==='pursuit'?26:16))
                .sort((a,b)=>dist(s,a.s)-dist(s,b.s)||a.r.id-b.r.id)[0];
            if(threat){
                const dx=s.x-threat.s.x,dz=s.z-threat.s.z,len=Math.max(.001,Math.hypot(dx,dz)),raw={x:s.x+dx/len*10,z:s.z+dz/len*10};
                let escape=r.navigation?limitCenter(r,raw):within(r.zone,raw);
                // At the fence-side edge turn tangentially instead of
                // pinning the animal against a mathematical boundary.
                if(dist(escape,s)<2&&r.navigation)escape=roamGoal(r,tick+90);else if(dist(escape,s)<2){const a=Math.atan2(s.z,s.x)+(r.id%2?1:-1)*.52;escape=within(r.zone,{x:Math.cos(a)*(radius(r.zone)-2),z:Math.sin(a)*(radius(r.zone)-2)});}
                pick('flee',limitCenter(r,escape),threat.r.id,threat.r.id);
            }else if(holding.has(s.mode)&&s.until>tick&&!(s.mode==='display'&&!prefs.pursuit&&!prefs.territoryStress)&&!(s.mode==='drink'&&!prefs.hydration)&&!(['graze','fish'].includes(s.mode)&&!prefs.forage)){
                pick(s.mode,s,s.targetId,s.related,s.until);
            }else if(s.ration){
                const goal=siteGoal(r,'ration',group,old);
                pick(dist(s,goal)<1.2?'feed':'ration',goal,0,0,dist(s,goal)<1.2?tick+7:0);
            }else if(prefs.hydration&&s.thirst>=48){
                const goal=siteGoal(r,'water',group,old);
                pick(dist(s,goal)<1.2?'drink':'water',goal,0,0,dist(s,goal)<1.2?tick+6:0);
            }else if(hunters.has(r.id)){
                const p=byId.get(hunters.get(r.id)),q=old.get(p.id),d=dist(s,q),contact=footprint(r)+footprint(p)+gap+1.1;
                const timedOut=['stalk','pursuit'].includes(s.mode)&&s.related===p.id&&tick-s.since>35;
                if(timedOut){pick('recover',s,p.id,p.id,tick+5);}
                else if(d<=contact){pick('display',s,p.id,p.id,tick+4);}
                else {const k=Math.max(0,(d-contact*.82)/d);pick(d<Math.max(14,contact+5)?'pursuit':'stalk',{x:s.x+(q.x-s.x)*k,z:s.z+(q.z-s.z)*k},p.id,p.id);}
            }else if(r.shore&&prefs.forage&&r.hunger>=55&&s.cooldown<=tick){
                const goal=siteGoal(r,'fish',group,old),bank=dist(s,goal)<1.2&&WetlandHabitat.radial(r.shore,s.x,s.z)>=.98&&WetlandHabitat.radial(r.shore,s.x,s.z)<1.14&&WetlandHabitat.waterDepth(r.shore,s.x,s.z)<.08;pick(bank?'fish':'fishseek',goal,0,0,bank?tick+8:0);
            }else if(prefs.forage&&r.diet!=='Carnivore'&&r.hunger>=55&&s.cooldown<=tick){
                const goal=siteGoal(r,'food',group,old);
                pick(dist(s,goal)<1.2?'graze':'food',goal,0,0,dist(s,goal)<1.2?tick+9:0);
            }else if(s.energy<36||r.health<35&&s.energy<65){
                const goal=siteGoal(r,'shelter',group,old);
                pick(dist(s,goal)<1.2?'rest':'shelter',goal,0,0,dist(s,goal)<1.2?tick+12:0);
            }else {
                if(mate){pick('courtship',limitCenter(r,old.get(mate.id)),mate.id,mate.id);decisions.set(r.id,{mode,target,targetId,related,until});continue;}
                const rival=prefs.territoryStress&&r.diet==='Carnivore'&&s.cooldown<=tick&&group.find(p=>p.id!==r.id&&p.diet==='Carnivore'&&p.speciesId!==r.speciesId&&dist(s,old.get(p.id))<7);
                if(rival)pick('display',s,rival.id,rival.id,tick+4);
                else if(r.herd&&r.diet!=='Carnivore'){
                    const herd=group.filter(p=>p.speciesId===r.speciesId).sort((a,b)=>a.id-b.id),leader=herd[0];
                    if(herd.length>1&&leader.id!==r.id){
                        const lead=old.get(leader.id),rank=herd.findIndex(x=>x.id===r.id),gap=footprint(r)+footprint(leader)+1.5,side=(rank%2?1:-1)*gap*.7,back=gap*(1+Math.floor((rank-1)/2)*.75);
                        const goal=limitCenter(r,{x:lead.x-Math.cos(lead.yaw)*back+Math.sin(lead.yaw)*side,z:lead.z+Math.sin(lead.yaw)*back+Math.cos(lead.yaw)*side});
                        pick('herd',goal,leader.id,leader.id);
                    }
                }
            }
            decisions.set(r.id,{mode,target,targetId,related,until});
        }
        // Reserve trajectories in stable ID order. Earlier accepted motions
        // must clear all not-yet-moved animals at their old centers; later
        // motions must clear the actual accepted trajectories as well.
        const accepted=new Map(),solidByGroup=new Map();
        for(const [key,group] of groups)solidByGroup.set(key,[...solidsFor(group[0]),...(extraSolids.get(key)||[])]);
        for(const r of [...byId.values()].sort((a,b)=>a.id-b.id)){
            const prev=old.get(r.id),s=engine.items.get(r.id),d=decisions.get(r.id);
            s.px=prev.x;s.pz=prev.z;s.pyaw=prev.yaw;s.pstride=prev.stride;s.prest=prev.rest;s.pmoving=prev.moving;s.prun=prev.run;
            const changed=d.mode!==prev.mode||d.related!==prev.related;
            s.mode=d.mode;s.related=d.related;s.targetId=d.targetId;s.until=d.until;
            if(changed){s.since=tick;if(['pursuit','stalk'].includes(d.mode)&&['pursuit','stalk'].includes(prev.mode)&&prev.related===d.related)s.since=prev.since;}
            s.thirst=prefs.enabled&&prefs.hydration?clamp(prev.thirst+.38*(1-(r.genetic?.hydration||0)*.45),0,100):prev.thirst;
            s.energy=prefs.enabled?clamp(prev.energy-(d.mode==='pursuit'||d.mode==='flee'?1.2:.25)*(1-(r.genetic?.stamina||0)*.35),0,100):prev.energy;
            s.moving=0;s.run=0;s.rest=0;
            if(holding.has(d.mode)){
                s.rest=smooth((tick-s.since+1)/2)*smooth((s.until-tick)/2);
                if(d.targetId&&old.has(d.targetId)){const q=old.get(d.targetId);s.yaw=Math.atan2(-(q.z-s.z),q.x-s.x);}
                else if(['drink','graze','feed','fish'].includes(d.mode)){
                    const kind=d.mode==='drink'?'water':d.mode==='graze'?'food':'ration',p=r.shore&&['drink','fish'].includes(d.mode)?r.shore:sitesFor(r)[kind];
                    s.yaw=Math.atan2(-(p.z-s.z),p.x-s.x);
                }
                // Effects are awarded at the END of the visible stationary
                // performance, once, during the simulation tick.
                if(tick===s.until-1){
                    if(d.mode==='drink'){s.thirst=8;effects.push({id:r.id,kind:'drink',stress:-3});}
                    if(d.mode==='graze'){s.cooldown=tick+25;effects.push({id:r.id,kind:'forage',hunger:-14});}
                    if(d.mode==='fish'){s.cooldown=tick+45;effects.push({id:r.id,kind:'fish',hunger:-18,stress:-2});}
                    if(d.mode==='feed'){s.ration=false;effects.push({id:r.id,kind:'ration'});}
                    if(d.mode==='rest')s.energy=94;
                }
                if(changed){
                    if(d.mode==='drink'||d.mode==='graze'||d.mode==='feed'||d.mode==='rest'||d.mode==='fish')events.push({kind:d.mode,id:r.id,target:0});
                    if(d.mode==='display'&&d.related){
                        const target=byId.get(d.related),wasHunt=hunters.get(r.id)===d.related;
                        s.cooldown=tick+40;s.event=wasHunt?'CONTACT / PREY RETREATS':'TERRITORIAL DISPLAY';s.eventUntil=tick+6;
                        if(wasHunt&&target){
                            // Real breach encounters can inflict larger injuries;
                            // drills cannot initiate hunts. Classic mixed paddocks
                            // retain the earlier balance unless a breach is involved.
                            const impact=r.incident||target.incident?Math.round(clamp(18+9*body(r)/body(target),18,38)):8;
                            effects.push({id:target.id,kind:'contact',stress:prefs.mixedStress?8:0,health:prefs.injuries?-Math.max(1,Math.round(impact*(1-(target.genetic?.armor||0)*.35)*(r.trait==='Viper Toxic Gland'?1.2:1))):0,source:r.id});
                            if(prefs.injuries&&(r.incident||target.incident)&&target.herd&&body(target)>.8)
                                effects.push({id:r.id,kind:'counter',health:-Math.max(1,Math.round(clamp(5+4*body(target)/body(r),5,14)*(1-(r.genetic?.armor||0)*.35))),stress:prefs.mixedStress?3:0,source:target.id});
                            events.push({kind:'contact',id:r.id,target:target.id,injury:prefs.injuries});
                        }else events.push({kind:'display',id:r.id,target:d.related});
                    }
                    if(d.mode==='recover')s.cooldown=tick+35;
                }
            }else{
                const intended=limitCenter(r,d.target),solids=solidByGroup.get(s.key),target=clearPath(r,intended,intended,[],solids)?intended:findVacancy(r,intended,[],solids)||intended,speed=d.mode==='breach'?2.65:d.mode==='guided'?1.65:d.mode==='pursuit'?2.65:d.mode==='flee'?2.3:d.mode==='stalk'?.92:d.mode==='herd'?1.75:1.45;
                const near=groups.get(s.key).filter(q=>q.id!==r.id).map(q=>({start:old.get(q.id),end:accepted.get(q.id)||old.get(q.id),radius:footprint(q)}));
                const wet=r.shore?WetlandHabitat.transition(r.shore,prev.x,prev.z,body(r)).swimBlend:0;
                const next=safeMove(r,prev,target,speed*(1-.22*wet),near,solids),actual=dist(prev,next);
                if(actual>.001){
                    s.yaw=Math.atan2(-(next.z-prev.z),next.x-prev.x);s.x=next.x;s.z=next.z;
                    s.stride+=actual*(body(r)<.5?4.7:body(r)>1.3?1.65:2.5);
                    s.moving=clamp(actual/(speed*.90));s.run=['pursuit','flee','breach'].includes(d.mode)?s.moving:0;
                }
                if(changed&&d.mode==='stalk')events.push({kind:'stalk',id:r.id,target:d.related});
                if(changed&&d.mode==='pursuit')events.push({kind:'pursuit',id:r.id,target:d.related});
            }
            accepted.set(r.id,s);
        }
        // Prevent duplicate contacts by multiple hunters within the same
        // tick; prey get a short escape window regardless of injury mode.
        const contacts=new Set();
        for(const e of effects.filter(e=>e.kind==='contact')){
            const s=engine.items.get(e.id);if(contacts.has(e.id)){e.health=0;e.stress=0;}else {contacts.add(e.id);if(s){s.cooldown=Math.max(s.cooldown,tick+30);s.event='ESCAPING ENCOUNTER';s.eventUntil=tick+7;}}
        }
        // Re-use the existing immutable decision snapshot as one previous
        // collision-checked movement segment. Never include it in a save.
        stepMarine(engine,records,old,tick);stepFlight(engine,records,old,tick,prefs);
        engine.previous=engine.time===tick-1?{time:engine.time,items:old}:null;
        engine.time=tick;
        return {effects,events};
    }
    function pose(engine,r,seconds,ground,allowHistory=false){
        if(!groundAnimal(r)&&!r.marine&&!r.aviary)return null;
        // The camera may run ~150 ms behind the latest simulation tick.
        // Sample the retained previous segment rather than freezing at its
        // end while waiting for the next tick. All residents use one time.
        const history=allowHistory&&seconds<engine?.time&&engine.previous?.time===engine.time-1?engine.previous:null;
        const source=history||engine;
        const st=source?.items.get(r.id),s=st&&st.key===location(r)?st:fresh(r,Math.floor(seconds));
        // Easing position/stride from rest to rest every second caused a
        // rhythmic stop-start gait even when travel speed was unchanged.
        // Linear position and stride retain the exact swept collision path.
        // Posture and run/rest weights remain smoothly blended.
        const alpha=st?clamp(seconds-source.time):1,blend=smooth(alpha),lerp=(a,b,t=alpha)=>a+(b-a)*t;
        const x=lerp(s.px,s.x),z=lerp(s.pz,s.z),yaw=s.pyaw+Math.atan2(Math.sin(s.yaw-s.pyaw),Math.cos(s.yaw-s.pyaw))*alpha;
        const moving=lerp(s.pmoving,s.moving,blend),rest=lerp(s.prest,s.rest,blend),run=lerp(s.prun,s.run,blend);
        if(r.aviary){const y=lerp(s.py,s.y),fold=y<=landingHeight(r)+.14?1:clamp((flightRadius(r)+1.3-y)/Math.max(.1,flightRadius(r)+1.3-landingHeight(r))),pitch=lerp(s.ppitch,s.pitch,blend)*(1-fold),landed=y<=landingHeight(r)+.14;
            return {x,y,z,yaw,pitch,heading:Math.cos(yaw),aviary:true,airborne:!landed,aquatic:false,wingFold:fold,glide:r.type!=='insect_flyer'&&s.waypoint%3!==1?1:0,moving,stride:lerp(s.pstride,s.stride),phase:hash(r.id)%6283/1000,action:landed&&s.mode==='feed'?'feed':landed?'rest':'fly',activity:s.mode==='courtship'?'COURTSHIP FLIGHT':landed?s.mode==='feed'?'FEEDING AT NEST':'RESTING AT NEST':s.mode==='shelter'?'RETURNING TO NEST':pitch>.1?'CLIMBING':pitch<-.1?'DESCENDING':s.waypoint%3!==1&&r.type!=='insect_flyer'?'SOARING':'FLYING',terrainZone:5,energy:Math.round(s.energy),collisionRadius:flightRadius(r)};}
        if(r.marine){const pitch=lerp(s.ppitch,s.pitch,blend);return {x,y:lerp(s.py,s.y),z,yaw,pitch,heading:Math.cos(yaw),airborne:false,aquatic:true,submerged:true,swimBlend:1,moving,stride:lerp(s.pstride,s.stride),phase:hash(r.id)%6283/1000,action:s.mode==='feed'?'feed':'swim',activity:s.mode==='courtship'?'COURTSHIP · SWIMMING TO PARTNER':s.mode==='feed'?'FEEDING · RATION':moving<.03?'HOLDING POSITION':pitch>.08?'ASCENDING':pitch<-.08?'DIVING':'CRUISING',terrainZone:6,energy:Math.round(s.energy),collisionRadius:marineRadius(r)};}
        if(r.shore){
            const p=WetlandHabitat.transition(r.shore,x,z,body(r)),inWater=p.waterDepth>.08,hold=holding.has(s.mode),act=inWater?p.action:hold?modeAction[s.mode]:moving<.03?'alert':'walk';
            const label=s.mode==='courtship'?'COURTSHIP · '+(inWater?p.action.toUpperCase():'BANK'):s.mode==='fish'?'FISHING · BANK STRIKE':s.mode==='fishseek'?'SEEKING FISH · '+(inWater?p.action.toUpperCase():'SHORELINE'):inWater?(p.swimBlend>.82?'SWIMMING · TAIL PROPULSION':'WADING THE SHALLOWS'):activity[s.mode];
            return {...p,x,z,yaw,heading:Math.cos(yaw),airborne:false,aquatic:p.swimBlend>.5,amphibious:true,moving,runBlend:inWater?0:run,restBlend:inWater?0:rest,stride:lerp(s.pstride,s.stride),phase:hash(r.id)%6283/1000,action:act,activity:label,terrainZone:r.zone,groundHeight:(_,X,Z)=>WetlandHabitat.bed(r.shore,X,Z),interaction:s.mode,relatedId:s.related,thirst:Math.round(s.thirst),energy:Math.round(s.energy),collisionRadius:footprint(r)};
        }
        return {x,y:ground(r.zone,x,z)+.08,z,yaw,heading:Math.cos(yaw),airborne:false,aquatic:false,moving,runBlend:run,restBlend:rest,stride:lerp(s.pstride,s.stride),phase:hash(r.id)%6283/1000,
            action:moving<.03&&!holding.has(s.mode)?'alert':modeAction[s.mode],activity:s.mode==='courtship'&&moving<.03?'COURTSHIP · HOLDING NEAR PARTNER':moving<.03&&!holding.has(s.mode)?activity[s.mode]+' · WAITING FOR CLEAR PATH':activity[s.mode],postureBlend:s.mode==='stalk'?moving:0,terrainZone:r.zone,groundHeight:ground,interaction:s.mode,relatedId:s.related,thirst:Math.round(s.thirst),energy:Math.round(s.energy),site:['drink','graze','feed'].includes(s.mode)?s.mode:null,siteProgress:clamp(((source?.time??seconds)-s.since)/Math.max(1,s.until-s.since)),collisionRadius:footprint(r)};
    }
    function exportState(engine){
        return engine?{time:engine.time,items:[...engine.items.values()].sort((a,b)=>a.id-b.id).map(s=>({...s}))}:null;
    }
    function restore(value,records,tick){
        const engine=create(tick);if(value==null)return sync(engine,records,tick);
        if(!value||!Number.isSafeInteger(value.time)||value.time<0||value.time>tick||!Array.isArray(value.items)||value.items.length>240)throw Error('Invalid ecology state.');
        const ids=new Set(),lookup=new Map(records.filter(r=>groundAnimal(r)||r.marine||r.aviary).map(r=>[r.id,r]));
        const numeric=['x','z','yaw','px','pz','pyaw','stride','pstride','since','until','cooldown','targetId','related','thirst','energy','rest','prest','moving','pmoving','run','prun','eventUntil'];
        for(const s of value.items){
            const r=lookup.get(s?.id);
            if(!s||!Number.isSafeInteger(s.id)||ids.has(s.id)||!states.includes(s.mode)||numeric.some(k=>!Number.isFinite(s[k]))||typeof s.ration!=='boolean'||typeof s.key!=='string'||typeof s.event!=='string'||s.event.length>80||s.thirst<0||s.thirst>100||s.energy<0||s.energy>100||['rest','prest','moving','pmoving','run','prun'].some(k=>s[k]<0||s[k]>1)||s.stride<0||s.pstride<0||s.since<0||s.since>tick||s.until<0||s.until>tick+60||s.cooldown<0||s.cooldown>tick+60)throw Error('Invalid ecology individual.');
            ids.add(s.id);
            if(!r||s.key!==location(r))continue; // transfer or old archive
            if((r.marine||r.aviary)&&(['y','py','pitch','ppitch','waypoint','goalSince'].some(k=>!Number.isFinite(s[k]))||!Number.isSafeInteger(s.waypoint)||s.waypoint<0||!Number.isSafeInteger(s.goalSince)||s.goalSince<0||s.goalSince>tick||Math.abs(s.pitch)>.35||Math.abs(s.ppitch)>.35))throw Error('Invalid volumetric ecology individual.');
            const validPosition=p=>r.marine?Math.abs(p.x)<=r.marine.half&&Math.abs(p.z)<=r.marine.half&&p.y>=-r.marine.depth&&p.y<=0:r.aviary?Math.abs(p.x)<=r.aviary.half&&Math.abs(p.z)<=r.aviary.half&&p.y>=0&&p.y<=r.aviary.height:r.navigation?r.navigation.inside(p):r.corridor?inBounds(r,p):Math.hypot(p.x,p.z)<=radius(r.zone);
            if(!validPosition(s)||!validPosition({x:s.px,y:s.py,z:s.pz})||Math.abs(s.yaw)>Math.PI*4||Math.abs(s.pyaw)>Math.PI*4)throw Error('Invalid ecology position.');
            engine.items.set(s.id,Object.fromEntries(Object.keys(fresh(r,tick)).map(k=>[k,s[k]])));
        }
        return sync(engine,records,tick);
    }
    return {solidsFor,sitesFor,flightRadius,flightNests,flightClear,flightInside,landingHeight,marineRadius,marineSweep,marineClear,marineInside,defaults,presets,settings,groundAnimal,clearance,sites,radius,inBounds,findVacancy,footprint,adultRadii,obstacles,sweptDistance,clearPath,safeMove,centerLimit,create,sync,requestRation,step,pose,exportState,restore};
})();
