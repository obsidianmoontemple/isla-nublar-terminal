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

// v9.4 — independent IDs preserve all v9.3 hybrid IDs (51–150).
dinoDatabase.push(
    {"id":1001,"name":"Woolly Mammoth","zone":"Zone H: Glacial Tundra","paddock":"Paddock Alpha","diet":"Herbivore","threat":"Level 2","rarity":"Rare","requiredShards":18,"status":"Browsing snow-covered grass","type":"mammoth","baseMood":"[BROWSING SNOW-COVERED GRASS]","emoji":"❄️","moodState":"calm","trait":"Standard DNA","color":"#2ecc71","collection":"Glacial","habitatZones":[7],"herd":true,"development":"embryo"},
    {"id":1002,"name":"Woolly Rhinoceros","zone":"Zone H: Glacial Tundra","paddock":"Paddock Alpha","diet":"Herbivore","threat":"Level 3","rarity":"Rare","requiredShards":18,"status":"Scraping snow from forage","type":"ice_mammal","baseMood":"[SCRAPING SNOW FROM FORAGE]","emoji":"❄️","moodState":"calm","trait":"Standard DNA","color":"#2ecc71","collection":"Glacial","habitatZones":[7],"herd":false,"development":"embryo"},
    {"id":1003,"name":"Smilodon","zone":"Zone H: Glacial Tundra","paddock":"Paddock Alpha","diet":"Carnivore","threat":"Level 4","rarity":"Epic","requiredShards":22,"status":"Patrolling frozen shelter","type":"ice_predator","baseMood":"[PATROLLING FROZEN SHELTER]","emoji":"❄️","moodState":"alert","trait":"Standard DNA","color":"#ff3344","collection":"Glacial","habitatZones":[7],"herd":false,"development":"embryo"},
    {"id":1004,"name":"Megatherium","zone":"Zone H: Glacial Tundra","paddock":"Paddock Alpha","diet":"Herbivore","threat":"Level 2","rarity":"Rare","requiredShards":18,"status":"Browsing hardy vegetation","type":"ice_mammal","baseMood":"[BROWSING HARDY VEGETATION]","emoji":"❄️","moodState":"calm","trait":"Standard DNA","color":"#2ecc71","collection":"Glacial","habitatZones":[7],"herd":false,"development":"embryo"},
    {"id":1005,"name":"Megaloceros","zone":"Zone H: Glacial Tundra","paddock":"Paddock Alpha","diet":"Herbivore","threat":"Level 2","rarity":"Common","requiredShards":12,"status":"Grazing in the tundra meadow","type":"ice_mammal","baseMood":"[GRAZING IN THE TUNDRA MEADOW]","emoji":"❄️","moodState":"calm","trait":"Standard DNA","color":"#2ecc71","collection":"Glacial","habitatZones":[7],"herd":true,"development":"embryo"},
    {"id":1006,"name":"Elasmosaurus","zone":"Zone G: Deep Water Lagoon","paddock":"Paddock Alpha","diet":"Carnivore","threat":"Level 3","rarity":"Rare","requiredShards":18,"status":"Gliding through deep water","type":"aquatic","baseMood":"[GLIDING THROUGH DEEP WATER]","emoji":"🌊","moodState":"calm","trait":"Standard DNA","color":"#ff3344","collection":"Marine","habitatZones":[6],"herd":false,"development":"egg"},
    {"id":1007,"name":"Ichthyosaurus","zone":"Zone G: Deep Water Lagoon","paddock":"Paddock Alpha","diet":"Carnivore","threat":"Level 2","rarity":"Common","requiredShards":12,"status":"Swimming near shoals","type":"aquatic","baseMood":"[SWIMMING NEAR SHOALS]","emoji":"🌊","moodState":"calm","trait":"Standard DNA","color":"#ff3344","collection":"Marine","habitatZones":[6],"herd":true,"development":"egg"},
    {"id":1008,"name":"Dunkleosteus","zone":"Zone G: Deep Water Lagoon","paddock":"Paddock Alpha","diet":"Carnivore","threat":"Level 5","rarity":"Apex","requiredShards":30,"status":"Patrolling the lagoon floor","type":"aquatic","baseMood":"[PATROLLING THE LAGOON FLOOR]","emoji":"🌊","moodState":"alert","trait":"Standard DNA","color":"#ff3344","collection":"Marine","habitatZones":[6],"herd":false,"development":"egg"},
    {"id":1009,"name":"Liopleurodon","zone":"Zone G: Deep Water Lagoon","paddock":"Paddock Alpha","diet":"Carnivore","threat":"Level 5","rarity":"Apex","requiredShards":30,"status":"Cruising open water","type":"aquatic","baseMood":"[CRUISING OPEN WATER]","emoji":"🌊","moodState":"alert","trait":"Standard DNA","color":"#ff3344","collection":"Marine","habitatZones":[6],"herd":false,"development":"egg"},
    {"id":1010,"name":"Helicoprion","zone":"Zone G: Deep Water Lagoon","paddock":"Paddock Alpha","diet":"Carnivore","threat":"Level 4","rarity":"Epic","requiredShards":22,"status":"Circling the reef","type":"aquatic","baseMood":"[CIRCLING THE REEF]","emoji":"🌊","moodState":"alert","trait":"Standard DNA","color":"#ff3344","collection":"Marine","habitatZones":[6],"herd":false,"development":"egg"},
    {"id":1011,"name":"Quetzalcoatlus","zone":"Zone F: Coastal Cliff Aviary","paddock":"Paddock Alpha","diet":"Carnivore","threat":"Level 4","rarity":"Epic","requiredShards":22,"status":"Soaring above cliffs","type":"pterosaur","baseMood":"[SOARING ABOVE CLIFFS]","emoji":"🪶","moodState":"alert","trait":"Standard DNA","color":"#ff3344","collection":"Aerial","habitatZones":[5],"herd":false,"development":"egg"},
    {"id":1012,"name":"Rhamphorhynchus","zone":"Zone F: Coastal Cliff Aviary","paddock":"Paddock Alpha","diet":"Carnivore","threat":"Level 2","rarity":"Common","requiredShards":12,"status":"Gliding along the coast","type":"small_flyer","baseMood":"[GLIDING ALONG THE COAST]","emoji":"🪶","moodState":"calm","trait":"Standard DNA","color":"#ff3344","collection":"Aerial","habitatZones":[5],"herd":false,"development":"egg"},
    {"id":1013,"name":"Archaeopteryx","zone":"Zone F: Coastal Cliff Aviary","paddock":"Paddock Alpha","diet":"Carnivore","threat":"Level 1","rarity":"Common","requiredShards":10,"status":"Fluttering among perches","type":"small_flyer","baseMood":"[FLUTTERING AMONG PERCHES]","emoji":"🪶","moodState":"calm","trait":"Standard DNA","color":"#ff3344","collection":"Aerial","habitatZones":[5],"herd":true,"development":"egg"},
    {"id":1014,"name":"Argentavis","zone":"Zone F: Coastal Cliff Aviary","paddock":"Paddock Alpha","diet":"Carnivore","threat":"Level 3","rarity":"Rare","requiredShards":18,"status":"Riding thermal currents","type":"pterosaur","baseMood":"[RIDING THERMAL CURRENTS]","emoji":"🪶","moodState":"calm","trait":"Standard DNA","color":"#ff3344","collection":"Aerial","habitatZones":[5],"herd":false,"development":"egg"},
    {"id":1015,"name":"Meganeura","zone":"Zone F: Coastal Cliff Aviary","paddock":"Paddock Alpha","diet":"Carnivore","threat":"Level 1","rarity":"Common","requiredShards":10,"status":"Hovering above pools","type":"insect_flyer","baseMood":"[HOVERING ABOVE POOLS]","emoji":"🦗","moodState":"calm","trait":"Standard DNA","color":"#ff3344","collection":"Invertebrate","habitatZones":[5],"herd":false,"development":"egg"},
    {"id":1016,"name":"Arthropleura","zone":"Zone A: Canopy / Jungle","paddock":"Paddock Alpha","diet":"Detritivore","threat":"Level 1","rarity":"Common","requiredShards":10,"status":"Foraging amongst leaf litter","type":"arthropod","baseMood":"[FORAGING AMONGST LEAF LITTER]","emoji":"🦗","moodState":"calm","trait":"Standard DNA","color":"#2ecc71","collection":"Invertebrate","habitatZones":[0],"herd":false,"development":"egg"},
    {"id":1017,"name":"Pulmonoscorpius","zone":"Zone E: Wetland Delta","paddock":"Paddock Alpha","diet":"Carnivore","threat":"Level 2","rarity":"Rare","requiredShards":15,"status":"Sheltering beneath roots","type":"arthropod","baseMood":"[SHELTERING BENEATH ROOTS]","emoji":"🦗","moodState":"calm","trait":"Standard DNA","color":"#ff3344","collection":"Invertebrate","habitatZones":[4],"herd":false,"development":"egg"},
    {"id":1018,"name":"Eurypterus","zone":"Zone G: Deep Water Lagoon","paddock":"Paddock Alpha","diet":"Carnivore","threat":"Level 2","rarity":"Rare","requiredShards":15,"status":"Paddling along the lagoon floor","type":"sea_arthropod","baseMood":"[PADDLING ALONG THE LAGOON FLOOR]","emoji":"🌊","moodState":"calm","trait":"Standard DNA","color":"#ff3344","collection":"Invertebrate","habitatZones":[6],"herd":false,"development":"egg"}
);
const LEGACY_BASE_COUNT = 50, FIRST_HYBRID_ID = 51;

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
let nextHybridId = FIRST_HYBRID_ID;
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
let miningCollection = 'All';

