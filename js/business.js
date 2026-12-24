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
    const defaults={expenses:true,complaints:true,liability:true,demand:'normal'};
    const cap=1000000000, limit=(v,lo=0,hi=cap)=>Math.max(lo,Math.min(hi,v));
    const int=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi;
    function create(time=0,security={}) {
        return {cash:25000,diamonds:0,finds:0,open:!(security.incident&&!security.incident.drill),ticket:35,insured:false,settings:{...defaults},
            staff:Object.fromEntries(Object.entries(departments).map(([k,v])=>[k,v.start])),rations:0,medical:0,marketing:0,
            arrears:0,reputation:80,guests:0,satisfaction:85,lastDay:Math.floor(time/30),ledger:[],cases:[],nextCase:1,
            income:0,outgo:0,lastReport:null,seenInjuries:security.humanInjuries||0,seenLosses:security.humanLosses||0,lastBreach:security.incident?.id||0,injuredUntil:0};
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
            if(s.settings.liability)charge(s,s.insured?300:900,day,'Emergency response',true);}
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
    function closeDay(s,day,world){
        if(day<=s.lastDay)return false;
        const real=world.breach===true;const ranger=Math.max(0,s.staff.ranger-(s.injuredUntil>day?1:0));
        const welfare=world.animals.length?world.animals.reduce((n,a)=>n+Math.max(0,a.health-a.stress*.35),0)/world.animals.length:0;
        const diversity=new Set(world.animals.map(a=>a.speciesId)).size;
        const development=world.development||{appeal:0,capacity:0,upkeep:0};
        const capacity=Math.min(900,s.staff.guest*30+(s.staff.guest?development.capacity:0)),service=limit(ranger*18+s.staff.maintenance*12+s.staff.vet*10,0,100);
        const priceFactor=limit(1-(s.ticket-35)/90,.15,1.4);
        const demandFactor={relaxed:1.3,normal:1,hard:.72}[s.settings.demand];
        const demand=Math.round((60+diversity*15+Math.min(world.animals.length,60)*2+development.appeal*2)*(s.reputation/100)*priceFactor*demandFactor*(s.marketing>0?1.45:1));
        s.guests=s.open&&!real?Math.max(0,Math.min(demand,capacity)):0;
        s.satisfaction=Math.round(limit(45+welfare*.36+service*.22-(s.ticket>60?12:0)-(demand>capacity?8:0)+(s.staff.guest>0?limit(development.guestService||0,0,12):0),0,100));
        if(s.guests)s.reputation=limit(s.reputation+(s.satisfaction>=76?1:s.satisfaction<55?-3:0),0,100);
        const districtGuests=Math.min(s.guests,development.guestCapacity||0),extra=Math.min(districtGuests*5,development.guestConcessions||0);
        const admissions=s.guests*s.ticket,concessions=s.guests*7+extra;
        const sponsorships=Math.max(0,Math.min(world.sponsorships||0,cap-s.cash));
        if(sponsorships)earn(s,sponsorships,day,'Genetic sponsorships');
        const contracts=world.animals.length?Math.min(5,s.staff.research)*180:0;
        const payroll=Object.entries(departments).reduce((n,[k,d])=>n+s.staff[k]*d.salary,0);
        const utilities=120+world.paddocks*12+world.boosts*45+development.upkeep,feed=world.animals.length*18,insurance=s.insured?210:0;
        const expenses=s.settings.expenses?payroll+utilities+feed+insurance:0;
        if(admissions)earn(s,admissions,day,'Admissions');if(concessions)earn(s,concessions,day,'Concessions');if(contracts)earn(s,contracts,day,'Research contract');
        if(s.settings.expenses){for(const [label,cost] of [['Payroll',payroll],['Utilities & upkeep',utilities],['Animal upkeep',feed],['Insurance premium',insurance]])if(cost)charge(s,cost,day,label,true);}
        if(s.settings.complaints&&s.guests&&s.satisfaction<76&&day%3===0)addCase(s,'Guest service complaint',day,120);
        if(s.marketing>0)s.marketing--;
        s.cases=s.cases.filter(c=>c.status==='open'||day-c.day<8);
        s.lastReport={day,admissions,concessions,contracts,sponsorships,payroll:s.settings.expenses?payroll:0,utilities:s.settings.expenses?utilities:0,feed:s.settings.expenses?feed:0,insurance:s.settings.expenses?insurance:0,net:admissions+concessions+contracts+sponsorships-expenses};
        s.lastDay=day;return true;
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
        if(!['relaxed','normal','hard'].includes(v.settings.demand))bad();s.settings.demand=v.settings.demand;
        if(!Array.isArray(v.ledger)||v.ledger.length>40||!Array.isArray(v.cases)||v.cases.length>30)bad();
        s.ledger=v.ledger.map(e=>{if(!e||!int(e.day,0,day)||typeof e.label!=='string'||e.label.length>120||!int(e.amount,-cap,cap))bad();return {day:e.day,label:e.label,amount:e.amount};});
        const ids=new Set();s.cases=v.cases.map(c=>{if(!c||!int(c.id,1,s.nextCase-1)||ids.has(c.id)||!int(c.day,0,day)||!['Guest service complaint','Responder liability claim'].includes(c.kind)||!['open','resolved'].includes(c.status)||!int(c.cost,0,cap))bad();ids.add(c.id);return {id:c.id,kind:c.kind,day:c.day,status:c.status,cost:c.cost};});
        if(v.lastReport!==null){const r=v.lastReport;if(!r||!int(r.day,1,day)||r.day!==s.lastDay)bad();s.lastReport={day:r.day};
            for(const k of ['admissions','concessions','contracts','payroll','utilities','feed','insurance','net']){if(!int(r[k],k==='net'?-cap:0,cap))bad();s.lastReport[k]=r[k];}
            if(r.sponsorships!==undefined&&!int(r.sponsorships,0,cap))bad();s.lastReport.sponsorships=r.sponsorships||0;
            if(r.net!==r.admissions+r.concessions+r.contracts+s.lastReport.sponsorships-r.payroll-r.utilities-r.feed-r.insurance)bad();}
        return s;
    }
    return {create,restore,departments,supplies,money,charge,earn,hire,release,purchase,discover,addCase,settle,payArrears,observe,closeDay};
})();
let businessState=null;
const businessDay=()=>Math.floor(parkSeconds/DAY_SECONDS);
function businessSync(){businessState??=Business.create(parkSeconds,containmentState);}
function operationalCharge(cost,label){businessSync();if(!Business.charge(businessState,cost,businessDay(),label)){logMessage('Insufficient park cash: '+Business.money(cost)+' required.');return false;}updateResourceUI();return true;}
function availableRangers(){return Math.max(0,(businessState?.staff.ranger??3)-(businessState?.injuredUntil>businessDay()?1:0));}
function businessTick(){
    businessSync();
    const s=businessState,day=businessDay(),wasOpen=s.open;
    let changed=Business.observe(s,containmentState,day);
    if(wasOpen&&!s.open)logMessage('EXECUTIVE ALERT · Admissions suspended during real containment breach.');
    if(day>s.lastDay){Business.closeDay(s,day,{animals,paddocks:Object.values(paddocksBySector).reduce((n,p)=>n+p.length,0),boosts:zoneVoltages.filter((v,i)=>v>baseVoltages[i]).length,breach:Boolean(containmentState.incident&&!containmentState.incident.drill),sponsorships:geneDay(day),development:ParkDevelopment.stats(parkDevelopment)});const r=s.lastReport;logMessage('PARK DAY CLOSED · '+s.guests+' guests · operating result '+Business.money(r.net)+(r.sponsorships?' · '+Business.money(r.sponsorships)+' sponsorships':''),'Business');changed=true;}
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
    if(!ok){logMessage('Action unavailable: check the selected item, balance or staffing limit.');return;}
    logMessage(({open:s.open?'Admissions reopened':'Admissions paused',hire:'Staff recruitment completed',release:'Staff release completed',purchase:'Procurement delivered',settle:'Case settled',arrears:'Outstanding balance payment processed'})[action]+' · Cash '+moneyForNotice(s.cash),'Business');
    updateResourceUI();refreshBusiness();refreshContainment();saveGame();
}
function moneyForNotice(n){return Business.money(n);}
function businessSetting(k,v){
    businessSync();const s=businessState;
    if(k==='ticket'){const n=Number(v);if(!Number.isInteger(n)||n<5||n>100){refreshBusiness();return;}s.ticket=n;}
    else if(k==='insured'&&typeof v==='boolean')s.insured=v;
    else if(['expenses','complaints','liability'].includes(k)&&typeof v==='boolean')s.settings[k]=v;
    else if(k==='demand'&&['relaxed','normal','hard'].includes(v))s.settings.demand=v;
    else return;
    refreshBusiness();saveGame();
}
function businessSection(value){
    if(!['overview','staff','finance','acquisitions','relations'].includes(value))return;
    for(const k of ['overview','staff','finance','acquisitions','relations']){byId('business_'+k).hidden=k!==value;const b=byId('businessTab_'+k);b.classList.toggle('active',k===value);b.setAttribute('aria-pressed',String(k===value));}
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
    byId('businessTicket').value=String(s.ticket);byId('businessInsured').checked=s.insured;byId('businessDemand').value=s.settings.demand;
    for(const k of ['expenses','complaints','liability'])byId('business_'+k).checked=s.settings[k];
    businessRows('businessStaffRows',Object.entries(Business.departments).map(([k,d])=>[d.name,s.staff[k]+' · '+m(d.salary*s.staff[k])+'/day']));
    businessOptions('businessDepartment',Object.entries(Business.departments).map(([k,d])=>[k,d.name]));
    const k=byId('businessDepartment').value,d=Business.departments[k];
    text('businessDepartmentInfo',d?m(d.hire)+' hiring cost · '+m(d.salary)+'/day per employee':'Select a department');
    byId('businessHire').disabled=!d||s.staff[k]>=30||s.cash<d.hire;byId('businessRelease').disabled=!d||s.staff[k]<=0;
    text('businessStaffNote',s.injuredUntil>businessDay()?'One responder is temporarily on medical leave.':'No active medical leave. Guest staffing sets capacity; engineering, veterinary and ranger coverage affect satisfaction; researchers generate contracts.');
    businessRows('businessReport',r?[['Admissions',m(r.admissions)],['Concessions',m(r.concessions)],['Research contracts',m(r.contracts)],['Genetic sponsorships',m(r.sponsorships||0)],['Payroll',m(-r.payroll)],['Utilities & upkeep',m(-r.utilities)],['Animal upkeep',m(-r.feed)],['Insurance',m(-r.insurance)],['Operating result',m(r.net)]]:[['First operating report','At the next park day']]);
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
}
