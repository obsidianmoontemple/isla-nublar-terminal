// Shared game-state, UI synchronization and versioned local save support.
const SAVE_KEY = 'isla-terminal-v88-save';
const TRAITS = ['Standard DNA', 'Amphibian Regeneration Matrix', 'Cuttlefish Camouflage', 'Viper Toxic Gland', 'Avian Growth Accelerator', 'Bioluminescent Chromatophores'];
const PRIMARY_DONORS = ['Tree Frog', 'Pit Viper', 'Cuttlefish', 'Gorgonian Coral'];
const SECONDARY_DONORS = ['Basilisk Lizard', 'Wolverine', 'Electric Eel', 'Scorpion'];
const MOODS = {
    feed: { moodState: 'calm', baseMood: '🥗 [FED & CONTENT]', emoji: '🥗' },
    agitate: { moodState: 'agitated', baseMood: '⚡ [AGITATED / THREATENING]', emoji: '⚡' }
};
const byId = id => document.getElementById(id);
function text(id, value) { const el = byId(id); if (el) el.textContent = String(value); }

function updateResourceUI() {
    ['amberCount', 'miningAmberCount', 'opsAmberCount'].forEach(id => text(id, amber));
    ['dnaCount', 'miningDnaCount', 'opsDnaCount'].forEach(id => text(id, dna));
}
function updateMiningUI() {
    text('drillLevelText', drillLevel);
    text('drillTier', `Level ${drillLevel}`);
    text('tierTime', `${25 + drillLevel * 5}s`);
    text('tierPayload', `${drillLevel.toFixed(1)}x`);
    text('miningTimer', extractionTimer);
    text('drillStability', `${drillStability}%`);
    text('rigUpgradeButton', drillLevel >= MAX_RIG_LEVEL ? 'MAXIMUM RIG LEVEL' : `UPGRADE RIG LEVEL (Cost: ${drillLevel * 100} Amber)`);
    byId('rigUpgradeButton').disabled = miningActive || drillLevel >= MAX_RIG_LEVEL;
    byId('drillStartButton').disabled = miningActive;
    const flushRemaining = Math.max(0, Math.ceil((nextFlushAt - Date.now()) / 1000));
    byId('flushButton').disabled = !miningActive || flushRemaining > 0 || drillStability === 100;
    text('flushButton', flushRemaining && miningActive ? `THERMAL FLUSH (${flushRemaining}s)` : 'THERMAL FLUSH');
}
function updateLabUI() {
    ['labLevelDisplay', 'labLevelNav', 'stationLabLevel'].forEach(id => text(id, labLevel));
    text('splicedCount', splicedTotal); text('hybridCount', hybridTotal);
    const button = byId('labUpgradeButton');
    button.disabled = labLevel >= MAX_LAB_LEVEL;
    text('labUpgradeButton', button.disabled ? 'MAXIMUM LAB LEVEL' : 'UPGRADE LAB LEVEL (150 Amber, 200 DNA)');
    text('labLevelDesc', labLevel >= 3 ? 'Lab Level 3: Gene Splicing and Hybridization are unlocked.' : `Lab Level ${labLevel}: Gene Splicing unlocked. Hybridization requires Level 3.`);
    byId('hybridCard').classList.toggle('locked-feature', labLevel < 3);
    text('hybridLockText', labLevel < 3 ? `🔒 LOCKED: Requires Lab Level 3 (Current: Level ${labLevel})` : 'HYBRIDIZATION UNLOCKED');
    ['hybridBase','hybridDonor1','hybridDonor2','hybridButton'].forEach(id => { byId(id).disabled = labLevel < 3; });
    updateWuTargetSelect();
}
function updatePowerUI() {
    zoneVoltages.forEach((value, i) => {
        text(`zone${i + 1}Voltage`, value.toLocaleString('en-US') + 'V' + (value === 60000 ? ' (MAX)' : ''));
        byId(`zone${i + 1}Voltage`).style.color = value > baseVoltages[i] ? 'var(--neon-amber)' : 'var(--neon-cyan)';
    });
    const total = zoneVoltages.reduce((sum, v) => sum + v, 0);
    const base = baseVoltages.reduce((sum, v) => sum + v, 0);
    text('gridLoad', `${Math.round(total / base * 160)} MW (simulated)`);
}
function refreshGameUI() {
    updateResourceUI(); updateMiningUI(); updatePowerUI(); updateLabUI();
    renderGenomeVault(); renderBiosphereRegistry(); renderSectorCensus(activeSectorFilter);
    const unlocked = getUnlockedDinos();
    if (unlocked.length) {
        if (!unlocked.includes(dinoDatabase[activeFeedIndex])) activeFeedIndex = dinoDatabase.indexOf(unlocked[0]);
        updateTelemetry(dinoDatabase[activeFeedIndex]);
    }
}
function updateTelemetry(dino) {
    text('activeFeedTitle', `Isla Nublar Live Optics // ${dino.zone} [${dino.paddock}]`);
    text('telemetryName', dino.name); text('telemetrySector', dino.zone);
    text('telemetryPaddock', dino.paddock); text('telemetryDiet', dino.diet);
    text('telemetryStatusTag', dino.baseMood); text('telemetryType', dino.type.toUpperCase() + ' PHYSIOLOGY');
    text('telemetryThreat', dino.threat); text('telemetryTrait', dino.trait);
    setOptions('telemetrySectorSelect', sectorList, dino.zone);
    setOptions('telemetryPaddockSelect', paddocksBySector[dino.zone], dino.paddock);
}
function setOptions(id, values, chosen) {
    const select = byId(id);
    select.innerHTML = '';
    values.forEach(value => {
        const opt = document.createElement('option'); opt.value = value; opt.textContent = value; select.appendChild(opt);
    });
    if (values.includes(chosen)) select.value = chosen;
}
function upgradeLabLevel() {
    if (labLevel >= MAX_LAB_LEVEL) return;
    if (amber < 150 || dna < 200) { logMessage('Lab upgrade requires 150 amber and 200 DNA.'); return; }
    amber -= 150; dna -= 200; labLevel++;
    logMessage(`Laboratory upgraded to level ${labLevel}.`); updateResourceUI(); updateLabUI(); saveGame();
}
function executeGeneSplice() {
    const dino = getUnlockedDinos().find(d => d.id === Number(byId('wuTargetSelect').value));
    const trait = byId('wuTraitSelect').value;
    if (!dino || !TRAITS.slice(1).includes(trait)) { logMessage('Select an unlocked specimen and a valid trait.'); return; }
    if (dino.trait === trait) { logMessage('Specimen already has that trait.'); return; }
    const cost = dino.requiredShards * 3;
    if (dna < cost) { logMessage(`Splicing requires ${cost} DNA.`); return; }
    dna -= cost; dino.trait = trait; splicedTotal++;
    logMessage(`${dino.name} trait updated to ${trait}.`);
    updateResourceUI(); updateLabUI();
    if (dino === dinoDatabase[activeFeedIndex]) updateTelemetry(dino);
    saveGame();
}
function updateHybridBaseSelect() {
    const select = byId('hybridBase');
    if (!select) return;
    const previous = select.value;
    const available = getUnlockedDinos().filter(d => !d.hybrid);
    setOptions('hybridBase', available.map(d => d.name), previous);
    updateHybridNamePreview();
}
function hybridName(base, p, s, id) {
    return `${base.name} / ${p.split(' ').map(w => w[0]).join('')}-${s.split(' ').map(w => w[0]).join('')} H${id}`;
}
function updateHybridNamePreview() {
    const base = getUnlockedDinos().find(d => !d.hybrid && d.name === byId('hybridBase').value);
    const p = byId('hybridDonor1').value, s = byId('hybridDonor2').value;
    text('hybridNamePreview', base && PRIMARY_DONORS.includes(p) && SECONDARY_DONORS.includes(s) ? hybridName(base, p, s, nextHybridId) : 'Select an unlocked base species');
}
function makeHybrid(base, p, s, id) {
    return {...base, id, name: hybridName(base, p, s, id), hybrid: true, rarity: 'Hybrid',
        baseId: base.id, donor1: p, donor2: s, trait: 'Standard DNA'};
}
function breedNamedHybrid() {
    if (labLevel < 3 || hybridTotal >= MAX_HYBRIDS) { logMessage('Hybridization unavailable: level 3 required or registry capacity reached.'); return; }
    const base = getUnlockedDinos().find(d => !d.hybrid && d.name === byId('hybridBase').value);
    const p = byId('hybridDonor1').value, s = byId('hybridDonor2').value;
    if (!base || !PRIMARY_DONORS.includes(p) || !SECONDARY_DONORS.includes(s)) { logMessage('Select an unlocked base species and valid donors.'); return; }
    if (amber < 200 || dna < 300) { logMessage('Hybridization requires 200 amber and 300 DNA.'); return; }
    amber -= 200; dna -= 300;
    const hybrid = makeHybrid(base, p, s, nextHybridId++);
    dinoDatabase.push(hybrid); hybridTotal++;
    logMessage(`Hybrid registered: ${hybrid.name}.`); refreshGameUI(); updateHybridNamePreview(); saveGame();
}
function createPaddock() {
    const pads = paddocksBySector[activeSectorFilter];
    if (!pads || pads.length >= MAX_PADDOCKS) { logMessage('Paddock limit reached.'); return; }
    const name = `Paddock ${pads.length + 1}`;
    pads.push(name);
    renderSectorCensus(activeSectorFilter);
    const dino = dinoDatabase[activeFeedIndex];
    if (dino?.zone === activeSectorFilter) updateTelemetry(dino);
    logMessage(`${name} constructed in ${activeSectorFilter}.`); saveGame();
}
function balanceGrid() {
    zoneVoltages = [...baseVoltages]; updatePowerUI();
    logMessage('Simulated grid balanced; boosts reset to baseline.'); saveGame();
}
function scanPerimeters() {
    const boosted = zoneVoltages.filter((v, i) => v > baseVoltages[i]).length;
    logMessage(`Perimeter review: 8 simulated zones; ${boosted} boosted. No breach model implemented yet.`);
}