let activeFeedIndex = 0;
let activeSectorFilter = "Zone A: Canopy / Jungle";
let animationFrameId = null;

// The optional guide is a walkthrough, not a quest or a source of currency.
// Store only its navigation position, independent of park progress and saves.
const ParkGuide=(()=>{
    const key=SAVE_KEY+'-guide',steps=[
        {title:'Take charge of your island',tab:'business',button:'Executive desk',text:'Your park has four resources: Cash for construction and operations, Amber for upgrades, DNA for genetics and rare Diamonds. Use Finance for costs and revenue, and Operations to manage the simulation.',hint:()=>Business.money(businessState.cash)+' available · '+amber+' Amber · '+dna+' DNA'},
        {title:'Choose your park experience',tab:'ops',button:'Open operations',text:'Choose how much pressure you want. Independently adjust hunger, stress, breaches and other difficulty options. A relaxing sanctuary and a high-stakes containment park use the same controls.',hint:()=>'Your difficulty settings can be changed at any time.'},
        {title:'Build your district',tab:'parkMap',button:'Open park map',text:'Use the builder to place available decor, paths and facilities on owned land. Visitor attractions need connected paths. Buy adjacent land only when you need room.',hint:()=>parkDevelopment.canopy.items.length+' placed objects · '+ParkDevelopment.owned(parkDevelopment,0)+' owned parcels'},
        {title:'Watch your residents',tab:'parkView',button:'Open live cameras',text:'Select an animal, inspect its needs, and watch its behavior. Use graphics quality and atmosphere to tune the view. Marine and aerial residents have their own habitat views.',hint:()=>animals.length+' living specimens'},
        {title:'Explore a dig site',tab:'miningScreen',button:'Open expeditions',text:'Choose a site and purchase a permit with Cash. Survey before excavating; use the 3D site or the excavation grid. Fossils advance genomes, and rare finds can unlock buildable decor.',hint:()=>expeditionState.active?'A field permit is active. Resume it anytime.':expeditionState.finds+' discoveries recorded'},
        {title:'Grow your genetic collection',tab:'genomeVault',button:'Open genome vault',text:'Collect enough shards to unlock a genome, then use the Hatchery to incubate a compatible specimen. The Genetics Lab allows traits and later-generation hybrids with operational costs.',hint:()=>getUnlockedDinos().length+' unlocked genomes'},
        {title:'Prepare for opening day',tab:'business',button:'Review guest operations',text:'Monitor staff, visitor experiences, reputation, complaints, and daily operating results. Use Prestige for optional goals and Operations to export a backup of your progress.',hint:()=>businessState.reputation+'% park reputation'}
    ];
    let position=0,shown=false,finished=false;
    function persist(){try{localStorage.setItem(key,JSON.stringify({position,shown,finished}));}catch(_){}}
    function restore(newPark){try{const raw=localStorage.getItem(key),v=raw?JSON.parse(raw):null;if(v&&Number.isInteger(v.position)&&v.position>=0&&v.position<steps.length&&typeof v.shown==='boolean'&&typeof v.finished==='boolean'){position=v.position;shown=v.shown&&!v.finished;finished=v.finished;}else shown=newPark;}catch(_){shown=newPark;}render();}
    function render(){const panel=byId('parkGuide');if(!panel)return;panel.hidden=!shown;if(!shown)return;const step=steps[position];text('guideProgress','Step '+(position+1)+' of '+steps.length);text('guideTitle',step.title);text('guideText',step.text);text('guideHint',step.hint());text('guideOpenScreen',step.button);byId('guidePrevious').disabled=position===0;text('guideNext',position===steps.length-1?'Finish guide':'Next');}
    function open(){if(finished){finished=false;position=0;}shown=true;persist();switchTab('business');render();focusControl(byId('guideTitle'));}
    function hide(){const move=byId('parkGuide')?.contains?.(document.activeElement);shown=false;persist();render();if(move)focusControl(byId('guideToggle'));}
    function finish(){const move=byId('parkGuide')?.contains?.(document.activeElement);finished=true;shown=false;persist();render();if(move)focusControl(byId('guideToggle'));}
    function move(delta){if(delta===1&&position===steps.length-1){finish();return;}position=Math.max(0,Math.min(steps.length-1,position+(delta<0?-1:1)));persist();render();}
    function visit(){const s=steps[position];switchTab(s.tab);if(position===steps.length-1)businessSection('relations');else if(position===0)businessSection('overview');}
    return {restore,render,open,hide,finish,move,visit,position:()=>position,shown:()=>shown};
})();
function focusControl(el){el?.focus?.({preventScroll:true});}
function switchTab(tabId, event) {
    const panel = document.getElementById(tabId);
    if (!panel?.classList.contains('view-panel')) return false;
    const previous=[...document.querySelectorAll('.view-panel')].find(p=>p.classList.contains('active'));
    const moveFocus=Boolean(previous&&previous!==panel&&(event?.currentTarget||previous.contains?.(document.activeElement)));
    if (tabId !== 'miningScreen') {FieldExplorer.close();stopMiningSession('Mining paused: leaving facility.');}
    if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
    if (tabId !== 'parkView') Habitat3D.unloadHabitat();
    if (tabId !== 'parkMap') { IslandWorld.close(); CanopyStudio.close(); }
    document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('nav button').forEach(b => {
        const active = b.dataset.tab === tabId || (tabId === 'sectorDetailView' && b.dataset.tab === 'sectors');
        b.classList.toggle('active', active);
        b.setAttribute('aria-current', active ? 'page' : 'false');
    });
    panel.classList.add('active');
    if(tabId==='business')ParkGuide.render();
    document.body?.classList.add('clean-screen');
    if(byId('terminalScreen'))byId('terminalScreen').value=tabId==='sectorDetailView'?'sectors':tabId;
    if(tabId==='business')refreshBusiness();
    if(tabId==='ops')refreshContainment();
    if(tabId==='parkMap')developmentMode(parkMapMode);
    if(tabId==='islandVisits')visitIsland(activePartnerIsland);
    if (tabId === 'parkView') {
        if (!activeAnimal()) activeFeedIndex=0;
        updateFeedSelectors();
        if (activeAnimal()) loadOpticFeed(activeFeedIndex);
    } else if (tabId === 'sectorDetailView') renderSectorCensus(activeSectorFilter);
    else if (tabId === 'biosphere') renderBiosphereRegistry();
    else if (tabId === 'genomeVault') renderGenomeVault();
    else if (tabId === 'genetics') updateLabUI();
    else if (tabId === 'hatchery') {updateHatcherySelect();renderHatchery();}
    else if (tabId === 'miningScreen') { updateMiningUI(); drawMiningCanvas(); setExpeditionMode(expeditionMode); }
    if(moveFocus)focusControl(panel);
    return true;
}

