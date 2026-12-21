const dinoDatabase = [
    { id: 1, name: "Brachiosaurus", zone: "Zone A: Canopy / Jungle", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 1", rarity: "Common", requiredShards: 10, status: "Grazing high trees", type: "longneck", baseMood: "🌱 [CALM / GRAZING]", emoji: "🌱", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 2, name: "Velociraptor", zone: "Zone B: Heavy Security Pen", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 4", rarity: "Epic", requiredShards: 25, status: "Pacing perimeter", type: "raptor", baseMood: "⚠️ [HUNTING / ALERT]", emoji: "⚠️", moodState: "alert", trait: "Standard DNA", color: "#ff3344" },
    { id: 3, name: "Triceratops", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Common", requiredShards: 12, status: "Herd resting", type: "ceratopsian", baseMood: "🌿 [HERD RESTING]", emoji: "🌿", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 4, name: "Tyrannosaurus Rex", zone: "Zone D: Volcanic Ridge", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 5", rarity: "Apex", requiredShards: 30, status: "Stalking tree line", type: "trex", baseMood: "👑 [APEX STALKING]", emoji: "👑", moodState: "alert", trait: "Standard DNA", color: "#ff3344" },
    { id: 5, name: "Stegosaurus", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Rare", requiredShards: 15, status: "Wandering scrub", type: "stegosaur", baseMood: "🍃 [BROWSING]", emoji: "🍃", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 6, name: "Dilophosaurus", zone: "Zone B: Heavy Security Pen", paddock: "Paddock Beta", diet: "Carnivore", threat: "Level 3", rarity: "Rare", requiredShards: 15, status: "Flaring neck frill", type: "frilled_raptor", baseMood: "🧪 [VENOM CHARGED]", emoji: "🧪", moodState: "agitated", trait: "Standard DNA", color: "#ff3344" },
    { id: 7, name: "Parasaurolophus", zone: "Zone E: Wetland Delta", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 1", rarity: "Common", requiredShards: 10, status: "Wading in shallow water", type: "hadrosaur", baseMood: "🎵 [VOCALIZING]", emoji: "🎵", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 8, name: "Ankylosaurus", zone: "Zone C: Plains / Savannah", paddock: "Paddock Beta", diet: "Herbivore", threat: "Level 2", rarity: "Rare", requiredShards: 18, status: "Hunkered down (Armored)", type: "ankylosaur", baseMood: "🛡️ [DEFENSIVE]", emoji: "🛡️", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 9, name: "Gallimimus", zone: "Zone C: Plains / Savannah", paddock: "Paddock Beta", diet: "Omnivore", threat: "Level 1", rarity: "Common", requiredShards: 10, status: "Flock sprinting (Flighty)", type: "flocky", baseMood: "💨 [SPRINTING]", emoji: "💨", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 10, name: "Compsognathus", zone: "Zone B: Heavy Security Pen", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 2", rarity: "Common", requiredShards: 10, status: "Swarming in pack (Flighty)", type: "swarm", baseMood: "🔴 [PACK SWARM]", emoji: "🔴", moodState: "alert", trait: "Standard DNA", color: "#ff3344" },
    { id: 11, name: "Microceratus", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 1", rarity: "Common", requiredShards: 10, status: "Foraging in underbrush (Tiny)", type: "tiny_ceratopsian", baseMood: "🌿 [HIDDEN IN BRUSH]", emoji: "🌿", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 12, name: "Pteranodon", zone: "Zone F: Coastal Cliff Aviary", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 3", rarity: "Rare", requiredShards: 15, status: "Soaring over cliffs", type: "pterosaur", baseMood: "🦅 [SOARING]", emoji: "🦅", moodState: "calm", trait: "Standard DNA", color: "#ff3344" },
    { id: 13, name: "Dimorphodon", zone: "Zone F: Coastal Cliff Aviary", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 2", rarity: "Common", requiredShards: 10, status: "Fluttering rapidly (Flighty)", type: "small_flyer", baseMood: "🦇 [RAPID FLUTTER]", emoji: "🦇", moodState: "alert", trait: "Standard DNA", color: "#ff3344" },
    { id: 14, name: "Mosasaurus", zone: "Zone G: Deep Water Lagoon", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 5", rarity: "Apex", requiredShards: 30, status: "Circling deep water", type: "aquatic", baseMood: "🌊 [SUB-SURFACE]", emoji: "🌊", moodState: "calm", trait: "Standard DNA", color: "#00f0ff" },
    { id: 15, name: "Baryonyx", zone: "Zone E: Wetland Delta", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 4", rarity: "Epic", requiredShards: 22, status: "Fishing in stream", type: "baryonyx", baseMood: "🐟 [HUNTING FISH]", emoji: "🐟", moodState: "alert", trait: "Standard DNA", color: "#ff3344" },
    { id: 16, name: "Cryo-Raptor", zone: "Zone H: Glacial Tundra", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 4", rarity: "Epic", requiredShards: 22, status: "Prowling snowdrifts", type: "tundra", baseMood: "❄️ [CRYO-ACTIVE]", emoji: "❄️", moodState: "alert", trait: "Standard DNA", color: "#ff3344" },
    { id: 17, name: "Spinosaurus", zone: "Zone G: Deep Water Lagoon", paddock: "Paddock Beta", diet: "Carnivore", threat: "Level 5", rarity: "Apex", requiredShards: 30, status: "Hunting near shoreline", type: "spinosaurus", baseMood: "⚡ [TERRITORIAL]", emoji: "⚡", moodState: "alert", trait: "Standard DNA", color: "#ff3344" },
    { id: 18, name: "Allosaurus", zone: "Zone D: Volcanic Ridge", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 4", rarity: "Epic", requiredShards: 25, status: "Prowling rocky outcrop", type: "trex", baseMood: "🔥 [AGRESSIVE]", emoji: "🔥", moodState: "alert", trait: "Standard DNA", color: "#ff3344" },
    { id: 19, name: "Carnotaurus", zone: "Zone D: Volcanic Ridge", paddock: "Paddock Beta", diet: "Carnivore", threat: "Level 4", rarity: "Epic", requiredShards: 22, status: "Testing horned skull", type: "baryonyx", baseMood: "🐂 [SPRINT READY]", emoji: "🐂", moodState: "alert", trait: "Standard DNA", color: "#ff3344" },
    { id: 20, name: "Corythosaurus", zone: "Zone E: Wetland Delta", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 1", rarity: "Common", requiredShards: 10, status: "Calling out by river", type: "hadrosaur", baseMood: "🎶 [HERD CALL]", emoji: "🎶", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 21, name: "Diplodocus", zone: "Zone A: Canopy / Jungle", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Rare", requiredShards: 15, status: "Whipping long tail", type: "longneck", baseMood: "🌴 [CANOPY BROWSING]", emoji: "🌴", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 22, name: "Dryosaurus", zone: "Zone A: Canopy / Jungle", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 1", rarity: "Common", requiredShards: 10, status: "Sprinting through ferns", type: "flocky", baseMood: "👀 [VIGILANT]", emoji: "👀", moodState: "alert", trait: "Standard DNA", color: "#2ecc71" },
    { id: 23, name: "Edmontosaurus", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Common", requiredShards: 10, status: "Grazing peacefully", type: "hadrosaur", baseMood: "🌿 [CALM GRAZING]", emoji: "🌿", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 24, name: "Euoplocephalus", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Rare", requiredShards: 15, status: "Swishing club tail", type: "ankylosaur", baseMood: "🛡️ [ARMOR LOCKED]", emoji: "🛡️", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 25, name: "Giganotosaurus", zone: "Zone D: Volcanic Ridge", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 5", rarity: "Apex", requiredShards: 30, status: "Resting in clearing", type: "trex", baseMood: "👑 [DOMINANT APEX]", emoji: "👑", moodState: "calm", trait: "Standard DNA", color: "#ff3344" },
    { id: 26, name: "Kentrosaurus", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Rare", requiredShards: 15, status: "Displaying shoulder spikes", type: "stegosaur", baseMood: "🌵 [SPIKE DISPLAY]", emoji: "🌵", moodState: "alert", trait: "Standard DNA", color: "#2ecc71" },
    { id: 27, name: "Metriacanthosaurus", zone: "Zone B: Heavy Security Pen", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 3", rarity: "Rare", requiredShards: 18, status: "Stalking enclosure fence", type: "baryonyx", baseMood: "⚡ [TESTING FENCE]", emoji: "⚡", moodState: "alert", trait: "Standard DNA", color: "#ff3344" },
    { id: 28, name: "Mamenchisaurus", zone: "Zone A: Canopy / Jungle", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Rare", requiredShards: 15, status: "Reaching highest branches", type: "longneck", baseMood: "🌿 [REACHING CANOPY]", emoji: "🌿", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 29, name: "Pachycephalosaurus", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Rare", requiredShards: 15, status: "Headbutting training post", type: "tiny_ceratopsian", baseMood: "💥 [HEADBUTTING]", emoji: "💥", moodState: "agitated", trait: "Standard DNA", color: "#2ecc71" },
    { id: 30, name: "Pentaceratops", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Rare", requiredShards: 15, status: "Displaying massive frill", type: "ceratopsian", baseMood: "🛡️ [FRILL DISPLAY]", emoji: "🛡️", moodState: "alert", trait: "Standard DNA", color: "#2ecc71" },
    { id: 31, name: "Proceratosaurus", zone: "Zone B: Heavy Security Pen", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 2", rarity: "Common", requiredShards: 10, status: "Chittering in shadows", type: "swarm", baseMood: "🌑 [SHADOW STALKING]", emoji: "🌑", moodState: "calm", trait: "Standard DNA", color: "#ff3344" },
    { id: 32, name: "Sauropelta", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Rare", requiredShards: 15, status: "Resting armored back", type: "ankylosaur", baseMood: "🛡️ [RESTING ARMORED]", emoji: "🛡️", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 33, name: "Sinoceratops", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Rare", requiredShards: 15, status: "Grazing with herd", type: "ceratopsian", baseMood: "🌿 [HERD GRAZING]", emoji: "🌿", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 34, name: "Suchomimus", zone: "Zone E: Wetland Delta", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 4", rarity: "Epic", requiredShards: 22, status: "Paddling in shallows", type: "spinosaurus", baseMood: "🌊 [PADDLING]", emoji: "🌊", moodState: "calm", trait: "Standard DNA", color: "#ff3344" },
    { id: 35, name: "Therizinosaurus", zone: "Zone A: Canopy / Jungle", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 3", rarity: "Epic", requiredShards: 22, status: "Swishing giant claws", type: "trex", baseMood: "⚔️ [CLAW SWISHING]", emoji: "⚔️", moodState: "alert", trait: "Standard DNA", color: "#2ecc71" },
    { id: 36, name: "Torosaurus", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Rare", requiredShards: 15, status: "Low-frill grazing", type: "ceratopsian", baseMood: "🌱 [BROWSING]", emoji: "🌱", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 37, name: "Troodon", zone: "Zone B: Heavy Security Pen", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 3", rarity: "Rare", requiredShards: 18, status: "Night vision active", type: "frilled_raptor", baseMood: "🌙 [NOCTURNE ACTIVE]", emoji: "🌙", moodState: "alert", trait: "Standard DNA", color: "#ff3344" },
    { id: 38, name: "Tuojiangosaurus", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Rare", requiredShards: 15, status: "Chewing dry brush", type: "stegosaur", baseMood: "🍂 [DRY BROWSING]", emoji: "🍂", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 39, name: "Tyrannotitan", zone: "Zone D: Volcanic Ridge", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 5", rarity: "Apex", requiredShards: 30, status: "Guarding territory", type: "trex", baseMood: "🔥 [TERRITORY GUARD]", emoji: "🔥", moodState: "alert", trait: "Standard DNA", color: "#ff3344" },
    { id: 40, name: "Utahraptor", zone: "Zone B: Heavy Security Pen", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 4", rarity: "Epic", requiredShards: 22, status: "Testing reinforced wire", type: "raptor", baseMood: "⚡ [WIRE TESTING]", emoji: "⚡", moodState: "agitated", trait: "Standard DNA", color: "#ff3344" },
    { id: 41, name: "Wuerhosaurus", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Rare", requiredShards: 15, status: "Low-slung browsing", type: "stegosaur", baseMood: "🌱 [LOW BROWSING]", emoji: "🌱", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 42, name: "Zuniceratops", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 1", rarity: "Common", requiredShards: 10, status: "Junior herd grazing", type: "tiny_ceratopsian", baseMood: "🍼 [JUNIOR GRAZING]", emoji: "🍼", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 43, name: "Albertosaurus", zone: "Zone D: Volcanic Ridge", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 4", rarity: "Epic", requiredShards: 22, status: "Patrolling ridge line", type: "baryonyx", baseMood: "🌋 [RIDGE PATROL]", emoji: "🌋", moodState: "alert", trait: "Standard DNA", color: "#ff3344" },
    { id: 44, name: "Amargasaurus", zone: "Zone A: Canopy / Jungle", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Rare", requiredShards: 15, status: "Showing double-spined neck", type: "longneck", baseMood: "🌴 [SPINE DISPLAY]", emoji: "🌴", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 45, name: "Archaeornithomimus", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Omnivore", threat: "Level 1", rarity: "Common", requiredShards: 10, status: "Scavenging near herd", type: "flocky", baseMood: "🦴 [SCAVENGING]", emoji: "🦴", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 46, name: "Atrociraptor", zone: "Zone B: Heavy Security Pen", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 4", rarity: "Epic", requiredShards: 22, status: "Aggressive pacing", type: "raptor", baseMood: "😡 [HIGH AGGRESSION]", emoji: "😡", moodState: "agitated", trait: "Standard DNA", color: "#ff3344" },
    { id: 47, name: "Cearadactylus", zone: "Zone F: Coastal Cliff Aviary", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 2", rarity: "Rare", requiredShards: 15, status: "Gliding over surf", type: "small_flyer", baseMood: "🌊 [SURF GLIDING]", emoji: "🌊", moodState: "calm", trait: "Standard DNA", color: "#f1c40f" },
    { id: 48, name: "Ceratosaurus", zone: "Zone D: Volcanic Ridge", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 3", rarity: "Rare", requiredShards: 18, status: "Sniffing sulfur vents", type: "baryonyx", baseMood: "💨 [VENT SNIFFING]", emoji: "💨", moodState: "calm", trait: "Standard DNA", color: "#ff3344" },
    { id: 49, name: "Chasmosaurus", zone: "Zone C: Plains / Savannah", paddock: "Paddock Alpha", diet: "Herbivore", threat: "Level 2", rarity: "Rare", requiredShards: 15, status: "Resting shade", type: "ceratopsian", baseMood: "🌳 [SHADE RESTING]", emoji: "🌳", moodState: "calm", trait: "Standard DNA", color: "#2ecc71" },
    { id: 50, name: "Concavenator", zone: "Zone D: Volcanic Ridge", paddock: "Paddock Alpha", diet: "Carnivore", threat: "Level 4", rarity: "Epic", requiredShards: 22, status: "Showing back hump", type: "baryonyx", baseMood: "🌋 [HUMP DISPLAY]", emoji: "🌋", moodState: "alert", trait: "Standard DNA", color: "#ff3344" }
];

const baseSpecies = dinoDatabase.map(d => ({ ...d }));
const BASE_SPECIES_COUNT = baseSpecies.length;
let genomeVault = Object.create(null);
dinoDatabase.forEach(d => {
    genomeVault[d.name] = { count: 0, required: d.requiredShards, rarity: d.rarity };
});
genomeVault["Brachiosaurus"].count = 10;

const sectorList = [
    "Zone A: Canopy / Jungle",
    "Zone B: Heavy Security Pen",
    "Zone C: Plains / Savannah",
    "Zone D: Volcanic Ridge",
    "Zone E: Wetland Delta",
    "Zone F: Coastal Cliff Aviary",
    "Zone G: Deep Water Lagoon",
    "Zone H: Glacial Tundra"
];

const availablePaddocks = ["Paddock Alpha", "Paddock Beta", "Paddock Gamma", "Paddock Delta"];

const paddocksBySector = Object.fromEntries(sectorList.map(zone => [zone, [...availablePaddocks]]));
const baseVoltages = [10000, 50000, 10000, 50000, 20000, 40000, 35000, 45000];
let zoneVoltages = [...baseVoltages];
let splicedTotal = 0;
let hybridTotal = 0;
let nextHybridId = BASE_SPECIES_COUNT + 1;
let miningFrameId = null;
let miningDeadline = 0;
let nextFlushAt = 0;
let eventHistory = [];
const MAX_RIG_LEVEL = 10;
const MAX_LAB_LEVEL = 3;
const MAX_PADDOCKS = 24;
const MAX_HYBRIDS = 100;
let amber = 250;
let dna = 500;
let labLevel = 1;
let drillLevel = 1;
let extractionTimer = 30;
let timerInterval = null;
let miningX = 300;
let miningY = 150;
let miningNodes = [];
let drillStability = 100;
let miningActive = false;

let activeFeedIndex = 0;
let activeSectorFilter = "Zone A: Canopy / Jungle";
let animationFrameId = null;

function switchTab(tabId, event) {
    const panel = document.getElementById(tabId);
    if (!panel) return;
    if (tabId !== 'miningScreen') stopMiningSession('Mining paused: leaving facility.');
    if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
    document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('nav button').forEach(b => {
        const active = b.dataset.tab === tabId || (tabId === 'sectorDetailView' && b.dataset.tab === 'sectors');
        b.classList.toggle('active', active);
        b.setAttribute('aria-current', active ? 'page' : 'false');
    });
    panel.classList.add('active');
    if (tabId === 'parkView') {
        const unlocked = getUnlockedDinos();
        if (!unlocked.some(d => d.id === dinoDatabase[activeFeedIndex]?.id)) activeFeedIndex = dinoDatabase.indexOf(unlocked[0]);
        updateFeedSelectors();
        if (activeFeedIndex >= 0) loadOpticFeed(activeFeedIndex);
    } else if (tabId === 'sectorDetailView') renderSectorCensus(activeSectorFilter);
    else if (tabId === 'biosphere') renderBiosphereRegistry();
    else if (tabId === 'genomeVault') renderGenomeVault();
    else if (tabId === 'genetics') updateLabUI();
    else if (tabId === 'miningScreen') { updateMiningUI(); drawMiningCanvas(); }
}

function logMessage(text) {
    eventHistory.push(`[${new Date().toLocaleTimeString()}] ${text}`);
    eventHistory = eventHistory.slice(-30);
    const output = document.getElementById('logOutput');
    output.textContent = eventHistory.slice().reverse().join('\n');
    output.scrollTop = 0;
}

function initApp() {
    const restored = loadGame();
    const sectorBtnContainer = document.getElementById('sectorFilterButtons');
    sectorBtnContainer.innerHTML = '';
    sectorList.forEach(sec => {
        const button = document.createElement('button');
        button.className = 'sector-btn';
        button.style.whiteSpace = 'nowrap';
        button.textContent = sec.split(':')[0];
        button.onclick = () => openSectorDetail(sec);
        sectorBtnContainer.appendChild(button);
    });
    initMiningCanvas();
    refreshGameUI();
    switchTab('sectors');
    logMessage(restored ? 'Saved park restored. Terminal v8.8 online.' : 'Terminal v8.8 online.');
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopMiningSession('Mining session ended while terminal was hidden.');
    });
}

function getUnlockedDinos() {
    return dinoDatabase.filter(d => d.hybrid || genomeVault[d.name]?.count >= d.requiredShards);
}

function updateFeedSelectors() {
    let unlocked = getUnlockedDinos();
    const selectorContainer = document.getElementById('feedSelectorButtons');
    if(!selectorContainer) return;
    selectorContainer.innerHTML = '';
    unlocked.forEach((d) => {
        let realIdx = dinoDatabase.findIndex(item => item.id === d.id);
        let btn = document.createElement('button');
        btn.className = 'sector-btn';
        btn.style.whiteSpace = 'nowrap';
        btn.innerText = `${d.id}. ${d.name}`;
        btn.onclick = () => jumpToFeed(realIdx);
        selectorContainer.appendChild(btn);
    });
}

function renderGenomeVault() {
    const vaultGrid = document.getElementById('genomeVaultGrid');
    if(!vaultGrid) return;
    vaultGrid.innerHTML = '';

    let unlockedCount = 0;
    baseSpecies.forEach(d => {
        let record = genomeVault[d.name] || { count: 0, required: d.requiredShards, rarity: d.rarity };
        let isCompleted = record.count >= record.required;
        if (isCompleted) unlockedCount++;
        let percentage = Math.min(100, Math.round((record.count / record.required) * 100));

        let card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <div class="sector-details">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <strong style="color: ${isCompleted ? 'var(--neon-green)' : 'var(--text-main)'};">${d.name}</strong>
                    <span style="font-size:0.7rem; color:var(--neon-cyan); border:1px solid var(--neon-cyan); padding:2px 6px;">${d.rarity}</span>
                </div>
                <div class="sector-row"><span>Shards Collected:</span> <strong style="color:var(--neon-cyan);">${record.count} / ${record.required}</strong></div>
                <div class="sector-row"><span>Genome Completion:</span> <strong style="color:${isCompleted ? 'var(--neon-green)' : 'var(--neon-amber)'};">${percentage}% ${isCompleted ? '✅ UNLOCKED' : '🔒 LOCKED'}</strong></div>
            </div>
        `;
        vaultGrid.appendChild(card);
    });
    document.getElementById('vaultCount').innerText = unlockedCount;
    updateFeedSelectors();
    updateWuTargetSelect();
}

function initMiningCanvas() {
    const canvas = document.getElementById('miningCanvas');
    if (!canvas) return;
    canvas.onclick = event => {
        if (!miningActive) return;
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        mineAt((event.clientX - rect.left) * canvas.width / rect.width,
            (event.clientY - rect.top) * canvas.height / rect.height);
    };
    drawMiningCanvas();
}

function mineAt(x, y) {
    if (!miningActive) return false;
    if (Date.now() >= miningDeadline) { stopMiningSession('Extraction complete.'); return false; }
    let nearest = -1, best = Infinity;
    miningNodes.forEach((node, i) => {
        const dist = Math.hypot(x - node.x, y - node.y);
        if (dist <= node.radius + 8 && dist < best) { nearest = i; best = dist; }
    });
    if (nearest < 0) {
        drillStability = Math.max(0, drillStability - Math.max(5, 19 - 2 * (drillLevel - 1)));
        updateMiningUI();
        if (drillStability === 0) stopMiningSession('Drill overheated. Extraction ended.');
        return false;
    }
    const node = miningNodes.splice(nearest, 1)[0];
    const record = genomeVault[node.dinoName];
    const before = record.count;
    record.count = Math.min(record.required, record.count + drillLevel);
    dna += (node.isRare ? 15 : 5) * drillLevel;
    amber += (node.isRare ? 20 : 5) * drillLevel;
    const unlocked = before < record.required && record.count === record.required;
    if (unlocked) {
        logMessage(`Genome unlocked: ${node.dinoName}. Specimen added to the registry.`);
        renderGenomeVault();
        renderBiosphereRegistry();
    } else logMessage(`Extracted ${record.count - before} ${node.dinoName} shards plus amber and DNA.`);
    if (!miningNodes.length) spawnMiningNodes();
    updateResourceUI();
    saveGame();
    return true;
}

function spawnMiningNodes() {
    const canvas = document.getElementById('miningCanvas');
    miningNodes = Array.from({ length: 4 + drillLevel }, () => {
        const incomplete = baseSpecies.filter(d => genomeVault[d.name].count < d.requiredShards);
        const pool = incomplete.length ? incomplete : baseSpecies;
        const rare = pool.filter(d => ['Epic', 'Apex'].includes(d.rarity));
        const common = pool.filter(d => !rare.includes(d));
        const candidates = Math.random() < Math.min(0.65, 0.18 + 0.04 * (drillLevel - 1)) ? rare : common;
        const choices = candidates.length ? candidates : pool;
        const dino = choices[Math.floor(Math.random() * choices.length)];
        const isRare = ['Epic', 'Apex'].includes(dino.rarity);
        return { x: 30 + Math.random() * (canvas.width - 60), y: 30 + Math.random() * (canvas.height - 60),
            radius: isRare ? 14 : 10, isRare, dinoName: dino.name,
            vx: (Math.random() - 0.5) * 100, vy: (Math.random() - 0.5) * 100 };
    });
}

function drawMiningCanvas() {
    const canvas = document.getElementById('miningCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#020408'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const node of miningNodes) {
        ctx.fillStyle = node.isRare ? '#ffb000' : '#00f0ff';
        ctx.beginPath(); ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2); ctx.fill();
    }
    if (!miningActive) {
        ctx.fillStyle = '#8caa9a'; ctx.font = '14px monospace';
        ctx.textAlign = 'center'; ctx.fillText('DRILL STANDBY — ENGAGE EXTRACTION', canvas.width / 2, canvas.height / 2);
        ctx.textAlign = 'start';
    }
}

function runMiningFrame(timestamp) {
    if (!miningActive) return;
    if (Date.now() >= miningDeadline) { stopMiningSession('Extraction complete.'); return; }
    const canvas = document.getElementById('miningCanvas');
    const dt = Math.min(0.05, (timestamp - (runMiningFrame.lastTime ?? timestamp)) / 1000);
    runMiningFrame.lastTime = timestamp;
    for (const node of miningNodes) {
        node.x += node.vx * dt; node.y += node.vy * dt;
        if (node.x < 20 || node.x > canvas.width - 20) { node.vx *= -1; node.x = Math.max(20, Math.min(canvas.width - 20, node.x)); }
        if (node.y < 20 || node.y > canvas.height - 20) { node.vy *= -1; node.y = Math.max(20, Math.min(canvas.height - 20, node.y)); }
    }
    drawMiningCanvas();
    miningFrameId = requestAnimationFrame(runMiningFrame);
}

function startMiningDrill() {
    if (miningActive || !document.getElementById('miningScreen').classList.contains('active')) return;
    miningActive = true;
    drillStability = 100;
    nextFlushAt = 0;
    extractionTimer = 25 + drillLevel * 5;
    miningDeadline = Date.now() + extractionTimer * 1000;
    spawnMiningNodes();
    runMiningFrame.lastTime = null;
    timerInterval = setInterval(() => {
        extractionTimer = Math.max(0, Math.ceil((miningDeadline - Date.now()) / 1000));
        if (!extractionTimer) stopMiningSession('Extraction complete.');
        else updateMiningUI();
    }, 200);
    updateMiningUI();
    miningFrameId = requestAnimationFrame(runMiningFrame);
    logMessage('Amber extraction started.');
}

function stopMiningSession(reason) {
    if (!miningActive) return;
    miningActive = false;
    clearInterval(timerInterval); timerInterval = null;
    if (miningFrameId !== null) cancelAnimationFrame(miningFrameId);
    miningFrameId = null; miningNodes = [];
    if (reason) logMessage(reason);
    updateMiningUI(); drawMiningCanvas(); saveGame();
}

function coolDownDrill() {
    if (!miningActive || Date.now() < nextFlushAt || drillStability === 100) return;
    drillStability = Math.min(100, drillStability + 40);
    nextFlushAt = Date.now() + 5000;
    updateMiningUI();
    logMessage('Thermal flush restored up to 40% stability. Cooldown: 5 seconds.');
}

function upgradeDrillRig() {
    if (miningActive || drillLevel >= MAX_RIG_LEVEL) return;
    const cost = drillLevel * 100;
    if (amber < cost) { logMessage(`Insufficient amber: need ${cost}.`); return; }
    amber -= cost; drillLevel++;
    extractionTimer = 25 + drillLevel * 5;
    logMessage(`Mining rig upgraded to level ${drillLevel}.`);
    updateResourceUI(); updateMiningUI(); saveGame();
}

function updateWuTargetSelect() {
    const select = document.getElementById('wuTargetSelect');
    const previous = select.value;
    select.innerHTML = '';
    for (const d of getUnlockedDinos()) {
        const opt = document.createElement('option');
        opt.value = String(d.id); opt.textContent = `${d.id}. ${d.name} [${d.rarity}]`;
        select.appendChild(opt);
    }
    if (Array.from(select.options).some(opt => opt.value === previous)) select.value = previous;
    updateSpliceCostDisplay();
    updateHybridBaseSelect();
}

function updateSpliceCostDisplay() {
    const dino = getUnlockedDinos().find(d => d.id === Number(document.getElementById('wuTargetSelect').value));
    document.getElementById('spliceCostLabel').textContent = dino
        ? `Target: ${dino.name} // Current trait: ${dino.trait} // Cost: ${dino.requiredShards * 3} DNA.`
        : 'Unlock a specimen to splice its genome.';
    document.getElementById('spliceButton').disabled = !dino;
}

function renderBiosphereRegistry() {
    const rosterGrid = document.getElementById('masterRosterGrid');
    if(!rosterGrid) return;
    rosterGrid.innerHTML = '';
    let unlockedDinos = getUnlockedDinos();
    document.getElementById('unlockedBiosphereCount').innerText = `Discovered: ${unlockedDinos.filter(d => !d.hybrid).length} / ${BASE_SPECIES_COUNT} | Hybrids: ${unlockedDinos.filter(d => d.hybrid).length}`;

    unlockedDinos.forEach((d) => {
        let realIdx = dinoDatabase.findIndex(item => item.id === d.id);
        let rCard = document.createElement('div');
        rCard.className = 'card';
        rCard.innerHTML = `
            <div class="sector-details">
                <strong style="color:var(--neon-green);">${d.name} [ID: ${d.id}]</strong>
                <p style="font-size:0.8rem;">Sector: <strong>${d.zone}</strong></p>
                <p style="font-size:0.8rem; color:var(--neon-amber);">Paddock: <strong>${d.paddock}</strong></p>
                <p style="font-size:0.8rem;">Trait: ${d.trait}</p>
                ${d.hybrid ? `<p style="font-size:0.8rem;">Donors: ${d.donor1} + ${d.donor2}</p>` : ""}
                <button class="sector-btn" style="margin-top:8px;" onclick="jumpToFeed(${realIdx})">🌐 Live Optic Feed</button>
            </div>
        `;
        rosterGrid.appendChild(rCard);
    });
}

function jumpToFeed(index) {
    activeFeedIndex = index;
    switchTab('parkView');
}

function boostClimateVoltage(zoneNum) {
    const i = zoneNum - 1;
    if (!Number.isInteger(i) || i < 0 || i >= zoneVoltages.length) return;
    if (zoneVoltages[i] >= 60000) { logMessage('Fence already at maximum simulated voltage.'); return; }
    if (amber < 10) { logMessage('Fence boost requires 10 amber.'); return; }
    amber -= 10; zoneVoltages[i] = Math.min(60000, zoneVoltages[i] + 10000);
    updateResourceUI(); updatePowerUI();
    logMessage(`Fence boost applied to ${sectorList[i]} (10 amber).`); saveGame();
}

function triggerDinoMood(action) {
    const dino = dinoDatabase[activeFeedIndex];
    if (!dino || !getUnlockedDinos().includes(dino)) return;
    if (action === 'feed') {
        dino.moodState = 'calm'; dino.baseMood = '🥗 [FED & CONTENT]'; dino.emoji = '🥗';
    } else if (action === 'agitate') {
        dino.moodState = 'agitated'; dino.baseMood = '⚡ [AGITATED / THREATENING]'; dino.emoji = '⚡';
    } else return;
    updateTelemetry(dino);
    logMessage(`${dino.name}: ${dino.baseMood}`); saveGame();
}

function openSectorDetail(sectorName) {
    activeSectorFilter = sectorName;
    switchTab('sectorDetailView', null);
}

function renderSectorCensus(sectorName) {
    let titleEl = document.getElementById('selectedSectorTitle');
    if(titleEl) titleEl.innerText = `Paddocks & Census // ${sectorName}`;
    
    let unlockedDinos = getUnlockedDinos();
    let filteredDinos = unlockedDinos.filter(d => d.zone === sectorName);
    
    let popCountEl = document.getElementById('sectorPopCount');
    if(popCountEl) popCountEl.innerText = `Registered Specimens: ${filteredDinos.length}`;

    let paddocksContainer = document.getElementById('paddocksContainer');
    if(paddocksContainer) {
        paddocksContainer.innerHTML = '';
        paddocksBySector[sectorName].forEach(pad => {
            let padDinos = filteredDinos.filter(d => d.paddock === pad);
            let padDiv = document.createElement('div');
            padDiv.className = 'paddock-card';
            padDiv.innerHTML = `<strong style="color:var(--neon-amber);">${pad}</strong> (${padDinos.length} specimens: ${padDinos.map(d => d.name).join(', ') || 'Empty'})`;
            paddocksContainer.appendChild(padDiv);
        });
    }

    const mixed = paddocksBySector[sectorName].filter(pad => {
        const animals = filteredDinos.filter(d => d.paddock === pad);
        return animals.some(d => d.diet === 'Carnivore') && animals.some(d => d.diet !== 'Carnivore');
    });
    document.getElementById('sectorCompatSummary').textContent = !filteredDinos.length ? 'Cohabitation: no registered specimens.'
        : mixed.length ? `Cohabitation warning: mixed carnivore and non-carnivore residents in ${mixed.join(', ')}. Review assignments.`
        : 'Cohabitation: no mixed carnivore/non-carnivore paddocks detected (basic screening only).';
    const censusGrid = document.getElementById('sectorCensusGrid');
    if(censusGrid) {
        censusGrid.innerHTML = '';
        filteredDinos.forEach(d => {
            let globalIdx = dinoDatabase.findIndex(item => item.id === d.id);
            let cCard = document.createElement('div');
            cCard.className = 'card';
            cCard.innerHTML = `
                <div class="sector-details">
                    <strong style="color:var(--neon-green);">${d.name} [ID: ${d.id}]</strong>
                    <div class="sector-row"><span>Paddock:</span> <strong style="color: var(--neon-amber);">${d.paddock}</strong></div>
                    <div class="sector-row"><span>Diet:</span> <strong style="color: var(--neon-cyan);">${d.diet}</strong></div>
                    <button class="sector-btn" style="margin-top:8px;" onclick="jumpToFeed(${globalIdx})">🌐 Live Optic Feed</button>
                </div>
            `;
            censusGrid.appendChild(cCard);
        });
    }
}

function reassignSectorFromTelemetry(newSector) {
    const dino = dinoDatabase[activeFeedIndex];
    if (!dino || !getUnlockedDinos().includes(dino) || !sectorList.includes(newSector)) return;
    dino.zone = newSector;
    if (!paddocksBySector[newSector].includes(dino.paddock)) dino.paddock = paddocksBySector[newSector][0];
    updateTelemetry(dino); renderBiosphereRegistry(); renderSectorCensus(newSector);
    logMessage(`Telemetry Transfer: ${dino.name} moved to ${newSector}.`); saveGame();
}

function reassignPaddockFromTelemetry(newPaddock) {
    const dino = dinoDatabase[activeFeedIndex];
    if (!dino || !getUnlockedDinos().includes(dino) || !paddocksBySector[dino.zone].includes(newPaddock)) return;
    dino.paddock = newPaddock; updateTelemetry(dino); renderBiosphereRegistry(); renderSectorCensus(dino.zone);
    logMessage(`Telemetry Partition: ${dino.name} moved to ${newPaddock}.`); saveGame();
}

// CRYSTAL-CLEAR OPTIC FEED RENDERER WITH SHARP CANVASES
function loadOpticFeed(index) {
    activeFeedIndex = index;
    let currentDino = dinoDatabase[activeFeedIndex];

    if (!currentDino || !getUnlockedDinos().includes(currentDino)) return;
    updateTelemetry(currentDino);
    const canvas = document.getElementById('uniqueOpticCanvas');
    if(!canvas) return;
    const ctx = canvas.getContext('2d');
    if(animationFrameId !== null) cancelAnimationFrame(animationFrameId);

    let entityX = 200; let targetX = 400; let legCycle = 0; let previousFrame = null;

    function renderOpticFeed(timestamp = performance.now()) {
        const dt = Math.min(0.05, (timestamp - (previousFrame ?? timestamp)) / 1000); previousFrame = timestamp;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if(currentDino.zone.includes("Canopy")) {
            ctx.fillStyle = '#020f05'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#051f0a'; ctx.fillRect(0, 0, canvas.width, 60);
        } else if(currentDino.zone.includes("Security")) {
            ctx.fillStyle = '#0d0f12'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#161a22'; ctx.fillRect(0, 240, canvas.width, 110);
        } else if(currentDino.zone.includes("Plains")) {
            ctx.fillStyle = '#101407'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#1a220c'; ctx.fillRect(0, 250, canvas.width, 100);
        } else if(currentDino.zone.includes("Volcanic")) {
            ctx.fillStyle = '#140303'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#ff330022'; ctx.fillRect(0, 260, canvas.width, 90);
        } else if(currentDino.zone.includes("Wetland")) {
            ctx.fillStyle = '#030810'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#061220'; ctx.fillRect(0, 220, canvas.width, 130);
        } else if(currentDino.zone.includes("Aviary")) {
            ctx.fillStyle = '#030b14'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else if(currentDino.zone.includes("Lagoon")) {
            ctx.fillStyle = '#010814'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#021630'; ctx.fillRect(0, 200, canvas.width, 150);
        } else if(currentDino.zone.includes("Tundra")) {
            ctx.fillStyle = '#0a121c'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#ffffff11'; ctx.fillRect(0, 260, canvas.width, 90);
        } else {
            ctx.fillStyle = '#050a05'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        ctx.strokeStyle = '#1e331e'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, 270); ctx.lineTo(canvas.width, 270); ctx.stroke();

        if(Math.abs(entityX - targetX) < 2) targetX = Math.random() * (canvas.width - 200) + 100;
        if(Math.abs(targetX - entityX) > 0.5) {
            entityX += Math.sign(targetX - entityX) * Math.min(Math.abs(targetX - entityX), 60 * dt);
            legCycle += 15 * dt;
        }

        let skinColor = currentDino.color || '#2ecc71';
        if(currentDino.moodState === 'agitated') skinColor = '#ff3344';

        ctx.save();
        ctx.translate(entityX, 0);
        let lOffset = Math.sin(legCycle) * 6;

        let pType = currentDino.type;
        ctx.fillStyle = skinColor;

        if(pType === 'longneck') {
            ctx.fillRect(-20, 190, 90, 45);
            ctx.fillRect(50, 130, 14, 70);
            ctx.fillRect(44, 120, 24, 14);
            ctx.fillRect(-30, 200, 70, 30);
        } else if(pType === 'raptor' || pType === 'frilled_raptor') {
            ctx.fillRect(-15, 205, 60, 35);
            ctx.fillRect(35, 180, 14, 30);
            ctx.beginPath(); ctx.arc(44, 175, 8, 0, Math.PI*2); ctx.fill();
            ctx.fillRect(-45, 210, 45, 12);
        } else if(pType === 'trex') {
            ctx.fillRect(-25, 190, 85, 50);
            ctx.fillRect(45, 160, 22, 45);
            ctx.beginPath(); ctx.arc(58, 150, 14, 0, Math.PI*2); ctx.fill();
            ctx.fillRect(-55, 205, 65, 20);
        } else if(pType === 'aquatic' || pType === 'spinosaurus') {
            ctx.fillRect(-30, 200, 100, 40);
            ctx.beginPath(); ctx.moveTo(0, 200); ctx.lineTo(20, 160); ctx.lineTo(40, 200); ctx.fill();
            ctx.fillRect(55, 185, 25, 25);
        } else if(pType === 'pterosaur' || pType === 'small_flyer') {
            ctx.fillRect(-15, 120, 40, 20);
            ctx.beginPath(); ctx.moveTo(-15, 130); ctx.lineTo(-60, 100); ctx.lineTo(-10, 140); ctx.fill();
            ctx.beginPath(); ctx.moveTo(25, 130); ctx.lineTo(70, 100); ctx.lineTo(20, 140); ctx.fill();
        } else {
            ctx.fillRect(-20, 200, 80, 40);
            ctx.fillRect(45, 180, 15, 30);
            ctx.beginPath(); ctx.arc(52, 175, 10, 0, Math.PI*2); ctx.fill();
        }

        if (!['aquatic', 'pterosaur', 'small_flyer'].includes(pType)) {
            ctx.fillStyle = '#111d11';
            ctx.fillRect(-5, 235, 10, 35 + lOffset);
            ctx.fillRect(35, 235, 10, 35 - lOffset);
        }
        ctx.restore();

        ctx.font = '12px Courier New';
        ctx.fillStyle = '#00f0ff';
        ctx.fillText(`CAM-FEED // ID: ${currentDino.id} - ${currentDino.name.toUpperCase()}`, 15, 25);
        
        ctx.fillStyle = 'rgba(0,0,0,0.85)';
        ctx.fillRect(canvas.width - 55, 12, 42, 32);
        ctx.strokeStyle = currentDino.moodState === 'agitated' ? '#ff3344' : '#ffb000';
        ctx.strokeRect(canvas.width - 55, 12, 42, 32);
        ctx.font = '18px sans-serif';
        ctx.fillText(currentDino.emoji, canvas.width - 45, 34);

        ctx.font = '11px Courier New';
        ctx.fillStyle = 'rgba(0,0,0,0.85)';
        ctx.fillRect(12, 35, 230, 22);
        ctx.strokeStyle = currentDino.moodState === 'agitated' ? '#ff3344' : '#ffb000';
        ctx.strokeRect(12, 35, 230, 22);
        ctx.fillStyle = '#ffb000';
        ctx.fillText(`STATUS: ${currentDino.baseMood}`, 18, 50);

        if(document.getElementById('parkView').classList.contains('active')) {
            animationFrameId = requestAnimationFrame(renderOpticFeed);
        }
    }
    renderOpticFeed();
}

window.onload = initApp;
