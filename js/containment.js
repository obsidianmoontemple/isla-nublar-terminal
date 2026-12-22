// v9.8 Original fictional park emergency simulation. The security state
// owns actual locations, the ecology engine owns every animal trajectory.
// No camera, timer callback or payment can independently resolve an incident.
const Containment=(()=>{
    const E=Ecology,B=CreatureBehavior,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=(v,l=0,h=100)=>Math.max(l,Math.min(h,v));
    const phases=['depart','outbound','inbound','loose','secured','return-depart','return-outbound','return-inbound'];
    const frequencies=['off','low','normal','high'],defaults=Object.freeze({frequency:'off',mortality:false});
    const labels={depart:'ESCAPING TO GATE',outbound:'CROSSING HOME GATE',inbound:'ENTERING NEIGHBORING RESERVE',loose:'ASSET AT LARGE',secured:'ASSET SECURED · RECOVERY HOLD','return-depart':'GUIDED RETURN TO GATE','return-outbound':'RETURNING THROUGH GATE','return-inbound':'RETURNING TO HOME RESERVE'};
    const key=(z,p)=>z+'|'+p;
    const hash=v=>{let h=2166136261;for(const c of String(v))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
    const create=()=>({options:{...defaults},incident:null,condition:Object.create(null),history:[],casualties:[],nextId:1,recovered:0,losses:0,lastAuto:0});
    const eligible=r=>E.groundAnimal(r);
    function settings(v){if(v==null)return {...defaults};if(typeof v!=='object'||Array.isArray(v)||!frequencies.includes(v.frequency)||typeof v.mortality!=='boolean')throw Error('Invalid containment settings.');return {frequency:v.frequency,mortality:v.mortality};}
    const actual=(state,r)=>state?.incident?.animalId===r.id?state.incident.pad:r.paddock;
    const status=(state,r)=>state?.incident?.animalId===r.id?labels[state.incident.phase]:null;
    const integrity=(state,z,p)=>state?.condition[key(z,p)]??100;
    const gateHalf=10;
    // Clearance band includes the largest rig envelopes and canopy/rock reach.
    function corridorClearance(zone,x,z){return zone===5||zone===6||Math.abs(x)<E.radius(zone)-8?Infinity:Math.abs(z);}
    const portal=r=>B.reserve(r.zone).extent;
    const approach=r=>E.centerLimit(r)-.8;
    function control(i,r){
        const returning=i.phase.startsWith('return-'),sign=returning?-i.sign:i.sign,mode=returning?'guided':'breach';
        if(i.phase==='loose')return {};
        if(i.phase==='secured')return {control:{mode:'secure'}};
        if(i.phase.endsWith('depart'))return {corridor:sign,control:{mode,goal:{x:sign*approach(r),z:0}}};
        if(i.phase.endsWith('outbound'))return {corridor:sign,control:{mode,goal:{x:sign*portal(r),z:0}}};
        if(i.phase.endsWith('inbound'))return {corridor:-sign,control:{mode,goal:{x:-sign*approach(r),z:0}},spawn:{x:-sign*portal(r),z:0}};
        return {};
    }
    function effective(state,r){
        const i=state?.incident;if(!i||i.animalId!==r.id)return r;
        return {...r,paddock:i.pad,incident:!i.drill,drill:i.drill,...control(i,r)};
    }
    const records=(state,rs)=>rs.map(r=>effective(state,r));
    function gates(state,z,p){
        const i=state?.incident;if(!i||i.zone!==z)return {east:false,west:false};
        const home=p===i.home,dest=p===i.dest;
        return {east:home&&i.sign===1||dest&&i.sign===-1,west:home&&i.sign===-1||dest&&i.sign===1};
    }
    function start(state,r,pads,tick,drill=false){
        if(state.incident||!eligible(r)||!r||!Array.isArray(pads)||pads.length<2)return false;
        const idx=pads.indexOf(r.paddock);if(idx<0)return false;
        const next=idx+1<pads.length?idx+1:idx-1,sign=next>idx?1:-1,dest=pads[next];
        state.incident={id:state.nextId++,animalId:r.id,speciesId:r.speciesId,zone:r.zone,home:r.paddock,dest,sign,phase:'depart',pad:r.paddock,started:tick,phaseSince:tick,securedUntil:0,drill:Boolean(drill),team:null};
        if(!drill)state.condition[key(r.zone,r.paddock)]=Math.min(45,integrity(state,r.zone,r.paddock));
        return true;
    }
    function repair(state,z,p){
        if(state.incident?.zone===z&&[state.incident.home,state.incident.dest].includes(p))return false;
        state.condition[key(z,p)]=100;return true;
    }
    function auto(state,rs,pads,tick,voltages,baseline){
        if(state.options.frequency==='off'||state.incident||tick-state.lastAuto<30)return null;
        state.lastAuto=tick;const rate={low:1,normal:2,high:4}[state.options.frequency],groups=new Map();
        for(const r of rs.filter(eligible)){const k=key(r.zone,r.paddock);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
        for(const [k,group] of [...groups].sort((a,b)=>a[0].localeCompare(b[0]))){
            const worst=[...group].sort((a,b)=>b.stress-a.stress||a.id-b.id)[0];
            const power=Math.max(1,(voltages?.[worst.zone]||1)/(baseline?.[worst.zone]||1));
            const wear=Math.max(1,Math.round((1+(worst.stress>=55?4:0)+(worst.hunger>=80?2:0))*rate/power));
            state.condition[k]=clamp(integrity(state,worst.zone,worst.paddock)-wear);
            // Threshold and stress influence events rather than an arbitrary
            // teleport. Frequency off leaves existing active missions intact.
            const risk=state.condition[k]<=45||(worst.stress>=75&&hash(worst.id+'|'+tick)%100<rate*7&&state.condition[k]<85);
            if(risk&&start(state,worst,pads[worst.zone],tick,false))return worst.id;
        }
        return null;
    }
    const teamRecord=i=>({id:1000000+i.id,speciesId:0,size:.18,maturity:1,zone:i.zone,paddock:i.dest});
    function teamNeighbors(i,rs,engine){
        return rs.filter(r=>r.zone===i.zone&&r.paddock===i.dest&&engine.items.has(r.id)).map(r=>{const s=engine.items.get(r.id);return {start:{x:s.px,z:s.pz},end:s,radius:E.footprint(r)};});
    }
    function spawnTeam(i,rs,engine){
        const r=teamRecord(i),neighbors=teamNeighbors(i,rs,engine).map(n=>({...n,start:n.end})),solids=E.obstacles(i.zone,i.dest),p={x:-i.sign*(E.centerLimit(r)-4),z:9*i.sign};
        const pos=E.findVacancy(r,p,neighbors,solids);
        if(!pos)return null;
        return {pad:i.dest,x:pos.x,z:pos.z,px:pos.x,pz:pos.z,yaw:i.sign===1?0:Math.PI,progress:0,staged:false};
    }
    function dispatch(state){
        const i=state.incident;if(!i||i.team||i.phase.startsWith('return-')||i.phase==='secured')return false;
        i.team={pad:i.dest,x:0,z:0,px:0,pz:0,yaw:0,progress:0,staged:true};return true;
    }
    function blockers(state){
        const i=state.incident,t=i?.team,tr=new Map();
        if(t&&!t.staged&&['loose','secured','return-depart'].includes(i.phase))
            tr.set(key(i.zone,i.dest),[{id:'response-rover',x:t.x,z:t.z,radius:E.footprint(teamRecord(i))}]);
        return tr;
    }
    function teamPose(state,z,p,seconds,tick,ground){
        const i=state?.incident,t=i?.team;
        if(!t||t.staged||i.zone!==z||t.pad!==p||!['loose','secured','return-depart'].includes(i.phase))return null;
        let a=clamp(seconds-tick,0,1);a=a*a*(3-2*a);const x=t.px+(t.x-t.px)*a,zz=t.pz+(t.z-t.pz)*a;
        return {x,y:ground(z,x,zz)+.05,z:zz,yaw:t.yaw,activity:i.phase==='loose'?'RESPONSE TEAM · SEARCHING':i.phase==='secured'?'RESPONSE TEAM · RECOVERY HOLD':'RESPONSE TEAM · ESCORT',progress:t.progress};
    }
    function change(i,phase,tick){i.phase=phase;i.phaseSince=tick;}
    function archive(state,i,outcome,tick){
        state.history.unshift({id:i.id,animalId:i.animalId,speciesId:i.speciesId,zone:i.zone,home:i.home,dest:i.dest,started:i.started,ended:tick,outcome,drill:i.drill});
        state.history=state.history.slice(0,24);
        if(outcome==='recovered')state.recovered++;
        state.incident=null;
    }
    function recordDeath(state,r,tick,cause){
        state.losses++;state.casualties.unshift({id:r.id,speciesId:r.speciesId,tick,cause:cause==='counter'?'counter':'encounter'});state.casualties=state.casualties.slice(0,120);
        if(state.incident?.animalId===r.id)archive(state,state.incident,'lost',tick);
    }
    function moveTeam(i,rs,engine,tick,events){
        if(!i.team)return;
        if(i.team.staged){const t=spawnTeam(i,rs,engine);if(!t)return;i.team=t;events.push({kind:'team-arrived',id:i.animalId});}
        const r=teamRecord(i),t=i.team,animal=rs.find(r=>r.id===i.animalId),p=engine.items.get(i.animalId);
        if(!animal||!p)return;
        const solids=E.obstacles(i.zone,i.dest),neighbors=teamNeighbors(i,rs,engine);
        const at={x:t.x,z:t.z},endNeighbors=neighbors.map(n=>({...n,start:n.end}));
        // Growth/migration can invalidate a previously parked vehicle. Only
        // repair that exceptional placement; normal movement is swept.
        if(!E.clearPath(r,at,at,endNeighbors,solids)){
            const safe=E.findVacancy(r,at,endNeighbors,solids);if(!safe)return;Object.assign(t,{x:safe.x,z:safe.z,px:safe.x,pz:safe.z,progress:i.phase==='loose'?0:t.progress});return;
        }
        const reach=E.footprint(animal)+E.footprint(r)+3.5,d=dist(t,p),ratio=d>reach-1?(d-reach+1)/Math.max(.001,d):0;
        const goal={x:t.x+(p.x-t.x)*ratio,z:t.z+(p.z-t.z)*ratio};
        t.px=t.x;t.pz=t.z;
        if(i.phase!=='secured'){
            const next=E.safeMove(r,t,goal,3.3,neighbors,solids);
            if(dist(t,next)>.01)t.yaw=Math.atan2(-(next.z-t.z),next.x-t.x);
            t.x=next.x;t.z=next.z;
        }
        if(i.phase!=='loose')return;
        // Capturing requires actual proximity and an unobstructed path
        // from response vehicle to specimen for three consecutive park ticks.
        const clear=solids.every(o=>E.sweptDistance(t,p,o,o)>o.radius+.15);
        t.progress=dist(t,p)<=reach&&clear?Math.min(3,t.progress+1):0;
        if(t.progress>=3){change(i,'secured',tick);i.securedUntil=tick+6;events.push({kind:'secured',id:i.animalId});}
    }
    function advance(state,engine,base,tick){
        const i=state.incident,events=[];if(!i)return events;
        const raw=base.find(r=>r.id===i.animalId),r=raw&&effective(state,raw),s=engine.items.get(i.animalId);
        if(!r||!s)return events;
        const close=control(i,r).control?.goal;
        if(i.phase==='depart'&&close&&dist(s,close)<.25){change(i,'outbound',tick);events.push({kind:'gate',id:i.animalId});}
        else if(i.phase==='outbound'&&close&&dist(s,close)<.25){i.pad=i.dest;change(i,'inbound',tick);events.push({kind:'crossed',id:i.animalId});}
        else if(i.phase==='inbound'&&close&&dist(s,close)<.25){change(i,'loose',tick);events.push({kind:'loose',id:i.animalId});}
        else if(i.phase==='loose')moveTeam(i,records(state,base),engine,tick,events);
        else if(i.phase==='secured'){
            if(tick>=i.securedUntil){change(i,'return-depart',tick);events.push({kind:'returning',id:i.animalId});}
        }else if(i.phase==='return-depart'){
            if(close&&dist(s,close)<.25){change(i,'return-outbound',tick);events.push({kind:'return-gate',id:i.animalId});}
            else moveTeam(i,records(state,base),engine,tick,events);
        }else if(i.phase==='return-outbound'&&close&&dist(s,close)<.25){i.pad=i.home;change(i,'return-inbound',tick);events.push({kind:'home-gate',id:i.animalId});}
        else if(i.phase==='return-inbound'&&close&&dist(s,close)<.25){archive(state,i,'recovered',tick);events.push({kind:'recovered',id:i.animalId});}
        // Update location at the portal only; a new local coordinate is the
        // mirrored entry to the adjacent scene, not a return-to-home teleport.
        if(events.some(e=>['crossed','home-gate','loose','returning','recovered'].includes(e.kind))){
            E.sync(engine,records(state,base),tick);
            const moved=engine.items.get(i.animalId);
            if(moved&&moved!==s)for(const k of ['thirst','energy','ration','cooldown','stride','pstride'])moved[k]=s[k];
        }
        return events;
    }
    function tick(state,engine,base,pads,tick,prefs,voltages,baseline){
        if(tick<=engine.time)return {effects:[],events:[],securityEvents:[],changed:false};
        const id=auto(state,base,pads,tick,voltages,baseline),rs=records(state,base);
        const result=E.step(engine,rs,tick,prefs,blockers(state)),events=advance(state,engine,base,tick);
        if(id)events.unshift({kind:'alert',id});
        return {...result,securityEvents:events,changed:events.length>0||Boolean(state.incident)};
    }
    function exportState(s){return s?JSON.parse(JSON.stringify(s)):null;}
    function restore(value,base,pads,tick,knownSpecies,nextAnimalId=1000000){
        const out=create();if(value==null)return out;
        const bad=()=>{throw Error('Invalid containment archive.');};
        const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
        if(!value||typeof value!=='object'||Array.isArray(value)||!value.options||!integer(value.nextId,1,1000000)||!integer(value.recovered,0,1000000)||!integer(value.losses,0,1000000)||!integer(value.lastAuto,0,tick)||!value.condition||typeof value.condition!=='object'||Array.isArray(value.condition)||!Array.isArray(value.history)||value.history.length>24||!Array.isArray(value.casualties)||value.casualties.length>120)bad();
        out.options=settings(value.options);out.nextId=value.nextId;out.recovered=value.recovered;out.losses=value.losses;out.lastAuto=value.lastAuto;
        const allowed=new Set(pads.flatMap((p,z)=>p.map(v=>key(z,v))));
        for(const [k,v] of Object.entries(value.condition)){if(!allowed.has(k)||!integer(v,0,100))bad();out.condition[k]=v;}
        function validPair(i){return i&&integer(i.id,1,out.nextId-1)&&integer(i.animalId,1,nextAnimalId-1)&&knownSpecies(i.speciesId)&&integer(i.zone,0,7)&&i.zone!==5&&i.zone!==6&&pads[i.zone]?.includes(i.home)&&pads[i.zone]?.includes(i.dest)&&Math.abs(pads[i.zone].indexOf(i.home)-pads[i.zone].indexOf(i.dest))===1&&integer(i.started,0,tick)&&typeof i.drill==='boolean';}
        const ids=new Set();for(const i of value.history){if(!validPair(i)||ids.has(i.id)||!integer(i.ended,i.started,tick)||!['recovered','lost'].includes(i.outcome))bad();ids.add(i.id);out.history.push({id:i.id,animalId:i.animalId,speciesId:i.speciesId,zone:i.zone,home:i.home,dest:i.dest,started:i.started,ended:i.ended,outcome:i.outcome,drill:i.drill});}
        const deaths=new Set();for(const d of value.casualties){if(!d||!integer(d.id,1,nextAnimalId-1)||deaths.has(d.id)||base.some(r=>r.id===d.id)||!knownSpecies(d.speciesId)||!integer(d.tick,0,tick)||!['counter','encounter'].includes(d.cause))bad();deaths.add(d.id);out.casualties.push({id:d.id,speciesId:d.speciesId,tick:d.tick,cause:d.cause});}
        if(value.incident!==null){
            const i=value.incident,r=base.find(r=>r.id===i?.animalId);
            if(!validPair(i)||ids.has(i.id)||!r||r.speciesId!==i.speciesId||r.zone!==i.zone||r.paddock!==i.home||i.sign!==Math.sign(pads[i.zone].indexOf(i.dest)-pads[i.zone].indexOf(i.home))||!phases.includes(i.phase)||!integer(i.phaseSince,i.started,tick)||!integer(i.securedUntil,0,tick+10))bad();
            const inHome=['depart','outbound','return-inbound'].includes(i.phase);if(i.pad!==(inHome?i.home:i.dest))bad();
            let team=null;if(i.team!==null){const t=i.team;if(!t||t.pad!==i.dest||typeof t.staged!=='boolean'||!integer(t.progress,0,3)||['x','z','px','pz','yaw'].some(k=>!Number.isFinite(t[k]))||Math.abs(t.yaw)>Math.PI*2||Math.hypot(t.x,t.z)>E.radius(i.zone)||Math.hypot(t.px,t.pz)>E.radius(i.zone))bad();team={pad:t.pad,x:t.x,z:t.z,px:t.px,pz:t.pz,yaw:t.yaw,progress:t.progress,staged:t.staged};}
            if(['secured','return-depart','return-outbound','return-inbound'].includes(i.phase)&&(!team||team.staged||team.progress!==3))bad();
            out.incident={id:i.id,animalId:i.animalId,speciesId:i.speciesId,zone:i.zone,home:i.home,dest:i.dest,sign:i.sign,phase:i.phase,pad:i.pad,started:i.started,phaseSince:i.phaseSince,securedUntil:i.securedUntil,drill:i.drill,team};
        }
        return out;
    }
    return {create,settings,defaults,labels,eligible,actual,status,integrity,gateHalf,corridorClearance,gates,records,effective,start,repair,dispatch,blockers,teamPose,tick,recordDeath,exportState,restore};
})();