let notices=[],noticeUnread=0,extractionTotals={amber:0,dna:0,diamonds:0,decor:0,shards:0,nodes:0};
function noticeCategory(message){
    if(/CONTAINMENT|breach|RANGER|PERIMETER FAILURE|RECOVERY COMPLETE|SPECIMEN LOST|security/i.test(message))return 'Containment';
    if(/extract|drill|genome unlocked|shard|Diamond|thermal flush/i.test(message))return 'Extraction';
    if(/hatch|incubat|genome registered|hybrid|trait|laboratory|splic/i.test(message))return 'Genetics';
    if(/sponsor|specimen exported|cash|invoice|admissions|complaint|payroll/i.test(message))return 'Business';
    if(/resting|foraging|fishing|caught fish|drinking|pursu|encounter|stalking|feeding|SPECIMEN LOST|display/i.test(message))return 'Wildlife';
    return 'System';
}
function renderNotifications(){
    const list=byId('noticeList');if(!list||byId('noticeDrawer').hidden)return;
    const filter=byId('noticeFilter').value||'All';list.innerHTML='';
    for(const n of notices.filter(n=>filter==='All'||n.category===filter)){
        const row=document.createElement('article');row.className='notice-item';row.dataset.category=n.category;
        const meta=document.createElement('small'),body=document.createElement('div');
        meta.textContent=n.category+' · '+n.time;body.textContent=n.message;row.appendChild(meta);row.appendChild(body);list.appendChild(row);
    }
    if(!list.children.length){const el=document.createElement('p');el.textContent='No activity in this category yet.';list.appendChild(el);}
}
function markNotificationsRead(){noticeUnread=0;text('noticeCount',noticeUnread);byId('noticeCritical').hidden=true;}
function openContainmentNotice(){byId('noticeFilter').value='Containment';toggleNotifications(true);}
let noticeReturnFocus=null;
function toggleNotifications(show){
    const d=byId('noticeDrawer'),wasOpen=!d.hidden;
    d.hidden=typeof show==='boolean'?!show:!d.hidden;byId('noticeToggle').setAttribute('aria-expanded',String(!d.hidden));
    if(!d.hidden){
        if(!wasOpen)noticeReturnFocus=document.activeElement;
        markNotificationsRead();renderNotifications();
        if(!wasOpen)focusControl(byId('noticeClose'));
    }else if(wasOpen){
        // Reading a critical alert hides its opening button. Restore focus to
        // the header instead of focusing a hidden or removed element.
        const original=noticeReturnFocus;noticeReturnFocus=null;
        focusControl(original&&original!==document.body&&original.isConnected!==false&&!original.hidden&&!original.closest?.('[hidden], .view-panel:not(.active)')?original:byId('noticeToggle'));
    }
}
function noticeDrawerKey(event){
    if(event.key==='Escape'&&!byId('noticeDrawer').hidden){
        event.preventDefault();event.stopPropagation();toggleNotifications(false);
    }
}
function logMessage(message,category=noticeCategory(message)) {
    const time=new Date().toLocaleTimeString();
    eventHistory.push('['+time+'] '+message);eventHistory=eventHistory.slice(-30);
    const output=byId('logOutput');output.textContent=eventHistory.slice().reverse().join('\n');output.scrollTop=0;
    notices.unshift({time,message,category});notices=notices.slice(0,100);
    if(category==='Containment'&&/PERIMETER FAILURE|CASUALTY|RANGER INJURED|SPECIMEN LOST|Asset at large/i.test(message))byId('noticeCritical').hidden=false;
    if(byId('noticeDrawer').hidden){noticeUnread=Math.min(99,noticeUnread+1);text('noticeCount',noticeUnread);}
    text('noticeLatest',message);text('noticeCategory',category);
    const strip=byId('noticeLatest')?.parentElement;if(strip)strip.dataset.category=category;
    renderNotifications();
}

