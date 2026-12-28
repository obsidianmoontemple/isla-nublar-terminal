// District service economy. Six business windows are resolved once on the
// park-day boundary, independent of render rate and the representative crowd.
const VisitorOperations=(()=>{
    const bounds=Object.freeze({meal:[4,35,12],lodging:[25,150,65],exhibit:[0,30,8],limit:[1,900,900]});
    const kinds=['meal','lodging','exhibit','view','rest'],paid=['meal','lodging','exhibit'];
    const costs={meal:4,lodging:15,exhibit:1,view:0,rest:0};
    const shifts=Object.freeze({balanced:[2,2,2,2,2,2],peak:[1,1,3,3,3,1],morning:[3,3,2,2,1,1]});
    const labels={meal:'Dining',lodging:'Accommodation',exhibit:'Paid attractions',view:'Wildlife viewing',rest:'Rest & shade'};
    const caseKinds={meal:'Dining service complaint',lodging:'Accommodation complaint',exhibit:'Attraction access complaint',view:'Viewing access complaint',rest:'Rest area complaint'};
    const profiles=[
        {name:'Families',weights:[.88,.16,.43,.88,.66],budgets:[19,85,13]},
        {name:'Wildlife enthusiasts',weights:[.70,.18,.62,.99,.46],budgets:[23,100,19]},
        {name:'Holidaymakers',weights:[.83,.43,.41,.75,.72],budgets:[27,125,17]},
        {name:'Researchers',weights:[.66,.21,.82,.93,.32],budgets:[20,95,23]}
    ];
    const profileNames=profiles.map(p=>p.name);
    const venues={
        cafe:['meal',48],hotel:['lodging',24],museum:['exhibit',48],conservatory:['exhibit',32],bp_gallery:['exhibit',44],bp_tidal:['exhibit',50],bp_frost:['rest',18],bp_sky:['view',32],
        lodge:['view',24],tower:['view',20],bench:['rest',12],pergola:['rest',18],garden:['rest',15],fountain:['rest',12],pond:['rest',12]
    };
    const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
    const defaultPolicy=()=>Object.fromEntries(Object.entries(bounds).map(([k,v])=>[k,v[2]]));
    function policy(raw){const out=defaultPolicy();if(raw===undefined)return out;for(const k of Object.keys(bounds)){const [min,max]=bounds[k];if(!int(raw?.[k],min,max))throw Error('Invalid visitor policy archive.');out[k]=raw[k];}return out;}
    function configure(s,k,value){if(!Object.hasOwn(bounds,k)||!int(value,bounds[k][0],bounds[k][1]))return false;s.visitorPolicy[k]=value;return true;}
    function definition(key){if(typeof key!=='string')return null;return Object.hasOwn(venues,key)?venues[key]:/^reserve-(east|west|north|south|custom-[1-6])$/.test(key)?['view',36]:null;}
    function validId(id,key){if(!int(id,-10,999999)||id===0)return false;if(!key.startsWith('reserve-'))return id>0;const site=key.slice(8),fixed={east:-1,west:-2,north:-9,south:-10};return id===(Object.hasOwn(fixed,site)?fixed[site]:-2-Number(site.slice(7)));}
    const facilityKey=key=>typeof key==='string'&&Object.hasOwn(venues,key);
    const capacityFor=(key,condition=100)=>{const def=definition(key);return !def?0:condition<25?0:condition<50?Math.floor(def[1]*.5):condition<80?Math.floor(def[1]*.75):def[1];};
    const price=(p,k)=>paid.includes(k)?p[k]:0;
    // Stable integer pseudorandom values; a report is reproducible without RNG
    // state. Each visitor gets a cohort and at most one request of each type.
    function unit(day,i,j){let a=Math.imul(day+1,0x9e3779b1)^Math.imul(i+7,0x85ebca6b)^Math.imul(j+11,0xc2b2ae35);a=Math.imul(a^(a>>>16),0x7feb352d);a=Math.imul(a^(a>>>15),0x846ca68b);return ((a^(a>>>16))>>>0)/4294967296;}
    const slotChoices=[[2,2,3,3,4],[0,1,1,2,4],[1,2,3,4,5],[0,1,2,3,4],[2,3,4,5]];
    function report(s,day,demand,guests,development){
        const p={...s.visitorPolicy},districtGuests=Math.min(guests,development.guestCapacity||0);
        const services=Object.fromEntries(kinds.map(k=>[k,{requested:0,served:0,pricedOut:0,wait:0,revenue:0}]));
        const cohorts=profiles.map(()=>0),list=[],ids=new Set(),journeys=[],shift=Object.hasOwn(shifts,s.guestShift)?s.guestShift:'balanced',conditions=new Map((s.facilities||[]).map(v=>[v.id,v.condition]));
        for(const v of development.visitorVenues||[]){const def=definition(v.key);if(!def||!validId(v.id,v.key)||ids.has(v.id)||!Number.isFinite(v.distance))continue;ids.add(v.id);
            const condition=v.id>0&&s.settings?.facilityWear!==false?(conditions.get(v.id)??100):100;
            list.push({id:v.id,key:v.key,kind:def[0],condition,capacity:capacityFor(v.key,condition),distance:Math.max(0,v.distance),requested:0,served:0,wait:0,revenue:0,queue:[]});}
        list.sort((a,b)=>a.id-b.id);
        const byKind=Object.fromEntries(kinds.map(k=>[k,list.filter(v=>v.kind===k)]));
        const requests=Array.from({length:6},()=>[]);
        for(let i=0;i<districtGuests;i++){
            const n=unit(day,i,0),pi=n<.39?0:n<.69?1:n<.88?2:3,profile=profiles[pi];cohorts[pi]++;const events=Array(kinds.length).fill(null);journeys.push({profile:pi,events});
            for(let j=0;j<kinds.length;j++){
                const k=kinds[j],a=services[k];if(unit(day,i,10+j)>=profile.weights[j])continue;
                if(j<3&&price(p,k)>Math.round(profile.budgets[j]*(.7+.6*unit(day,i,20+j)))){a.pricedOut++;events[j]=[1,-1,0,0];continue;}
                a.requested++;
                const slots=slotChoices[j],slot=slots[Math.floor(unit(day,i,30+j)*slots.length)];events[j]=[2,slot,0,0];requests[slot].push({k,slot,i,j});
            }
        }
        // A shift yields two paid transactions per employee per window. Free
        // galleries/rest areas have their own throughput, not checkout labor.
        for(let w=0;w<6;w++){
            for(const v of list)v.queue=v.queue.filter(r=>w-r.slot<=1);
            for(const r of requests[w]){
                let selected=null,best=Infinity;
                for(const v of byKind[r.k]){
                    if(v.served>=v.capacity)continue;
                    const score=v.distance/155+v.queue.length/Math.max(1,v.capacity/6)*3+v.served/v.capacity+unit(day,r.i,Math.imul(v.id,7)+77)*2.4;
                    if(score<best){best=score;selected=v;}
                }
                if(selected){selected.requested++;selected.queue.push(r);journeys[r.i].events[r.j]=[3,r.slot,selected.id,0];}
            }
            let labour=s.staff.guest*shifts[shift][w];
            const slots=list.map(v=>Math.min(v.capacity-v.served,v.kind==='lodging'?v.capacity:Math.floor((w+1)*v.capacity/6)-Math.floor(w*v.capacity/6)));
            // Rotate venues each window; no fixed café wins every shared shift.
            const shiftCapacity=slots.slice();
            const serve=(v,i)=>{const r=v.queue.shift(),a=services[v.kind],wait=(w-r.slot)*90+Math.min(80,Math.round((shiftCapacity[i]-slots[i])*90/Math.max(1,shiftCapacity[i])));
                journeys[r.i].events[r.j]=[4,r.slot,v.id,wait];v.served++;v.wait+=wait;v.revenue+=price(p,v.kind);a.served++;a.wait+=wait;a.revenue+=price(p,v.kind);slots[i]--;};
            for(let i=0;i<list.length;i++){const v=list[i];if(paid.includes(v.kind))continue;while(v.queue.length&&slots[i]>0)serve(v,i);}
            while(labour>0){let progress=false;for(let q=0;q<list.length&&labour>0;q++){const i=(q+day+w)%list.length,v=list[i];if(!paid.includes(v.kind)||!v.queue.length||slots[i]<=0)continue;serve(v,i);labour--;progress=true;}if(!progress)break;}
        }
        const revenue=kinds.reduce((n,k)=>n+services[k].revenue,0),supplyCost=kinds.reduce((n,k)=>n+costs[k]*services[k].served,0);
        return {day,demand,admitted:guests,turnedAway:Math.max(0,demand-guests),districtGuests,guestStaff:s.staff.guest,shift,ticket:s.ticket,policy:p,cohorts,services,revenue,supplyCost,journeys,
            venues:list.map(({id,key,kind,condition,capacity,requested,served,wait,revenue})=>({id,key,kind,condition,capacity,requested,served,wait,revenue}))};
    }
    function impact(r){
        if(!r.districtGuests)return 0;
        let want=0,served=0,priced=0,wait=0;
        for(const k of kinds){const a=r.services[k];want+=a.requested+a.pricedOut;served+=a.served;priced+=a.pricedOut;wait+=a.wait;}
        return want?Math.round(6*served/want-24*(want-served-priced*.45)/want-Math.min(9,wait/Math.max(1,served)/10)):0;
    }
    function complaint(r){
        if(!r.districtGuests)return null;
        let selected=null;
        for(const k of kinds){const a=r.services[k],miss=a.requested-a.served;if(miss>=3&&miss>=a.requested*.3&&(!selected||miss>selected.count))selected={kind:caseKinds[k],count:miss,cost:Math.min(450,60+miss*8)};}
        return selected;
    }
    function restoreReport(raw,day){
        if(raw===undefined||raw===null)return null;
        const fail=()=>{throw Error('Invalid visitor operations archive.');};
        if(!raw||raw.day!==day||!int(raw.day,1,33333334)||!int(raw.demand,0,100000)||!int(raw.admitted,0,900)||raw.admitted>raw.demand||
            !int(raw.districtGuests,0,raw.admitted)||!int(raw.guestStaff,0,30)||raw.turnedAway!==raw.demand-raw.admitted||!int(raw.ticket,5,100))fail();
        if(!raw.policy)fail();const p=policy(raw.policy);const shift=raw.shift===undefined?'balanced':raw.shift;if(!Object.hasOwn(shifts,shift))fail();if(raw.admitted>p.limit||!Array.isArray(raw.cohorts)||raw.cohorts.length!==4||raw.cohorts.some(n=>!int(n,0,raw.districtGuests))||raw.cohorts.reduce((n,v)=>n+v,0)!==raw.districtGuests)fail();
        const services={};
        for(const k of kinds){const a=raw.services?.[k];if(!a||!int(a.requested,0,raw.districtGuests)||!int(a.pricedOut,0,paid.includes(k)?raw.districtGuests-a.requested:0)||!int(a.served,0,a.requested)||!int(a.wait,0,a.served*170)||a.revenue!==a.served*price(p,k))fail();services[k]={requested:a.requested,pricedOut:a.pricedOut,served:a.served,wait:a.wait,revenue:a.revenue};}
        const revenue=kinds.reduce((n,k)=>n+services[k].revenue,0),supplyCost=kinds.reduce((n,k)=>n+costs[k]*services[k].served,0);
        if(paid.reduce((n,k)=>n+services[k].served,0)>raw.guestStaff*12)fail();
        if(raw.revenue!==revenue||raw.supplyCost!==supplyCost||!Array.isArray(raw.venues)||raw.venues.length>970)fail();
        const ids=new Set(),venues=raw.venues.map(v=>{const def=definition(v?.key);if(!v||!def||!validId(v.id,v.key)||ids.has(v.id)||v.kind!==def[0]||!int(v.condition??100,0,100)||(v.id<0&&(v.condition??100)!==100)||v.capacity!==capacityFor(v.key,v.condition??100)||!int(v.requested,0,raw.districtGuests)||!int(v.served,0,Math.min(v.requested,v.capacity))||!int(v.wait,0,v.served*170)||v.revenue!==v.served*price(p,v.kind))fail();ids.add(v.id);return {id:v.id,key:v.key,kind:v.kind,condition:v.condition??100,capacity:v.capacity,requested:v.requested,served:v.served,wait:v.wait,revenue:v.revenue};});
        for(const k of kinds){const vs=venues.filter(v=>v.kind===k),a=services[k];if(vs.reduce((n,v)=>n+v.requested,0)>a.requested||['served','wait','revenue'].some(f=>vs.reduce((n,v)=>n+v[f],0)!==a[f]))fail();}
        const journeys=restoreJourneys(raw,venues,services,p,shift,fail);
        return {day:raw.day,demand:raw.demand,admitted:raw.admitted,turnedAway:raw.turnedAway,districtGuests:raw.districtGuests,guestStaff:raw.guestStaff,shift,ticket:raw.ticket,policy:p,cohorts:[...raw.cohorts],services,revenue,supplyCost,journeys,venues};
    }
    // A compact individual trail is historical evidence, not another income
    // source. Every recorded checkout reconciles with the aggregate report.
    function restoreJourneys(raw,venues,services,p,shift,fail){
        if(raw.journeys===undefined||raw.journeys===null)return null;
        if(!Array.isArray(raw.journeys)||raw.journeys.length!==raw.districtGuests)fail();
        const counts=profiles.map(()=>0),totals=Object.fromEntries(kinds.map(k=>[k,{requested:0,served:0,pricedOut:0,wait:0,revenue:0}]));
        const byId=new Map(venues.map(v=>[v.id,{venue:v,requested:0,served:0,wait:0,revenue:0,windows:Array(6).fill(0)}])),paidWindows=Array(6).fill(0);
        const result=raw.journeys.map((g,i)=>{
            const n=unit(raw.day,i,0),profile=n<.39?0:n<.69?1:n<.88?2:3;
            if(!g||g.profile!==profile||!Array.isArray(g.events)||g.events.length!==kinds.length)fail();counts[profile]++;
            return {profile,events:g.events.map((e,j)=>{
                const k=kinds[j],a=totals[k],wants=unit(raw.day,i,10+j)<profiles[profile].weights[j],declined=j<3&&price(p,k)>Math.round(profiles[profile].budgets[j]*(.7+.6*unit(raw.day,i,20+j)));
                if(!wants){if(e!==null)fail();return null;}if(!Array.isArray(e)||e.length!==4||!int(e[0],1,4))fail();
                const [status,slot,id,wait]=e;
                if(declined){if(status!==1||slot!==-1||id!==0||wait!==0)fail();a.pricedOut++;return [...e];}
                const slots=slotChoices[j],expected=slots[Math.floor(unit(raw.day,i,30+j)*slots.length)];
                if(status===1||slot!==expected)fail();a.requested++;
                if(status===2){if(id!==0||wait!==0)fail();return [...e];}
                const v=byId.get(id);if(!v||v.venue.kind!==k||v.venue.capacity===0)fail();v.requested++;
                if(status===3){if(wait!==0)fail();return [...e];}
                if(!int(wait,0,170))fail();const window=slot+(wait>=90?1:0);if(window>=6)fail();v.windows[window]++;
                if(paid.includes(k))paidWindows[window]++;
                a.served++;a.wait+=wait;a.revenue+=price(p,k);v.served++;v.wait+=wait;v.revenue+=price(p,k);
                return [...e];
            })};
        });
        if(counts.some((n,i)=>n!==raw.cohorts[i])||kinds.some(k=>Object.keys(totals[k]).some(f=>totals[k][f]!==services[k][f]))||paidWindows.some((n,w)=>n>raw.guestStaff*shifts[shift][w]))fail();
        for(const v of byId.values()){if(['requested','served','wait','revenue'].some(k=>v[k]!==v.venue[k]))fail();if(v.venue.kind!=='lodging'&&v.windows.some((n,w)=>n>Math.floor((w+1)*v.venue.capacity/6)-Math.floor(w*v.venue.capacity/6)))fail();}
        return result;
    }
    return {defaultPolicy,policy,configure,definition,facilityKey,capacityFor,validId,shifts,report,impact,complaint,restoreReport,kinds,labels,profileNames,caseKinds};
})();

