// v9.8 Original fictional park emergency simulation. The security state
// owns actual locations, the ecology engine owns every animal trajectory.
// No camera, timer callback or payment can independently resolve an incident.
const Containment=(()=>{
    const E=Ecology,B=CreatureBehavior,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=(v,l=0,h=100)=>Math.max(l,Math.min(h,v));
    const phases=['depart','outbound','inbound','loose','secured','return-depart','return-outbound','return-inbound'];
    const frequencies=['off','low','normal','high'],defaults=Object.freeze({frequency:'off',mortality:false,humanInjuries:false,humanMortality:false});
    const labels={depart:'ESCAPING TO GATE',outbound:'CROSSING HOME GATE',inbound:'ENTERING NEIGHBORING RESERVE',loose:'ASSET AT LARGE',secured:'ASSET SECURED · RECOVERY HOLD','return-depart':'GUIDED RETURN TO GATE','return-outbound':'RETURNING THROUGH GATE','return-inbound':'RETURNING TO HOME RESERVE'};
    const key=(z,p)=>z+'|'+p;
    const hash=v=>{let h=2166136261;for(const c of String(v))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
    const create=()=>({options:{...defaults},incident:null,condition:Object.create(null),history:[],casualties:[],nextId:1,recovered:0,losses:0,lastAuto:0,humanInjuries:0,humanLosses:0});
    const eligible=r=>E.groundAnimal(r);
    function settings(v){if(v==null)return {...defaults};if(typeof v!=='object'||Array.isArray(v)||!frequencies.includes(v.frequency)||typeof v.mortality!=='boolean')throw Error('Invalid containment settings.');if(['humanInjuries','humanMortality'].some(k=>v[k]!==undefined&&typeof v[k]!=='boolean'))throw Error('Invalid ranger safety settings.');return {frequency:v.frequency,mortality:v.mortality,humanInjuries:v.humanInjuries===true,humanMortality:v.humanMortality===true};}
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
        const i=state?.incident;if(!i)return r;
        // The existing field-recovery scenario uses its own staged terrain and
        // gate lanes, not the player's arbitrary polygon. Suspend polygon
        // navigation for involved paddocks only, for the duration of recovery.
        if(i.animalId!==r.id)return (r.navigation||r.shore)&&r.zone===i.zone&&[i.home,i.dest].includes(r.paddock)?{...r,navigation:null,shore:null}:r;
        return {...r,navigation:null,shore:null,paddock:i.pad,incident:!i.drill,drill:i.drill,...control(i,r)};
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
        state.incident={id:state.nextId++,animalId:r.id,speciesId:r.speciesId,zone:r.zone,home:r.paddock,dest,sign,phase:'depart',pad:r.paddock,started:tick,phaseSince:tick,securedUntil:0,drill:Boolean(drill),team:null,search:newSearch()};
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
    const sectorNames=['NW · Ridge','N · North trail','NE · High ground','W · West trail','Central meadow','E · East trail','SW · Lowland','S · South trail','SE · Far bank'];
    const captureTicks=6,validSector=n=>Number.isInteger(n)&&n>=0&&n<9;
    function newSearch(mode='auto'){return {mode,waypoint:-1,goalX:0,goalZ:0,command:'hold',clue:-1,clueTick:0,visible:false,ready:false,authorized:false,scanAt:-99,scanRequest:false,visits:0,patrol:0,effort:0,health:100,exposure:0,injuryAt:-99,injured:false};}
    function sectorOf(zone,p){const r=E.radius(zone)*.27,col=p.x<-r?0:p.x>r?2:1,row=p.z<-r?0:p.z>r?2:1;return row*3+col;}
    function sectorGoal(zone,n){const d=E.radius(zone)*.53;return {x:(n%3-1)*d,z:(Math.floor(n/3)-1)*d};}
    const teamRecord=i=>({id:1000000+i.id,speciesId:0,size:i.search?.mode==='manual'?.16:.18,maturity:1,zone:i.zone,paddock:i.dest});
    function teamNeighbors(i,rs,engine){
        return rs.filter(r=>r.zone===i.zone&&r.paddock===i.dest&&engine.items.has(r.id)).map(r=>{const s=engine.items.get(r.id);return {start:{x:s.px,z:s.pz},end:s,radius:E.footprint(r)};});
    }
    function spawnTeam(i,rs,engine){
        const r=teamRecord(i),neighbors=teamNeighbors(i,rs,engine).map(n=>({...n,start:n.end})),solids=E.obstacles(i.zone,i.dest),p={x:i.sign*(E.centerLimit(r)-4),z:-9*i.sign};
        const pos=E.findVacancy(r,p,neighbors,solids);if(!pos)return null;
        return {pad:i.dest,x:pos.x,z:pos.z,px:pos.x,pz:pos.z,yaw:i.sign===1?Math.PI:0,progress:0,staged:false};
    }
    function dispatch(state,mode='auto'){
        const i=state.incident;if(!i||i.team||i.phase.startsWith('return-')||i.phase==='secured'||!['auto','manual'].includes(mode))return false;
        const old=i.search||newSearch(),s=i.search=newSearch(mode);s.clue=old.clue;s.clueTick=old.clueTick;s.effort=old.effort;
        s.command=mode==='auto'?'search':'hold';
        i.team={pad:i.dest,x:0,z:0,px:0,pz:0,yaw:0,progress:0,staged:true};return true;
    }
    const fieldReady=state=>state?.incident?.phase==='loose'&&state.incident.team&&!state.incident.team.staged&&state.incident.search?.mode==='manual';
    function waypoint(state,n){if(!fieldReady(state)||!validSector(n))return false;const s=state.incident.search;s.command='search';s.waypoint=n;s.authorized=false;state.incident.team.progress=0;return true;}
    function steer(state,dx,dz){if(!fieldReady(state)||!Number.isInteger(dx)||!Number.isInteger(dz)||Math.abs(dx)+Math.abs(dz)!==1)return false;
        const i=state.incident,s=i.search,t=i.team,lim=E.centerLimit(teamRecord(i)),x=t.x+dx*8,z=t.z+dz*8,len=Math.hypot(x,z),scale=len>lim?lim/len:1;
        s.goalX=x*scale;s.goalZ=z*scale;s.command='steer';s.waypoint=-1;s.authorized=false;t.progress=0;return true;}
    function scan(state,tick){if(!fieldReady(state))return false;const s=state.incident.search;if(tick-s.scanAt<12||s.scanRequest)return false;s.scanRequest=true;return true;}
    function follow(state){if(!fieldReady(state)||!state.incident.search.visible||state.incident.search.authorized||state.incident.search.command==='follow')return false;state.incident.search.command='follow';state.incident.search.authorized=false;return true;}
    function hold(state){if(!fieldReady(state))return false;const s=state.incident.search;s.command='hold';s.authorized=false;state.incident.team.progress=0;return true;}
    function authorize(state){if(!fieldReady(state)||!state.incident.search.ready)return false;const s=state.incident.search;s.authorized=true;s.command='follow';return true;}
    function fieldReport(state,tick){const i=state?.incident,s=i?.search,t=i?.team;if(!i||!s)return null;return {mode:s.mode,teamSector:t&&!t.staged?sectorOf(i.zone,t):-1,waypoint:s.waypoint,command:s.command,clue:s.clue,age:s.clue<0?null:Math.max(0,tick-s.clueTick),visible:s.visible,ready:s.ready,authorized:s.authorized,visits:s.visits,scanReady:!!t&&!t.staged&&tick-s.scanAt>=12&&!s.scanRequest,progress:t?.progress||0,required:captureTicks,health:s.health,injured:s.injured,exertion:s.effort>=36?'Tired':s.effort>=17?'Winded':'Alert'};}
    function blockers(state){
        const i=state.incident,t=i?.team,tr=new Map();
        if(t&&!t.staged&&['loose','secured','return-depart'].includes(i.phase))
            tr.set(key(i.zone,i.dest),[{id:'response-rover',x:t.x,z:t.z,radius:E.footprint(teamRecord(i))}]);
        return tr;
    }
    function teamPose(state,z,p,seconds,tick,ground){
        const i=state?.incident,t=i?.team;
        if(!t||t.staged||i.zone!==z||t.pad!==p||!['loose','secured','return-depart'].includes(i.phase))return null;
        const a=clamp(seconds-tick,0,1);const x=t.px+(t.x-t.px)*a,zz=t.pz+(t.z-t.pz)*a;
        return {x,y:ground(z,x,zz)+.05,z:zz,yaw:t.yaw,activity:i.phase==='loose'?(i.search?.visible?'FIELD TEAM · CONTACT':'FIELD TEAM · SEARCHING'):i.phase==='secured'?'FIELD TEAM · RECOVERY HOLD':'FIELD TEAM · ESCORT',progress:t.progress,mode:i.search?.mode||'auto',moving:dist(t,{x:t.px,z:t.pz})>.05,phase:seconds*7};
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
    const sightRange=z=>[19,23,24,19,18,0,0,21][z]||19;
    function sightLine(i,t,p,solids){return dist(t,p)<=sightRange(i.zone)&&solids.every(o=>E.sweptDistance(t,p,o,o)>o.radius+.18);}
    const patrolOrder=[0,1,2,5,8,7,6,3,4];
    function pickPatrol(i,t){const s=i.search;for(let k=0;k<9;k++){const n=patrolOrder[(s.patrol++ + i.id*3)%9];if(n!==sectorOf(i.zone,t))return n;}return 4;}
    function prepareEvasion(i,rs,engine){
        const t=i?.team,s=i?.search;if(i?.phase!=='loose'||!t||t.staged||!s)return null;
        const r=rs.find(q=>q.id===i.animalId),p=engine.items.get(i.animalId);if(!r||!p)return null;
        const d=dist(t,p);
        if(d>22)return null;
        if(s.effort>=36){if(d<19)r.control={mode:'hide'};return null;}
        // An alert animal runs away from the response team, taking an
        // alternate direction near the edge instead of pinning on the fence.
        const angle=Math.atan2(p.z-t.z,p.x-t.x),lim=E.centerLimit(r)-.25;
        const choices=[0,.6,-.6,1.1,-1.1,1.7,-1.7].map(off=>{let x=p.x+Math.cos(angle+off)*13,z=p.z+Math.sin(angle+off)*13;const len=Math.hypot(x,z);if(len>lim){x=x*lim/len;z=z*lim/len;}return {x,z};});
        const goal=choices.sort((a,b)=>(dist(b,t)+.6*dist(b,p))-(dist(a,t)+.6*dist(a,p)))[0];
        r.control={mode:'flee',goal};return {p:{x:p.x,z:p.z},id:r.id};
    }
    function moveTeam(i,rs,engine,tick,events,state){
        if(!i.team)return;const s=i.search||(i.search=newSearch());
        if(i.team.staged){const t=spawnTeam(i,rs,engine);if(!t)return;i.team=t;events.push({kind:'team-arrived',id:i.animalId});}
        const r=teamRecord(i),t=i.team,animal=rs.find(r=>r.id===i.animalId),p=engine.items.get(i.animalId);if(!animal||!p)return;
        const solids=E.obstacles(i.zone,i.dest),neighbors=teamNeighbors(i,rs,engine),at={x:t.x,z:t.z},endNeighbors=neighbors.map(n=>({...n,start:n.end}));
        if(!E.clearPath(r,at,at,endNeighbors,solids)){const safe=E.findVacancy(r,at,endNeighbors,solids);if(!safe)return;Object.assign(t,{x:safe.x,z:safe.z,px:safe.x,pz:safe.z});if(i.phase==='loose')t.progress=0;return;}
        const reach=E.footprint(animal)+E.footprint(r)+2.5;
        let goal=at;
        if(i.phase==='loose'){
            const visibleBefore=sightLine(i,t,p,solids);
            // Scans return only a coarse terrain sector; at most one reading
            // per cooldown, and blind scans may return nothing.
            const autoScan=s.mode==='auto'&&tick-s.scanAt>=12;
            if(autoScan||s.scanRequest){s.scanAt=tick;s.scanRequest=false;
                if(dist(t,p)<=E.radius(i.zone)*.83){s.clue=sectorOf(i.zone,p);s.clueTick=tick;events.push({kind:'trace',id:i.animalId});if(s.mode==='auto'&&s.clue!==sectorOf(i.zone,t))s.waypoint=s.clue;}
                else events.push({kind:'no-trace',id:i.animalId});
            }
            if(visibleBefore){s.clue=sectorOf(i.zone,p);s.clueTick=tick;if(s.mode==='auto')s.command='follow';}
            if(!visibleBefore&&s.command==='follow'){s.command=s.mode==='auto'?'search':'hold';s.authorized=false;t.progress=0;if(s.mode==='auto'&&s.clue!==sectorOf(i.zone,t))s.waypoint=s.clue;}
            if(s.command==='follow'&&visibleBefore){
                const d=dist(t,p),ratio=d>reach-.25?(d-reach+.25)/Math.max(.001,d):0;
                goal={x:t.x+(p.x-t.x)*ratio,z:t.z+(p.z-t.z)*ratio};
            }else if(s.command==='steer'){goal={x:s.goalX,z:s.goalZ};if(dist(t,goal)<=.3)s.command='hold';
            }else if(s.command==='search'){
                if(s.mode==='auto'&&!validSector(s.waypoint))s.waypoint=pickPatrol(i,t);
                if(validSector(s.waypoint)){
                    const aim=sectorGoal(i.zone,s.waypoint),safe=E.findVacancy(r,aim,[],solids)||aim;goal=safe;
                    if(dist(t,goal)<=2.1){s.visits++;events.push({kind:'searched',id:i.animalId});s.command=s.mode==='auto'?'search':'hold';s.waypoint=s.mode==='auto'?pickPatrol(i,t):-1;goal=at;}
                }
            }
        }else if(i.phase==='return-depart'){
            // Give the secured animal a clear path to its return gate.
            // Following at its capture distance can trap a large resident
            // between the rover, a rock and the fence. The team yields rather
            // than letting the animal pass through a solid response vehicle.
            const gate=control(i,animal).control?.goal,clearance=E.footprint(animal)+E.footprint(r)+2.5;
            if(gate&&E.sweptDistance(t,t,p,gate)<clearance){
                let best=-Infinity;for(let j=0;j<16;j++){const theta=j*Math.PI/8,lim=E.centerLimit(r)-.3;let x=t.x+Math.cos(theta)*10,z=t.z+Math.sin(theta)*10,len=Math.hypot(x,z);if(len>lim){x*=lim/len;z*=lim/len;}const q={x,z};
                    if(!E.clearPath(r,q,q,endNeighbors,solids))continue;
                    const value=E.sweptDistance(q,q,p,gate)+.2*dist(q,p)-.04*dist(t,q);if(value>best){best=value;goal=q;}
                }
            }
        }
        t.px=t.x;t.pz=t.z;
        if(i.phase!=='secured'){
            const next=E.safeMove(r,t,goal,s.mode==='manual'?2.4:2.75,neighbors,solids);
            if(dist(t,next)>.01)t.yaw=Math.atan2(-(next.z-t.z),next.x-t.x);t.x=next.x;t.z=next.z;
        }
        if(i.phase!=='loose')return;
        const visible=sightLine(i,t,p,solids),wasVisible=s.visible;s.visible=visible;
        if(visible){s.clue=sectorOf(i.zone,p);s.clueTick=tick;if(!wasVisible)events.push({kind:'sighting',id:i.animalId});}
        else if(wasVisible){events.push({kind:'lost-contact',id:i.animalId});}
        s.ready=visible&&dist(t,p)<=reach&&s.effort>=36;
        if(s.mode==='auto'&&s.ready)s.authorized=true;
        // This is game-only consequence modeling, not a real animal-handling
        // procedure: remaining close to an alert carnivore is a costly choice.
        const risk=!i.drill&&state.options.humanInjuries&&animal.diet==='Carnivore'&&s.effort<36&&visible&&dist(t,p)<=reach+2.2;
        s.exposure=risk?Math.min(4,s.exposure+1):0;
        if(s.exposure>=4&&tick-s.injuryAt>=12){s.exposure=0;s.injuryAt=tick;s.health=Math.max(0,s.health-(s.mode==='manual'?38:25));
            if(!s.injured){state.humanInjuries++;s.injured=true;}events.push({kind:'ranger-injury',id:i.animalId});
            if(s.health===0){if(state.options.humanMortality){state.humanLosses++;events.push({kind:'ranger-loss',id:i.animalId});}else events.push({kind:'medical-withdrawal',id:i.animalId});
                i.team=null;s.visible=false;s.ready=false;s.authorized=false;s.command='hold';return;}
        }
        if(s.ready&&s.authorized)t.progress=Math.min(captureTicks,t.progress+1);
        else {if(t.progress)events.push({kind:'recovery-interrupted',id:i.animalId});t.progress=0;if(!s.ready)s.authorized=false;}
        if(t.progress>=captureTicks){change(i,'secured',tick);i.securedUntil=tick+8;events.push({kind:'secured',id:i.animalId});}
    }
    function advance(state,engine,base,tick){
        const i=state.incident,events=[];if(!i)return events;
        const raw=base.find(r=>r.id===i.animalId),r=raw&&effective(state,raw),s=engine.items.get(i.animalId);
        if(!r||!s)return events;
        const close=control(i,r).control?.goal;
        if(i.phase==='depart'&&close&&dist(s,close)<.25){change(i,'outbound',tick);events.push({kind:'gate',id:i.animalId});}
        else if(i.phase==='outbound'&&close&&dist(s,close)<.25){i.pad=i.dest;change(i,'inbound',tick);events.push({kind:'crossed',id:i.animalId});}
        else if(i.phase==='inbound'&&close&&dist(s,close)<.25){change(i,'loose',tick);i.search??=newSearch();i.search.clue=sectorOf(i.zone,s);i.search.clueTick=tick;events.push({kind:'loose',id:i.animalId});}
        else if(i.phase==='loose')moveTeam(i,records(state,base),engine,tick,events,state);
        else if(i.phase==='secured'){
            if(tick>=i.securedUntil){change(i,'return-depart',tick);events.push({kind:'returning',id:i.animalId});}
        }else if(i.phase==='return-depart'){
            if(close&&dist(s,close)<.25){change(i,'return-outbound',tick);events.push({kind:'return-gate',id:i.animalId});}
            else moveTeam(i,records(state,base),engine,tick,events,state);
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
        const evasion=prepareEvasion(state.incident,rs,engine);
        const result=E.step(engine,rs,tick,prefs,blockers(state));
        if(evasion&&state.incident){const p=engine.items.get(evasion.id);if(p&&dist(p,evasion.p)>.15)state.incident.search.effort=Math.min(36,state.incident.search.effort+1);}
        const events=advance(state,engine,base,tick);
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
        for(const k of ['humanInjuries','humanLosses']){if(value[k]!==undefined&&!integer(value[k],0,1000000))bad();out[k]=value[k]||0;}
        const allowed=new Set(pads.flatMap((p,z)=>p.map(v=>key(z,v))));
        for(const [k,v] of Object.entries(value.condition)){if(!allowed.has(k)||!integer(v,0,100))bad();out.condition[k]=v;}
        function validPair(i){return i&&integer(i.id,1,out.nextId-1)&&integer(i.animalId,1,nextAnimalId-1)&&knownSpecies(i.speciesId)&&integer(i.zone,0,7)&&i.zone!==5&&i.zone!==6&&pads[i.zone]?.includes(i.home)&&pads[i.zone]?.includes(i.dest)&&Math.abs(pads[i.zone].indexOf(i.home)-pads[i.zone].indexOf(i.dest))===1&&integer(i.started,0,tick)&&typeof i.drill==='boolean';}
        const ids=new Set();for(const i of value.history){if(!validPair(i)||ids.has(i.id)||!integer(i.ended,i.started,tick)||!['recovered','lost'].includes(i.outcome))bad();ids.add(i.id);out.history.push({id:i.id,animalId:i.animalId,speciesId:i.speciesId,zone:i.zone,home:i.home,dest:i.dest,started:i.started,ended:i.ended,outcome:i.outcome,drill:i.drill});}
        const deaths=new Set();for(const d of value.casualties){if(!d||!integer(d.id,1,nextAnimalId-1)||deaths.has(d.id)||base.some(r=>r.id===d.id)||!knownSpecies(d.speciesId)||!integer(d.tick,0,tick)||!['counter','encounter'].includes(d.cause))bad();deaths.add(d.id);out.casualties.push({id:d.id,speciesId:d.speciesId,tick:d.tick,cause:d.cause});}
        if(value.incident!==null){
            const i=value.incident,r=base.find(r=>r.id===i?.animalId);
            if(!validPair(i)||ids.has(i.id)||!r||r.speciesId!==i.speciesId||r.zone!==i.zone||r.paddock!==i.home||i.sign!==Math.sign(pads[i.zone].indexOf(i.dest)-pads[i.zone].indexOf(i.home))||!phases.includes(i.phase)||!integer(i.phaseSince,i.started,tick)||!integer(i.securedUntil,0,tick+10))bad();
            const inHome=['depart','outbound','return-inbound'].includes(i.phase);if(i.pad!==(inHome?i.home:i.dest))bad();
            let team=null;if(i.team!==null){const t=i.team;if(!t||t.pad!==i.dest||typeof t.staged!=='boolean'||!integer(t.progress,0,captureTicks)||['x','z','px','pz','yaw'].some(k=>!Number.isFinite(t[k]))||Math.abs(t.yaw)>Math.PI*2||Math.hypot(t.x,t.z)>E.radius(i.zone)||Math.hypot(t.px,t.pz)>E.radius(i.zone))bad();team={pad:t.pad,x:t.x,z:t.z,px:t.px,pz:t.pz,yaw:t.yaw,progress:t.progress,staged:t.staged};}
            const search=newSearch();if(i.search!==undefined){
                const v=i.search;if(!v||!['auto','manual'].includes(v.mode)||!['hold','search','follow','steer'].includes(v.command)||!Number.isFinite(v.goalX)||!Number.isFinite(v.goalZ)||Math.hypot(v.goalX,v.goalZ)>E.radius(i.zone)+.0001||![-1,0,1,2,3,4,5,6,7,8].includes(v.waypoint)||![-1,0,1,2,3,4,5,6,7,8].includes(v.clue)||!integer(v.clueTick,0,tick)||!integer(v.scanAt,-99,tick)||!integer(v.visits,0,1000000)||!integer(v.patrol,0,1000000)||!integer(v.effort,0,36)||!integer(v.health,0,100)||!integer(v.exposure,0,4)||!integer(v.injuryAt,-99,tick)||['visible','ready','authorized','scanRequest','injured'].some(k=>typeof v[k]!=='boolean'))bad();
                Object.assign(search,Object.fromEntries(Object.keys(search).map(k=>[k,v[k]])));
            }else {search.command='search';if(team&&team.progress===3&&i.phase!=='loose')team.progress=captureTicks;if(team&&i.phase==='loose')team.progress=0;}
            if(['secured','return-depart','return-outbound','return-inbound'].includes(i.phase)&&(!team||team.staged||team.progress!==captureTicks))bad();
            out.incident={id:i.id,animalId:i.animalId,speciesId:i.speciesId,zone:i.zone,home:i.home,dest:i.dest,sign:i.sign,phase:i.phase,pad:i.pad,started:i.started,phaseSince:i.phaseSince,securedUntil:i.securedUntil,drill:i.drill,team,search};
        }
        return out;
    }
    return {create,settings,defaults,labels,eligible,actual,status,integrity,gateHalf,corridorClearance,gates,records,effective,start,repair,dispatch,waypoint,steer,scan,follow,hold,authorize,fieldReport,sectorNames,sectorOf,captureTicks,blockers,teamPose,tick,recordDeath,exportState,restore};
})();