function initApp() {
    const restored = loadGame();
    if(!restored){
        seedAnimals();
        if(typeof DEMO_RESEARCH_SCENARIO!=='undefined'&&DEMO_RESEARCH_SCENARIO){
            amber=600;dna=850;
            for(const id of [2,3,4,12,14,17,1001,1006,1011,1015]){const sp=baseSpecies.find(x=>x.id===id);genomeVault[sp.name].count=sp.requiredShards;}
            // One showcase resident lets a potential backer see and sponsor an
            // expressed phenotype immediately; all further research costs apply.
            const host=geneUnlocked(4),q=GeneticEnterprise.quote(host,['m:2','m:6'],geneUnlocked);
            const sample=GeneticEnterprise.create(host,q,nextHybridId++,geneUnlocked);
            dinoDatabase.push(sample);hybridTotal++;animals.push(makeAnimal(sample,sample.zone,sample.paddock,10));
            const d=parkDevelopment;for(const i of [6,9,10,7,11])ParkDevelopment.acquire(d,0,i);
            for(const [k,x,z,r] of [['visitor',27,26,0],['cafe',49,26,0],['garden',35,46,0],['fountain',48,46,0],['palm',23,44,0],['tree',55,54,0],['lamp',33,38,0],['bench',43,39,0]])CanopyPlan.add(d,k,x,z,r,false);
            const walkway=[{x:27,z:31.75},{x:38,z:37},{x:49,z:32}];CanopyWorks.addPath(d,walkway);
            CanopyReserves.connectEast(d);const r=CanopyReserves.add(d,'east',0,104,'Paddock 5');if(r){paddocksBySector[sectorList[0]].push(r.pad);animals[0].zone=sectorList[0];animals[0].paddock=r.pad;CanopyWorks.addPath(d,[{x:49,z:32.5},{x:65,z:32.5},{x:77,z:40}]);}
            // A second habitat demonstrates genuinely custom player-built geometry.
            for(const z of [70,90,110,130,150])for(const x of [30,50,70,90,110])ParkDevelopment.acquire(d,0,CanopyPlan.cell(x,z));
            for(const z of [90,110,130,150])ParkDevelopment.acquire(d,0,CanopyPlan.cell(130,z));
            const corners=[{x:28,z:64},{x:108,z:64},{x:116,z:76},{x:116,z:96},{x:136,z:96},{x:136,z:142},{x:126,z:152},{x:34,z:152},{x:24,z:140},{x:24,z:78}];
            const basin=CanopyReserves.addCustom(d,0,corners,0,'Paddock 6','Jade Basin');if(basin){paddocksBySector[sectorList[0]].push(basin.pad);animals.push(makeAnimal(speciesFor(1),sectorList[0],basin.pad,12));CanopyWorks.addPath(d,[{x:77,z:40},{x:77,z:49},{x:68,z:58.5}]);}
            for(const i of [4,8])ParkDevelopment.acquire(d,0,i);
            const lagoon=CanopyReserves.add(d,'west',6,104,'Paddock 5');if(lagoon){paddocksBySector[sectorList[6]].push(lagoon.pad);for(const id of [14,1006])animals.push(makeAnimal(speciesFor(id),sectorList[6],lagoon.pad,12));CanopyWorks.addPath(d,[{x:27,z:31.75},{x:15,z:33.5},{x:2,z:40}]);}
            for(const p of [[70,10],[90,10]])ParkDevelopment.acquire(d,0,CanopyPlan.cell(...p));
            const aviary=CanopyReserves.add(d,'north',5,104,'Paddock 5');if(aviary){paddocksBySector[sectorList[5]].push(aviary.pad);for(const id of [12,1011,1015])animals.push(makeAnimal(speciesFor(id),sectorList[5],aviary.pad,12));CanopyWorks.addPath(d,[{x:77,z:40},{x:76,z:20},{x:80,z:2}]);}
            if(basin){const mother=animals.find(a=>a.paddock===basin.pad&&a.speciesId===1);mother.trait='Cuttlefish Camouflage';const father=makeAnimal(speciesFor(1),sectorList[0],basin.pad,12,mother.trait);father.sex='Male';animals.push(father);}
            // Dedicated southern shoreline, connected by an outer promenade.
            for(const z of [70,90,110,130,150])ParkDevelopment.acquire(d,0,CanopyPlan.cell(150,z));
            const wetland=CanopyReserves.add(d,'south',4,104,'Paddock 5');if(wetland){paddocksBySector[sectorList[4]].push(wetland.pad);animals.push(makeAnimal(speciesFor(17),sectorList[4],wetland.pad,12));
                for(const route of [[{x:118,z:40},{x:148,z:40},{x:150,z:61}],[{x:150,z:61},{x:150,z:86},{x:150,z:111}],[{x:150,z:111},{x:150,z:152},{x:141,z:158}]])CanopyWorks.addPath(d,route);}
            // Connected examples, using the same placement and access validator as regular parks.
            CanopyPlan.add(d,'hotel',94,32,0,false);CanopyPlan.add(d,'museum',108,48,180,false);CanopyPlan.add(d,'bench',11,31,0,false);
            containmentState??=Containment.create();businessSync();businessState.guests=Math.min(18,CanopyGuests.analyse(d).capacity);
        }
    }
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
    const cover=byId('executiveIslandArt');if(cover)cover.src='assets/park-masterplan.webp';
    initMiningCanvas();
    refreshGameUI();capturePrestige();EnvironmentPBR.setAtmosphere(EnvironmentPBR.getAtmosphere());
    byId('demoWelcome').hidden=!(typeof DEMO_RESEARCH_SCENARIO!=='undefined'&&DEMO_RESEARCH_SCENARIO);
    switchTab('business');ParkGuide.restore(!restored&&!(typeof DEMO_RESEARCH_SCENARIO!=='undefined'&&DEMO_RESEARCH_SCENARIO));
    logMessage(restored ? 'Saved park restored. Terminal v11.8.0 online.' : 'Terminal v11.8.0 online.');
    if(typeof DEMO_RESEARCH_SCENARIO!=='undefined'&&DEMO_RESEARCH_SCENARIO&&!restored)logMessage('Demo research grant: 600 Amber, 850 DNA and 8 additional starter genomes and a G1 showcase resident. Upgrade your lab and discover more in Expeditions.','Genetics');
    startBiosphereClock();
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopMiningSession('Mining session ended while terminal was hidden.');
    });
}

function viewDemoBreeding(){switchTab('hatchery');const a=animals.find(a=>a.sex==='Female'&&animals.some(b=>b.sex==='Male'&&a.speciesId===b.speciesId&&Breeding.sameHabitat(a,b)));if(a){byId('breedMother').value=String(a.id);refreshBreeding();}}
function viewDemoShowcase(){const i=animals.findIndex(a=>speciesFor(a.speciesId)?.hybrid);if(i>=0)jumpToFeed(i);else switchTab('biosphere');}
function getUnlockedDinos() {
    return dinoDatabase.filter(d => d.hybrid || genomeVault[d.name]?.count >= d.requiredShards);
}

function updateFeedSelectors() {
    const container=document.getElementById('feedSelectorButtons'); if(!container)return;
    const key=animals.map(a=>a.id+':'+a.speciesId).join('|');
    if(container.dataset.feedRoster===key)return;
    container.dataset.feedRoster=key;container.innerHTML='';
    animals.forEach((a,i)=>{const btn=document.createElement('button');btn.className='sector-btn';btn.style.whiteSpace='nowrap';btn.textContent=individualLabel(a);btn.onclick=()=>jumpToFeed(i);container.appendChild(btn);});
}