// Executive economy: deterministic local simulation, independent of graphical rendering.
// No real-money transactions or authoritative premium balances are implemented here.
const Business = (() => {
    const departments = Object.freeze({
        guest:{name:'Guest Services',salary:90,hire:350,start:3},
        ranger:{name:'Containment',salary:145,hire:600,start:3},
        vet:{name:'Veterinary',salary:125,hire:500,start:2},
        maintenance:{name:'Engineering',salary:105,hire:450,start:3},
        research:{name:'Research',salary:115,hire:500,start:2}
    });
    const supplies = Object.freeze({ration:{name:'Bulk rations',cost:240,amount:12},medical:{name:'Medical supplies',cost:360,amount:6},advertising:{name:'Marketing campaign',cost:450,amount:3}});
    const defaults={expenses:true,complaints:true,liability:true,facilityWear:true,demand:'normal',revenueModel:'classic'};
    const cap=1000000000, limit=(v,lo=0,hi=cap)=>Math.max(lo,Math.min(hi,v));
    const int=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi;
    function create(time=0,security={}) {
        return {cash:25000,diamonds:0,finds:0,open:!(security.incident&&!security.incident.drill),ticket:35,insured:false,settings:{...defaults},
            staff:Object.fromEntries(Object.entries(departments).map(([k,v])=>[k,v.start])),rations:0,medical:0,marketing:0,
            arrears:0,reputation:80,guests:0,satisfaction:85,lastDay:Math.floor(time/30),ledger:[],cases:[],nextCase:1,
            income:0,outgo:0,lastReport:null,visitorPolicy:VisitorOperations.defaultPolicy(),visitorReport:null,guestShift:'balanced',facilities:[],seenInjuries:security.humanInjuries||0,seenLosses:security.humanLosses||0,lastBreach:security.incident?.id||0,injuredUntil:0};
    }
    const formatter=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
    const money=n=>formatter.format(n);
    function entry(s,day,label,amount){
        s.ledger.unshift({day,label,amount});s.ledger=s.ledger.slice(0,40);
        if(amount>0)s.income=limit(s.income+amount);else s.outgo=limit(s.outgo-amount);
    }
    function charge(s,cost,day,label,mandatory=false){
        if(!int(cost,0,cap)||(!mandatory&&s.cash<cost))return false;
        const paid=Math.min(s.cash,cost);s.cash-=paid;
        s.arrears=limit(s.arrears+cost-paid);entry(s,day,label,-cost);return true;
    }
    function earn(s,amount,day,label){amount=Math.min(amount,cap-s.cash);s.cash+=amount;entry(s,day,label,amount);}
    function hire(s,k,day){const d=departments[k];if(!Object.hasOwn(departments,k)||s.staff[k]>=30||!charge(s,d.hire,day,'Hire · '+d.name))return false;s.staff[k]++;return true;}
    function release(s,k){if(!Object.hasOwn(departments,k)||s.staff[k]<=0)return false;s.staff[k]--;return true;}
    function purchase(s,k,day){const item=supplies[k];if(!Object.hasOwn(supplies,k))return false;const field=k==='ration'?'rations':k==='medical'?'medical':'marketing';
        if(s[field]+item.amount>120||!charge(s,item.cost,day,item.name))return false;s[field]+=item.amount;return true;}
    function discover(s,rare,rng=Math.random){if(!rare)return false;s.finds=Math.min(cap,s.finds+1);if(s.diamonds>=cap||rng()>=.004)return false;s.diamonds++;return true;}
    function addCase(s,kind,day,cost){
        if(s.cases.length>=30||s.nextCase>=cap||s.cases.some(c=>c.kind===kind&&c.status==='open'))return false;
        s.cases.unshift({id:s.nextCase++,kind,day,cost,status:'open'});return true;
    }
    function settle(s,id,day){const c=s.cases.find(c=>c.id===id&&c.status==='open');if(!c||!charge(s,c.cost,day,'Resolved · '+c.kind))return false;c.status='resolved';s.reputation=limit(s.reputation+3,0,100);return true;}
    function payArrears(s,day){const paid=Math.min(s.cash,s.arrears);if(!paid)return false;s.cash-=paid;s.arrears-=paid; // already recorded as incurred expense
        s.ledger.unshift({day,label:'Arrears payment (previously expensed)',amount:0});s.ledger=s.ledger.slice(0,40);return true;}
    function observe(s,security,day){
        let changed=false;
        const incident=security.incident,real=incident&&!incident.drill;
        if(real&&incident.id>s.lastBreach){s.lastBreach=incident.id;s.open=false;s.reputation=limit(s.reputation-8,0,100);changed=true;
            if(s.settings.liability){
                charge(s,s.insured?300:900,day,'Emergency response',true);
                if(s.guests&&s.visitorReport){const guests=Math.min(s.guests,s.visitorReport.admitted),refund=Math.round(guests*s.visitorReport.ticket*.25);
                    if(refund)charge(s,refund,day,'Guest evacuation refunds',true);
                    const claim=Math.min(2500,guests*(s.insured?3:10));
                    if(claim&&!addCase(s,'Guest evacuation claim',day,claim))charge(s,claim,day,'Additional guest liability',true);}
            }}
        const injuries=Math.max(0,security.humanInjuries-s.seenInjuries),losses=Math.max(0,security.humanLosses-s.seenLosses);
        if(injuries||losses){s.seenInjuries=security.humanInjuries;s.seenLosses=security.humanLosses;s.staff.ranger=Math.max(0,s.staff.ranger-losses);
            if(injuries)s.injuredUntil=Math.max(s.injuredUntil,day+2);
            s.reputation=limit(s.reputation-injuries*3-losses*8,0,100);
            if(s.settings.liability){const cost=(s.insured?500:1800)*injuries+(s.insured?1800:7000)*losses;
                if(cost)charge(s,cost,day,'Responder compensation',true);
                if(losses&&!addCase(s,'Responder liability claim',day,s.insured?1500:6000))charge(s,s.insured?1500:6000,day,'Additional responder liability',true);}
            changed=true;}
        if(real&&s.guests){s.guests=0;changed=true;}
        return changed;
    }
    function syncFacilities(s,development){
        const source=development.facilityInventory??(development.visitorVenues||[]),prior=new Map(s.facilities.map(v=>[v.id,v])),seen=new Set();
        s.facilities=source.filter(v=>int(v.id,1,999999)&&VisitorOperations.facilityKey(v.key)&&!seen.has(v.id)&&seen.add(v.id)).map(v=>({id:v.id,key:v.key,condition:prior.get(v.id)?.key===v.key?prior.get(v.id).condition:100})).sort((a,b)=>a.id-b.id);
    }
    function maintainFacilities(s){
        if(s.settings.facilityWear===false)return;
        const report=new Map(s.visitorReport.venues.map(v=>[v.id,v]));
        for(const v of s.facilities)v.condition=limit(v.condition-1-Math.min(8,Math.ceil((report.get(v.id)?.requested||0)/20)),0,100);
        let budget=s.staff.maintenance*8;for(const v of [...s.facilities].sort((a,b)=>a.condition-b.condition||a.id-b.id)){const points=Math.min(100-v.condition,12,budget);v.condition+=points;budget-=points;if(!budget)break;}
    }
    function repairVenue(s,id,day,existing){
        if(!existing||s.settings.facilityWear===false)return false;
        const v=s.facilities.find(v=>v.id===id&&v.key===existing.key&&existing.id===id);if(!v||v.condition===100||!charge(s,(100-v.condition)*12,day,'Facility repair · '+v.key))return false;v.condition=100;return true;
    }
    // Forecast and settlement share this exact admission calculation. Only verified
    // reachable, operating venues contribute in development-linked mode.
    function admissionPlan(s,world){
        const development=world.development||{appeal:0,capacity:0,upkeep:0};
        const model=s.settings.revenueModel==='development'?'development':'classic';
        const staged={...s,facilities:s.facilities};syncFacilities(staged,development);
        const conditions=new Map(staged.facilities.map(v=>[v.id,v.condition])),seen=new Set();
        let connectedCapacity=0,connectedVenues=0;
        for(const v of development.visitorVenues||[]){
            if(!VisitorOperations.definition(v.key)||!VisitorOperations.validId(v.id,v.key)||!Number.isFinite(v.distance)||seen.has(v.id))continue;
            seen.add(v.id);
            const capacity=VisitorOperations.capacityFor(v.key,v.id>0&&s.settings.facilityWear!==false?(conditions.get(v.id)??100):100);
            if(capacity){connectedCapacity+=capacity;connectedVenues++;}
        }
        const baseTours=world.animals.length?36:8;
        const capacity=model==='development'?Math.min(900,s.staff.guest*30,baseTours+connectedCapacity):Math.min(900,s.staff.guest*30+(s.staff.guest?development.capacity:0));
        const diversity=new Set(world.animals.map(a=>a.speciesId)).size;
        const attraction=model==='development'?40+diversity*10+Math.min(world.animals.length,60)*2+Math.min(100,connectedCapacity)*.65+Math.min(8,connectedVenues)*4:60+diversity*15+Math.min(world.animals.length,60)*2+development.appeal*2;
        const priceFactor=limit(1-(s.ticket-35)/90,.15,1.4),demandFactor={relaxed:1.3,normal:1,hard:.72}[s.settings.demand];
        const demand=Math.round(attraction*(s.reputation/100)*priceFactor*demandFactor*(s.marketing>0?1.45:1));
        const operating=s.open&&world.breach!==true;
        const guests=operating?Math.max(0,Math.min(demand,capacity,s.visitorPolicy.limit)):0;
        return {model,capacity,connectedCapacity,connectedVenues,baseTours,guests,demand,operating,development:model==='development'?{...development,guestCapacity:Math.min(development.guestCapacity||0,connectedCapacity)}:development,facilities:staged.facilities};
    }
    function closeDay(s,day,world){
        if(day<=s.lastDay)return false;
        const ranger=Math.max(0,s.staff.ranger-(s.injuredUntil>day?1:0));
        const welfare=world.animals.length?world.animals.reduce((n,a)=>n+Math.max(0,a.health-a.stress*.35),0)/world.animals.length:0;
        const plan=admissionPlan(s,world),{development,capacity,demand,operating,model}=plan;
        const service=limit(ranger*18+s.staff.maintenance*12+s.staff.vet*10,0,100);
        s.guests=plan.guests;s.facilities=plan.facilities;
        s.visitorReport=VisitorOperations.report(s,day,operating?demand:0,s.guests,development);maintainFacilities(s);
        s.satisfaction=Math.round(limit(45+welfare*.36+service*.22-(s.ticket>60?12:0)-(demand>capacity&&s.guests===capacity?8:0)+(s.staff.guest>0?limit(development.guestService||0,0,12):0)+VisitorOperations.impact(s.visitorReport),0,100));
        if(s.guests)s.reputation=limit(s.reputation+(s.satisfaction>=76?1:s.satisfaction<55?-3:0),0,100);
        const admissions=s.guests*s.ticket,baseConcessions=model==='classic'?s.guests*7:0,extra=s.visitorReport.revenue,concessions=baseConcessions+extra;
        const sponsorships=Math.max(0,Math.min(world.sponsorships||0,cap-s.cash));
        if(sponsorships)earn(s,sponsorships,day,'Genetic sponsorships');
        const contracts=world.animals.length?Math.min(5,s.staff.research)*180:0;
        const payroll=Object.entries(departments).reduce((n,[k,d])=>n+s.staff[k]*d.salary,0);
        const utilities=120+world.paddocks*12+world.boosts*45+development.upkeep,feed=world.animals.length*18,insurance=s.insured?210:0;
        const guestSupplies=s.settings.expenses?s.visitorReport.supplyCost:0;
        const expenses=s.settings.expenses?payroll+utilities+feed+insurance+guestSupplies:0;
        if(admissions)earn(s,admissions,day,'Admissions');if(baseConcessions)earn(s,baseConcessions,day,'General park concessions');if(extra)earn(s,extra,day,'District venue sales');if(contracts)earn(s,contracts,day,'Research contract');
        if(s.settings.expenses){for(const [label,cost] of [['Payroll',payroll],['Utilities & upkeep',utilities],['Animal upkeep',feed],['Insurance premium',insurance],['District service supplies',guestSupplies]])if(cost)charge(s,cost,day,label,true);}
        if(s.settings.complaints&&s.guests&&day%3===0){const c=VisitorOperations.complaint(s.visitorReport);if(c)addCase(s,c.kind,day,c.cost);else if(s.satisfaction<76)addCase(s,'Guest service complaint',day,120);}
        if(s.marketing>0)s.marketing--;
        s.cases=s.cases.filter(c=>c.status==='open'||day-c.day<8);
        s.lastReport={day,revenueModel:model,admissions,concessions,contracts,sponsorships,payroll:s.settings.expenses?payroll:0,utilities:s.settings.expenses?utilities:0,feed:s.settings.expenses?feed:0,insurance:s.settings.expenses?insurance:0,guestSupplies,net:admissions+concessions+contracts+sponsorships-expenses};
        s.lastDay=day;return true;
    }
    function forecast(s,day,world){
        if(day<=s.lastDay)return null;
        const simulated=JSON.parse(JSON.stringify(s)),plan=admissionPlan(simulated,world);
        closeDay(simulated,day,{...world,sponsorships:0});
        return {day,model:plan.model,operating:plan.operating,capacity:plan.capacity,connectedCapacity:plan.connectedCapacity,connectedVenues:plan.connectedVenues,baseTours:plan.baseTours,report:simulated.lastReport,visitors:simulated.visitorReport,cash:simulated.cash,arrears:simulated.arrears};
    }
    function restore(v,time,security){
        if(v==null)return create(time,security);
        const bad=()=>{throw Error('Invalid business archive.');};
        if(typeof v!=='object'||Array.isArray(v))bad();
        const s=create(time,security),day=Math.floor(time/30);
        for(const k of ['cash','diamonds','finds','arrears','income','outgo','nextCase','lastBreach']){if(!int(v[k],k==='nextCase'?1:0,cap))bad();s[k]=v[k];}
        for(const k of ['open','insured']){if(typeof v[k]!=='boolean')bad();s[k]=v[k];}
        for(const k of ['reputation','satisfaction','ticket','guests','rations','medical','marketing','lastDay','injuredUntil','seenInjuries','seenLosses']){
            const max={reputation:100,satisfaction:100,ticket:100,guests:900,rations:120,medical:120,marketing:120,lastDay:day,injuredUntil:day+2,seenInjuries:security?.humanInjuries||0,seenLosses:security?.humanLosses||0}[k];
            if(!int(v[k],k==='ticket'?5:0,max))bad();s[k]=v[k];}
        if(s.lastDay!==day||s.seenInjuries!==(security?.humanInjuries||0)||s.seenLosses!==(security?.humanLosses||0)||s.lastBreach>= (security?.nextId||1))bad();
        if(!v.staff||!v.settings)bad();
        for(const k of Object.keys(departments)){if(!int(v.staff[k],0,30))bad();s.staff[k]=v.staff[k];}
        for(const k of ['expenses','complaints','liability']){if(typeof v.settings[k]!=='boolean')bad();s.settings[k]=v.settings[k];}
        if(v.settings.facilityWear!==undefined&&typeof v.settings.facilityWear!=='boolean')bad();s.settings.facilityWear=v.settings.facilityWear??true;
        if(!['relaxed','normal','hard'].includes(v.settings.demand))bad();s.settings.demand=v.settings.demand;
        if(v.settings.revenueModel!==undefined&&!['classic','development'].includes(v.settings.revenueModel))bad();s.settings.revenueModel=v.settings.revenueModel??'classic';
        if(!Array.isArray(v.ledger)||v.ledger.length>40||!Array.isArray(v.cases)||v.cases.length>30)bad();
        s.ledger=v.ledger.map(e=>{if(!e||!int(e.day,0,day)||typeof e.label!=='string'||e.label.length>120||!int(e.amount,-cap,cap))bad();return {day:e.day,label:e.label,amount:e.amount};});
        const ids=new Set();s.cases=v.cases.map(c=>{if(!c||!int(c.id,1,s.nextCase-1)||ids.has(c.id)||!int(c.day,0,day)||!['Guest service complaint','Responder liability claim','Guest evacuation claim',...Object.values(VisitorOperations.caseKinds)].includes(c.kind)||!['open','resolved'].includes(c.status)||!int(c.cost,0,cap))bad();ids.add(c.id);return {id:c.id,kind:c.kind,day:c.day,status:c.status,cost:c.cost};});
        if(v.lastReport!==null){const r=v.lastReport;if(!r||!int(r.day,1,day)||r.day!==s.lastDay)bad();s.lastReport={day:r.day};
            if(r.revenueModel!==undefined){if(!['classic','development'].includes(r.revenueModel))bad();s.lastReport.revenueModel=r.revenueModel;}
            for(const k of ['admissions','concessions','contracts','payroll','utilities','feed','insurance','net']){if(!int(r[k],k==='net'?-cap:0,cap))bad();s.lastReport[k]=r[k];}
            if(r.sponsorships!==undefined&&!int(r.sponsorships,0,cap))bad();s.lastReport.sponsorships=r.sponsorships||0;
            if(r.guestSupplies!==undefined&&!int(r.guestSupplies,0,cap))bad();s.lastReport.guestSupplies=r.guestSupplies||0;
            if(r.net!==r.admissions+r.concessions+r.contracts+s.lastReport.sponsorships-r.payroll-r.utilities-r.feed-r.insurance-s.lastReport.guestSupplies)bad();}
        s.guestShift=v.guestShift??'balanced';if(!Object.hasOwn(VisitorOperations.shifts,s.guestShift))bad();
        if(v.facilities!==undefined){if(!Array.isArray(v.facilities)||v.facilities.length>960)bad();const ids=new Set();s.facilities=v.facilities.map(f=>{if(!f||!int(f.id,1,999999)||ids.has(f.id)||!VisitorOperations.facilityKey(f.key)||!int(f.condition,0,100))bad();ids.add(f.id);return {id:f.id,key:f.key,condition:f.condition};});}
        s.visitorPolicy=VisitorOperations.policy(v.visitorPolicy);s.visitorReport=VisitorOperations.restoreReport(v.visitorReport,s.lastDay);
        if(s.visitorReport){const r=s.visitorReport,b=s.lastReport;if(!b||b.admissions!==r.admitted*r.ticket||b.concessions!==(b.revenueModel==='development'?0:r.admitted*7)+r.revenue||![0,r.supplyCost].includes(b.guestSupplies))bad();}
        return s;
    }
    return {create,restore,departments,supplies,money,charge,earn,hire,release,purchase,discover,addCase,settle,payArrears,observe,closeDay,forecast,repairVenue};
})();
let businessState=null;
const businessDay=()=>Math.floor(parkSeconds/DAY_SECONDS);
function businessSync(){businessState??=Business.create(parkSeconds,containmentState);}
function operationalCharge(cost,label){businessSync();if(!Business.charge(businessState,cost,businessDay(),label)){logMessage('Insufficient park cash: '+Business.money(cost)+' required.');return false;}updateResourceUI();return true;}
function availableRangers(){return Math.max(0,(businessState?.staff.ranger??3)-(businessState?.injuredUntil>businessDay()?1:0));}
function businessWorld(sponsorships=0){
    return {animals,paddocks:Object.values(paddocksBySector).reduce((n,p)=>n+p.length,0),boosts:zoneVoltages.filter((v,i)=>v>baseVoltages[i]).length,breach:Boolean(containmentState.incident&&!containmentState.incident.drill),sponsorships,development:ParkDevelopment.stats(parkDevelopment)};
}
function clearBusinessForecast(){
    businessRows('businessForecastRows',[]);
    text('businessForecastNote','Preview expected revenue, expenses and attendance without spending money or advancing time.');
}
function businessForecast(){
    businessSync();const p=Business.forecast(businessState,Math.max(businessDay(),businessState.lastDay)+1,businessWorld());
    if(!p)return false;const r=p.report,v=p.visitors,m=Business.money;
    businessRows('businessForecastRows',[['Revenue model',p.model==='development'?'Development-linked':'Classic'],['Expected admissions / demand',v.admitted+' / '+v.demand],['Operating admission capacity',p.operating?String(p.capacity):'Closed'],['Reachable venue throughput',p.connectedCapacity+' across '+p.connectedVenues+' venues'],['Admission receipts',m(r.admissions)],['General concessions',m(r.concessions-v.revenue)],['Venue sales',m(v.revenue)],['Research contracts',m(r.contracts)],['Day expenses',m(-(r.payroll+r.utilities+r.feed+r.insurance+r.guestSupplies))],['Estimated operating result',m(r.net)],['Projected cash / arrears',m(p.cash)+' / '+m(p.arrears)]]);
    text('businessForecastNote','Estimate for settlement '+p.day+' using current staff, prices, animals, routes and conditions. Excludes future sponsorships, changes, incidents and purchases. This does not spend funds or advance time. Click Estimate again after making changes.');
    return true;
}
function businessTick(){
    businessSync();
    const s=businessState,day=businessDay(),wasOpen=s.open;
    let changed=Business.observe(s,containmentState,day);
    if(wasOpen&&!s.open)logMessage('EXECUTIVE ALERT · Admissions suspended during real containment breach.');
    if(day>s.lastDay){Business.closeDay(s,day,businessWorld(geneDay(day)));const r=s.lastReport;logMessage('PARK DAY CLOSED · '+s.guests+' guests · operating result '+Business.money(r.net)+(r.sponsorships?' · '+Business.money(r.sponsorships)+' sponsorships':'')+(s.visitorReport.revenue?' · '+Business.money(s.visitorReport.revenue)+' district sales':''),'Business');changed=true;}
    if(changed){updateResourceUI();if(byId('parkMap').classList.contains('active')&&parkMapMode==='build')CanopyStudio.refreshFunds();if(byId('business').classList.contains('active'))refreshBusiness();if(byId('genetics').classList.contains('active'))geneLabRefresh();refreshContainment();}
    return changed;
}
function businessDiscovery(rare){businessSync();return Business.discover(businessState,rare);}
function businessAction(action){
    businessSync();const s=businessState,day=businessDay();let ok=false;
    if(action==='open'){if(!s.open&&containmentState.incident&&!containmentState.incident.drill){logMessage('Recover the escaped asset before reopening.');return;}s.open=!s.open;if(!s.open)s.guests=0;ok=true;}
    else if(action==='hire')ok=Business.hire(s,byId('businessDepartment').value,day);
    else if(action==='release'){const k=byId('businessDepartment').value;if(confirm('Release one '+Business.departments[k]?.name+' employee?'))ok=Business.release(s,k);}
    else if(action==='purchase')ok=Business.purchase(s,byId('businessSupply').value,day);
    else if(action==='settle')ok=Business.settle(s,Number(byId('businessCase').value),day);
    else if(action==='arrears')ok=Business.payArrears(s,day);
    else if(action==='repairVenue'){const id=Number(byId('facilitySelect').value);ok=Business.repairVenue(s,id,day,parkDevelopment.canopy.items.find(p=>p.id===id));}
    if(!ok){logMessage('Action unavailable: check the selected item, balance or staffing limit.');return;}
    logMessage(({open:s.open?'Admissions reopened':'Admissions paused',hire:'Staff recruitment completed',release:'Staff release completed',purchase:'Procurement delivered',settle:'Case settled',arrears:'Outstanding balance payment processed',repairVenue:'Contractor repair completed'})[action]+' · Cash '+moneyForNotice(s.cash),'Business');
    updateResourceUI();refreshBusiness();refreshContainment();saveGame();
}
function moneyForNotice(n){return Business.money(n);}
function businessSetting(k,v){
    businessSync();const s=businessState;
    if(k==='ticket'){const n=Number(v);if(!Number.isInteger(n)||n<5||n>100){byId('businessTicket').value=String(s.ticket);refreshBusiness();return;}s.ticket=n;byId('businessTicket').value=String(n);}
    else if(k==='insured'&&typeof v==='boolean')s.insured=v;
    else if(['expenses','complaints','liability','facilityWear'].includes(k)&&typeof v==='boolean')s.settings[k]=v;
    else if(k==='demand'&&['relaxed','normal','hard'].includes(v))s.settings.demand=v;
    else if(k==='revenueModel'&&['classic','development'].includes(v))s.settings.revenueModel=v;
    else return;
    refreshBusiness();saveGame();
}
function visitorSetting(k,v){
    businessSync();const ok=typeof v==='string'&&v.trim()!==''&&VisitorOperations.configure(businessState,k,Number(v));
    if(!ok){if(Object.hasOwn(businessState.visitorPolicy,k))byId('visitor_'+k).value=String(businessState.visitorPolicy[k]);return;}
    refreshVisitorOperations();saveGame();
}
function visitorVenueName(v){
    if(v.id>0)return (CanopyPlan.catalog[v.key]?.name||v.key)+' #'+v.id;
    const site=v.key.slice(8),r=parkDevelopment?.canopy.reserves.find(p=>p.site===site);
    return (r?CanopyReserves.label(r):site.startsWith('custom-')?'Custom sanctuary '+site.slice(7):site.charAt(0).toUpperCase()+site.slice(1)+' reserve')+' · gallery';
}
function refreshVisitorOperations(){
    if(!businessState||!byId('guestReportNote'))return;
    const s=businessState,r=s.visitorReport,m=Business.money;
    for(const [k,v] of Object.entries(s.visitorPolicy)){const el=byId('visitor_'+k);if(document.activeElement!==el)el.value=String(v);}
    text('guestReportNote',r?'Completed park day '+r.day+' · '+r.admitted+' admissions, '+r.turnedAway+' turned away at admissions. '+(s.open?'Next report at the next park day.':'Admissions currently closed.'):'No district report yet. Your first report arrives at the next park-day settlement.');
    const total=r?VisitorOperations.kinds.reduce((a,k)=>{const v=r.services[k];a.requested+=v.requested;a.served+=v.served;a.wait+=v.wait;return a;},{requested:0,served:0,wait:0}):null;
    text('guestDistrict',r?r.districtGuests:'—');text('guestRevenue',r?m(r.revenue):'—');
    text('guestFulfilled',total?(total.requested?Math.round(100*total.served/total.requested)+'%':'No orders'):'—');
    text('guestWait',total?(total.served?Math.round(total.wait/total.served)+' min':'—'):'—');
    businessRows('guestServiceRows',r?VisitorOperations.kinds.map(k=>{const a=r.services[k];return [VisitorOperations.labels[k],a.served+' / '+a.requested+' served'+(a.pricedOut?' · '+a.pricedOut+' priced out':'')+(a.revenue?' · '+m(a.revenue):'')];}):[['Awaiting report','—']]);
    const trouble=r&&VisitorOperations.complaint(r),priced=r?VisitorOperations.kinds.reduce((n,k)=>n+r.services[k].pricedOut,0):0;
    text('guestServiceAdvice',!r?'Connect a café, hotel, attraction, rest area or occupied wildlife gallery to the arrival path.':!r.districtGuests?'No district attendance. Open admissions, staff Guest Services and connect venues to the arrival pavilion.':trouble?trouble.kind.replace(' complaint','')+' · '+trouble.count+' missed requests. Connect another venue, recruit Guest Services staff or reduce admissions.':priced?priced+' potential service orders were declined at the current prices.':'Demand is being met without a major service backlog.');
    businessRows('guestCohortRows',r?[['Park-wide demand',String(r.demand)],['Admitted / turned away',r.admitted+' / '+r.turnedAway],['Guest Services staff',String(r.guestStaff)],...VisitorOperations.profileNames.map((n,i)=>[n,String(r.cohorts[i])])]:[['No settled visitor mix','—']]);
    businessOptions('guestVenue',r?r.venues.map(v=>[String(v.id),visitorVenueName(v)]):[]);
    const v=r?.venues.find(v=>String(v.id)===byId('guestVenue').value);
    byId('guestVenue').disabled=!v;
    businessRows('guestVenueRows',v?[['Service',VisitorOperations.labels[v.kind]],['Requests / served',v.requested+' / '+v.served],['Daily throughput',v.capacity+' · '+v.condition+'% condition'],['Average wait',v.served?Math.round(v.wait/v.served)+' virtual min':'—'],['Revenue',m(v.revenue)]]:[['No available venue report','—']]);
}
let selectedGuestJourney=0;
function selectGuestJourney(value){
    const n=Number(value),r=businessState?.visitorReport;if(typeof value==='string'&&value.trim()!==''&&Number.isInteger(n)&&n>=1&&n<=(r?.journeys?.length||0))selectedGuestJourney=n-1;
    byId('guestIndividual').value=String(selectedGuestJourney+1);refreshGuestJourney();
}
function refreshGuestJourney(){
    if(!byId('guestIndividual'))return;const r=businessState?.visitorReport,journeys=r?.journeys||[],el=byId('guestIndividual');
    selectedGuestJourney=Math.max(0,Math.min(journeys.length-1,selectedGuestJourney));el.disabled=!journeys.length;el.max=String(Math.max(1,journeys.length));if(document.activeElement!==el)el.value=String(selectedGuestJourney+1);
    const g=journeys[selectedGuestJourney],byVenue=new Map((r?.venues||[]).map(v=>[v.id,v]));
    const rows=g?[['Visitor type',VisitorOperations.profileNames[g.profile]],...g.events.map((e,j)=>{
        if(!e)return null;const [status,slot,id,wait]=e,v=byVenue.get(id);return [VisitorOperations.labels[VisitorOperations.kinds[j]],GuestJourney.statusNames[status]+(v?' · '+visitorVenueName(v):'')+(status===4&&wait?' · '+wait+' min wait':'')];
    }).filter(Boolean)]:[['No individual record','Next settled park day']];
    businessRows('guestIndividualRows',rows);const can=!!g&&g.events.some(e=>e&&e[0]>=3)&&businessState.open&&businessState.guests>0;byId('guestJourneyReplay').disabled=!can;
    text('guestJourneyNote',g?'Day '+r.day+' · Guest '+(selectedGuestJourney+1)+' of '+journeys.length+'. Historical service record; replay uses currently reachable paths and does not generate income.':'After the next settled day, inspect individual service requests and replay their reachable destinations.');
}
function replayGuestJourney(){
    const s=businessState,r=s?.visitorReport;if(!s?.open||!s.guests||!GuestJourney.build(CanopyGuests.analyse(parkDevelopment),r,selectedGuestJourney)){text('guestJourneyNote','No currently reachable stops for this guest, or admissions are closed. Choose another guest.');return false;}
    switchTab('parkMap');developmentMode('build');return CanopyStudio.startJourney(selectedGuestJourney);
}
function setGuestShift(shift){
    if(!Object.hasOwn(VisitorOperations.shifts,shift))return false;businessSync();businessState.guestShift=shift;refreshFacilityOperations();saveGame();return true;
}
function refreshFacilityOperations(){
    if(!businessState||!byId('facilitySelect'))return;const s=businessState,m=Business.money,actual=new Map(parkDevelopment.canopy.items.map(p=>[p.id,p]));
    const list=s.facilities.filter(v=>actual.get(v.id)?.key===v.key);businessOptions('facilitySelect',list.map(v=>[String(v.id),visitorVenueName(v)+' · '+v.condition+'%']));
    const v=list.find(v=>String(v.id)===byId('facilitySelect').value),wear=s.settings.facilityWear!==false,cost=v?(100-v.condition)*12:0;
    byId('facilitySelect').disabled=!v;byId('facilityRepair').disabled=!v||!wear||!cost||s.cash<cost;text('facilityRepair',cost?'Repair · '+m(cost):'Repair facility');
    businessRows('facilityRows',v?[['Condition',v.condition+'%'],['Next-day throughput',String(VisitorOperations.capacityFor(v.key,wear?v.condition:100))],['Contractor repair',m(cost)]]:[['No facility record','Next settled park day']]);
    text('facilityAdvice',!wear?'Facility wear is disabled by management settings.':(s.staff.maintenance*8)+' preventative repair points per park day. Below 80% condition capacity falls; below 25% venues close. Hire engineers or fund a contractor.');
    byId('guestShift').value=s.guestShift;const shift=VisitorOperations.shifts[s.guestShift];businessRows('guestShiftRows',[['Morning',String((shift[0]+shift[1])*s.staff.guest)+' paid orders'],['Midday',String((shift[2]+shift[3])*s.staff.guest)+' paid orders'],['Evening',String((shift[4]+shift[5])*s.staff.guest)+' paid orders'],['Daily total',String(12*s.staff.guest)+' paid orders']]);
}
function businessSection(value){
    if(!['overview','staff','finance','acquisitions','relations','prestige'].includes(value))return;
    for(const k of ['overview','staff','finance','acquisitions','relations','prestige']){byId('business_'+k).hidden=k!==value;const b=byId('businessTab_'+k);b.classList.toggle('active',k===value);b.setAttribute('aria-pressed',String(k===value));}
    refreshBusiness();
}
function businessOptions(id,entries){
    const el=byId(id);if(!el)return;const selected=el.value;
    if(Array.from(el.options).map(o=>o.value).join('|')!==entries.map(e=>e[0]).join('|')){setOptions(id,entries.map(e=>e[0]),selected);}
    Array.from(el.options).forEach((o,i)=>{if(o.textContent!==entries[i][1])o.textContent=entries[i][1];});
}
function businessRows(id,rows){
    const el=byId(id);if(!el)return;const key=JSON.stringify(rows);if(el.dataset.rowKey===key)return;el.dataset.rowKey=key;el.innerHTML='';
    for(const [label,value] of rows){const row=document.createElement('div');row.className='business-row';const a=document.createElement('span'),b=document.createElement('strong');a.textContent=label;b.textContent=value;row.appendChild(a);row.appendChild(b);el.appendChild(row);}
}
function refreshBusiness(){
    if(!businessState||!byId('business'))return;const s=businessState,m=Business.money,r=s.lastReport;
    text('businessCash',m(s.cash));text('businessGuests',s.guests.toLocaleString());text('businessRep',s.reputation+'%');text('businessNet',r?m(r.net):'—');
    text('businessStatus',s.open?'Admissions open':'Admissions closed');text('businessOpen',s.open?'Close admissions':'Open admissions');
    byId('businessOpen').disabled=!s.open&&Boolean(containmentState?.incident&&!containmentState.incident.drill);
    text('businessSatisfaction',s.satisfaction+'%');text('businessDay',String(businessDay()+1));text('businessArrears',m(s.arrears));text('businessAlerts',s.cases.filter(c=>c.status==='open').length+' outstanding cases');
    text('businessNotice',containmentState?.incident&&!containmentState.incident.drill?'Containment breach: admissions suspended. See Operations to recover the asset.':s.arrears?'Operating expenses have created arrears. Pay outstanding obligations in Finance.':s.open?'Park is accepting visitors. Daily reports settle every 30 seconds of active play.':'Admissions paused. Research contracts may still generate revenue.');
    if(document.activeElement!==byId('businessTicket'))byId('businessTicket').value=String(s.ticket);byId('businessInsured').checked=s.insured;byId('businessDemand').value=s.settings.demand;
    byId('businessRevenueModel').value=s.settings.revenueModel??'classic';
    text('businessRevenueModelNote',s.settings.revenueModel==='development'?'Basic research tours allow early income; connected, operational venues increase admission capacity and generate actual sales. No automatic concession income.':'Existing admission and concession rules. Change models any time; the next settlement uses the selected model.');
    for(const k of ['expenses','complaints','liability','facilityWear'])byId('business_'+k).checked=s.settings[k];
    businessRows('businessStaffRows',Object.entries(Business.departments).map(([k,d])=>[d.name,s.staff[k]+' · '+m(d.salary*s.staff[k])+'/day']));
    businessOptions('businessDepartment',Object.entries(Business.departments).map(([k,d])=>[k,d.name]));
    const k=byId('businessDepartment').value,d=Business.departments[k];
    text('businessDepartmentInfo',d?m(d.hire)+' hiring cost · '+m(d.salary)+'/day per employee':'Select a department');
    byId('businessHire').disabled=!d||s.staff[k]>=30||s.cash<d.hire;byId('businessRelease').disabled=!d||s.staff[k]<=0;
    text('businessStaffNote',s.injuredUntil>businessDay()?'One responder is temporarily on medical leave.':'No active medical leave. Guest staffing sets admission capacity and district checkout throughput; engineering, veterinary and ranger coverage affect satisfaction; researchers generate contracts.');
    businessRows('businessReport',r?[['Admissions',m(r.admissions)],...(s.visitorReport?[['General concessions',m(r.concessions-s.visitorReport.revenue)],['District venue sales',m(s.visitorReport.revenue)]]:[['Concessions',m(r.concessions)]]),['Research contracts',m(r.contracts)],['Genetic sponsorships',m(r.sponsorships||0)],['Payroll',m(-r.payroll)],['Utilities & upkeep',m(-r.utilities)],['Animal upkeep',m(-r.feed)],['Insurance',m(-r.insurance)],['District service supplies',m(-(r.guestSupplies||0))],['Operating result',m(r.net)]]:[['First operating report','At the next park day']]);
    businessRows('businessLedger',s.ledger.slice(0,12).map(e=>['Day '+(e.day+1)+' · '+e.label,m(e.amount)]));
    byId('businessPayArrears').disabled=!s.arrears||!s.cash;
    businessOptions('businessSupply',Object.entries(Business.supplies).map(([k,d])=>[k,d.name+' · '+m(d.cost)]));
    const item=Business.supplies[byId('businessSupply').value];text('businessSupplyInfo',item?item.amount+' '+(item===Business.supplies.advertising?'days of increased demand':'uses for specimen care'):'Choose a purchase');
    byId('businessBuy').disabled=!item||s.cash<item.cost||(item===Business.supplies.ration?s.rations:item===Business.supplies.medical?s.medical:s.marketing)+item.amount>120;
    text('businessInventory',s.rations+' rations · '+s.medical+' medical kits · '+s.marketing+' marketing days');
    const cases=s.cases.filter(c=>c.status==='open');businessOptions('businessCase',cases.map(c=>[String(c.id),c.kind+' · '+m(c.cost)]));
    const c=cases.find(c=>String(c.id)===byId('businessCase').value);
    text('businessCaseInfo',c?'Day '+(c.day+1)+' · '+m(c.cost)+' settlement.':'No open cases.');
    byId('businessSettle').disabled=!c||s.cash<c.cost;
    businessRows('businessCaseHistory',s.cases.slice(0,12).map(c=>[c.kind+' · day '+(c.day+1),c.status==='open'?'Open · '+m(c.cost):'Resolved']));
    refreshVisitorOperations();refreshGuestJourney();refreshFacilityOperations();refreshPrestige();
}