// Only validated, versioned game data enters the engine; imports never inject HTML.
function snapshotGame() {
    const specimens = dinoDatabase.map(d => ({id: d.id, zone: d.zone, paddock: d.paddock, trait: d.trait,
        mood: d.baseMood === MOODS.feed.baseMood ? 'feed' : d.baseMood === MOODS.agitate.baseMood ? 'agitate' : 'default',
        ...(d.hybrid ? {baseId: d.baseId, donor1: d.donor1, donor2: d.donor2} : {})}));
    return {version: 1, amber, dna, labLevel, drillLevel, splicedTotal, zoneVoltages: [...zoneVoltages],
        paddockCounts: sectorList.map(zone => paddocksBySector[zone].length),
        shards: baseSpecies.map(d => genomeVault[d.name].count), specimens};
}
function validInt(value, min, max) { return Number.isSafeInteger(value) && value >= min && value <= max; }
function validateGame(data) {
    if (!data || data.version !== 1 || !validInt(data.amber, 0, Number.MAX_SAFE_INTEGER) || !validInt(data.dna, 0, Number.MAX_SAFE_INTEGER)
        || !validInt(data.labLevel, 1, MAX_LAB_LEVEL) || !validInt(data.drillLevel, 1, MAX_RIG_LEVEL)
        || !validInt(data.splicedTotal, 0, Number.MAX_SAFE_INTEGER)
        || !Array.isArray(data.shards) || data.shards.length !== BASE_SPECIES_COUNT
        || !data.shards.every((v,i) => validInt(v, 0, baseSpecies[i].requiredShards))
        || data.shards[0] !== baseSpecies[0].requiredShards
        || !Array.isArray(data.paddockCounts) || data.paddockCounts.length !== sectorList.length
        || !data.paddockCounts.every(v => validInt(v, 4, MAX_PADDOCKS))
        || !Array.isArray(data.zoneVoltages) || data.zoneVoltages.length !== sectorList.length
        || !data.zoneVoltages.every((v,i) => validInt(v, baseVoltages[i], 60000))
        || !Array.isArray(data.specimens) || !validInt(data.specimens.length, BASE_SPECIES_COUNT, BASE_SPECIES_COUNT + MAX_HYBRIDS)) {
        throw Error('Invalid or unsupported v8.8 saved game.');
    }
    const pads = Object.fromEntries(sectorList.map((zone,i) => [zone, [...availablePaddocks,
        ...Array.from({length: data.paddockCounts[i]-4}, (_,j) => `Paddock ${j+5}`)]]));
    const restored = data.specimens.map((entry,i) => {
        if (!entry || entry.id !== i+1 || !sectorList.includes(entry.zone) || !pads[entry.zone].includes(entry.paddock)
            || !TRAITS.includes(entry.trait) || !['default','feed','agitate'].includes(entry.mood)) throw Error('Invalid specimen record.');
        let dino;
        if (i < BASE_SPECIES_COUNT) dino = {...baseSpecies[i]};
        else {
            const base = baseSpecies.find(d => d.id === entry.baseId);
            if (!base || data.shards[base.id-1] !== base.requiredShards ||
                !PRIMARY_DONORS.includes(entry.donor1) || !SECONDARY_DONORS.includes(entry.donor2)) throw Error('Invalid hybrid record.');
            dino = makeHybrid(base, entry.donor1, entry.donor2, entry.id);
        }
        Object.assign(dino, {zone: entry.zone, paddock: entry.paddock, trait: entry.trait}, MOODS[entry.mood] || {});
        return dino;
    });
    return {data, pads, restored};
}
function applyValidatedGame({data, pads, restored}) {
    amber = data.amber; dna = data.dna; labLevel = data.labLevel; drillLevel = data.drillLevel; splicedTotal = data.splicedTotal;
    zoneVoltages = [...data.zoneVoltages]; Object.assign(paddocksBySector, pads);
    dinoDatabase.splice(0, dinoDatabase.length, ...restored);
    baseSpecies.forEach((d,i) => { genomeVault[d.name].count = data.shards[i]; });
    hybridTotal = restored.length - BASE_SPECIES_COUNT; nextHybridId = restored.length + 1;
    activeFeedIndex = 0; activeSectorFilter = sectorList[0];
    extractionTimer = 25 + drillLevel * 5; drillStability = 100;
}
function saveGame() {
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(snapshotGame()));
        text('saveStatus', 'Saved locally');
        return true;
    } catch {
        text('saveStatus', 'Local save unavailable — export a backup');
        return false;
    }
}
function loadGame() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) { text('saveStatus', 'New game — not saved yet'); return false; }
        applyValidatedGame(validateGame(JSON.parse(raw)));
        text('saveStatus', 'Saved game loaded');
        return true;
    } catch {
        text('saveStatus', 'Save unavailable or invalid; new game loaded');
        return false;
    }
}
function exportGame() {
    const blob = new Blob([JSON.stringify(snapshotGame(), null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'isla-terminal-v8.8-save.json';
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    logMessage('Save backup exported.');
}
async function importGame(file) {
    if (!file) return;
    try {
        if (file.size > 1024 * 1024) throw Error('Save file too large.');
        const validated = validateGame(JSON.parse(await file.text()));
        if (!confirm('Replace your current park progress with this saved game?')) return;
        stopMiningSession();
        applyValidatedGame(validated);
        refreshGameUI(); switchTab('sectors'); saveGame();
        logMessage('Game backup imported.');
    } catch (error) { logMessage(`Import rejected: ${error.message}`); }
    finally { byId('importSaveFile').value = ''; }
}