function speciesCollection(s) {
    if(s.collection)return s.collection;
    if(s.type==='tundra')return 'Glacial';
    if(s.type==='aquatic')return 'Marine';
    if(['pterosaur','small_flyer'].includes(s.type))return 'Aerial';
    return 'Terrestrial';
}
function renderGenomeVault() {
    const vaultGrid = document.getElementById('genomeVaultGrid');
    if(!vaultGrid) return;
    vaultGrid.innerHTML = '';

    let unlockedCount = 0, shown = 0;
    const filter = byId('vaultCollection').value || 'All';
    baseSpecies.forEach(d => {
        let record = genomeVault[d.name] || { count: 0, required: d.requiredShards, rarity: d.rarity };
        let isCompleted = record.count >= record.required;
        if (isCompleted) unlockedCount++;
        if (filter !== 'All' && speciesCollection(d) !== filter) return;
        shown++;
        let percentage = Math.min(100, Math.round((record.count / record.required) * 100));

        let card = document.createElement('div');
        card.className = 'card genome-art-card';
        card.innerHTML = `
            <div class="animal-portrait genome-art" data-specimen-art="${d.id}" style="${spriteStyle(d)}" role="img" aria-label="${SpecimenArt.portraitLabel(d)}"></div>
            <div class="sector-details">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <strong style="color: ${isCompleted ? 'var(--neon-green)' : 'var(--text-main)'};">${d.name}</strong>
                    <span style="font-size:0.7rem; color:var(--neon-cyan); border:1px solid var(--neon-cyan); padding:2px 6px;">${d.rarity}</span>
                </div>
                <p class="genome-biome">${speciesCollection(d)} · ${d.zone.replace(/^Zone [A-H]: /, "")}</p>
                <div class="sector-row"><span>Shards Collected:</span> <strong style="color:var(--neon-cyan);">${record.count} / ${record.required}</strong></div>
                <div class="sector-row"><span>Genome Completion:</span> <strong style="color:${isCompleted ? 'var(--neon-green)' : 'var(--neon-amber)'};">${percentage}% ${isCompleted ? '✅ UNLOCKED' : '🔒 LOCKED'}</strong></div>
            </div>
        `;
        vaultGrid.appendChild(card);
    });
    document.getElementById('vaultCount').innerText = unlockedCount;
    text('vaultTotal',BASE_SPECIES_COUNT);
    text('vaultShown',`Showing ${shown} of ${BASE_SPECIES_COUNT} genomes`);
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

// Expedition permits use earned park cash, never purchased Diamonds.
let expeditionMode='field',fieldTool='excavate',fieldReward='Choose a field site and obtain an excavation permit.';
function setExpeditionMode(mode){
    if(!['field','quick'].includes(mode))return;
    if(mode==='field')stopMiningSession('Quick survey paused.');else FieldExplorer.close();
    expeditionMode=mode;
    const field=byId('fieldPanel'),quick=byId('quickSurveyPanel');
    if(field)field.hidden=mode!=='field';if(quick)quick.hidden=mode!=='quick';
    for(const [id,v] of [['fieldMode','field'],['quickMode','quick']])byId(id)?.setAttribute('aria-pressed',String(mode===v));
    if(mode==='field')refreshFieldExpedition();
}
function setFieldTool(tool){if(!['excavate','survey'].includes(tool))return;fieldTool=tool;refreshFieldExpedition();}
function fieldNotice(message){fieldReward=message;text('fieldReward',message);logMessage(message,'Extraction');}
function launchExpedition(){
    const p=Expeditions.site(byId('fieldSite')?.value);if(!p||expeditionState.active||drillLevel<p.rig||expeditionState.nextId>=1000000||businessDay()>1000000)return false;
    if(!operationalCharge(p.fee,'Excavation permit · '+p.name)){fieldNotice('Not enough park cash for this permit.');return false;}
    if(!Expeditions.begin(expeditionState,p.id,drillLevel,businessDay()))return false;
    fieldTool='survey';fieldNotice(p.name+' permit issued. Survey a tile and its neighbours, then excavate.');refreshFieldExpedition();saveGame();return true;
}
function claimFieldArtifact(id=byId('fieldArtifact')?.value){
    const a=expeditionState.album[id],item=Expeditions.artifacts[id];
    if(!a||!item||a.claimed)return false;
    if(!ParkDevelopment.addItem(parkDevelopment,item.decor)){fieldNotice('Inventory is full. Your collectible is safe; claim the decoration later.');return false;}
    a.claimed=true;fieldNotice(item.name+' reward: +1 '+ParkDevelopment.catalog[item.decor].name+' to park inventory.');refreshFieldExpedition();saveGame();return true;
}
function endExpedition(){
    const r=Expeditions.finish(expeditionState,baseSpecies,speciesCollection);if(!r)return false;
    fieldNotice(Expeditions.site(r.site).name+' expedition closed · '+r.finds+' finds · '+r.artifacts+' artifacts · '+r.actions+' layers excavated.');refreshFieldExpedition();saveGame();return true;
}
function fieldTile(i){
    const a=expeditionState.active;if(!a)return false;
    if(fieldTool==='survey'){
        if(!Expeditions.scan(a,i)){fieldNotice('Survey unavailable: choose a new tile or switch to Excavation.');return false;}
        fieldNotice('Survey recorded. Coloured markers identify promising material; depth and exact rewards remain unknown.');refreshFieldExpedition();saveGame();return true;
    }
    const r=Expeditions.dig(expeditionState,i,baseSpecies,speciesCollection);if(!r)return false;
    const t=r.tile,bonus=a.rig;let reward='Layer excavated. Continue to uncover the deposit.';
    if(r.complete){
        if(t.kind==='empty')reward='Barren sediment. No recoverable material.';
        else if(t.kind==='artifact'){
            const item=Expeditions.artifacts[t.artifact],entry=expeditionState.album[t.artifact];
            if(!entry.claimed&&ParkDevelopment.addItem(parkDevelopment,item.decor)){entry.claimed=true;reward=item.name+' · '+(r.first?'NEW COLLECTIBLE':'duplicate')+' · +1 '+ParkDevelopment.catalog[item.decor].name;}
            else if(!entry.claimed)reward=item.name+' · album recorded; decoration waiting for inventory space.';
            else {dna+=20*bonus;reward=item.name+' · duplicate specimen · +'+20*bonus+' DNA';}
        }else{
            const dnaGain=(t.kind==='fossil'?(t.rare?15:5):2)*bonus,amberGain=(t.rare?20:8)*bonus;
            dna+=dnaGain;amber+=amberGain;
            reward='+'+amberGain+' Amber · +'+dnaGain+' DNA';
            if(t.kind==='fossil'){
                const d=baseSpecies.find(d=>d.id===t.speciesId),record=genomeVault[d.name],before=record.count;
                record.count=Math.min(record.required,before+bonus*(t.rare?2:1));
                reward=d.name+' · +'+(record.count-before)+' shards ('+record.count+'/'+record.required+') · '+reward;
                if(before<record.required&&record.count===record.required){reward+=' · GENOME UNLOCKED';renderGenomeVault();renderBiosphereRegistry();updateHatcherySelect();}
            }
            if(Business.discover(businessState,t.rare,()=>Expeditions.unit(a.id,a.site,i,4)))reward+=' · +1 Diamond';
            if(ParkDevelopment.discover(parkDevelopment,t.rare,()=>Expeditions.unit(a.id,a.site,i,5)))reward+=' · +1 Fossil monument';
        }
    }
    if(r.complete&&t.blueprint){const item=CanopyPlan.catalog[t.blueprint];if(ParkDevelopment.unlockBlueprint(parkDevelopment,t.blueprint,a.id,a.day))reward+=' · RARE BLUEPRINT UNLOCKED: '+item.name;else reward+=' · Blueprint copy: '+item.name+' (already owned)';}
    if(r.complete&&t.decor){const item=ParkDevelopment.catalog[t.decor];if(ParkDevelopment.addItem(parkDevelopment,t.decor))reward+=' · Recovered decoration: '+item.name;else {dna+=10;reward+=' · Decoration inventory full; salvaged +10 DNA';}}
    if(r.exhausted){const report=Expeditions.finish(expeditionState,baseSpecies,speciesCollection);reward+=' · Permit completed: '+report.finds+' finds.';}
    fieldNotice(reward);updateResourceUI();refreshFieldExpedition();saveGame();return true;
}
function refreshFieldExpedition(){
    const selector=byId('fieldSite'),grid=byId('fieldGrid');if(!selector||!grid)return;
    const a=expeditionState.active,site=Expeditions.site(a?.site||selector.value)||Expeditions.sites[0];
    selector.value=site.id;selector.disabled=Boolean(a);
    text('fieldPermit',site.collection+' · '+Business.money(site.fee)+' · Rig level '+site.rig+(drillLevel<site.rig?' required':''));
    text('fieldRig','Rig '+drillLevel+' · upgrade '+(drillLevel>=MAX_RIG_LEVEL?'maxed':(drillLevel*100)+' Amber'));
    byId('fieldLaunch').disabled=Boolean(a)||drillLevel<site.rig||expeditionState.nextId>=1000000||businessState.cash<site.fee;
    byId('fieldEnd').disabled=!a;byId('fieldUpgrade').disabled=miningActive||drillLevel>=MAX_RIG_LEVEL;
    const tiles=a?Expeditions.board(a,baseSpecies,speciesCollection):[];
    grid.dataset.theme=site.theme;grid.innerHTML='';
    for(let i=0;i<Expeditions.count;i++){
        const b=document.createElement('button'),t=tiles[i],n=a?.steps[i]||0,done=t&&n===t.depth,seen=t&&Expeditions.surveyed(a,i);
        const label=done?(t.kind==='fossil'?'Fossil':t.kind==='artifact'?'Artifact':t.kind==='amber'?'Amber':'Barren'):seen?(t.kind==='empty'?'Low signal':'Promising'):n?'Layer '+n:'Unsurveyed';
        b.type='button';b.className='field-tile '+(done?'recovered '+t.kind:seen?(t.kind==='empty'?'low':'promising'):'');b.disabled=!a||(fieldTool==='survey'?(a.scans.includes(i)||a.scans.length>=Expeditions.scanBudget(a)):Boolean(done));
        b.textContent=String(i+1).padStart(2,'0')+' · '+label+(done?' · '+n+' layers':'');
        b.setAttribute('aria-label','Tile '+(i+1)+': '+label);b.addEventListener('click',()=>fieldTile(i));grid.appendChild(b);
    }
    text('fieldRemaining',a?Expeditions.remaining(a)+' excavation actions':'No active permit');text('fieldScans',a?(Expeditions.scanBudget(a)-a.scans.length)+' surveys remaining':'Start a permit');
    for(const [id,v] of [['fieldSurvey','survey'],['fieldExcavate','excavate']]){const b=byId(id);b.disabled=!a||(v==='survey'&&a.scans.length>=Expeditions.scanBudget(a));b.setAttribute('aria-pressed',String(fieldTool===v));}
    text('fieldReward',fieldReward);text('fieldAlbumProgress',Object.keys(expeditionState.album).length+' / '+Object.keys(Expeditions.artifacts).length+' artifacts · '+expeditionState.finds+' lifetime finds');
    const artifact=byId('fieldArtifact'),id=artifact.value||'fern',item=Expeditions.artifacts[id]||Expeditions.artifacts.fern,entry=expeditionState.album[id];
    text('fieldArtifactInfo',item.name+' · '+(entry?item.description+' Recovered ×'+entry.count+' · '+(entry.claimed?'Decoration claimed':'Decoration ready to claim'):'Not yet discovered')+' · Site: '+Expeditions.sites.find(s=>s.artifacts.includes(id))?.name);
    byId('fieldClaim').disabled=!entry||entry.claimed;
    if(byId('fieldBlueprint')){const k=byId('fieldBlueprint').value||CanopyPlan.blueprintKeys[0],b=parkDevelopment.blueprints[k],item=CanopyPlan.catalog[k],source=Expeditions.site(CanopyPlan.blueprintSites[k]);text('fieldBlueprintProgress',Object.keys(parkDevelopment.blueprints).length+' / '+CanopyPlan.blueprintKeys.length+' rare blueprints');text('fieldBlueprintInfo',item.name+' · '+(b?'Discovered on permit '+b.permit+' · '+Business.money(item.cost)+' to build':'Undiscovered · '+source.name)+' · '+item.description);byId('fieldBlueprintBuild').disabled=!b;}
    FieldExplorer.sync();
    const h=expeditionState.history[0];text('fieldHistory',h?'Last expedition: '+Expeditions.site(h.site).name+' · '+h.finds+' finds · '+h.actions+' layers · '+h.artifacts+' artifacts':'No completed expeditions.');
}

function openBlueprintBuild(){const k=byId('fieldBlueprint').value;if(!CanopyPlan.isBlueprint(k)||!CanopyPlan.unlocked(parkDevelopment,k))return;parkMapMode='build';switchTab('parkMap');CanopyStudio.filter('Blueprints');CanopyStudio.choose(k);}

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
    const dnaGain=(node.isRare?15:5)*drillLevel,amberGain=(node.isRare?20:5)*drillLevel;
    dna+=dnaGain;amber+=amberGain;
    const diamond=businessDiscovery(node.isRare),decor=ParkDevelopment.discover(parkDevelopment,node.isRare);
    const unlocked = before < record.required && record.count === record.required;
    if (unlocked) {

        renderGenomeVault();
        renderBiosphereRegistry();updateHatcherySelect();
    }
    const reward=(node.isRare?'RARE FIND · ':'EXTRACTION · ')+node.dinoName+' · +'+(record.count-before)+' shards ('+record.count+'/'+record.required+') · +'+amberGain+' Amber · +'+dnaGain+' DNA'+(diamond?' · +1 Diamond':'')+(decor?' · +1 Fossil monument':'')+(unlocked?' · GENOME UNLOCKED!':'');
    extractionTotals.amber+=amberGain;extractionTotals.dna+=dnaGain;extractionTotals.diamonds+=Number(diamond);extractionTotals.decor+=Number(decor);extractionTotals.shards+=record.count-before;extractionTotals.nodes++;
    text('extractionReward',reward);text('extractionTotals',extractionSummary());logMessage(reward,'Extraction');
    if (!miningNodes.length) spawnMiningNodes();
    updateResourceUI();
    saveGame();
    return true;
}

function spawnMiningNodes() {
    const canvas = document.getElementById('miningCanvas');
    miningNodes = Array.from({ length: 4 + drillLevel }, () => {
        const selected = baseSpecies.filter(d => miningCollection==='All'||speciesCollection(d)===miningCollection);
        const collection = selected.length ? selected : baseSpecies;
        const incomplete = collection.filter(d => genomeVault[d.name].count < d.requiredShards);
        const pool = incomplete.length ? incomplete : collection;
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

function extractionSummary(){const t=extractionTotals;return 'Session total: '+t.nodes+' finds · '+t.shards+' shards · +'+t.amber+' Amber · +'+t.dna+' DNA'+(t.diamonds?' · +'+t.diamonds+' Diamonds':'')+(t.decor?' · +'+t.decor+' fossil monuments':'');}
function startMiningDrill() {
    if (miningActive || !document.getElementById('miningScreen').classList.contains('active')) return;
    setExpeditionMode('quick');
    miningActive = true;extractionTotals={amber:0,dna:0,diamonds:0,decor:0,shards:0,nodes:0};text('extractionTotals',extractionSummary());text('extractionReward','Extraction underway. Select a glowing node.');
    miningCollection=byId('miningCollection').value||'All';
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
    if (reason) logMessage(reason+' · '+extractionSummary(),'Extraction');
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
    updateResourceUI(); updateMiningUI(); if(expeditionMode==='field')refreshFieldExpedition(); saveGame();
}

function updateWuTargetSelect() {
    const select=document.getElementById('wuTargetSelect'),previous=select.value;
    setOptions('wuTargetSelect',animals.map(a=>String(a.id)),previous);
    Array.from(select.options).forEach(o=>{const a=animals.find(a=>a.id===Number(o.value));if(a)o.textContent=individualLabel(a);});
    updateSpliceCostDisplay(); updateHybridBaseSelect();
}

function updateSpliceCostDisplay() {
    const a=animals.find(a=>a.id===Number(document.getElementById('wuTargetSelect').value)),s=a&&speciesFor(a.speciesId);
    text('spliceCostLabel',a?`Target: ${individualLabel(a)} · Current trait: ${a.trait} · Cost: ${s.requiredShards*3} DNA.`:'Hatch a specimen to splice its genome.');
    byId('spliceButton').disabled=!a;
}

function renderBiosphereRegistry() {
    const grid=byId('masterRosterGrid');if(!grid)return;
    grid.innerHTML='';
    const species=getUnlockedDinos();
    text('unlockedBiosphereCount',`${animals.length} living · ${species.filter(s=>!s.hybrid).length}/${BASE_SPECIES_COUNT} genomes · ${species.filter(s=>s.hybrid).length} hybrids`);
    for(const animal of animals)grid.appendChild(animalCard(animal));
    if(!animals.length)grid.innerHTML='<p class="empty-state">No living animals. Open the hatchery to get started.</p>';
}

function jumpToFeed(index) {
    activeFeedIndex = index;
    switchTab('parkView');
}

function boostClimateVoltage(zoneNum) {
    const i = zoneNum - 1;
    if (!Number.isInteger(i) || i < 0 || i >= zoneVoltages.length) return;
    if (zoneVoltages[i] >= 60000) { logMessage('Fence already at maximum simulated voltage.'); return; }
    if (!operationalCharge(120,'Fence boost')) return;
    zoneVoltages[i] = Math.min(60000, zoneVoltages[i] + 10000);
    updateResourceUI(); updatePowerUI();
    logMessage(`Fence boost applied to ${sectorList[i]} ($120).`); saveGame();
}

function triggerDinoMood(action) {careForAnimal(activeAnimal(),action);}

function toggleMapLabels(show){byId('parkMapPins').hidden=!show;}
function refreshParkMap(){
    if(parkMapMode==='build'){CanopyStudio.refreshFunds();return;}
    if(parkMapMode==='districts'){refreshDevelopment();return;}
    const art=byId('parkMapArt');if(!art)return;
    const path='assets/park-masterplan.webp';if(art.getAttribute?art.getAttribute('src')!==path:art.src!==path)art.src=path;
    for(let i=0;i<sectorList.length;i++){const zone=sectorList[i],n=animals.filter(a=>a.zone===zone).length,textValue=n+' living · '+paddocksBySector[zone].length+' paddocks';text('mapCount'+i,textValue);}
    text('parkMapTotals',animals.length+' living specimens · '+Object.values(paddocksBySector).reduce((n,p)=>n+p.length,0)+' paddocks · 8 climate districts');
}
function openSectorDetail(sectorName) {
    activeSectorFilter = sectorName;
    switchTab('sectorDetailView', null);
}

function renderSectorCensus(sectorName) {
    const profile=biomeProfiles[sectorList.indexOf(sectorName)];
    if(!profile)return;
    text('selectedSectorTitle', `Paddocks & Census // ${sectorName}`);
    const residents=animals.filter(a=>a.zone===sectorName);
    text('sectorPopCount',`${residents.length} living • ${eggs.filter(e=>e.zone===sectorName).length} egg reservations`);
    const container=byId('paddocksContainer'); container.innerHTML='';
    const warnings=[];
    for(const pad of paddocksBySector[sectorName]){
        const occupants=residents.filter(a=>actualPaddock(a)===pad), used=occupancy(sectorName,pad),cap=profile.capacity;
        const reservations=eggs.filter(e=>e.zone===sectorName&&e.paddock===pad).length;
        const names=occupants.map(a=>individualLabel(a)+(isEscaped(a)?' (escaped from '+a.paddock+')':'')).join(', ')||'Empty';
        const card=document.createElement('div');card.className='paddock-card';
        card.innerHTML=`<strong>${pad}</strong> · ${used}/${cap} spaces (${reservations} reserved)<progress value="${Math.min(used,cap)}" max="${cap}"></progress><p>${names}</p>`;
        container.appendChild(card);
        if(used>cap)warnings.push(`${pad}: overcrowded`);
        if(occupants.some(a=>!suitable(speciesFor(a.speciesId),a.zone)))warnings.push(`${pad}: habitat mismatch`);
        if(occupants.some(a=>cohabitRisk(a).mixed))warnings.push(`${pad}: mixed predators and prey`);
        if(occupants.some(a=>cohabitRisk(a).territorial))warnings.push(`${pad}: territorial conflict`);
    }
    text('sectorCompatSummary',profile.description+' · '+(warnings.length?warnings.join(' | '):'No major habitat or cohabitation warnings.'));
    const grid=byId('sectorCensusGrid');grid.innerHTML='';
    for(const a of residents)grid.appendChild(animalCard(a));
}

function reassignSectorFromTelemetry(newSector) {
    const a=activeAnimal();if(!a||!paddocksBySector[newSector])return;
    const pads=paddocksBySector[newSector];
    const canAssign=p=>occupancy(newSector,p,a.id)<capacity(newSector)&&safeAssignment(speciesFor(a.speciesId),newSector,p,a.id);
    const pad=pads.includes(a.paddock)&&canAssign(a.paddock)?a.paddock:pads.find(canAssign);
    if(!pad){logMessage('No available space in this zone.');updateTelemetry(a);return;}
    moveAnimal(a,newSector,pad);
}

function reassignPaddockFromTelemetry(pad) {const a=activeAnimal();if(a)moveAnimal(a,a.zone,pad);}

// Live optics: an optional true 3D habitat plus a separate 2D fallback canvas.
function syncHabitatControls() {
    const artwork=byId('opticRenderMode').value==='artwork';
    byId('habitatCameraControls').disabled=artwork;
    byId('habitatHUD').hidden=artwork;
    byId('habitatTargetMarker').hidden=true;
    if(artwork)Habitat3D.unloadHabitat();
}

// Custom habitats are viewed in the real park geometry; never pretend the
// generic climate-scene camera is live inside a player-drawn enclosure.
function viewDemoLagoon(){const a=animals.find(a=>CanopyReserves.marine(CanopyReserves.find(parkDevelopment,sectorList.indexOf(a.zone),a.paddock)));if(!a){switchTab('parkMap');logMessage('Marine lagoon has no residents. Add a compatible marine specimen.');return;}parkMapMode='build';switchTab('parkMap');CanopyStudio.openResident(a.id);}
function viewDemoWetland(){const a=animals.find(a=>CanopyReserves.shore(CanopyReserves.find(parkDevelopment,sectorList.indexOf(a.zone),a.paddock)));if(!a){switchTab('parkMap');logMessage('Build a wetland and assign a compatible amphibious specimen.');return;}parkMapMode='build';switchTab('parkMap');CanopyStudio.openResident(a.id);}
function viewDemoAviary(){const a=animals.find(a=>CanopyReserves.aviary(CanopyReserves.find(parkDevelopment,sectorList.indexOf(a.zone),a.paddock)));if(!a){switchTab('parkMap');logMessage('The aviary has no flying residents yet.');return;}parkMapMode='build';switchTab('parkMap');CanopyStudio.openResident(a.id);}
function actualReserveCamera(){const a=activeAnimal(),r=a&&CanopyReserves.find(parkDevelopment,sectorList.indexOf(a.zone),actualPaddock(a));if(!a||!CanopyReserves.realCamera(r)||isEscaped(a)||CanopyReserves.incident(r))return false;parkMapMode='build';switchTab('parkMap');return CanopyStudio.openResident(a.id);}
function loadOpticFeed(index) {
    const initial=animals[index];if(!initial)return;
    activeFeedIndex=index;updateTelemetry(initial);
    const canvas=byId('uniqueOpticCanvas'),ctx=canvas.getContext('2d');if(!ctx)return;
    if(animationFrameId!==null)cancelAnimationFrame(animationFrameId);
    // Interpolate against the actual simulation tick, not an accumulating frame clock.
    // Slow renders and tab throttling must not freeze or jump the motion phase.
    Habitat3D.resetFramePacing();
    let presentationClock={},customLast=false;
    syncHabitatControls();
    function frame(now=performance.now()) {
        if(!byId('parkView').classList.contains('active'))return;
        const a=activeAnimal(),s=a&&speciesFor(a.speciesId);if(!a||!s)return;
        if(document.hidden){Habitat3D.resetFramePacing();presentationClock={};animationFrameId=requestAnimationFrame(frame);return;}
        const clock=cameraPresentationTime(presentationClock,now);
        const custom=CanopyReserves.find(parkDevelopment,sectorList.indexOf(a.zone),actualPaddock(a)),actual=!!(CanopyReserves.realCamera(custom)&&!isEscaped(a)&&!CanopyReserves.incident(custom)),field=byId('habitatCameraMode').value==='field'&&containmentState?.incident;
        byId('opticActualReserve').hidden=!actual;
        const redirect=actual&&!field;
        if(redirect&&!customLast)Habitat3D.unloadHabitat();customLast=redirect;
        if(!redirect&&byId('opticRenderMode').value!=='artwork')Habitat3D.observeFrame(now);
        if(!redirect&&Habitat3D.draw(a,clock)){
            byId('habitatHUD').hidden=false;
            const subject=animals.find(x=>x.id===Habitat3D.currentSubject())||a;
            const field=byId('habitatCameraMode').value==='field'&&containmentState?.incident;
            const name=field?'FIELD RECOVERY TEAM':individualLabel(subject),vitals=field?'SEARCH STATUS · '+(containmentState.incident.search.visible?'CONTACT':'NO CONTACT'):`HEALTH ${subject.health}% · HUNGER ${subject.hunger}% · STRESS ${subject.stress}%`;
            if(byId('habitatTarget').textContent!==name)text('habitatTarget',name);
            if(byId('habitatVitals').textContent!==vitals)text('habitatVitals',vitals);
            animationFrameId=requestAnimationFrame(frame);return;
        }
        byId('habitatCanvas').hidden=true;canvas.hidden=false;byId('habitatHUD').hidden=true;byId('habitatTargetMarker').hidden=true;
        byId('habitatCameraControls').disabled=!redirect;
        if(redirect){const status='Illustrated preview · open '+CanopyReserves.label(custom)+' for the actual 3D tracking camera';if(byId('habitatRendererStatus').textContent!==status)text('habitatRendererStatus',status);}
        else if(byId('opticRenderMode').value==='artwork'&&!byId('habitatRendererStatus').textContent.includes('unavailable')&&!byId('habitatRendererStatus').textContent.includes('context lost')&&byId('habitatRendererStatus').textContent!=='Illustrated camera · original paleoart')text('habitatRendererStatus','Illustrated camera · original paleoart');
        if(byId('habitatCameraMode').value==='field'&&containmentState?.incident){ctx.fillStyle='#142722';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#c2e4d5';ctx.font='15px monospace';ctx.fillText('FIELD CAMERA: 3D unavailable; use terrain sector controls',20,canvas.height/2);animationFrameId=requestAnimationFrame(frame);return;}
        const zone=sectorList.indexOf(a.zone);
        const w=canvas.width,h=canvas.height;
        ctx.fillStyle=['#183927','#2f3439','#605a37','#422621','#304c43','#426274','#133c57','#769aa9'][zone]||'#14291e';ctx.fillRect(0,0,w,h);
        if(biomeAtlas?.complete&&biomeAtlas.naturalWidth){
            const bw=biomeAtlas.naturalWidth/2,bh=biomeAtlas.naturalHeight/4;
            const cropH=Math.min(bh,bw*h/w),cropW=Math.min(bw,bh*w/h);
            ctx.drawImage(biomeAtlas,(zone%2)*bw+(bw-cropW)/2,Math.floor(zone/2)*bh+(bh-cropH)/2,cropW,cropH,0,0,w,h);
        }
        // Same autonomous route and activity as the 3D feed. Artwork itself remains static.
        const pose=ecologyPose(a,s,clock);
        const position=.5+pose.x/(CreatureBehavior.reserve(zone).extent*2)*.85,direction=pose.heading<0?-1:1;
        const maturity=stage(a)==='Adult'?1:stage(a)==='Adolescent'?.73:.47;
        const flying=['pterosaur','small_flyer','insect_flyer'].includes(s.type),aquatic=['aquatic','sea_arthropod'].includes(s.type);
        const scale=['tiny_ceratopsian','swarm','small_flyer','insect_flyer','arthropod','sea_arthropod'].includes(s.type)?.7:1;
        const size=Math.min(w*.47,h*.76)*maturity*scale;
        const art=SpecimenArt.resolve(s),source=art.image,c=SpecimenArt.coordinates(art);
        const aspect=c.aspect,drawW=size*aspect/Math.max(1,aspect),drawH=size/Math.max(1,aspect);
        const cx=Math.max(drawW/2,Math.min(w-drawW/2,w*position));
        const cy=(flying?h*.30:aquatic?h*.48:h*.89-drawH/2)+((flying||aquatic)?Math.sin(clock*1.5)*3:0);
        if(SpecimenArt.ready(source)){
            ctx.save();ctx.translate(cx,cy);
            const phenotype=GeneticEnterprise.appearance(s,a.trait);if(phenotype)ctx.filter='hue-rotate('+(phenotype.seed%90-45)+'deg) saturate(1.25)';
            if(direction<0)ctx.scale(-1,1);
            if(a.trait==='Bioluminescent Chromatophores'){ctx.shadowColor='#65f7d2';ctx.shadowBlur=12;}
            ctx.drawImage(source,c.left*source.naturalWidth,c.top*source.naturalHeight,c.width*source.naturalWidth,c.height*source.naturalHeight,-drawW/2,-drawH/2,drawW,drawH);
            ctx.restore();
        }else{
            ctx.fillStyle='#d5dfd9';ctx.font='14px monospace';ctx.fillText('Specimen artwork unavailable',20,h/2);
        }
        ctx.fillStyle='rgba(3,10,12,.66)';ctx.fillRect(0,0,w,58);ctx.fillRect(0,h-36,w,36);
        ctx.fillStyle='#d6f7e7';ctx.font='13px monospace';ctx.fillText(individualLabel(a),13,22);
        ctx.fillStyle='#6df0bb';ctx.font='11px monospace';ctx.fillText(`CAM ${String(zone+1).padStart(2,'0')} · ${stage(a).toUpperCase()} · ${actualPaddock(a)} · ${SpecimenArt.label(s,art)}`,13,40);
        ctx.fillText(pose.activity,13,54);
        ctx.fillStyle='#f4e5b7';ctx.fillText(`HEALTH ${a.health}% | HUNGER ${a.hunger}% | STRESS ${a.stress}%`,13,h-14);
        animationFrameId=requestAnimationFrame(frame);
    }
    frame();
}

window.onload = initApp;

