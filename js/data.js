// Gacha content for Bengkel Mesin Tempur.
// Every wheel has 32 items in the same rarity mix, ordered rarest → commonest.
// `pct` is the chance (in %) of landing on *any* item of that tier.

export const TIERS = [
  // key, label, tier chance %, wheel slice fill (darker = rarer), slice ink, bright UI colour, stat budget per part,
  // op: v0.8b bonus HP and ATTACK per part of this tier (rare parts are meant to feel overpowered)
  // RONGSOK is retired: nothing draws it any more (its old 30% was shared out over the other tiers in proportion).
  // The tier and its parts stay defined because old saves and enemies still use them.
  { key: 'UNBOUND', label: 'UNBOUND', pct: 0.43, fill: '#07050c', ink: '#ffffff', color: '#f1ecff', budget: 84, op: 0.45 },
  { key: 'UNREAL',  label: 'UNREAL',  pct: 1.71, fill: '#062124', ink: '#8afff0', color: '#2ff5d8', budget: 60, op: 0.3 },
  { key: 'MITOS',   label: 'MITOS',   pct: 3.57, fill: '#2a0710', ink: '#ffcf5a', color: '#ff4d6a', budget: 43, op: 0.2 },
  { key: 'LEGENDA', label: 'LEGENDA', pct: 8.57, fill: '#5c2a06', ink: '#ffd28a', color: '#ffa133', budget: 31, op: 0.12 },
  { key: 'EPIK',    label: 'EPIK',    pct: 15.72, fill: '#4b2585', ink: '#f1e4ff', color: '#c27dff', budget: 21, op: 0.07 },
  { key: 'LANGKA',  label: 'LANGKA',  pct: 27.14, fill: '#235ea6', ink: '#eef6ff', color: '#4fa8ff', budget: 13, op: 0.03 },
  { key: 'BIASA',   label: 'BIASA',   pct: 42.86, fill: '#62b56e', ink: '#0d1f10', color: '#6fdc7e', budget: 8, op: 0 },
  { key: 'RONGSOK', label: 'RONGSOK', pct: 0,    fill: '#b4bbc1', ink: '#1d262f', color: '#a3acb3', budget: 4, op: 0 },
];

// Items per tier on every wheel, in wheel order (sums to 32).
const MIX = [['UNBOUND', 1], ['UNREAL', 1], ['MITOS', 2], ['LEGENDA', 3], ['EPIK', 4], ['LANGKA', 6], ['BIASA', 7], ['RONGSOK', 8]];
const COUNT = Object.fromEntries(MIX);
// weight = chance (in %) of one item of the tier
export const TIER = Object.fromEntries(TIERS.map((t, i) => [t.key, { ...t, rank: TIERS.length - 1 - i, count: COUNT[t.key], weight: t.pct / COUNT[t.key] }]));
// Slice size on the wheel: true chance, but never thinner than ~4 degrees so every item stays visible.
export const sliceWeight = (item) => Math.max(item.w ?? TIER[item.tier].weight, 1.1);

export const STAT_KEYS = ['tembak', 'baja', 'lincah', 'energi'];
export const STAT_LABEL = { tembak: 'TEMBAK', baja: 'BAJA', lincah: 'LINCAH', energi: 'ENERGI' };
export const STAT_COLOR = { tembak: '#ff6b6b', baja: '#45c8ff', lincah: '#5bff9b', energi: '#ffd34a' };
const FOCUS = { t: 'tembak', b: 'baja', l: 'lincah', e: 'energi' };

// v0.8: every class pool of LEGS / BODY has 32 parts. The original 8 (one per tier, ids kept so
// old saves still load) plus these 24, in tier order: MITOS 1, LEGENDA 2, EPIK 3, LANGKA 5,
// BIASA 6, RONGSOK 7.
const EXTRA = {
  rangka: {
    MECHA: [
      ['HEXAPOD', 'Hexapod Siege Legs', 'b', 'spider', 'HEXAPOD'],
      ['VALKYRIE', 'Valkyrie Thruster Legs', 'l', 'digi', 'JUMP-JET'], ['GOLIATH', 'Goliath Pillar Legs', 'b', 'biped', 'SUPERHEAVY'],
      ['MANTIS', 'Mantis Blade Legs', 'l', 'spider', 'MANTIS'], ['BEHEMOTH', 'Behemoth Quad', 'b', 'quad', 'HEAVY QUAD'], ['SPRINTER', 'Sprinter Legs', 'l', 'digi', 'SPRINTER'],
      ['RANGER', 'Ranger Biped', 'l', 'biped', 'LIGHT BIPED'], ['CRAB', 'Crab Walker', 'b', 'spider', 'CRAB WALKER'], ['HOUND', 'Hound Quad', 'l', 'quad', 'HOUND QUAD'], ['KANGAROO', 'Kangaroo Legs', 'l', 'digi', 'HOPPER'], ['SENTRY', 'Sentry Biped', 'b', 'biped', 'SENTRY'],
      ['TROOPER', 'Trooper Legs', 'b', 'biped', 'BIPED'], ['MULE', 'Mule Quad', 'b', 'quad', 'CARGO QUAD'], ['BIRD LEG', 'Bird Legs', 'l', 'digi', 'REVERSE-JOINT'], ['STILT', 'Stilt Walker', 'l', 'biped', 'STILT'], ['TICK', 'Tick Hexapod', 'b', 'spider', 'HEXAPOD'], ['SPRING', 'Spring Pogo', 'l', 'mono', 'POGO'],
      ['TABLE LEG', 'Table Legs', 'b', 'quad', 'TABLE LEGS'], ['CRUTCH', 'Crutch Legs', 'l', 'biped', 'CRUTCH WALKER'], ['BOOTS', 'Rain Boots', 'b', 'biped', 'RAIN BOOTS'], ['PEG LEG', 'Peg Leg', 'l', 'mono', 'PEG LEG'], ['CHAIR', 'Swivel Chair', 'l', 'spider', 'SWIVEL CHAIR'], ['STOOL', 'Bar Stool', 'b', 'mono', 'BAR STOOL'], ['CHICKEN', 'Chicken Legs', 'l', 'digi', 'CHICKEN LEGS'],
    ],
    LANDSHIP: [
      ['RATTE', 'Ratte Triple Crawler', 'b', 'crawl4', 'LAND CRUISER'],
      ['MAMMOTH', 'Mammoth Quad Tracks', 'b', 'crawl4', 'QUAD CRAWLER'], ['HOVER TRK', 'Mag-Hover Tracks', 'l', 'crawl2', 'MAGLEV CRAWLER'],
      ['GOLEM 8X8', 'Golem 8x8 Wheels', 'b', 'siege', 'SIEGE WHEELER'], ['RHINO TRK', 'Rhino Tracks', 'b', 'crawl2', 'HEAVY CRAWLER'], ['RAIDER', 'Raider Halftrack', 'l', 'half', 'RAID HALFTRACK'],
      ['BISON', 'Bison 8x8', 'b', 'siege', 'WHEELER'], ['PANTHER', 'Panther Tracks', 'l', 'crawl2', 'BATTLE CRAWLER'], ['OXEN', 'Oxen Quad Tracks', 'b', 'crawl4', 'QUAD CRAWLER'], ['SCOUT 4X4', 'Scout 4x4', 'l', 'siege', 'SCOUT WHEELER'], ['DOZER', 'Dozer Tracks', 'b', 'crawl2', 'DOZER CRAWLER'],
      ['APC 8X8', 'APC Wheels 8x8', 'b', 'siege', 'WHEELER'], ['MULE TRK', 'Mule Halftrack', 'l', 'half', 'HALFTRACK'], ['STEEL TRK', 'Steel Tracks', 'b', 'crawl2', 'CRAWLER'], ['FARM TRK', 'Farm Tracks', 'b', 'crawl2', 'FARM CRAWLER'], ['TRUCK 6X6', 'Truck 6x6', 'l', 'siege', 'TRUCK'], ['SNOW TRK', 'Snow Halftrack', 'l', 'half', 'SNOW HALFTRACK'],
      ['FLAT TIRES', 'Flat Tires', 'b', 'siege', 'FLAT WHEELER'], ['BALD TRDS', 'Bald Treads', 'b', 'crawl2', 'BALD CRAWLER'], ['CART', 'Shopping Cart Wheels', 'l', 'siege', 'TROLLEY'], ['TRACTOR', 'Old Tractor Wheels', 'b', 'half', 'TRACTOR'], ['SKATE', 'Skateboard Trucks', 'l', 'siege', 'SKATEBOARD'], ['ESCALATOR', 'Escalator Belt', 'b', 'crawl2', 'ESCALATOR'], ['BECAK', 'Becak Wheels', 'l', 'half', 'BECAK'],
    ],
    HOVERCRAFT: [
      ['EVENT HZN', 'Event Horizon Disc', 'e', 'disc', 'GRAV SINGULARITY'],
      ['SERAPH', 'Seraph Triple Ring', 'e', 'ring', 'GRAVITY RING'], ['STORMFAN', 'Storm Lift Fans', 'l', 'fans', 'LIFT FAN'],
      ['NEBULA', 'Nebula Lift Disc', 'e', 'disc', 'ANTIGRAV DISC'], ['TEMPEST', 'Tempest Skirt', 'l', 'skirt', 'AIR CUSHION'], ['ORBITAL', 'Orbital Ring', 'e', 'ring', 'GRAVITY RING'],
      ['MANTA', 'Manta Skirt', 'l', 'skirt', 'SEA SKIMMER'], ['GYRO', 'Gyro Ring', 'e', 'ring', 'GYRO RING'], ['QUAD FAN', 'Ducted Quad Fans', 'l', 'fans', 'DUCTED FAN'], ['GLIDER', 'Glider Disc', 'l', 'disc', 'GLIDE DISC'], ['BULWARK', 'Bulwark Cushion', 'b', 'skirt', 'HEAVY CUSHION'],
      ['LIFT PAD', 'Lift Pad', 'l', 'fans', 'LIFT PAD'], ['CUSHION', 'Rubber Cushion', 'b', 'skirt', 'AIR CUSHION'], ['MAG DISC', 'Magnet Disc', 'e', 'disc', 'MAG DISC'], ['FAN DUO', 'Twin Fans', 'l', 'fans', 'LIFT FAN'], ['HOOP', 'Steel Hoop Ring', 'e', 'ring', 'RING'], ['MARSH', 'Marsh Skirt', 'l', 'skirt', 'SWAMP SKIMMER'],
      ['HAIRDRYER', 'Hair Dryer Lift', 'l', 'fans', 'HAIR DRYER'], ['TUBE', 'Inner Tube', 'b', 'skirt', 'INNER TUBE'], ['FRISBEE', 'Frisbee', 'l', 'disc', 'FRISBEE'], ['HULA HOOP', 'Hula Hoop', 'l', 'ring', 'HULA HOOP'], ['VACUUM', 'Reverse Vacuum', 'e', 'fans', 'VACUUM'], ['TRAMPOLIN', 'Trampoline Pad', 'l', 'skirt', 'TRAMPOLINE'], ['PIZZA PAN', 'Pizza Pan', 'b', 'disc', 'PIZZA PAN'],
    ],
    AIRCRAFT: [
      ['HYPERION', 'Hyperion Pulse Drive', 'l', 'jet', 'SPACEPLANE'],
      ['PHOENIX', 'Phoenix Afterburners', 'l', 'jet', 'INTERCEPTOR'], ['HURRICANE', 'Hurricane Lift Jets', 'e', 'vtol', 'VTOL STRIKER'],
      ['COAXIAL', 'Coaxial Rotors', 'b', 'rotor', 'ASSAULT ROTOR'], ['RAMJET', 'Twin Ramjets', 'l', 'jet', 'STRIKE JET'], ['OSPREY', 'Osprey Tiltrotors', 'l', 'vtol', 'VTOL TRANSPORT'],
      ['HARRIER', 'Harrier Nozzles', 'e', 'vtol', 'VTOL JET'], ['GUNSHIP R', 'Gunship Rotor', 'b', 'rotor', 'GUNSHIP'], ['TURBOFAN', 'Turbofan Pods', 'l', 'jet', 'FIGHTER'], ['CONTRAPROP', 'Contra Props', 'b', 'prop', 'HEAVY BOMBER'], ['DUCTED', 'Ducted Lift Fans', 'l', 'vtol', 'VTOL'],
      ['JET POD', 'Jet Pod', 'l', 'jet', 'JET'], ['HELI ROTOR', 'Heli Rotor', 'l', 'rotor', 'HELICOPTER'], ['TWIN PROP', 'Twin Props', 'b', 'prop', 'PATROL PLANE'], ['TAIL FAN', 'Tail Fan Rotor', 'l', 'rotor', 'SCOUT HELI'], ['PUSHER', 'Pusher Prop', 'l', 'prop', 'DRONE PLANE'], ['LIFT JET', 'Lift Jet', 'e', 'vtol', 'HOP JET'],
      ['CEILING FN', 'Ceiling Fan', 'l', 'rotor', 'CEILING FAN'], ['PAPER JET', 'Paper Jet', 'l', 'jet', 'PAPER PLANE'], ['TOY PROP', 'Toy Propeller', 'l', 'prop', 'TOY PLANE'], ['BAMBOO', 'Bamboo Copter', 'l', 'rotor', 'BAMBOO COPTER'], ['HAND FAN', 'Hand Fan', 'l', 'prop', 'HAND FAN'], ['BOTTLE', 'Bottle Rocket', 'l', 'jet', 'BOTTLE ROCKET'], ['BLENDER', 'Blender Rotor', 'e', 'rotor', 'BLENDER'],
    ],
    WARSHIP: [
      ['POSEIDON', 'Poseidon Pulse Drive', 'b', 'wjet', 'PULSE DRIVE'],
      ['KRAKEN', 'Kraken Quad Screws', 'b', 'screw', 'BATTLESHIP DRIVE'], ['SKIMMER', 'Skimmer Foils', 'l', 'foil', 'HYDROFOIL'],
      ['MAGNUS', 'Magnus Waterjets', 'l', 'wjet', 'WATERJET'], ['NUKE SCRW', 'Nuclear Screws', 'b', 'screw', 'NUCLEAR DRIVE'], ['RAZORFOIL', 'Razor Foils', 'l', 'foil', 'STRIKE FOIL'],
      ['TRITON', 'Triton Pumpjet', 'l', 'wjet', 'PUMP JET'], ['DIESEL SCR', 'Diesel Screws', 'b', 'screw', 'DIESEL DRIVE'], ['WAVE FOIL', 'Wave Foils', 'l', 'foil', 'FOIL'], ['TURBO JET', 'Turbo Waterjet', 'l', 'wjet', 'WATERJET'], ['STEAM SCR', 'Steam Screws', 'b', 'screw', 'STEAM DRIVE'],
      ['TWIN JET', 'Twin Jets', 'l', 'wjet', 'WATERJET'], ['PADDLE', 'Paddle Wheels', 'b', 'screw', 'PADDLE STEAMER'], ['ONE SCREW', 'Single Screw', 'b', 'screw', 'SCREW'], ['FIN FOIL', 'Fin Foils', 'l', 'foil', 'FOIL'], ['PUMP', 'Bilge Pump Jet', 'l', 'wjet', 'PUMP JET'], ['TUG SCREW', 'Tug Screw', 'b', 'screw', 'TUG DRIVE'],
      ['OARS', 'Rowing Oars', 'l', 'screw', 'OARS'], ['DUCK PEDAL', 'Duck Pedal Boat', 'l', 'screw', 'PEDAL BOAT'], ['HOSE JET', 'Garden Hose Jet', 'l', 'wjet', 'HOSE JET'], ['FLIPPERS', 'Swim Flippers', 'l', 'foil', 'FLIPPERS'], ['KETINTING', 'Ketinting Motor', 'b', 'screw', 'LONGTAIL'], ['BUCKET', 'Bailing Bucket', 'b', 'wjet', 'BUCKET'], ['SURFBOARD', 'Surfboard Fins', 'l', 'foil', 'SURFBOARD'],
    ],
    CARRIER: [
      ['ZEPPELIN', 'Zeppelin Lift Cells', 'e', 'airc', 'SKY CARRIER'],
      ['LEVIATHAN', 'Leviathan Screws', 'b', 'navalc', 'SUPERCARRIER'], ['AEROSTAT', 'Aerostat Array', 'e', 'airc', 'SKY CARRIER'],
      ['GRAV SLED', 'Grav Sled', 'e', 'hoverc', 'HOVER CARRIER'], ['TITAN TRK', 'Titan Crawlers', 'b', 'crawlc', 'LAND CARRIER'], ['ARK SCREWS', 'Ark Screws', 'b', 'navalc', 'SEA CARRIER'],
      ['SKYCRANE', 'Skycrane Rotors', 'l', 'airc', 'ROTOR CARRIER'], ['MAG CUSH', 'Mag Cushion', 'l', 'hoverc', 'HOVER CARRIER'], ['CRAWLER', 'Base Crawler', 'b', 'crawlc', 'LAND CARRIER'], ['FLEET SCR', 'Fleet Screws', 'b', 'navalc', 'SEA CARRIER'], ['SKIRT DECK', 'Skirted Deck', 'l', 'hoverc', 'HOVER CARRIER'],
      ['LIFT ROTOR', 'Lift Rotors', 'l', 'airc', 'ROTOR CARRIER'], ['RAFT SCRW', 'Raft Screws', 'b', 'navalc', 'RAFT CARRIER'], ['TRAILER', 'Trailer Wheels', 'b', 'crawlc', 'TRAILER CARRIER'], ['AIR PAD', 'Air Pads', 'l', 'hoverc', 'HOVER CARRIER'], ['CONVOY', 'Convoy Tracks', 'b', 'crawlc', 'LAND CARRIER'], ['FERRY', 'Ferry Screws', 'b', 'navalc', 'FERRY CARRIER'],
      ['PONTOON', 'Oil Drum Pontoon', 'b', 'navalc', 'PONTOON'], ['BALLOONS', 'Balloon Bundle', 'l', 'airc', 'BALLOON CARRIER'], ['PALLET', 'Pallet Jack', 'b', 'crawlc', 'PALLET'], ['AIR MATRES', 'Air Mattress', 'l', 'hoverc', 'AIR MATTRESS'], ['GEROBAK', 'Gerobak Wheels', 'b', 'crawlc', 'GEROBAK'], ['RAFT', 'Bamboo Raft', 'l', 'navalc', 'BAMBOO RAFT'], ['KITES', 'Kite Swarm', 'l', 'airc', 'KITE CARRIER'],
    ],
  },
  lambung: {
    MECHA: [
      ['DREADNOUT', 'Dreadnought Torso', 'b', 'block'],
      ['SERAPHIM', 'Seraphim Command Hull', 'e', 'tall'], ['WARLORD', 'Warlord Heavy Dome', 'b', 'dome'],
      ['SPECTRE', 'Spectre Stealth Hull', 'l', 'wedge'], ['BULWARK', 'Bulwark Block', 'b', 'block'], ['ORACLE', 'Oracle Sensor Hull', 'e', 'tall'],
      ['VANGUARD', 'Vanguard Hull', 't', 'wedge'], ['GUARDIAN', 'Guardian Dome', 'b', 'dome'], ['STRIKER', 'Striker Cab', 't', 'block'], ['WATCHER', 'Watcher Hull', 'e', 'tall'], ['BOMBARD', 'Bombard Drum', 't', 'barrel'],
      ['FIELD CAB', 'Field Cab', 'b', 'block'], ['RECON', 'Recon Hull', 'l', 'wedge'], ['MED DOME', 'Medic Dome', 'e', 'dome'], ['SIGNAL', 'Signal Hull', 'e', 'tall'], ['HAULER', 'Hauler Cab', 'b', 'block'], ['FUEL DRUM', 'Fuel Drum Hull', 'b', 'barrel'],
      ['FRIDGE', 'Old Fridge', 'b', 'tall'], ['TRASH BIN', 'Trash Bin', 'b', 'barrel'], ['MAILBOX', 'Mailbox', 'l', 'tall'], ['CARDBOARD', 'Cardboard Box', 'l', 'block'], ['RICE COOKR', 'Rice Cooker', 'e', 'dome'], ['GALON', 'Water Galon', 'b', 'barrel'], ['ARCADE', 'Arcade Cabinet', 'e', 'tall'],
    ],
    LANDSHIP: [
      ['LANDCRUISR', 'Land Cruiser Hull', 'b', 'fortress'],
      ['COLOSSUS', 'Colossus Citadel', 'b', 'fortress'], ['WARSPEAR', 'Warspear Hull', 't', 'wedgeh'],
      ['RAMPART', 'Rampart Casemate', 'b', 'casemate'], ['IRONCLAD', 'Ironclad Hull', 'b', 'fortress'], ['LANCER', 'Lancer Hull', 't', 'wedgeh'],
      ['HEDGEHOG', 'Hedgehog Casemate', 'b', 'casemate'], ['STORMER', 'Stormer Hull', 't', 'wedgeh'], ['BUNKER', 'Bunker Hull', 'b', 'casemate'], ['TOWER', 'Tower Fortress', 'b', 'fortress'], ['RAIDER', 'Raider Hull', 'l', 'wedgeh'],
      ['IFV', 'IFV Hull', 'l', 'wedgeh'], ['SUPPLY', 'Supply Hull', 'b', 'casemate'], ['RECOVERY', 'Recovery Hull', 'b', 'casemate'], ['GUARDPOST', 'Guardpost Hull', 'b', 'fortress'], ['RECON', 'Recon Hull', 'l', 'wedgeh'], ['ENGINEER', 'Engineer Hull', 'e', 'casemate'],
      ['CONTAINER', 'Shipping Container', 'b', 'casemate'], ['OLD BUS', 'Old Bus Body', 'b', 'casemate'], ['KIOSK', 'Street Kiosk', 'l', 'casemate'], ['SHED', 'Garden Shed', 'b', 'fortress'], ['ANGKOT', 'Angkot Shell', 'l', 'wedgeh'], ['WARUNG', 'Warung Hull', 'e', 'casemate'], ['POS RONDA', 'Pos Ronda', 'b', 'fortress'],
    ],
    HOVERCRAFT: [
      ['QUASAR', 'Quasar Saucer', 'e', 'saucer'],
      ['ARCHON', 'Archon Ring Hull', 'e', 'ringh'], ['SPECTRAL', 'Spectral Pod', 'l', 'pod'],
      ['ZENITH', 'Zenith Saucer', 'e', 'saucer'], ['HORNET', 'Hornet Pod', 'l', 'pod'], ['AUREOLE', 'Aureole Ring', 'e', 'ringh'],
      ['DART', 'Dart Pod', 'l', 'pod'], ['LENS', 'Lens Saucer', 'e', 'saucer'], ['TORUS', 'Torus Hull', 'e', 'ringh'], ['BEETLE', 'Beetle Pod', 'b', 'pod'], ['DISCUS', 'Discus Hull', 'l', 'saucer'],
      ['SKIFF', 'Skiff Pod', 'l', 'pod'], ['PLATE', 'Plate Saucer', 'b', 'saucer'], ['HOOP HULL', 'Hoop Hull', 'e', 'ringh'], ['BUBBLE', 'Bubble Pod', 'l', 'pod'], ['DISH', 'Dish Hull', 'e', 'saucer'], ['LOOP', 'Loop Hull', 'e', 'ringh'],
      ['TUDUNG', 'Tudung Saji', 'l', 'saucer'], ['BUCKET', 'Upturned Bucket', 'b', 'pod'], ['DONUT', 'Donut Float', 'l', 'ringh'], ['SAT DISH', 'Satellite Dish', 'e', 'saucer'], ['HARD HAT', 'Construction Helmet', 'b', 'pod'], ['TIRE', 'Truck Tire', 'b', 'ringh'], ['BASKOM', 'Basin', 'l', 'saucer'],
    ],
    AIRCRAFT: [
      ['AURORA', 'Aurora Spaceplane', 'l', 'fighter'],
      ['SPIRIT', 'Spirit Flying Wing', 'l', 'bomber'], ['APEX', 'Apex Heavy Gunship', 'b', 'gunship'],
      ['TALON', 'Talon Fighter', 't', 'fighter'], ['VULTURE', 'Vulture Gunship', 'b', 'gunship'], ['STRATOS', 'Stratos Bomber', 'b', 'bomber'],
      ['VIPER', 'Viper Airframe', 't', 'fighter'], ['ALBATROSS', 'Albatross Wing', 'l', 'bomber'], ['KESTREL', 'Kestrel Gunship', 'l', 'gunship'], ['SWIFT', 'Swift Fighter', 'l', 'fighter'], ['CONDOR', 'Condor Bomber', 'b', 'bomber'],
      ['TRAINER II', 'Trainer Mk II', 'l', 'fighter'], ['SCOUT HELI', 'Scout Heli Cab', 'l', 'gunship'], ['CARGO', 'Cargo Plane', 'b', 'bomber'], ['PATROL', 'Patrol Fighter', 't', 'fighter'], ['MEDEVAC', 'Medevac Cab', 'e', 'gunship'], ['SPOTTER', 'Spotter Plane', 'e', 'bomber'],
      ['PAPER', 'Paper Plane', 'l', 'fighter'], ['GLIDER', 'Hang Glider', 'l', 'bomber'], ['PHONE BOX', 'Phone Booth Cab', 'b', 'gunship'], ['IRONING', 'Ironing Board', 'l', 'bomber'], ['TOY JET', 'Toy Jet', 'l', 'fighter'], ['BIRDCAGE', 'Birdcage Cab', 'l', 'gunship'], ['OLD DOOR', 'Old Door Wing', 'b', 'bomber'],
    ],
    WARSHIP: [
      ['TSUNAMI', 'Tsunami Super Dreadnought', 'b', 'dread'],
      ['TRIDENT', 'Trident Cruiser', 't', 'destroyer'], ['SEA FORT', 'Sea Fortress Hull', 'b', 'dread'],
      ['STINGRAY', 'Stingray Trimaran', 'l', 'cata'], ['CRUISER', 'Battle Cruiser', 't', 'destroyer'], ['IRONSIDE', 'Ironside Monitor', 'b', 'dread'],
      ['FRIGATE', 'Frigate Hull', 't', 'destroyer'], ['WAVEPIERCE', 'Wave Piercer', 'l', 'cata'], ['GUNBOAT', 'Gunboat Hull', 't', 'destroyer'], ['BARBETTE', 'Barbette Hull', 'b', 'dread'], ['SEA HAWK', 'Sea Hawk Catamaran', 'l', 'cata'],
      ['MINESWEEP', 'Minesweeper', 'b', 'destroyer'], ['LANDING', 'Landing Craft', 'b', 'dread'], ['FERRY', 'Ferry Hull', 'l', 'cata'], ['CUTTER', 'Cutter Hull', 'l', 'destroyer'], ['TRAWLER', 'Trawler Hull', 'b', 'dread'], ['LAUNCH', 'Launch Boat', 'l', 'cata'],
      ['CANOE', 'Canoe', 'l', 'destroyer'], ['WASH TUB', 'Wash Tub', 'b', 'cata'], ['RUBBER DUK', 'Rubber Duck', 'l', 'cata'], ['FRIDGE BT', 'Fridge Boat', 'b', 'dread'], ['JUKUNG', 'Jukung', 'l', 'cata'], ['BARREL BT', 'Barrel Boat', 'b', 'dread'], ['PAPER BOAT', 'Paper Boat', 'l', 'destroyer'],
    ],
    CARRIER: [
      ['GENESIS', 'Genesis Mothership', 'e', 'mother'],
      ['OVERLORD', 'Overlord Super Deck', 'b', 'deck'], ['SWARMQUEEN', 'Swarm Queen Hive', 'e', 'hive'],
      ['CITADEL', 'Citadel Deck', 'b', 'deck'], ['HALO DISC', 'Halo Mother Disc', 'e', 'mother'], ['COLONY', 'Colony Hive', 'e', 'hive'],
      ['ESCORT', 'Escort Deck', 'b', 'deck'], ['BROOD', 'Brood Hangar', 'e', 'hive'], ['SAUCERDECK', 'Saucer Deck', 'e', 'mother'], ['STRIKEDECK', 'Strike Deck', 't', 'deck'], ['APIARY', 'Apiary Hangar', 'e', 'hive'],
      ['TENDER', 'Drone Tender', 'e', 'hive'], ['FLAT DECK', 'Flat Deck', 'b', 'deck'], ['RELAY', 'Relay Disc', 'e', 'mother'], ['DEPOT', 'Drone Depot', 'b', 'hive'], ['RAMP', 'Ramp Deck', 'b', 'deck'], ['BEACON', 'Beacon Disc', 'e', 'mother'],
      ['CHICK COOP', 'Chicken Coop', 'l', 'hive'], ['IRON BOARD', 'Ironing Board Deck', 'l', 'deck'], ['PIZZA BOX', 'Pizza Box Hangar', 'l', 'hive'], ['TRAY', 'Food Tray Deck', 'b', 'deck'], ['UMBRELLA', 'Umbrella Disc', 'e', 'mother'], ['BIRD NEST', 'Bird Nest', 'l', 'hive'], ['DOOR DECK', 'Old Door Deck', 'b', 'deck'],
    ],
  },
};

// Item rows: [wheel label, full name, stat focus (t/b/l/e), ...extra fields named in `extra`].
// Physical parts (legs, body, core, turret, arms, module) use English names; the rest is Indonesian.
// v8.8 MECHA art series: 5 designs per tier, each one a BODY, a HEAD and a pair of LEGS (assets/mecha).
// [art, short name, body focus, leg kind, leg label, leg focus, head focus]
const MECHA_SERIES = {
  UNBOUND: [['genesis-crown', 'GENESIS', 'b', 'biped', 'HEAVY BIPED', 'b', 't'], ['eclipse-eternal', 'ECLIPSE', 't', 'digi', 'SPRINTER', 'l', 'l'], ['origin-prism', 'ORIGIN', 'e', 'biped', 'BIPED', 'e', 'e'], ['singularity-zero', 'SINGULAR 0', 'e', 'biped', 'BIPED', 'l', 'e'], ['sovereign-halo', 'SOVEREIGN', 'b', 'biped', 'HEAVY BIPED', 'b', 'b']],
  UNREAL: [['void-halo', 'VOID HALO', 'e', 'biped', 'BIPED', 'e', 'e'], ['quantum-crown', 'QUANTUM', 'b', 'biped', 'HEAVY BIPED', 'b', 'e'], ['nebula-arc', 'NEBULA', 't', 'digi', 'SPRINTER', 'l', 't'], ['spectral-bloom', 'SPECTRAL', 'l', 'biped', 'BIPED', 'l', 'l'], ['prism-tempest', 'TEMPEST', 't', 'biped', 'BIPED', 't', 't']],
  MITOS: [['phoenix-eclipse', 'PHOENIX', 't', 'digi', 'SPRINTER', 'l', 't'], ['astral-vortex', 'ASTRAL', 'e', 'biped', 'BIPED', 'e', 'e'], ['hydra-veil', 'HYDRA', 'b', 'biped', 'HEAVY BIPED', 'b', 'b'], ['lunar-prism', 'LUNAR', 'e', 'biped', 'BIPED', 'l', 'e'], ['celestial-crest', 'CELESTIAL', 'b', 'biped', 'HEAVY BIPED', 'b', 'l']],
  LEGENDA: [['titan', 'TITAN', 'b', 'biped', 'HEAVY BIPED', 'b', 'b'], ['aegis', 'AEGIS', 'b', 'biped', 'HEAVY BIPED', 'b', 'e'], ['leviathan', 'LEVIATHAN', 't', 'biped', 'BIPED', 't', 't'], ['colossus', 'COLOSSUS', 'b', 'biped', 'HEAVY BIPED', 'b', 'b'], ['vanguard', 'VANGUARD', 'l', 'digi', 'SPRINTER', 'l', 'l']],
  EPIK: [['bastion', 'BASTION', 'b', 'biped', 'HEAVY BIPED', 'b', 'b'], ['phantom', 'PHANTOM', 'l', 'digi', 'SPRINTER', 'l', 'l'], ['striker', 'STRIKER', 't', 'biped', 'BIPED', 't', 't'], ['pulse', 'PULSE', 'e', 'biped', 'BIPED', 'e', 'e'], ['surge', 'SURGE', 'e', 'biped', 'BIPED', 'l', 't']],
  LANGKA: [['sentinel', 'SENTINEL', 'b', 'biped', 'BIPED', 'b', 'e'], ['specter', 'SPECTER', 'l', 'biped', 'BIPED', 'l', 'l'], ['vortex', 'VORTEX', 'e', 'biped', 'BIPED', 'e', 'e'], ['strider', 'STRIDER', 'l', 'digi', 'SPRINTER', 'l', 't'], ['bulwark', 'BULWARK', 'b', 'biped', 'HEAVY BIPED', 'b', 'b']],
  BIASA: [['salvage', 'SALVAGE', 'b', 'biped', 'BIPED', 'b', 'e'], ['rivet', 'RIVET', 'b', 'biped', 'HEAVY BIPED', 'b', 'b'], ['patchwork', 'PATCHWORK', 'e', 'biped', 'BIPED', 'l', 'e'], ['scrap', 'SCRAP', 't', 'digi', 'SPRINTER', 'l', 't'], ['weld', 'WELD', 't', 'biped', 'BIPED', 'b', 'b']],
};
// v8.9 MECHA arms (assets/weapons): [art, short name, focus, combat kind]. The kind follows what the drawing shows.
const MECHA_GUNS = {
  UNBOUND: [['genesis-crusher', 'CRUSHER', 'b', 'hammer'], ['eclipse-sovereign', 'ECLIPSE', 't', 'blade'], ['singularity-zero', 'SINGULAR 0', 'e', 'beam'], ['sovereign-halo-rail', 'SOVEREIGN', 't', 'rail'], ['origin-prism-cannon', 'ORIGIN', 'e', 'plasma']],
  UNREAL: [['quantum-monolith', 'MONOLITH', 'b', 'plasma'], ['nebula-arc-blade', 'NEBULA', 'l', 'scythe'], ['spectral-bloom', 'SPECTRAL', 'e', 'chainsaw'], ['void-halo-rail', 'VOID RAIL', 't', 'rail'], ['prism-tempest-siege', 'TEMPEST', 't', 'arc']],
  MITOS: [['hydra-breaker', 'HYDRA', 'b', 'claw'], ['astral-vortex', 'ASTRAL', 'l', 'blade'], ['lunar-rail', 'LUNAR', 'e', 'beam'], ['celestial-bombard', 'CELESTIAL', 't', 'missile']],
  LEGENDA: [['titan-maul', 'TITAN MAUL', 'b', 'hammer'], ['aegis-halberd', 'HALBERD', 't', 'axe'], ['storm-gatling', 'STORM GTL', 't', 'gatling'], ['titan-rail-lance', 'TITAN RAIL', 't', 'rail'], ['siege-howitzer', 'HOWITZER', 't', 'cannon']],
  EPIK: [['kinetic-pile', 'KINETIC', 't', 'pile'], ['crimson-reaper', 'CRIMSON', 'l', 'scythe'], ['volt-scatter', 'VOLT', 'e', 'arc'], ['rail-carbine', 'CARBINE', 't', 'rail'], ['prism-mortar', 'PRISM MRT', 'e', 'plasma']],
  LANGKA: [['piston-hammer', 'PISTON', 'b', 'hammer'], ['vise-talon', 'VISE TALON', 'b', 'claw'], ['vulcan-twin', 'VULCAN', 't', 'gatling'], ['vanguard-rifle', 'VANGUARD', 't', 'sniper'], ['barrage-quad', 'BARRAGE', 't', 'rocket']],
  BIASA: [['scrap-auger', 'AUGER', 't', 'drill'], ['scrap-cleaver', 'CLEAVER', 'b', 'blade'], ['scrap-autocannon', 'AUTOCANNON', 't', 'cannon'], ['iron-longbarrel', 'LONGBARREL', 't', 'sniper'], ['salvage-pod', 'SALVAGE', 't', 'rocket']],
};
const MECHA_SHIELDS = {
  UNBOUND: [['genesis-crown', 'GENESIS', 'b', 'shield'], ['eclipse-eternal', 'ECLIPSE', 'e', 'eshield'], ['origin-prism', 'ORIGIN', 'e', 'eshield'], ['singularity-zero', 'SINGULAR 0', 'e', 'eshield'], ['sovereign-halo', 'SOVEREIGN', 'b', 'shield']],
  UNREAL: [['void-halo', 'VOID HALO', 'e', 'eshield'], ['quantum-crown', 'QUANTUM', 'e', 'eshield'], ['nebula-arc', 'NEBULA', 'l', 'shield'], ['spectral-bloom', 'SPECTRAL', 'b', 'shield'], ['prism-tempest', 'TEMPEST', 't', 'shield']],
  MITOS: [['phoenix-eclipse', 'PHOENIX', 't', 'shield'], ['astral-vortex', 'ASTRAL', 'e', 'eshield'], ['hydra-veil', 'HYDRA', 'b', 'shield'], ['lunar-prism', 'LUNAR', 'e', 'eshield'], ['celestial-crest', 'CELESTIAL', 'b', 'shield']],
  LEGENDA: [['sunbreaker', 'SUNBREAKER', 'b', 'shield'], ['leviathan-fang', 'LEVIATHAN', 't', 'shield'], ['golden-oath', 'OATH', 'b', 'shield'], ['aurora-crown', 'AURORA', 'b', 'shield'], ['obsidian-veil', 'OBSIDIAN', 'l', 'shield']],
  EPIK: [['crimson-crescent', 'CRESCENT', 't', 'shield'], ['thunder-veil', 'THUNDER', 'b', 'shield'], ['phantom-crest', 'PHANTOM', 'l', 'shield'], ['glacier-prism', 'GLACIER', 'e', 'eshield'], ['ember-spiral', 'EMBER SPRL', 'b', 'shield']],
  LANGKA: [['frost-talon', 'FROST', 'l', 'shield'], ['storm-coil', 'STORM COIL', 'e', 'eshield'], ['obsidian-fang', 'FANG', 'b', 'shield'], ['silver-crest', 'SILVER', 'b', 'shield'], ['ember-arc', 'EMBER ARC', 'b', 'shield']],
  BIASA: [['rustfang', 'RUSTFANG', 'b', 'shield'], ['iron-echo', 'IRON ECHO', 'b', 'shield'], ['copper-warden', 'COPPER', 'b', 'shield'], ['slate-edge', 'SLATE', 'l', 'shield'], ['iron-patch', 'IRON PATCH', 'b', 'shield']],
};
// v8.12 LANDSHIP art series: 5 designs per tier, each one a BODY, an undercarriage (LEGS) and a TURRET (assets/landship).
// [art, short name, body focus, body kind, leg focus, leg kind, leg label, turret focus, turret kind]
const LAND_SERIES = {
  UNBOUND: [['behemoth', 'BEHEMOTH', 'b', 'fortress', 'b', 'crawl4', 'QUAD CRAWLER', 't', 'cannon'], ['worldbreaker', 'WORLDBREAK', 'b', 'fortress', 'b', 'crawl4', 'QUAD CRAWLER', 't', 'mortar'], ['solar-crown', 'SOLAR CRWN', 'e', 'wedgeh', 'e', 'crawl4', 'QUAD CRAWLER', 'e', 'rail'], ['judgement', 'JUDGEMENT', 't', 'wedgeh', 'l', 'crawl4', 'QUAD CRAWLER', 't', 'rail'], ['black-sun', 'BLACK SUN', 'e', 'casemate', 'l', 'crawl4', 'QUAD CRAWLER', 'e', 'cannon']],
  UNREAL: [['monolith', 'MONOLITH', 'b', 'casemate', 'b', 'crawl4', 'QUAD CRAWLER', 't', 'rail'], ['shardstorm', 'SHARDSTORM', 't', 'fortress', 'l', 'crawl4', 'QUAD CRAWLER', 't', 'cannon'], ['hollow-ring', 'HOLLOW RNG', 'e', 'wedgeh', 'l', 'crawl2', 'RING CRAWLER', 'e', 'rail'], ['leviathan', 'LEVIATHAN', 'b', 'fortress', 'b', 'crawl4', 'QUAD CRAWLER', 't', 'mortar'], ['tesseract', 'TESSERACT', 'e', 'casemate', 'e', 'crawl4', 'QUAD CRAWLER', 'e', 'cannon']],
  MITOS: [['dreadkeep', 'DREADKEEP', 'b', 'fortress', 'b', 'crawl4', 'QUAD CRAWLER', 't', 'cannon'], ['cerberus', 'CERBERUS', 't', 'casemate', 'b', 'crawl4', 'QUAD CRAWLER', 't', 'mg'], ['wyvern', 'WYVERN', 'l', 'wedgeh', 'l', 'crawl4', 'QUAD CRAWLER', 't', 'rail'], ['iron-maw', 'IRON MAW', 't', 'casemate', 't', 'crawl2', 'TWIN CRAWLER', 't', 'mortar'], ['thornwall', 'THORNWALL', 'b', 'fortress', 'b', 'half', 'HALFTRACK', 't', 'mg']],
  LEGENDA: [['warspear', 'WARSPEAR', 't', 'wedgeh', 'l', 'crawl2', 'TWIN CRAWLER', 't', 'rail'], ['cathedral', 'CATHEDRAL', 'b', 'fortress', 'b', 'crawl2', 'TWIN CRAWLER', 't', 'mg'], ['minotaur', 'MINOTAUR', 'b', 'casemate', 'b', 'crawl2', 'TWIN CRAWLER', 't', 'cannon'], ['phalanx', 'PHALANX', 'b', 'fortress', 'b', 'crawl2', 'TWIN CRAWLER', 'b', 'cannon'], ['drake', 'DRAKE', 't', 'casemate', 't', 'crawl2', 'TWIN CRAWLER', 'e', 'mortar']],
  EPIK: [['casemate', 'CASEMATE', 'b', 'casemate', 'b', 'crawl2', 'TWIN CRAWLER', 't', 'mg'], ['ironclad', 'IRONCLAD', 'b', 'fortress', 'b', 'crawl2', 'TWIN CRAWLER', 't', 'cannon'], ['lancer', 'LANCER', 'l', 'wedgeh', 'l', 'siege', 'WHEELER', 't', 'rail'], ['scorpion', 'SCORPION', 't', 'wedgeh', 'l', 'crawl4', 'QUAD CRAWLER', 't', 'mg'], ['mantis', 'MANTIS', 't', 'casemate', 'l', 'half', 'HALFTRACK', 't', 'cannon']],
  LANGKA: [['stormer', 'STORMER', 't', 'wedgeh', 'l', 'crawl2', 'TWIN CRAWLER', 't', 'cannon'], ['tortoise', 'TORTOISE', 'b', 'casemate', 'b', 'crawl2', 'TWIN CRAWLER', 'b', 'mortar'], ['watchtower', 'WATCHTOWER', 'e', 'fortress', 'b', 'crawl2', 'TWIN CRAWLER', 'e', 'mg'], ['twinhull', 'TWINHULL', 'l', 'casemate', 'b', 'crawl2', 'TWIN CRAWLER', 't', 'cannon'], ['bricklayer', 'BRICKLAYER', 'b', 'fortress', 'b', 'crawl2', 'TWIN CRAWLER', 't', 'missile']],
  BIASA: [['scrapyard', 'SCRAPYARD', 'b', 'casemate', 'l', 'crawl2', 'RUSTY CRAWLER', 't', 'cannon'], ['boiler', 'BOILER', 'e', 'casemate', 'l', 'siege', 'WHEELER', 't', 'mortar'], ['bunker', 'BUNKER', 'b', 'fortress', 'b', 'crawl2', 'TWIN CRAWLER', 't', 'mg'], ['hauler', 'HAULER', 'l', 'wedgeh', 'l', 'siege', 'WHEELER', 't', 'cannon'], ['dozer', 'DOZER', 't', 'casemate', 'b', 'crawl2', 'TWIN CRAWLER', 'b', 'cannon']],
};
// HOVERCRAFT art series: 5 designs per tier, each one a BODY, a lift system (LEGS) and a TURRET (assets/hovercraft). Same columns.
const HOVER_SERIES = {
  UNBOUND: [['singularity', 'SINGULRTY', 'e', 'ringh', 'e', 'ring', 'GRAV SINGULARITY', 'e', 'rail'], ['halo', 'HALO', 'e', 'ringh', 'e', 'ring', 'GRAVITY RING', 'e', 'rail'], ['seraph', 'SERAPH', 'l', 'pod', 'l', 'fans', 'LIGHT WINGS', 't', 'mg'], ['sovereign', 'SOVEREIGN', 'b', 'saucer', 'l', 'disc', 'ANTIGRAV DISC', 't', 'missile'], ['colossus', 'COLOSSUS', 'b', 'saucer', 'b', 'skirt', 'AIR CUSHION', 't', 'cannon']],
  UNREAL: [['prism', 'PRISM', 't', 'pod', 'e', 'disc', 'ANTIGRAV DISC', 'e', 'rail'], ['geode', 'GEODE', 'b', 'saucer', 'e', 'disc', 'CRYSTAL LIFT', 't', 'cannon'], ['mobius', 'MOBIUS', 'e', 'ringh', 'l', 'ring', 'GRAVITY RING', 'e', 'rail'], ['jelly', 'JELLY', 'l', 'saucer', 'l', 'fans', 'LIFT FAN', 'e', 'mortar'], ['cubic', 'CUBIC', 'b', 'pod', 'e', 'skirt', 'GRAV CUBES', 't', 'missile']],
  MITOS: [['hellmouth', 'HELLMOUTH', 't', 'pod', 'b', 'skirt', 'AIR CUSHION', 't', 'cannon'], ['razorback', 'RAZORBACK', 'b', 'saucer', 'b', 'skirt', 'AIR CUSHION', 't', 'rail'], ['hydra', 'HYDRA', 't', 'pod', 'l', 'fans', 'TRIPLE LIFT', 't', 'mg'], ['sawmill', 'SAWMILL', 't', 'saucer', 'l', 'disc', 'SAW DISC', 't', 'cannon'], ['vulture', 'VULTURE', 'l', 'pod', 'l', 'fans', 'WING LIFT', 't', 'rail']],
  LEGENDA: [['eclipse', 'ECLIPSE', 'e', 'ringh', 'e', 'ring', 'GRAVITY RING', 'e', 'rail'], ['pharaoh', 'PHARAOH', 'b', 'pod', 'b', 'disc', 'ANTIGRAV DISC', 't', 'mortar'], ['chariot', 'CHARIOT', 'l', 'pod', 'l', 'skirt', 'AIR CUSHION', 't', 'cannon'], ['kraken', 'KRAKEN', 't', 'saucer', 'l', 'ring', 'COIL LIFT', 't', 'mg'], ['belltower', 'BELLTOWER', 'b', 'saucer', 'l', 'fans', 'THRUSTER LIFT', 't', 'mortar']],
  EPIK: [['wasp', 'WASP', 't', 'pod', 'l', 'fans', 'LIFT FAN', 't', 'rail'], ['stingray', 'STINGRAY', 'l', 'saucer', 'l', 'skirt', 'SEA SKIMMER', 't', 'mg'], ['halberd', 'HALBERD', 't', 'pod', 'e', 'disc', 'ANTIGRAV DISC', 't', 'cannon'], ['crab', 'CRAB', 'b', 'saucer', 'b', 'skirt', 'AIR CUSHION', 'b', 'cannon'], ['orbital', 'ORBITAL', 'e', 'ringh', 'e', 'ring', 'GRAVITY RING', 'e', 'rail']],
  LANGKA: [['manta', 'MANTA', 'l', 'saucer', 'l', 'skirt', 'SEA SKIMMER', 't', 'rail'], ['limpet', 'LIMPET', 'b', 'saucer', 'e', 'disc', 'LIFT DISC', 'b', 'cannon'], ['courier', 'COURIER', 'l', 'pod', 'l', 'fans', 'LIFT PAD', 't', 'cannon'], ['twinpod', 'TWINPOD', 'l', 'pod', 'l', 'skirt', 'TWIN CUSHION', 't', 'missile'], ['gridiron', 'GRIDIRON', 'b', 'pod', 'b', 'skirt', 'AIR CUSHION', 't', 'missile']],
  BIASA: [['dustpan', 'DUSTPAN', 'l', 'pod', 'b', 'skirt', 'AIR CUSHION', 't', 'cannon'], ['kettle', 'KETTLE', 'e', 'pod', 'l', 'fans', 'STEAM LIFT', 't', 'mortar'], ['barge', 'BARGE', 'b', 'pod', 'b', 'fans', 'LIFT FAN', 't', 'cannon'], ['bunker', 'BUNKER', 'b', 'saucer', 'b', 'skirt', 'RUBBER CUSHION', 't', 'mortar'], ['sledge', 'SLEDGE', 't', 'pod', 'l', 'skirt', 'AIR SLED', 't', 'cannon']],
};
// WARSHIP art series: 5 designs per tier, each one a BODY (upper ship), a lower hull with its drive (LEGS) and a TURRET (assets/warship). Same columns.
const WAR_SERIES = {
  UNBOUND: [['ark', 'ARK', 'b', 'dread', 'b', 'screw', 'QUAD SCREW', 't', 'cannon'], ['maelstrom', 'MAELSTROM', 'e', 'dread', 'e', 'wjet', 'VORTEX DRIVE', 'e', 'rail'], ['sun-barge', 'SUN BARGE', 'e', 'destroyer', 'l', 'wjet', 'SUN DRIVE', 't', 'cannon'], ['world-anchor', 'WRLD ANCHR', 'b', 'dread', 'b', 'wjet', 'CHAINED DRIVE', 'b', 'mortar'], ['judgement', 'JUDGEMENT', 't', 'destroyer', 'l', 'wjet', 'BLADE KEEL', 't', 'rail']],
  UNREAL: [['iceberg', 'ICEBERG', 'b', 'dread', 'b', 'wjet', 'CRYSTAL DRIVE', 't', 'rail'], ['tide-glass', 'TIDE GLASS', 'l', 'destroyer', 'l', 'wjet', 'SLOT DRIVE', 'e', 'rail'], ['nautilus', 'NAUTILUS', 'b', 'dread', 'e', 'wjet', 'SPIRAL DRIVE', 't', 'cannon'], ['coral', 'CORAL', 'e', 'dread', 'b', 'wjet', 'CUBE DRIVE', 't', 'mg'], ['mirror', 'MIRROR', 'e', 'destroyer', 'e', 'wjet', 'SPLIT KEEL', 'e', 'rail']],
  MITOS: [['kraken', 'KRAKEN', 't', 'dread', 'l', 'screw', 'TENTACLE DRIVE', 't', 'cannon'], ['megalodon', 'MEGALODON', 't', 'destroyer', 'l', 'wjet', 'SHARK KEEL', 't', 'cannon'], ['drowned-king', 'DROWNED KG', 'b', 'dread', 'b', 'screw', 'BONE SCREW', 't', 'mortar'], ['swordfish', 'SWORDFISH', 'l', 'destroyer', 'l', 'foil', 'TAIL FIN', 't', 'rail'], ['urchin', 'URCHIN', 'b', 'dread', 'b', 'screw', 'SPIKED SCREW', 'b', 'mortar']],
  LEGENDA: [['leviathan', 'LEVIATHAN', 't', 'dread', 'l', 'foil', 'SERPENT TAIL', 't', 'cannon'], ['citadel', 'CITADEL', 'b', 'dread', 'b', 'screw', 'FORTRESS KEEL', 't', 'mg'], ['poseidon', 'POSEIDON', 'b', 'destroyer', 'l', 'screw', 'ROYAL KEEL', 'e', 'rail'], ['turtle-ship', 'TURTLE SHP', 'b', 'dread', 'b', 'screw', 'TWIN SCREW', 't', 'mortar'], ['aegis', 'AEGIS', 'b', 'destroyer', 'b', 'wjet', 'SHIELD KEEL', 'b', 'cannon']],
  EPIK: [['stiletto', 'STILETTO', 'l', 'destroyer', 'l', 'wjet', 'WATERJET', 't', 'rail'], ['orca', 'ORCA', 'l', 'destroyer', 'l', 'screw', 'DUCTED SCREW', 't', 'cannon'], ['bastille', 'BASTILLE', 'b', 'dread', 'b', 'wjet', 'TWIN JET', 't', 'mortar'], ['barracuda', 'BARRACUDA', 't', 'destroyer', 'l', 'screw', 'SCALED KEEL', 't', 'cannon'], ['trident', 'TRIDENT', 't', 'cata', 'l', 'wjet', 'TRIPLE JET', 't', 'mg']],
  LANGKA: [['corvette', 'CORVETTE', 'l', 'destroyer', 'l', 'wjet', 'TURBINE JET', 't', 'rail'], ['monitor', 'MONITOR', 'b', 'dread', 'b', 'wjet', 'SLAB KEEL', 't', 'cannon'], ['icebreaker', 'ICEBREAKER', 'b', 'dread', 'b', 'screw', 'RAM KEEL', 'b', 'mortar'], ['catamaran', 'CATAMARAN', 'l', 'cata', 'l', 'wjet', 'TWIN HULL', 't', 'cannon'], ['picket', 'PICKET', 'e', 'destroyer', 'l', 'screw', 'FINNED KEEL', 't', 'missile']],
  BIASA: [['tug', 'TUG', 'b', 'destroyer', 'b', 'screw', 'SCREW', 't', 'cannon'], ['dredger', 'DREDGER', 't', 'dread', 'b', 'screw', 'BUCKET WHEEL', 't', 'cannon'], ['pontoon', 'PONTOON', 'l', 'cata', 'l', 'screw', 'OUTBOARD', 'b', 'mortar'], ['trawler', 'TRAWLER', 'b', 'dread', 'b', 'screw', 'SCREW', 't', 'rail'], ['pipeworks', 'PIPEWORKS', 'e', 'dread', 'b', 'wjet', 'PIPE JET', 't', 'mortar']],
};
// AIRCRAFT art series: 5 designs per tier, each one a BODY (airframe), an ENGINE (LEGS) and a belly gun (TURRET) (assets/aircraft). Same columns.
const AIR_SERIES = {
  UNBOUND: [['archangel', 'ARCHANGEL', 't', 'fighter', 'l', 'jet', 'SERAPH DRIVE', 't', 'rail'], ['world-eagle', 'WRLD EAGLE', 'b', 'bomber', 'b', 'jet', 'TALON DRIVE', 't', 'cannon'], ['sundisc', 'SUNDISC', 'e', 'gunship', 'e', 'vtol', 'SUN DRIVE', 't', 'cannon'], ['void', 'VOID', 'e', 'fighter', 'e', 'vtol', 'VOID DRIVE', 'e', 'rail'], ['last-light', 'LAST LIGHT', 'b', 'bomber', 'b', 'jet', 'ORGAN DRIVE', 't', 'mg']],
  UNREAL: [['shardwing', 'SHARDWING', 't', 'fighter', 'l', 'jet', 'CRYSTAL JET', 't', 'rail'], ['needle', 'NEEDLE', 'l', 'fighter', 'l', 'jet', 'NEEDLE JET', 't', 'rail'], ['annulus', 'ANNULUS', 'e', 'gunship', 'e', 'vtol', 'RING DRIVE', 'e', 'rail'], ['origami', 'ORIGAMI', 'l', 'fighter', 'l', 'jet', 'FOLDED JET', 't', 'cannon'], ['swarm', 'SWARM', 'b', 'bomber', 'e', 'vtol', 'HIVE DRIVE', 't', 'missile']],
  MITOS: [['wyrm', 'WYRM', 't', 'bomber', 'l', 'jet', 'DRAGON JET', 't', 'cannon'], ['reaper', 'REAPER', 't', 'fighter', 'e', 'vtol', 'RIB DRIVE', 't', 'mg'], ['manticore', 'MANTICORE', 'b', 'gunship', 'b', 'vtol', 'MANED JET', 't', 'rail'], ['bat', 'BAT', 'l', 'fighter', 'l', 'vtol', 'BAT DRIVE', 'e', 'rail'], ['shark', 'SHARK', 'l', 'fighter', 'l', 'jet', 'SHARK JET', 't', 'cannon']],
  LEGENDA: [['griffin', 'GRIFFIN', 't', 'fighter', 'l', 'jet', 'WINGED JET', 't', 'cannon'], ['galleon', 'GALLEON', 'b', 'bomber', 'b', 'vtol', 'CASTLE DRIVE', 'b', 'mortar'], ['paladin', 'PALADIN', 'b', 'gunship', 'b', 'vtol', 'SHIELD JET', 't', 'cannon'], ['comet', 'COMET', 'e', 'fighter', 'l', 'jet', 'COMET JET', 'e', 'rail'], ['crown', 'CROWN', 'b', 'bomber', 'e', 'vtol', 'ROYAL DRIVE', 't', 'mortar']],
  EPIK: [['hornet', 'HORNET', 't', 'gunship', 'l', 'jet', 'STINGER JET', 't', 'rail'], ['nightray', 'NIGHTRAY', 'l', 'bomber', 'l', 'jet', 'STEALTH JET', 't', 'missile'], ['cleaver', 'CLEAVER', 't', 'fighter', 'b', 'vtol', 'BLOCK JET', 't', 'cannon'], ['talon', 'TALON', 'l', 'fighter', 'l', 'vtol', 'CLAW JET', 't', 'mg'], ['beetle', 'BEETLE', 'b', 'gunship', 'b', 'vtol', 'SHELL DRIVE', 'b', 'cannon']],
  LANGKA: [['falcon', 'FALCON', 'l', 'fighter', 'l', 'jet', 'INTERCEPTOR', 't', 'mg'], ['pelican', 'PELICAN', 'b', 'bomber', 'b', 'jet', 'TURBOFAN', 't', 'cannon'], ['arrow', 'ARROW', 'l', 'fighter', 'l', 'jet', 'ROCKET JET', 't', 'rail'], ['twinboom', 'TWINBOOM', 'l', 'gunship', 'l', 'jet', 'TWIN JET', 't', 'mg'], ['hammer', 'HAMMER', 't', 'bomber', 'b', 'vtol', 'BLOCK VTOL', 'b', 'mortar']],
  BIASA: [['crate', 'CRATE', 'b', 'bomber', 'b', 'jet', 'CARGO JET', 't', 'cannon'], ['mosquito', 'MOSQUITO', 'l', 'gunship', 'l', 'prop', 'PISTON PROP', 't', 'rail'], ['bathtub', 'BATHTUB', 'b', 'gunship', 'b', 'vtol', 'BOILER JET', 't', 'mortar'], ['scaffold', 'SCAFFOLD', 'e', 'gunship', 'l', 'jet', 'FRAME JET', 't', 'cannon'], ['goose', 'GOOSE', 'l', 'bomber', 'l', 'jet', 'JET', 't', 'mortar']],
};
// CARRIER art series: 5 designs per tier, each one a BODY (deck and hangar), a lower hull with its drive (LEGS) and a TURRET (assets/carrier). Same columns.
const CAR_SERIES = {
  UNBOUND: [['genesis', 'GENESIS', 'b', 'mother', 'b', 'navalc', 'MOUNTAIN KEEL', 't', 'mortar'], ['orbit', 'ORBIT', 'e', 'mother', 'e', 'hoverc', 'SPHERE DRIVE', 'e', 'rail'], ['olympus', 'OLYMPUS', 'b', 'deck', 'b', 'navalc', 'TEMPLE KEEL', 't', 'cannon'], ['phoenix', 'PHOENIX', 't', 'hive', 'l', 'airc', 'FLAME TAIL', 't', 'cannon'], ['eternity', 'ETERNITY', 'e', 'mother', 'e', 'hoverc', 'INFINITY KEEL', 'e', 'rail']],
  UNREAL: [['honeyglass', 'HONEYGLASS', 'e', 'hive', 'e', 'hoverc', 'CRYSTAL DRIVE', 'e', 'rail'], ['stack', 'STACK', 'b', 'deck', 'b', 'navalc', 'SLAB KEEL', 't', 'rail'], ['portal', 'PORTAL', 'e', 'mother', 'e', 'hoverc', 'GATE KEEL', 't', 'cannon'], ['seed', 'SEED', 'b', 'mother', 'l', 'airc', 'POD KEEL', 't', 'cannon'], ['fractal', 'FRACTAL', 't', 'hive', 'l', 'navalc', 'FRACTAL JET', 't', 'rail']],
  MITOS: [['broodmother', 'BROODMOTHR', 'e', 'hive', 'b', 'navalc', 'LARVA KEEL', 't', 'rail'], ['maw', 'MAW', 't', 'hive', 'b', 'navalc', 'JAW KEEL', 't', 'cannon'], ['spider', 'SPIDER', 't', 'mother', 'l', 'crawlc', 'FANG JET', 't', 'mg'], ['necropolis', 'NECROPOLIS', 'b', 'mother', 'b', 'navalc', 'SKULL KEEL', 't', 'mortar'], ['raven', 'RAVEN', 'l', 'deck', 'l', 'airc', 'FEATHER KEEL', 't', 'rail']],
  LEGENDA: [['basilica', 'BASILICA', 'b', 'hive', 'b', 'navalc', 'CATHEDRAL KEEL', 't', 'cannon'], ['dragon-nest', 'DRAGON NST', 't', 'hive', 'l', 'navalc', 'DRAGON KEEL', 't', 'cannon'], ['colosseum', 'COLOSSEUM', 'b', 'mother', 'b', 'navalc', 'ARENA KEEL', 't', 'mg'], ['pegasus', 'PEGASUS', 'l', 'deck', 'l', 'airc', 'WINGED KEEL', 't', 'rail'], ['crown-port', 'CROWN PORT', 'b', 'mother', 'e', 'navalc', 'ROYAL KEEL', 'b', 'mortar']],
  EPIK: [['hive', 'HIVE', 'e', 'hive', 'b', 'navalc', 'HEX JET', 't', 'missile'], ['nest', 'NEST', 'e', 'hive', 'l', 'airc', 'TURBINE RING', 't', 'mortar'], ['splitdeck', 'SPLITDECK', 't', 'deck', 'l', 'navalc', 'SPLIT KEEL', 't', 'rail'], ['beetle', 'BEETLE', 'b', 'hive', 'b', 'navalc', 'SHELL KEEL', 'b', 'cannon'], ['quiver', 'QUIVER', 't', 'deck', 'l', 'navalc', 'TUBE JET', 't', 'missile']],
  LANGKA: [['flattop', 'FLATTOP', 'b', 'deck', 'b', 'navalc', 'TWIN SCREW', 't', 'cannon'], ['ski-jump', 'SKI JUMP', 'l', 'deck', 'l', 'hoverc', 'SKI KEEL', 't', 'rail'], ['twindeck', 'TWINDECK', 't', 'deck', 'b', 'navalc', 'TWIN JET', 't', 'mg'], ['drum', 'DRUM', 'e', 'hive', 'b', 'navalc', 'DRUM KEEL', 't', 'mortar'], ['island', 'ISLAND', 'b', 'mother', 'b', 'navalc', 'STEPPED KEEL', 't', 'missile']],
  BIASA: [['shed', 'SHED', 'b', 'hive', 'b', 'navalc', 'SCREW', 't', 'cannon'], ['raft', 'RAFT', 'l', 'deck', 'l', 'navalc', 'OUTBOARD', 'b', 'mortar'], ['container', 'CONTAINER', 'b', 'hive', 'b', 'navalc', 'BOX JET', 't', 'missile'], ['gantry', 'GANTRY', 'e', 'hive', 'b', 'crawlc', 'PADDLE WHEEL', 't', 'cannon'], ['ramp', 'RAMP', 't', 'deck', 'l', 'navalc', 'RUDDER KEEL', 't', 'mg']],
};
const JUNK_HEADS = [['HARD HAT', 'Hard Hat', 'b'], ['BUCKET', 'Old Bucket', 'b'], ['BROKEN TV', 'Broken TV', 'e'], ['RICE POT', 'Rice Pot', 'b'], ['CONE', 'Traffic Cone', 'l'], ['FISHBOWL', 'Fish Bowl', 'e'], ['SPEAKER', 'Loudspeaker', 'e'], ['PAINT CAN', 'Paint Can', 't']];
// A mecha's BODY budget is shared with its HEAD, so the extra wheel does not make the class stronger.
const HEAD_SHARE = 0.4;

const SLOTS = [
  { key: 'kelas', title: 'CLASS', hint: 'Platform mesin: bentuk, cara gerak, dan pool part-nya.', focus: 'b', special: 'class' },
  {
    key: 'blok', title: 'FAKSI', hint: 'Faksi yang membangun unitmu.', focus: 'b', extra: ['color'],
    items: [
      ['ZERO HOUR', 'Ordo Zero-Hour', 't', '#ff3355'],
      ['GERHANA', 'Komando Gerhana', 'e', '#8a4dff'], ['PHANTOM', 'Legiun Phantom', 'l', '#2fd6c3'],
      ['BLACK SUN', 'Divisi Black Sun', 't', '#ff8a1f'], ['VALKYRIE', 'Brigade Valkyrie', 'l', '#c7d4ff'], ['KRONOS', 'Armada Orbit Kronos', 'e', '#4c7dff'], ['ODIN', 'Garda Odin', 'b', '#ffd24a'], ['HYDRA', 'Sel Hydra', 't', '#4dff88'],
      ['IRONCLAD', 'Resimen Ironclad', 'b', '#8fa3b8'], ['NIGHTFALL', 'Korps Nightfall', 'l', '#7b6bff'], ['SABRE-9', 'Batalyon Sabre-9', 't', '#e04848'], ['CERBERUS', 'Satgas Cerberus', 'b', '#d0503e'], ['TEMPEST', 'Skuadron Tempest', 'e', '#3fc1ff'], ['RED STAR', 'Front Bintang Merah', 't', '#e8322e'], ['AURORA', 'Korps Aurora', 'e', '#61ffd6'],
      ['VANGUARD', 'Garda Vanguard', 'b', '#4f7fc0'], ['BASTION', 'Korps Bastion', 'b', '#7c8a6a'], ['FRONTIER', 'Resimen Frontier', 'l', '#c08a4f'], ['OUTRIDER', 'Pasukan Outrider', 'l', '#b0a05a'], ['HAMMER', 'Batalyon Hammer', 't', '#c0603a'], ['SENTINEL', 'Skuad Sentinel', 'e', '#5aa0b0'], ['DELTA', 'Konvoi Delta', 'b', '#6f8f5a'], ['NOMAD', 'Kafilah Nomad', 'l', '#a8875c'], ['GARUDA', 'Satgas Garuda', 't', '#d9a62a'],
      ['SCRAPYARD', 'Milisi Scrapyard', 'b', '#8a7a66'], ['DEAD SIG', 'Unit Sinyal Mati', 'e', '#6a6f75'], ['RUST RAID', 'Penjarah Karat', 't', '#9a5a32'], ['DESERTIR', 'Desertir Sektor 0', 'l', '#7e7a60'], ['PATCHWORK', 'Regu Tambal Sulam', 'b', '#8f7f8f'], ['LOOSE BOLT', 'Geng Baut Lepas', 'l', '#77808a'], ['KOPERASI', 'Koperasi Bengkel', 'e', '#6f8a7a'], ['RT 05', 'Ronda RT 05', 'b', '#8a8f6a'],
    ],
  },
  { key: 'role', title: 'ROLE', hint: 'Pekerjaan mesin di medan tempur: skill aktif + pasif.', focus: 'b', special: 'role' },
  {
    key: 'rangka', title: 'LEGS', hint: 'Sistem gerak. Pool-nya ikut CLASS yang keluar.', focus: 'l', extra: ['kind', 'sub'], perClass: true,
    items: {
      MECHA: [['COLOSSUS', 'Colossus Octopod', 'b', 'spider', 'OCTOPOD'], ['RAPTOR', 'Raptor Jump Legs', 'l', 'digi', 'REVERSE-JOINT'], ['TITAN WLK', 'Titan Walker', 'b', 'biped', 'HEAVY BIPED'], ['ATLAS', 'Atlas Quad', 'b', 'quad', 'QUADRUPED'], ['STRIDER', 'Long Strider', 'l', 'biped', 'BIPED'], ['REVERSE', 'Reverse Joint', 'l', 'digi', 'REVERSE-JOINT'], ['BIPED', 'Standard Biped', 'b', 'biped', 'BIPED'], ['POGO', 'Pogo Stick', 'l', 'mono', 'POGO']],
      LANDSHIP: [['QUAD CRAWL', 'Quad Fortress Crawler', 'b', 'crawl4', 'QUAD CRAWLER'], ['MAGLEV TRK', 'Maglev Crawler', 'l', 'crawl2', 'MAGLEV CRAWLER'], ['JUGGERNAUT', 'Juggernaut Twin Crawler', 'b', 'crawl2', 'TWIN CRAWLER'], ['SIEGE 8X8', 'Siege Wheels 8x8', 'b', 'siege', 'SIEGE WHEELER'], ['HALFTRACK', 'Halftrack Drive', 'l', 'half', 'HALFTRACK'], ['TWIN TRACK', 'Twin Steel Tracks', 'b', 'crawl2', 'TWIN CRAWLER'], ['6X6', '6x6 Wheels', 'l', 'siege', 'WHEELER'], ['LOOSE TRK', 'Loose Tracks', 'b', 'crawl2', 'RUSTY CRAWLER']],
      HOVERCRAFT: [['SINGULAR', 'Singularity Lift Disc', 'e', 'disc', 'ANTIGRAV DISC'], ['HALO RING', 'Halo Gravity Ring', 'e', 'ring', 'GRAVITY RING'], ['TWIN RING', 'Twin Gravity Rings', 'l', 'ring', 'GRAVITY RING'], ['MAGLEV', 'Maglev Lift Pads', 'l', 'fans', 'LIFT PAD'], ['TURBOFAN', 'Quad Lift Fans', 'l', 'fans', 'LIFT FAN'], ['SKIRT', 'Air Cushion Skirt', 'b', 'skirt', 'AIR CUSHION'], ['SWAMP FAN', 'Swamp Fan', 'l', 'skirt', 'SWAMP SKIMMER'], ['LEAF BLWR', 'Leaf Blower Lift', 'l', 'fans', 'LEAF BLOWER']],
      AIRCRAFT: [['SCRAMJET', 'Scramjet Array', 'l', 'jet', 'HYPERSONIC'], ['TWIN JET', 'Twin Afterburner Jets', 'l', 'jet', 'STRIKE JET'], ['TILTROTOR', 'Tiltrotor Nacelles', 'l', 'vtol', 'VTOL GUNSHIP'], ['VECTOR JET', 'Vectored Lift Jets', 'e', 'vtol', 'VTOL JET'], ['TWIN ROTOR', 'Tandem Rotors', 'b', 'rotor', 'HEAVY ROTOR'], ['TURBOPROP', 'Twin Turboprops', 'b', 'prop', 'BOMBER'], ['ROTOR', 'Main Rotor', 'l', 'rotor', 'GUNSHIP'], ['PROPELLER', 'Single Propeller', 'l', 'prop', 'CROP DUSTER']],
      WARSHIP: [['FUSION SCR', 'Fusion Quad Screws', 'b', 'screw', 'DREADNOUGHT DRIVE'], ['HYDROFOIL', 'Hydrofoil Wings', 'l', 'foil', 'HYDROFOIL'], ['WATERJET', 'Twin Waterjets', 'l', 'wjet', 'WATERJET'], ['GAS TURB', 'Gas Turbine Screws', 'b', 'screw', 'TURBINE DRIVE'], ['FOIL', 'Strut Foils', 'l', 'foil', 'FOIL'], ['TWIN SCRW', 'Twin Screws', 'b', 'screw', 'TWIN SCREW'], ['JET PUMP', 'Jet Pump', 'l', 'wjet', 'PUMP JET'], ['OUTBOARD', 'Outboard Motor', 'l', 'screw', 'OUTBOARD']],
      CARRIER: [['SKY HULL', 'Skyborne Lift Array', 'e', 'airc', 'SKY CARRIER'], ['GRAV DECK', 'Gravity Deck Lift', 'e', 'hoverc', 'HOVER CARRIER'], ['MEGA SCRW', 'Mega Screws', 'b', 'navalc', 'SEA CARRIER'], ['MEGA CRAWL', 'Mega Crawler', 'b', 'crawlc', 'LAND CARRIER'], ['CUSHION', 'Cushion Deck', 'l', 'hoverc', 'HOVER CARRIER'], ['SCREWS', 'Carrier Screws', 'b', 'navalc', 'SEA CARRIER'], ['TRACKS', 'Carrier Tracks', 'b', 'crawlc', 'LAND CARRIER'], ['BARGE TUG', 'Barge Tug', 'b', 'navalc', 'BARGE CARRIER']],
    },
  },
  {
    key: 'lambung', title: 'BODY', hint: 'Badan / hull utama. Pool-nya ikut CLASS yang keluar.', focus: 'b', extra: ['kind'], perClass: true,
    items: {
      MECHA: [['CITADEL', 'Doomsday Citadel', 'b', 'block'], ['STEALTH', 'Stealth Hull', 'l', 'wedge'], ['AEGIS', 'Aegis Heavy Dome', 'b', 'dome'], ['COMMAND', 'Command Hull', 'e', 'tall'], ['BREAKER', 'Breaker Hull', 't', 'wedge'], ['TACTICAL', 'Tactical Dome', 'e', 'dome'], ['STANDARD', 'Standard Cab', 'b', 'block'], ['OIL DRUM', 'Oil Drum', 'b', 'barrel']],
      LANDSHIP: [['BEHEMOTH', 'Behemoth Fortress Hull', 'b', 'fortress'], ['MONOLITH', 'Monolith Casemate', 'b', 'casemate'], ['BASTION', 'Bastion Fortress', 'b', 'fortress'], ['SPEARHEAD', 'Spearhead Hull', 't', 'wedgeh'], ['CASEMATE', 'Casemate Hull', 'b', 'casemate'], ['APC', 'APC Hull', 'l', 'wedgeh'], ['CARGO', 'Cargo Hull', 'b', 'casemate'], ['TIN SHED', 'Tin Shed Hull', 'b', 'casemate']],
      HOVERCRAFT: [['ECLIPSE', 'Eclipse Saucer', 'e', 'saucer'], ['HALO', 'Halo Ring Hull', 'e', 'ringh'], ['VANTA', 'Vanta Saucer', 'l', 'saucer'], ['WASP', 'Wasp Pod', 'l', 'pod'], ['RING', 'Ring Hull', 'e', 'ringh'], ['SKIMMER', 'Skimmer Pod', 'l', 'pod'], ['SAUCER', 'Field Saucer', 'b', 'saucer'], ['WOK', 'Giant Wok', 'b', 'saucer']],
      AIRCRAFT: [['NIGHTHAWK', 'Nighthawk Flying Wing', 'l', 'bomber'], ['FALCON', 'Falcon Delta', 'l', 'fighter'], ['GUNSHIP', 'Gunship Fuselage', 'b', 'gunship'], ['RAPTOR', 'Raptor Airframe', 't', 'fighter'], ['FORTRESS', 'Sky Fortress', 'b', 'bomber'], ['HORNET', 'Hornet Cab', 'l', 'gunship'], ['TRAINER', 'Trainer Airframe', 'l', 'fighter'], ['KITE', 'Kite Frame', 'l', 'fighter']],
      WARSHIP: [['LEVIATHAN', 'Leviathan Dreadnought', 'b', 'dread'], ['TRIMARAN', 'Trimaran Hull', 'l', 'cata'], ['MONITOR', 'Monitor Hull', 'b', 'dread'], ['DESTROYER', 'Destroyer Hull', 't', 'destroyer'], ['CATAMARAN', 'Catamaran Hull', 'l', 'cata'], ['CORVETTE', 'Corvette Hull', 't', 'destroyer'], ['PATROL', 'Patrol Boat', 'l', 'destroyer'], ['BATHTUB', 'Bathtub Hull', 'l', 'cata']],
      CARRIER: [['ARK', 'Ark Mothership', 'e', 'mother'], ['HIVE', 'Hive Hangar', 'e', 'hive'], ['SUPERDECK', 'Super Deck', 'b', 'deck'], ['NEST', 'Drone Nest', 'e', 'hive'], ['FLATTOP', 'Flat-Top Deck', 'b', 'deck'], ['DISC', 'Mother Disc', 'e', 'mother'], ['BAY', 'Launch Bay Hull', 'b', 'hive'], ['PIGEONS', 'Pigeon Coop', 'l', 'hive']],
    },
  },
  {
    key: 'reaktor', title: 'CORE', hint: 'Reaktor, sumber tenaga unit.', focus: 'e', extra: [],
    items: [
      ['SINGULARITY', 'Singularity Core', 'e'],
      ['ANTIMATTER', 'Antimatter Reactor', 'e'], ['STARHEART', 'Starheart Core', 't'],
      ['TOKAMAK', 'Mini Tokamak', 'e'], ['CRYO', 'Cryo Plasma Cell', 'l'], ['FUSION', 'Fusion Core', 'e'], ['QUASAR', 'Quasar Coil', 't'], ['HELIOS', 'Helios Furnace', 'b'],
      ['THORIUM', 'Thorium Reactor', 'b'], ['ION', 'Twin Ion Cell', 'e'], ['TURBINE', 'Gas Turbine', 'l'], ['CAPACITOR', 'Capacitor Bank', 't'], ['HYDROGEN', 'Hydrogen Cell', 'e'], ['ARC', 'Arc Battery', 'e'], ['NITRO', 'Nitro Booster', 'l'],
      ['DIESEL', 'V12 Diesel', 'b'], ['BATTERY', 'Military Battery', 'e'], ['GENSET', 'Field Generator', 'e'], ['PETROL', 'Twin Petrol Engine', 'l'], ['SOLAR', 'Folding Solar Cell', 'e'], ['TURBO', 'Small Turbine', 'l'], ['SPARE', 'Spare Battery', 'e'], ['RADIAL', 'Radial Engine', 't'], ['FLYWHEEL', 'Flywheel Drive', 'b'],
      ['DYNAMO', 'Bicycle Dynamo', 'l'], ['DEAD CELL', 'Dead Battery', 'e'], ['SEWING', 'Sewing Machine Motor', 'e'], ['WINDMILL', 'Tiny Windmill', 'e'], ['STOVE', 'Kerosene Stove', 't'], ['CLOCK BAT', 'Wall Clock Battery', 'e'], ['HAMSTER', 'Hamster Wheel', 'l'], ['POWERBANK', 'Cheap Powerbank', 'e'],
    ],
  },
  {
    key: 'turret', title: 'TURRET', hint: 'Senjata di punggung atau perut unit.', focus: 't', extra: ['kind'],
    items: [
      ['GUNGNIR', 'Gungnir Orbital Cannon', 't', 'rail'],
      ['TWIN MSL', 'Twin Missile Launcher', 't', 'missile'], ['TRI-RAIL', 'Triple Railgun', 't', 'rail'],
      ['PLASMA MRT', 'Plasma Mortar', 't', 'mortar'], ['LANCER', 'Ion Lancer', 'e', 'rail'], ['SWARM', 'Swarm Missile Pod', 't', 'missile'], ['NOVA', 'Nova Beam Array', 'e', 'dish'], ['VULCAN', 'Vulcan Cannon', 't', 'mg'],
      ['HOWITZER', '155 Howitzer', 't', 'cannon'], ['TWIN AC', 'Twin Autocannon', 't', 'mg'], ['DRONE BAY', 'Drone Launcher', 'e', 'missile'], ['LASER PD', 'Point-Defense Laser', 'b', 'dish'], ['RADAR', 'Shell Radar', 'e', 'dish'], ['FLAK', 'Flak Cannon', 't', 'cannon'], ['HELLSTORM', 'Hellstorm Rockets', 't', 'missile'],
      ['HMG', 'Heavy Machine Gun', 't', 'mg'], ['SMOKE', 'Smoke Launcher', 'b', 'mortar'], ['40MM', '40mm Cannon', 't', 'cannon'], ['GRENADE', 'Grenade Launcher', 't', 'mortar'], ['SEARCHLT', 'Combat Searchlight', 'e', 'dish'], ['ANTENNA', 'Command Antenna', 'e', 'dish'], ['MORTAR', 'Light Mortar', 't', 'mortar'], ['RECOILLESS', 'Recoilless Rifle', 't', 'cannon'], ['SPOTTER', 'Spotter Scope', 'e', 'dish'],
      ['SNAPPED', 'Snapped Antenna', 'e', 'junk'], ['FIREWORK', 'Fireworks Rack', 't', 'missile'], ['MEGAPHONE', 'Old Megaphone', 'e', 'junk'], ['BENT', 'Bent Barrel', 't', 'cannon'], ['SLINGSHOT', 'Giant Slingshot', 't', 'junk'], ['UMBRELLA', 'Folding Umbrella', 'b', 'junk'], ['TV DISH', 'Rusty TV Dish', 'e', 'dish'], ['BIRDHOUSE', 'Birdhouse', 'b', 'junk'],
    ],
  },
  {
    key: 'kiri', title: 'LEFT ARM', hint: 'Hardpoint kiri: selalu PERISAI. Tahan damage, pancing musuh.', focus: 'b', extra: ['kind', 'form'],
    // v0.10: the left arm is always a shield. kind = combat family (shield / eshield), form = 3D shape.
    items: [
      ['AEGIS PRIME', 'Aegis Prime Energy Shield', 'e', 'eshield', 'energy-shield'],
      ['BASTION', 'Bastion Folding Wall', 'b', 'shield', 'bulwark-fold'],
      ['IRON WALL', 'Iron Wall Bulwark', 'b', 'shield', 'bulwark-fold'], ['HALO FIELD', 'Halo Field Projector', 'e', 'eshield', 'energy-shield'],
      ['WARDEN', 'Warden Gun Shield', 't', 'shield', 'gun-shield'], ['RAMPART', 'Rampart Ram Shield', 'b', 'shield', 'ram-shield'], ['CITADEL', 'Citadel Tower Shield', 'b', 'shield', 'tower-shield'],
      ['MANTLET', 'Mantlet Gun Shield', 't', 'shield', 'gun-shield'], ['BREAKER', 'Breaker Ram Shield', 'b', 'shield', 'ram-shield'], ['REACTIVE', 'Reactive Tower Shield', 'b', 'shield', 'tower-shield'], ['TEMPLAR', 'Templar Kite Shield', 'b', 'shield', 'kite-shield'],
      ['PAVISE', 'Pavise Tower Shield', 'b', 'shield', 'tower-shield'], ['HERALD', 'Herald Kite Shield', 'b', 'shield', 'kite-shield'], ['WEDGE', 'Wedge Ram Shield', 'b', 'shield', 'ram-shield'], ['PORTHOLE', 'Porthole Gun Shield', 't', 'shield', 'gun-shield'], ['BUCKLER', 'Steel Buckler', 'l', 'shield', 'round-buckler'], ['FLUX', 'Flux Screen', 'e', 'eshield', 'energy-shield'],
      ['RIOT', 'Riot Shield', 'b', 'shield', 'tower-shield'], ['HEATER', 'Heater Shield', 'b', 'shield', 'kite-shield'], ['TARGE', 'Round Targe', 'l', 'shield', 'round-buckler'], ['BLAST DOOR', 'Blast Door', 'b', 'shield', 'tower-shield'], ['PLOW', 'Plow Blade', 'b', 'shield', 'ram-shield'], ['KITE', 'Kite Shield', 'b', 'shield', 'kite-shield'], ['GUN PLATE', 'Gun Plate', 't', 'shield', 'gun-shield'],
      ['POT LID', 'Pot Lid', 'b', 'shield', 'round-buckler'], ['TRASH LID', 'Trash Can Lid', 'b', 'shield', 'round-buckler'], ['CAR DOOR', 'Car Door', 'b', 'shield', 'tower-shield'], ['STOP SIGN', 'Stop Sign', 'b', 'shield', 'kite-shield'], ['TRAY', 'Cafeteria Tray', 'l', 'shield', 'kite-shield'], ['TABLE', 'Folding Table', 'b', 'shield', 'tower-shield'], ['TV DISH', 'Satellite Dish Lid', 'e', 'shield', 'round-buckler'], ['PLANK', 'Wood Plank', 'b', 'shield', 'ram-shield'],
    ],
  },
  {
    key: 'kanan', title: 'RIGHT ARM', hint: 'Hardpoint kanan: serangan dasar. Melee atau senjata apa saja.', focus: 't', extra: ['kind'],
    items: [
      ['RAGNAROK', 'Ragnarok Sustained Beam', 'e', 'beam'],
      ['HELLFIRE', 'Hellfire Railgun', 't', 'rail'],
      ['REAPER', 'Reaper War Scythe', 't', 'scythe'], ['EXCALIBUR', 'Excalibur Energy Blade', 'e', 'blade'],
      ['STORM MSL', 'Storm Guided Missiles', 't', 'missile'], ['DEADEYE', 'Deadeye Sniper Cannon', 't', 'sniper'], ['PLASMA', 'Plasma Cannon', 'e', 'plasma'],
      ['105MM', '105 Heavy Cannon', 't', 'cannon'], ['PILE BNKR', 'Pile Bunker', 't', 'pile'], ['LANCE', 'Charge Lance', 't', 'lance'], ['MINIGUN', 'Rotary Minigun', 't', 'gatling'],
      ['DRILL', 'Breach Drill', 't', 'drill'], ['ROCKET', 'Rocket Launcher', 't', 'rocket'], ['LASER', 'Pulse Laser', 'e', 'pulse'], ['CHAINSAW', 'Chainsaw Arm', 't', 'chainsaw'], ['WARHAMMER', 'Warhammer', 'b', 'hammer'], ['FLAMER', 'Flamethrower', 't', 'flamer'],
      ['LMG', 'Light Machine Gun', 't', 'gatling'], ['CLAW', 'Grappling Claw', 'b', 'claw'], ['SHOTGUN', 'Double-Barrel Shotgun', 't', 'shotgun'], ['SNIPER', 'Sniper Rifle', 't', 'sniper'], ['AXE', 'Breaching Axe', 't', 'axe'], ['GRENADIER', 'Grenade Arm', 't', 'grenade'], ['ARC GUN', 'Arc Gun', 'e', 'arc'],
      ['WATER GUN', 'Water Pistol', 'l', 'junk'], ['NAILGUN', 'Nail Gun', 't', 'gatling'], ['FIRECRACKR', 'Firecracker String', 't', 'rocket'], ['TROWEL', 'Cement Trowel', 'b', 'blade'], ['LADLE', 'Soup Ladle', 'b', 'hammer'], ['BIG FORK', 'Big Fork', 't', 'trident'], ['FLASHLIGHT', 'Dead Flashlight', 'e', 'pulse'], ['FOAM GUN', 'Foam Blaster', 'l', 'junk'],
    ],
  },
  {
    key: 'cat', title: 'SKEMA CAT', hint: 'Skema warna armor: warna utama, gelap, aksen.', focus: 'l', extra: ['color', 'color2', 'trim', 'metal', 'rough', 'wear'],
    // v0.10 palettes: color = main paint, color2 = dark under-armour, trim = accent; metal/rough/wear = finish
    items: [
      ['KAISAR', 'Emas Kaisar', 'b', '#d9a930', '#1d2029', '#f5ead0', 0.72, 0.28, 0.04],
      ['SILUMAN', 'Karbon Siluman', 'l', '#2a2f3a', '#14171d', '#19e6b4', 0.62, 0.36, 0.06],
      ['CRIMSON', 'Merah Crimson', 't', '#8e1d2a', '#22252b', '#e8b44a', 0.52, 0.4, 0.1], ['VOID UNGU', 'Void Ungu', 'e', '#4b2b8a', '#1b1830', '#ff7ad9', 0.55, 0.38, 0.08],
      ['OBSIDIAN', 'Obsidian Bara', 't', '#2a2422', '#121011', '#ff6a1f', 0.5, 0.42, 0.1], ['BIRU RAJA', 'Biru Raja', 'b', '#2f5aa0', '#262c38', '#e2ad3b', 0.55, 0.4, 0.12], ['NEON', 'Hijau Neon', 'l', '#2a9d5c', '#1c2620', '#d9ff3d', 0.5, 0.42, 0.12],
      ['SAKURA', 'Pink Sakura', 'e', '#d77aa0', '#3a2f38', '#fff0f5', 0.45, 0.45, 0.1], ['ARKTIK', 'Kamuflase Arktik', 'l', '#cdd6db', '#3a4652', '#ff6b2c', 0.42, 0.5, 0.18], ['RIMBA', 'Hijau Rimba', 'l', '#3d6a34', '#2a2e27', '#e5c25a', 0.42, 0.55, 0.25], ['URBAN', 'Digital Kota', 'b', '#5d636b', '#26292e', '#ffd12a', 0.44, 0.52, 0.25],
      ['MALAM', 'Hitam Malam', 'l', '#1e232c', '#2f3642', '#4fa8ff', 0.5, 0.45, 0.2], ['GURUN', 'Pasir Gurun', 'b', '#b38d58', '#4a4036', '#d8462a', 0.38, 0.6, 0.3], ['TEAL', 'Teal Laut Dalam', 'e', '#1f7a80', '#1c2a30', '#ffb347', 0.48, 0.45, 0.18], ['MAGMA', 'Oranye Magma', 't', '#c4521f', '#2a2420', '#ffd166', 0.45, 0.5, 0.2], ['ARMY', 'Hijau Tentara', 'b', '#4f5e3a', '#2f342a', '#c8392b', 0.42, 0.55, 0.3], ['ABU BAJA', 'Abu Baja', 'b', '#7f878e', '#2f3439', '#2fa4ff', 0.55, 0.45, 0.25],
      ['LUMPUR', 'Coklat Lumpur', 'l', '#6b5238', '#3a2f26', '#c9a36a', 0.35, 0.65, 0.4], ['ZAITUN', 'Zaitun', 'b', '#6f6a3a', '#34362a', '#e0b13c', 0.38, 0.6, 0.35], ['NAVY', 'Biru Laut', 'e', '#2d4259', '#1d2733', '#e8e2cf', 0.45, 0.5, 0.3], ['KREM', 'Krem Gurun', 'l', '#c8b48c', '#4d4639', '#b03a2e', 0.35, 0.6, 0.35], ['HANGAR', 'Abu Hangar', 'b', '#9aa1a6', '#3c4247', '#f2c230', 0.45, 0.5, 0.35], ['BATA', 'Merah Bata', 't', '#8c4430', '#3a2a25', '#e6d3b3', 0.35, 0.62, 0.35], ['SALJU', 'Putih Salju', 'e', '#dfe5e8', '#4a5560', '#d23a3a', 0.4, 0.5, 0.3],
      ['KELUPAS', 'Cat Mengelupas', 'b', '#8e8a7c', '#4a463d', '#a8732f', 0.3, 0.75, 0.85], ['KARAT', 'Karat Total', 'b', '#8a4b2a', '#3c2e28', '#c08a2a', 0.28, 0.78, 0.9], ['DISKON', 'Pink Diskon', 'l', '#e48fb0', '#5a4a50', '#7ad3e0', 0.3, 0.7, 0.7], ['PRIMER', 'Cat Dasar Doang', 'b', '#a7a39b', '#55524d', '#c94f3a', 0.3, 0.72, 0.75], ['PILOX', 'Coretan Pilox', 'l', '#5aa86b', '#3b3f3a', '#f05a9b', 0.3, 0.72, 0.75], ['BELANG', 'Belang Sisa', 'b', '#9b7e5b', '#4a4a46', '#6b8fa8', 0.3, 0.75, 0.8], ['LUNTUR', 'Biru Luntur', 'e', '#8fa8c0', '#4a5058', '#d8c27a', 0.3, 0.72, 0.8], ['STABILO', 'Kuning Stabilo', 'l', '#e8e04a', '#3e3d34', '#ff5a36', 0.3, 0.7, 0.75],
    ],
    // 16 extra palettes with their own tier and ids cat-32.. (the first 32 keep their ids/tiers)
    more: [
      ['UNREAL', 'AURORA', 'Aurora Kutub', 'e', '#1b3a4b', '#0f1c24', '#6dffcf', 0.6, 0.36, 0.06],
      ['MITOS', 'GARUDA', 'Garuda Merah Emas', 't', '#a8251f', '#2a1a14', '#f2c94c', 0.55, 0.38, 0.08],
      ['LEGENDA', 'PANTHER', 'Hitam Panther', 'l', '#18191b', '#0b0b0c', '#e2c044', 0.58, 0.36, 0.1],
      ['LEGENDA', 'MERAPI', 'Lava Merapi', 't', '#3a1d17', '#140c0a', '#ff4d1a', 0.5, 0.42, 0.12],
      ['EPIK', 'ROSE GOLD', 'Rose Gold', 'e', '#c99a8b', '#2e2629', '#f6d2c1', 0.62, 0.34, 0.1],
      ['EPIK', 'KOI', 'Ikan Koi', 'l', '#f2efe9', '#3a3434', '#e3462f', 0.42, 0.45, 0.12],
      ['LANGKA', 'KOBALT', 'Biru Kobalt', 'b', '#1e3a8a', '#1c2333', '#f97316', 0.5, 0.45, 0.2],
      ['LANGKA', 'RACING', 'Racing Biru Oranye', 'l', '#8fc6e3', '#2b2f36', '#f28c28', 0.45, 0.42, 0.18],
      ['LANGKA', 'TOKSIK', 'Limbah Toksik', 'e', '#2e2f2a', '#151614', '#b6ff2e', 0.45, 0.5, 0.25],
      ['BIASA', 'BADAK', 'Badak Baja', 'b', '#4a4f57', '#1f2226', '#ff9f1c', 0.5, 0.5, 0.3],
      ['BIASA', 'KOPI', 'Kopi Susu', 'b', '#8a6a4f', '#2e241d', '#e8d9c0', 0.38, 0.6, 0.35],
      ['BIASA', 'PATROLI', 'Putih Patroli', 'l', '#eef1f4', '#1f3a68', '#e53935', 0.42, 0.48, 0.3],
      ['RONGSOK', 'TAKSI', 'Kuning Taksi', 'l', '#f2b705', '#202020', '#ffffff', 0.32, 0.68, 0.75],
      ['RONGSOK', 'PERMEN', 'Permen Karet', 'e', '#ff8fc6', '#3d2b4f', '#7ee3ff', 0.3, 0.7, 0.7],
      ['RONGSOK', 'MATCHA', 'Matcha Latte', 'l', '#a3b56b', '#3b3f2e', '#f5f0e1', 0.3, 0.72, 0.75],
      ['RONGSOK', 'SENJA', 'Senja Jakarta', 't', '#e0703a', '#2b1f33', '#ffcf6a', 0.32, 0.7, 0.7],
    ],
  },
  {
    key: 'pilot', title: 'PILOT', hint: 'Siapa yang duduk di kokpit.', focus: 'l', extra: [],
    items: [
      ['GHOST', 'Sang Hantu Perang', 'l'],
      ['ARES', 'Kolonel Ares', 't'], ['NYX', 'Letkol Nyx', 'l'],
      ['ROOK', 'Kapten Rook', 'b'], ['WRAITH', 'Komandan Wraith', 'l'], ['BARA', 'Serma Bara', 't'], ['SAKTI', 'Mayor Sakti', 'e'], ['ORION', 'Kapten Orion', 't'],
      ['KILAT', 'Letnan Kilat', 'l'], ['ECHO', 'Penembak Jitu Echo', 't'], ['VETERAN', 'Veteran Gurun', 'b'], ['NOVA', 'Pilot Uji Nova', 'e'], ['HALILINTAR', 'Kapten Halilintar', 't'], ['RAJAWALI', 'Letda Rajawali', 'l'], ['MAYA', 'Operator Maya', 'e'],
      ['JOKO', 'Kopral Joko', 'b'], ['SISKA', 'Pratu Siska', 'l'], ['BIMA', 'Rekrut Bima', 'b'], ['TONO', 'Sersan Tono', 't'], ['RUDI', 'Mekanik Rudi', 'e'], ['SARI', 'Kadet Sari', 'l'], ['DODI', 'Kopral Dodi', 'b'], ['WATI', 'Prada Wati', 't'], ['ANDI', 'Kopda Andi', 'l'],
      ['SATPAM', 'Satpam Komplek', 'b'], ['MAGANG', 'Anak Magang', 'l'], ['AUTOPILOT', 'Autopilot Rusak', 'e'], ['KUCING', 'Kucing Hangar', 'l'], ['OJOL', 'Ojol Nyasar', 'l'], ['MANEKIN', 'Manekin Uji', 'b'], ['TUKANG', 'Tukang Parkir', 'b'], ['BOCIL', 'Bocil Warnet', 'l'],
    ],
  },
  {
    key: 'modul', title: 'MODULE', hint: 'Perangkat taktis tambahan.', focus: 'e', extra: ['kind'],
    items: [
      ['RAGNAROK', 'Ragnarok Protocol', 't', 'pack'],
      ['OVERDRIVE', 'Reactor Overdrive', 'e', 'pack'], ['CLOAK', 'Optical Cloak', 'l', 'antenna'],
      ['DRONE', 'Escort Drone', 'b', 'drone'], ['BOOST', 'Rocket Boost', 'l', 'pack'], ['JAMMER', 'Radar Jammer', 'e', 'antenna'], ['AEGIS NET', 'Aegis Shield Net', 'b', 'plate'], ['HUNTER', 'Hunter-Killer Drone', 't', 'drone'],
      ['NANO', 'Nano Repair', 'b', 'pack'], ['REACTIVE', 'Reactive Armor', 'b', 'plate'], ['SMOKE', 'Smoke Screen', 'l', 'pack'], ['MARKER', 'Laser Designator', 't', 'antenna'], ['COOLANT', 'Emergency Coolant', 'e', 'pack'], ['SPOTTER', 'Spotter Drone', 'e', 'drone'], ['ECM', 'ECM Suite', 'e', 'antenna'],
      ['RADIO', 'Tactical Radio', 'e', 'antenna'], ['AMMO', 'Ammo Crate', 't', 'pack'], ['NV', 'Night Vision', 'l', 'antenna'], ['ANCHOR', 'Hydraulic Anchor', 'b', 'plate'], ['MEDKIT', 'Field Medkit', 'b', 'pack'], ['PLATING', 'Extra Plating', 'b', 'plate'], ['BRAKE', 'Emergency Brake', 'l', 'pack'], ['WINCH', 'Tow Winch', 'b', 'pack'], ['FLARES', 'Decoy Flares', 'l', 'pack'],
      ['DUCT TAPE', 'Magic Duct Tape', 'b', 'plate'], ['TELOLET', 'Telolet Horn', 'e', 'antenna'], ['STICKER', 'Racing Sticker', 'l', 'plate'], ['AIR FRESH', 'Cabin Air Freshener', 'e', 'antenna'], ['DESK FAN', 'Desk Fan', 'e', 'pack'], ['KEYCHAIN', 'Keychain', 'l', 'antenna'], ['CUP HOLDR', 'Cup Holder', 'l', 'plate'], ['BIKE BELL', 'Bicycle Bell', 'e', 'antenna'],
    ],
  },
  {
    key: 'misi', title: 'DEBUT', hint: 'Operasi pertama unit di garis depan.', focus: 't', extra: [],
    items: [
      ['ORBIT', 'Gempur Benteng Orbit', 't'],
      ['MALAM AKHIR', 'Operasi Malam Terakhir', 'l'], ['IBUKOTA', 'Rebut Ibukota', 't'],
      ['ARKTIK', 'Gempur Pangkalan Arktik', 't'], ['NUKLIR', 'Kawal Konvoi Nuklir', 'b'], ['GARIS MERAH', 'Tembus Garis Merah', 'l'], ['BULAN', 'Operasi Sisi Gelap Bulan', 'e'], ['BADAI BESI', 'Operasi Badai Besi', 't'],
      ['JEMBATAN', 'Sabotase Jembatan', 'l'], ['KILANG', 'Pertahanan Kilang', 'b'], ['LEMBAH', 'Penyergapan Lembah', 't'], ['KOTA MATI', 'Evakuasi Kota Mati', 'b'], ['GURUN', 'Pengintaian Gurun', 'l'], ['SELAT', 'Blokade Selat', 'b'], ['HUTAN', 'Infiltrasi Hutan', 'l'],
      ['PERBATASAN', 'Patroli Perbatasan', 'l'], ['POS RADAR', 'Jaga Pos Radar', 'e'], ['LOGISTIK', 'Kawal Logistik', 'b'], ['RANJAU', 'Sapu Ranjau', 'b'], ['LATIHAN', 'Latihan Tembak', 't'], ['PUING', 'Bersihkan Puing', 'b'], ['GERBANG', 'Jaga Gerbang', 'b'], ['DERMAGA', 'Amankan Dermaga', 'b'], ['SUPLAI', 'Antar Suplai', 'l'],
      ['GALON', 'Antar Galon', 'l'], ['BURUNG', 'Usir Burung', 't'], ['SINYAL', 'Cari Sinyal', 'e'], ['PARKIR', 'Parkir Hangar', 'l'], ['KLAKSON', 'Uji Klakson', 'e'], ['ANGKUT', 'Angkut Rongsok', 'b'], ['KONDANGAN', 'Jaga Kondangan', 'l'], ['JEMURAN', 'Angkat Jemuran', 'e'],
    ],
  },
];

// ---- class (platform) and role spins (v0.7, from the class/role roadmap) ------------------
// Both wheels use equal weights; they carry no stats and no rarity.
export const CLASSES = {
  MECHA: { name: 'Mecha', col: '#45e3ff', fill: '#123a4a', domain: 'land', desc: 'Mesin berkaki dengan lengan artikulasi. Paling luwes, kuat di jarak dekat.' },
  LANDSHIP: { name: 'Landship', col: '#ffb36b', fill: '#4a2c12', domain: 'land', desc: 'Benteng darat di atas crawler atau roda pengepung. Lambat tapi tebal.' },
  HOVERCRAFT: { name: 'Hovercraft', col: '#c27dff', fill: '#33184d', domain: 'hover', desc: 'Piringan atau cincin gravitasi yang melayang. Gesit dan bisa lewat air.' },
  AIRCRAFT: { name: 'Aircraft', col: '#9ff0ff', fill: '#1b4450', domain: 'air', desc: 'Jet, gunship VTOL atau bomber. Terbang di atas serangan jarak dekat.' },
  WARSHIP: { name: 'Warship', col: '#6fa8ff', fill: '#14284a', domain: 'sea', desc: 'Kapal perang. Cuma bergerak di petak air, meriamnya menjangkau jauh.' },
  CARRIER: { name: 'Carrier', col: '#5bff9b', fill: '#123d24', domain: 'sea', desc: 'Kapal induk drone. Cuma di petak air, hanggarnya terus meluncurkan drone tempur.' },
};
export const CLASS_KEYS = Object.keys(CLASSES);
// Roles: names only here (skills live in rules.js ROLES).
export const ROLE_LIST = [
  ['TANKER', '#45e3ff', '#0f3340'], ['ASSASSIN', '#c27dff', '#2e1747'], ['BRAWLER', '#ff8a3a', '#47240c'], ['ARTILLERY', '#ffd34a', '#463812'],
  ['MARKSMAN', '#5bff9b', '#11402a'], ['SUPPORT', '#9fffc4', '#1d4232'], ['DISRUPTOR', '#ff6bd6', '#47173d'], ['COMMANDER', '#ffb36b', '#472d12'],
];
// Carrier domain follows its LEGS (sistem gerak): sea / land / hover / air.
// v1.0: every CARRIER is a ship now (user rule) and must stand on water, whatever its legs.
export const domainOf = (by) => (by.kelas?.key === 'CARRIER' ? 'sea' : CLASSES[by.kelas?.key]?.domain || 'land');

// Small deterministic hash so every item gets the same stats on every device.
export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function makeStats(id, tierKey, itemFocus, slotFocus, share = 1) {
  // budget wobbles ±1 per item; half goes to the item's own focus stat, the rest is spread out
  const budget = (TIER[tierKey].budget + ((hash(id) % 3) - 1)) * share;
  const w = { tembak: 1, baja: 1, lincah: 1, energi: 1 };
  w[FOCUS[itemFocus]] += 3;
  w[FOCUS[slotFocus]] += 1;
  const sum = Object.values(w).reduce((a, b) => a + b, 0);
  const out = {};
  for (const k of STAT_KEYS) out[k] = Math.max(0, Math.round((budget * w[k]) / sum));
  return out;
}

// Pseudo tiers for the class and role wheels (no rarity, no stats).
TIER.KELAS = { key: 'KELAS', label: 'CLASS', color: '#45e3ff', fill: '#123a4a', ink: '#e6edf2', rank: 0, weight: 0, budget: 0 };
TIER.ROLE = { key: 'ROLE', label: 'ROLE', color: '#ffd34a', fill: '#463812', ink: '#e6edf2', rank: 0, weight: 0, budget: 0 };
const ZERO = () => ({ tembak: 0, baja: 0, lincah: 0, energi: 0 });
// Rows of a pool in rarity order -> items. One item per tier for 8-item class pools, MIX for 32.
function buildPool(slot, rows, idBase, extra = {}) {
  const mix = rows.length === 8 ? MIX.map(([t]) => [t, 1]) : MIX;
  const out = [];
  let i = 0;
  for (const [tier, n] of mix) {
    for (let j = 0; j < n; j++, i++) {
      const [short, name, focus, ...rest] = rows[i];
      const id = `${slot.key}-${idBase + i}`;
      const item = { id, slot: slot.key, short, name, tier, stats: makeStats(id, tier, focus, slot.focus), w: TIER[tier].pct / n, ...extra };
      slot.extra.forEach((k, n2) => { item[k] = rest[n2]; });
      out.push(item);
    }
  }
  if (i !== rows.length) throw new Error(`Wheel ${slot.key} needs ${i} items, has ${rows.length}`);
  return out;
}

// A class pool: the original row of each tier keeps its old id (`rangka-<n>`), the 24 newer rows
// get `rangka-<class>-<n>`. 32 items, same MIX as the other wheels.
function buildClassPool(slot, k, legacy) {
  const share = k === 'MECHA' && slot.key === 'lambung' ? 1 - HEAD_SHARE : 1;
  const old = slot.items[k], more = EXTRA[slot.key][k];
  if (old.length !== 8 || more.length !== 24) throw new Error(`Pool ${slot.key}/${k} needs 8 + 24 rows`);
  const out = [];
  let m = 0;
  MIX.forEach(([tier, n], ti) => {
    const rows = [[old[ti], `${slot.key}-${legacy + ti}`], ...more.slice(m, m + n - 1).map((r, j) => [r, `${slot.key}-${k.toLowerCase()}-${m + j}`])];
    m += n - 1;
    for (const [[short, name, focus, ...rest], id] of rows) {
      const item = { id, slot: slot.key, short, name, tier, stats: makeStats(id, tier, focus, slot.focus, share), w: TIER[tier].pct / n, cls: k, ...(share < 1 && { share }) };
      slot.extra.forEach((key, n2) => { item[key] = rest[n2]; });
      out.push(item);
    }
  });
  return out;
}

// The new MECHA / LANDSHIP / HOVERCRAFT / WARSHIP / AIRCRAFT / CARRIER parts of one slot, from a table of designs per tier. `art` names the drawing.
export function mechaItems(slot, focus, share, rowOf, table = MECHA_SERIES, cls = 'MECHA') {
  return Object.entries(table).flatMap(([tier, rows]) => rows.map((r) => {
    const [name, f, more] = rowOf(r, r[0].split('-').map((s) => s[0].toUpperCase() + s.slice(1)).join(' ')), id = `${slot}-${cls[0].toLowerCase()}-${r[0]}`;
    return { id, slot, short: r[1], name, tier, stats: makeStats(id, tier, f, focus, share), w: TIER[tier].pct / rows.length, cls, art: r[0], ...more, ...(share < 1 && { share }) };
  }));
}
const MECHA_NEW = {
  rangka: (s) => mechaItems('rangka', s.focus, 1, (r, n) => [`${n} Legs`, r[5], { kind: r[3], sub: r[4] }]),
  lambung: (s) => mechaItems('lambung', s.focus, 1 - HEAD_SHARE, (r, n) => [`${n} Torso`, r[2], { kind: 'block' }]),
  kanan: (s) => mechaItems('kanan', s.focus, 1, (r, n) => [n, r[2], { kind: r[3] }], MECHA_GUNS),
  kiri: (s) => mechaItems('kiri', s.focus, 1, (r, n) => [`${n} Shield`, r[2], { kind: r[3] }], MECHA_SHIELDS),
};
const LAND_NEW = {
  lambung: (s) => mechaItems('lambung', s.focus, 1, (r, n) => [`${n} Hull`, r[2], { kind: r[3] }], LAND_SERIES, 'LANDSHIP'),
  rangka: (s) => mechaItems('rangka', s.focus, 1, (r, n) => [`${n} Tracks`, r[4], { kind: r[5], sub: r[6] }], LAND_SERIES, 'LANDSHIP'),
  turret: (s) => mechaItems('turret', s.focus, 1, (r, n) => [`${n} Turret`, r[7], { kind: r[8] }], LAND_SERIES, 'LANDSHIP'),
};
const HOVER_NEW = {
  lambung: (s) => mechaItems('lambung', s.focus, 1, (r, n) => [`${n} Hull`, r[2], { kind: r[3] }], HOVER_SERIES, 'HOVERCRAFT'),
  rangka: (s) => mechaItems('rangka', s.focus, 1, (r, n) => [`${n} Lift`, r[4], { kind: r[5], sub: r[6] }], HOVER_SERIES, 'HOVERCRAFT'),
  turret: (s) => mechaItems('turret', s.focus, 1, (r, n) => [`${n} Turret`, r[7], { kind: r[8] }], HOVER_SERIES, 'HOVERCRAFT'),
};
const WAR_NEW = {
  lambung: (s) => mechaItems('lambung', s.focus, 1, (r, n) => [`${n} Hull`, r[2], { kind: r[3] }], WAR_SERIES, 'WARSHIP'),
  rangka: (s) => mechaItems('rangka', s.focus, 1, (r, n) => [`${n} Keel`, r[4], { kind: r[5], sub: r[6] }], WAR_SERIES, 'WARSHIP'),
  turret: (s) => mechaItems('turret', s.focus, 1, (r, n) => [`${n} Turret`, r[7], { kind: r[8] }], WAR_SERIES, 'WARSHIP'),
};
const AIR_NEW = {
  lambung: (s) => mechaItems('lambung', s.focus, 1, (r, n) => [`${n} Airframe`, r[2], { kind: r[3] }], AIR_SERIES, 'AIRCRAFT'),
  rangka: (s) => mechaItems('rangka', s.focus, 1, (r, n) => [`${n} Engine`, r[4], { kind: r[5], sub: r[6] }], AIR_SERIES, 'AIRCRAFT'),
  turret: (s) => mechaItems('turret', s.focus, 1, (r, n) => [`${n} Belly Gun`, r[7], { kind: r[8] }], AIR_SERIES, 'AIRCRAFT'),
};
const CAR_NEW = {
  lambung: (s) => mechaItems('lambung', s.focus, 1, (r, n) => [`${n} Hull`, r[2], { kind: r[3] }], CAR_SERIES, 'CARRIER'),
  rangka: (s) => mechaItems('rangka', s.focus, 1, (r, n) => [`${n} Keel`, r[4], { kind: r[5], sub: r[6] }], CAR_SERIES, 'CARRIER'),
  turret: (s) => mechaItems('turret', s.focus, 1, (r, n) => [`${n} Turret`, r[7], { kind: r[8] }], CAR_SERIES, 'CARRIER'),
};
const headItems = () => [
  ...mechaItems('kepala', 'e', HEAD_SHARE, (r, n) => [`${n} Head`, r[6]]),
  ...JUNK_HEADS.map(([short, name, f], i) => ({ id: `kepala-${i}`, slot: 'kepala', short, name, tier: 'RONGSOK', stats: makeStats(`kepala-${i}`, 'RONGSOK', f, 'e', HEAD_SHARE), w: TIER.RONGSOK.pct / JUNK_HEADS.length, cls: 'MECHA', share: HEAD_SHARE })),
];
// Which drawing a mecha part uses. Older parts (and enemies) take one of the 5 designs of their tier.
export const artOf = (it, seed = '') => {
  if (it.art) return it.art;
  const rows = MECHA_SERIES[it.tier] || MECHA_SERIES.BIASA;
  return rows[hash(it.id + seed) % rows.length][0];
};
// Same for a LANDSHIP, HOVERCRAFT, WARSHIP, AIRCRAFT or CARRIER part, including the turrets it shares with other classes.
const seriesArt = (series) => (it, seed = '') => {
  if (it.art) return it.art;
  const rows = series[it.tier] || series.BIASA;
  return rows[hash(it.id + seed) % rows.length][0];
};
export const landArtOf = seriesArt(LAND_SERIES), hoverArtOf = seriesArt(HOVER_SERIES), warArtOf = seriesArt(WAR_SERIES), airArtOf = seriesArt(AIR_SERIES), carArtOf = seriesArt(CAR_SERIES);
// The head an older mecha gets: same design and tier as its body.
export function headFor(body) {
  if (body.tier !== 'RONGSOK') return `kepala-m-${artOf(body)}`;
  return `kepala-${hash(body.id) % JUNK_HEADS.length}`;
}

// Which arm weapons fit which class (v0.8b). A jet with a battle axe or a ship with a tower
// shield reads wrong, so the draft only spins arms the class can carry. MECHA takes everything.
const MELEE_KINDS = ['scythe', 'trident', 'lance', 'pile', 'hammer', 'axe', 'chainsaw', 'blade', 'drill', 'claw'];
const MELEE_OK = { MECHA: MELEE_KINDS, LANDSHIP: ['drill', 'chainsaw', 'pile'], HOVERCRAFT: [], AIRCRAFT: [], WARSHIP: ['trident', 'pile'], CARRIER: ['claw', 'drill'] };
const SHIELD_OK = { MECHA: true, LANDSHIP: true, CARRIER: true };
export function armFits(cls, kind) {
  if (!cls || cls === 'MECHA') return true;
  if (MELEE_KINDS.includes(kind)) return (MELEE_OK[cls] || []).includes(kind);
  if (kind === 'shield') return !!SHIELD_OK[cls];
  return true;
}
export const isMeleeKind = (kind) => MELEE_KINDS.includes(kind);
// Per-class arm pool: same items, weights renormalised so each tier keeps its exact odds.
function armPools(items) {
  return Object.fromEntries(CLASS_KEYS.map((k) => {
    const fit = items.filter((it) => armFits(k, it.kind));
    const has = new Set(fit.map((it) => it.tier));
    // a tier with no fitting weapon keeps its own items (drawn in a class-fitting form), so tier odds never change
    const ok = items.filter((it) => armFits(k, it.kind) || !has.has(it.tier));
    const n = {};
    for (const it of ok) n[it.tier] = (n[it.tier] || 0) + 1;
    const raw = ok.map((it) => TIER[it.tier].pct / n[it.tier]);
    const sum = raw.reduce((a, x) => a + x, 0);
    return [k, ok.map((it, i) => ({ ...it, w: (raw[i] * 100) / sum }))];
  }));
}

export const WHEELS = [...SLOTS.map((slot) => {
  const base = { key: slot.key, title: slot.title, hint: slot.hint };
  if (slot.special === 'class') {
    return { ...base, special: 'class', items: CLASS_KEYS.map((k, i) => ({ id: `kelas-${i}`, slot: 'kelas', key: k, short: k, name: CLASSES[k].name, tier: 'KELAS', w: 100 / CLASS_KEYS.length, fill: CLASSES[k].fill, ink: CLASSES[k].col, stats: ZERO() })) };
  }
  if (slot.special === 'role') {
    return { ...base, special: 'role', items: ROLE_LIST.map(([k, col, fill], i) => ({ id: `role-${i}`, slot: 'role', key: k, short: k, name: k, tier: 'ROLE', w: 100 / ROLE_LIST.length, fill, ink: col, col, stats: ZERO() })) };
  }
  if (slot.perClass) {
    const pools = {};
    CLASS_KEYS.forEach((k, ci) => { pools[k] = buildClassPool(slot, k, ci * 8); });
    // MECHA spins the new designs plus the RONGSOK parts; its older parts stay in `items` for old saves and enemies
    // (every other class works the same way)
    const items = Object.values(pools).flat(), fresh = MECHA_NEW[slot.key](slot), land = LAND_NEW[slot.key](slot), hover = HOVER_NEW[slot.key](slot), war = WAR_NEW[slot.key](slot), air = AIR_NEW[slot.key](slot), car = CAR_NEW[slot.key](slot);
    pools.MECHA = [...fresh, ...pools.MECHA.filter((it) => it.tier === 'RONGSOK')];
    pools.LANDSHIP = [...land, ...pools.LANDSHIP.filter((it) => it.tier === 'RONGSOK')];
    pools.HOVERCRAFT = [...hover, ...pools.HOVERCRAFT.filter((it) => it.tier === 'RONGSOK')];
    pools.WARSHIP = [...war, ...pools.WARSHIP.filter((it) => it.tier === 'RONGSOK')];
    pools.AIRCRAFT = [...air, ...pools.AIRCRAFT.filter((it) => it.tier === 'RONGSOK')];
    pools.CARRIER = [...car, ...pools.CARRIER.filter((it) => it.tier === 'RONGSOK')];
    return { ...base, pools, items: [...items, ...fresh, ...land, ...hover, ...war, ...air, ...car] };
  }
  let items = buildPool(slot, slot.items, 0);
  if (slot.more) {
    // extra rows carry their own tier; weights re-split so every tier keeps its exact odds
    const base = slot.items.length;
    items.push(...slot.more.map(([tier, short, name, focus, ...rest], j) => {
      const id = `${slot.key}-${base + j}`;
      const it = { id, slot: slot.key, short, name, tier, stats: makeStats(id, tier, focus, slot.focus) };
      slot.extra.forEach((k, n2) => { it[k] = rest[n2]; });
      return it;
    }));
    const n = {};
    for (const it of items) n[it.tier] = (n[it.tier] || 0) + 1;
    for (const it of items) it.w = TIER[it.tier].pct / n[it.tier];
    items = items.sort((x, y) => TIER[y.tier].rank - TIER[x.tier].rank);
  }
  if (slot.key === 'kanan' || slot.key === 'kiri') {
    // MECHA has its own arms plus the RONGSOK ones; the shared arms stay for the other classes, old saves and enemies
    const fresh = MECHA_NEW[slot.key](slot), pools = armPools(items);
    pools.MECHA = [...fresh, ...pools.MECHA.filter((it) => it.tier === 'RONGSOK')];
    return { ...base, items: [...items, ...fresh], pools };
  }
  if (slot.key === 'turret') {
    // Every class but MECHA has its own turrets plus the RONGSOK ones; MECHA keeps the shared wheel
    const land = LAND_NEW.turret(slot), hover = HOVER_NEW.turret(slot), war = WAR_NEW.turret(slot), air = AIR_NEW.turret(slot), car = CAR_NEW.turret(slot), pools = Object.fromEntries(CLASS_KEYS.map((k) => [k, items]));
    pools.LANDSHIP = [...land, ...items.filter((it) => it.tier === 'RONGSOK')];
    pools.HOVERCRAFT = [...hover, ...items.filter((it) => it.tier === 'RONGSOK')];
    pools.WARSHIP = [...war, ...items.filter((it) => it.tier === 'RONGSOK')];
    pools.AIRCRAFT = [...air, ...items.filter((it) => it.tier === 'RONGSOK')];
    pools.CARRIER = [...car, ...items.filter((it) => it.tier === 'RONGSOK')];
    return { ...base, items: [...items, ...land, ...hover, ...war, ...air, ...car], pools };
  }
  return { ...base, items };
}),
// HEAD is the last wheel on purpose: saves store parts by wheel position. Only MECHA spins it.
{ key: 'kepala', title: 'HEAD', hint: 'Kepala mecha: sensor dan otak tempur.', items: headItems() }];
// How many wheels a class spins.
export const wheelCount = (cls) => WHEELS.length - (cls === 'MECHA' ? 0 : 1);
// Items a draft actually spins on this wheel (LEGS / BODY are filtered by the class BEFORE the draw).
// Retired tiers never come up.
const live = (items) => items.filter((it) => it.tier !== 'RONGSOK');
const DRAW = new Map(WHEELS.map((w) => [w, w.pools ? Object.fromEntries(Object.entries(w.pools).map(([k, p]) => [k, live(p)])) : live(w.items)]));
export const poolOf = (wheel, cls) => { const d = DRAW.get(wheel); return wheel.pools ? d[cls] || wheel.pools[cls] || d.MECHA : d; };

export const ITEM = Object.fromEntries(WHEELS.flatMap((w) => w.items.map((it) => [it.id, it])));
export const SLOT_TITLE = Object.fromEntries(WHEELS.map((w) => [w.key, w.title]));
export const WHEEL_INDEX = Object.fromEntries(WHEELS.map((w, i) => [w.key, i]));

// ---- accessories (v0.8, v10): bought in TOKO, 6 slots per machine, small stats + one bonus ------
// They are not part of the RAKIT wheels; `kind` = the item's picture (item_ico.js).
// Rows per slot in tier order: UNBOUND 1, UNREAL 1, MITOS 1, LEGENDA 2, EPIK 2, LANGKA 3, BIASA 3, RONGSOK 3.
export const ACC_SLOTS = [
  { key: 'aks1', title: 'AKS. ATAS', where: 'atas', hint: 'Dipasang di atap / kepala mesin.' },
  { key: 'aks2', title: 'AKS. BELAKANG', where: 'belakang', hint: 'Dipasang di punggung / buritan.' },
  { key: 'aks3', title: 'AKS. SISI', where: 'sisi', hint: 'Dipasang di kedua sisi badan.' },
  // v10 slots are `light`: a small stat boost, no rarity multiplier. Their effect is the point.
  { key: 'aks4', title: 'CHIP', where: 'dalam', hint: 'Otak mesin: kritikal dan pemburu bos.', light: true },
  { key: 'aks5', title: 'LAPISAN', where: 'kulit', hint: 'Lapisan badan: tahan damage dan pulih sendiri.', light: true },
  { key: 'aks6', title: 'JIMAT', where: 'kokpit', hint: 'Pegangan pilot: sedot HP dan biaya murah.', light: true },
];
const ACC_MIX = [['UNBOUND', 1], ['UNREAL', 1], ['MITOS', 1], ['LEGENDA', 2], ['EPIK', 2], ['LANGKA', 3], ['BIASA', 3], ['RONGSOK', 3]];
// fx: hp / atk / crit / dodge / en (skill energy) / aspd. Value grows with rarity rank.
export const ACC_FX = {
  hp: { name: 'HP', base: 3, step: 2, text: (p) => `HP +${p}%` },
  atk: { name: 'DAMAGE', base: 2, step: 1.5, text: (p) => `Damage +${p}%` },
  crit: { name: 'KRITIKAL', base: 2, step: 1, text: (p) => `Kritikal +${p}%` },
  dodge: { name: 'MENGHINDAR', base: 1, step: 0.8, text: (p) => `Menghindar +${p}%` },
  en: { name: 'ENERGI', base: 4, step: 2.5, text: (p) => `Energi skill +${p}% lebih cepat` },
  aspd: { name: 'TEMPO', base: 2, step: 1.5, text: (p) => `Kecepatan serang +${p}%` },
  cdmg: { name: 'LUKA KRITIS', base: 5, step: 4, text: (p) => `Damage kritikal +${p}%` },
  boss: { name: 'PEMBURU BOS', base: 4, step: 3, text: (p) => `Damage ke bos +${p}%` },
  armor: { name: 'ARMOR', base: 2, step: 1.4, text: (p) => `Damage diterima -${p}%` },
  regen: { name: 'PULIH', base: 1, step: 0.6, text: (p) => `Pulih ${p}% HP tiap 5 detik` },
  steal: { name: 'SEDOT HP', base: 1, step: 0.8, text: (p) => `${p}% damage jadi HP` },
  cost: { name: 'HEMAT', base: 2, step: 1.4, text: (p) => `Biaya turun perang -${p}%` },
};
const ACC_ROWS = {
  aks1: [
    ['HALO', 'Halo Cahaya', 'halo', 'en'], ['CROWN', 'Mahkota Komandan', 'crown', 'atk'], ['ORBIT RDR', 'Radar Orbit', 'radar', 'crit'],
    ['WAR CREST', 'Jambul Perang', 'crest', 'atk'], ['TWIN SIREN', 'Sirene Kembar', 'siren', 'aspd'],
    ['SPOTLIGHT', 'Lampu Sorot', 'lamp', 'crit'], ['WHIP ANT', 'Antena Cambuk', 'antenna', 'en'],
    ['FLAG', 'Bendera Unit', 'flag', 'hp'], ['MINI RADAR', 'Radar Mini', 'radar', 'crit'], ['HORN', 'Klakson Telolet', 'horn', 'aspd'],
    ['ANTENNA', 'Antena Radio', 'antenna', 'en'], ['ROOF LAMP', 'Lampu Atap', 'lamp', 'dodge'], ['SIREN', 'Sirene', 'siren', 'aspd'],
    ['CONE', 'Kerucut Lalu Lintas', 'cone', 'dodge'], ['RED FLAG', 'Bendera Merah Putih', 'flag', 'hp'], ['BIKE HORN', 'Klakson Sepeda', 'horn', 'aspd'],
  ],
  aks2: [
    ['VOID WINGS', 'Sayap Void', 'wings', 'dodge'], ['WAR CAPE', 'Jubah Panglima', 'cape', 'hp'], ['JETPACK', 'Jetpack Tempur', 'jetpack', 'aspd'],
    ['BANNER', 'Panji Perang', 'banner', 'atk'], ['TWIN TANK', 'Tangki Ganda', 'tanks', 'en'],
    ['EXHAUST', 'Knalpot Racing', 'stacks', 'aspd'], ['CAMO CAPE', 'Jubah Kamuflase', 'cape', 'dodge'], ['AMMO DRUM', 'Drum Amunisi', 'drum', 'atk'],
    ['FUEL TANK', 'Jeriken Cadangan', 'tanks', 'en'], ['SPARE TIRE', 'Ban Serep', 'tire', 'hp'], ['STACKS', 'Cerobong Asap', 'stacks', 'aspd'],
    ['FLAG POLE', 'Tiang Bendera', 'banner', 'hp'], ['TOY WINGS', 'Sayap Mainan', 'wings', 'dodge'], ['OLD TIRE', 'Ban Bekas', 'tire', 'hp'],
    ['SARUNG', 'Sarung Kotak', 'cape', 'dodge'], ['JERRYCAN', 'Jeriken Penyok', 'tanks', 'en'],
  ],
  aks3: [
    ['STAR CORE', 'Pelat Inti Bintang', 'emblem', 'atk'], ['NEON LINE', 'Lampu Strip Neon', 'lights', 'crit'], ['SPIKES', 'Paku Baja', 'spikes', 'atk'],
    ['SKIRT', 'Rok Armor', 'skirt', 'hp'], ['CHAINS', 'Rantai Berat', 'chain', 'hp'],
    ['EMBLEM', 'Emblem Faksi', 'emblem', 'crit'], ['SANDBAGS', 'Karung Pasir', 'sandbag', 'hp'], ['STRIPLITE', 'Lampu Strip', 'lights', 'en'],
    ['NUMBER', 'Pelat Nomor Lambung', 'emblem', 'crit'], ['CAMO NET', 'Jaring Kamuflase', 'net', 'dodge'], ['SIDE PLATE', 'Pelat Samping', 'skirt', 'hp'],
    ['BOLTS', 'Baut Hias', 'spikes', 'atk'], ['TARP', 'Terpal Biru', 'net', 'dodge'], ['XMAS LIGHT', 'Lampu Natal', 'lights', 'en'],
    ['STICKERS', 'Stiker Bengkel', 'emblem', 'crit'], ['KARUNG', 'Karung Beras', 'sandbag', 'hp'],
  ],
  // v10: CHIP, LAPISAN, JIMAT. No RONGSOK row (that tier no longer drops).
  aks4: [
    ['ORACLE', 'Chip Peramal', 'skull', 'boss'], ['OVERMIND', 'Otak Induk', 'chip', 'cdmg'], ['KILLSHOT', 'Chip Pembunuh', 'scope', 'cdmg'],
    ['GIANTBANE', 'Pemburu Raksasa', 'skull', 'boss'], ['DEADEYE', 'Mata Dewa', 'scope', 'crit'],
    ['SURGE', 'Chip Lonjakan', 'volt', 'en'], ['HUNTER', 'Chip Pemburu', 'skull', 'boss'],
    ['TRACKER', 'Chip Pelacak', 'scope', 'crit'], ['CALC', 'Chip Kalkulator', 'chip', 'cdmg'], ['CLOCKER', 'Chip Overclock', 'volt', 'aspd'],
    ['OLD CPU', 'Prosesor Jadul', 'chip', 'cdmg'], ['AIM AID', 'Bantuan Bidik', 'scope', 'crit'], ['FUSE', 'Sekring Cadangan', 'volt', 'en'],
  ],
  aks5: [
    ['AEGIS', 'Lapisan Aegis', 'mirror', 'armor'], ['NANOSKIN', 'Kulit Nano', 'nano', 'regen'], ['DIAMOND', 'Lapisan Berlian', 'mirror', 'armor'],
    ['REACTIVE', 'Pelat Reaktif', 'plate', 'armor'], ['REPAIR GEL', 'Gel Penambal', 'nano', 'regen'],
    ['MIRROR', 'Lapisan Cermin', 'mirror', 'dodge'], ['TITANIUM', 'Pelat Titanium', 'plate', 'armor'],
    ['COOLANT', 'Cairan Pendingin', 'nano', 'regen'], ['CERAMIC', 'Pelat Keramik', 'plate', 'hp'], ['CHROME', 'Lapisan Krom', 'mirror', 'dodge'],
    ['STEEL PLT', 'Pelat Baja', 'plate', 'armor'], ['OIL', 'Oli Bekas', 'nano', 'regen'], ['ALUFOIL', 'Aluminium Foil', 'mirror', 'dodge'],
  ],
  aks6: [
    ['KERIS', 'Keris Pusaka', 'keris', 'steal'], ['GOLD CAT', 'Kucing Emas', 'kucing', 'cost'], ['BLOOD DICE', 'Dadu Merah', 'dice', 'cdmg'],
    ['WAR KERIS', 'Keris Perang', 'keris', 'steal'], ['GARUDA', 'Koin Garuda', 'koin', 'cost'],
    ['HOT CHILI', 'Cabai Setan', 'cabai', 'atk'], ['LUCKY CAT', 'Kucing Hoki', 'kucing', 'cost'],
    ['DICE', 'Dadu Hoki', 'dice', 'crit'], ['CHILI', 'Cabai Rawit', 'cabai', 'aspd'], ['OLD COIN', 'Koin Kuno', 'koin', 'cost'],
    ['RUST KERIS', 'Keris Karatan', 'keris', 'steal'], ['PIGGY', 'Koin Celengan', 'koin', 'cost'], ['TOY DICE', 'Dadu Ular Tangga', 'dice', 'crit'],
  ],
};
const ACC_FOCUS = { hp: 'b', atk: 't', crit: 't', dodge: 'l', en: 'e', aspd: 'l', cdmg: 't', boss: 't', armor: 'b', regen: 'b', steal: 't', cost: 'e' };
export const ACC = {};
for (const sl of ACC_SLOTS) {
  let i = 0;
  for (const [tier, n] of ACC_MIX) for (let j = 0; j < n; j++, i++) {
    if (!ACC_ROWS[sl.key][i]) continue;
    const [short, name, kind, fx] = ACC_ROWS[sl.key][i];
    const id = `${sl.key}-${i}`;
    // half the stat budget of a part: accessories add flavour, the parts stay the core of a build
    const st = makeStats(id, tier, ACC_FOCUS[fx], ACC_FOCUS[fx]);
    for (const k of STAT_KEYS) st[k] = Math.round(st[k] * (sl.light ? 0.25 : 0.5));
    const F = ACC_FX[fx];
    ACC[id] = { id, slot: sl.key, acc: true, short, name, tier, kind, fx, pct: Math.round(F.base + F.step * TIER[tier].rank), opk: sl.light ? 0 : 0.5, stats: st };
  }
}
export const ACC_ITEMS = Object.values(ACC);
export const accText = (it, lv = 1) => ACC_FX[it.fx].text(Math.round(it.pct * (1 + 0.25 * ((lv || 1) - 1))));
Object.assign(ITEM, ACC);
for (const sl of ACC_SLOTS) SLOT_TITLE[sl.key] = sl.title;

// Chance of one item inside the pool it is drawn from (%/100).
export const chance = (item) => (item.w ?? TIER[item.tier].weight) / 100;

// Weighted pick using crypto randomness (weights are % chances, total 100).
export function rollWheel(items) {
  const r = (crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * 100;
  let acc = 0;
  for (let i = 0; i < items.length; i++) {
    acc += items[i].w ?? TIER[items[i].tier].weight;
    if (r < acc) return i;
  }
  return items.length - 1;
}

// v2.4: five grades above SS (GOD needs an almost all-UNBOUND build)
export const GRADES = [[540, 'GOD'], [440, 'EX+'], [360, 'EX'], [300, 'SSS+'], [250, 'SSS'], [208, 'SS'], [179, 'S'], [155, 'A'], [133, 'B'], [113, 'C'], [96, 'D'], [82, 'E'], [-Infinity, 'F']];

export const MISSION_TYPES = {
  SERBU: { label: 'SERBU', stat: 'tembak' },
  BERTAHAN: { label: 'BERTAHAN', stat: 'baja' },
  INTAI: { label: 'INTAI', stat: 'lincah' },
  SABOTASE: { label: 'SABOTASE', stat: 'energi' },
};
// ---- class trait: one per platform, stronger with a rarer LEGS part ---------------------
const TRAIT = {
  MECHA: { name: 'LENGAN ARTIKULASI', base: 10, step: 2, desc: (p) => `Damage jarak dekat +${p}%. Lengan bisa memegang apa saja.` },
  LANDSHIP: { name: 'BENTENG BERJALAN', base: 8, step: 2, desc: (p) => `HP +${p}%, setrum cuma separuh durasi. Geraknya lambat.` },
  HOVERCRAFT: { name: 'BANTALAN GRAVITASI', base: 8, step: 1.5, desc: (p) => `Menghindar +${p}%. Bisa melintas petak air.` },
  AIRCRAFT: { name: 'DOMINASI UDARA', base: 6, step: 2, desc: (p) => `Terbang: kebal serangan jarak dekat, hantaman dan artileri darat. Damage +${p}%, HP lebih tipis.` },
  WARSHIP: { name: 'MERIAM LAUT', base: 5, step: 2, desc: (p) => `Cuma di petak air. Jangkauan +1 petak, damage +${p}%.` },
  SUBMARINE: { name: 'MODE SENYAP', base: 8, step: 2, desc: (p) => `Menghindar +${p}%, torpedonya menjangkau lebih jauh.` },
  CARRIER: { name: 'DEK PELUNCUR', base: 14, step: -0.7, desc: (p) => `Luncurkan drone tempur tiap ${p} dtk (maks 2 sekaligus).` },
};
export function passiveOf(by) {
  const k = by.kelas?.key;
  if (!k) return null;
  const P = TRAIT[k];
  const pct = Math.round(P.base + P.step * (by.rangka ? TIER[by.rangka.tier].rank : 0));
  return { key: k, name: P.name, what: 'class', pct, text: P.desc(pct) };
}

// ---- levels, ranks, stat points (v0.9) -------------------------------------------------
// Every rank opens 10 more levels; ranking up needs the level cap plus coins/diamonds.
export const RANKS = [
  { name: 'REKRUT', cap: 10 },
  { name: 'VETERAN', cap: 20, coin: 400, diamond: 0 },
  { name: 'ELIT', cap: 30, coin: 1500, diamond: 15 },
  { name: 'ACE', cap: 40, coin: 4000, diamond: 40 },
  { name: 'TITAN', cap: 50, coin: 9000, diamond: 80 },
];
export const MAX_LV = RANKS[RANKS.length - 1].cap;
export const RANK_BONUS = 0.08; // HP & ATK per rank
export const lvCap = (rank = 0) => RANKS[Math.min(rank, RANKS.length - 1)].cap;
export const rankOfLv = (lv) => Math.max(0, RANKS.findIndex((r) => lv <= r.cap));
export const expToNext = (lv) => 30 + 15 * lv;
export const lvMult = (lv) => 1 + 0.05 * (lv - 1);
// stat points: 3 per level after 1, +5 per rank; each point = +1 to one stat
export const SP_PER_LV = 3, SP_PER_RANK = 5;
export const spTotal = (u) => ((u.lv || 1) - 1) * SP_PER_LV + (u.rank || 0) * SP_PER_RANK;
export const spUsed = (u) => STAT_KEYS.reduce((a, k) => a + (u.sp?.[k] || 0), 0);
// accessory level (combine 2 equal copies -> +1), max 5: stats and bonus x(1 + 0.25 per level)
export const ACC_MAX_LV = 5;
export const accLvK = (lv = 1) => 1 + 0.25 * ((lv || 1) - 1);
export const accPct = (it, lv = 1) => Math.round(it.pct * accLvK(lv));

// ---- squad slots ----------------------------------------------------------------------
// Slot i opens after clearing `need` missions and paying `cost` coins.
export const SLOT_UNLOCK = [{ need: 0, cost: 0 }, { need: 2, cost: 250 }, { need: 5, cost: 700 }, { need: 8, cost: 1500 }, { need: 11, cost: 3000 }];

// Random name suggestions for the naming step (the player types their own name).
export const NAME_A = ['OMEGA', 'VOID', 'CHRONO', 'CRIMSON', 'OBSIDIAN', 'STORM', 'ECLIPSE', 'ZENITH', 'IRON', 'SHADOW', 'STEEL', 'ARCTIC', 'SCARLET', 'COBALT', 'THUNDER', 'GREY', 'DESERT', 'DUST', 'ASH', 'COPPER', 'GRANITE', 'RUSTY', 'DENTED', 'BOOTLEG'];
export const NAME_B = ['LEVIATHAN', 'DRAGON', 'REAPER', 'HYDRA', 'PHOENIX', 'WARLORD', 'BEHEMOTH', 'KRAKEN', 'WOLF', 'TITAN', 'RAVEN', 'VIPER', 'GOLIATH', 'MANTIS', 'CONDOR', 'HOUND', 'BISON', 'BADGER', 'RHINO', 'JACKAL', 'LYNX', 'KETTLE', 'BRICK', 'TIN CAN'];
// Characters the pixel font can draw.
export const cleanName = (s) => s.toUpperCase().replace(/[^A-Z0-9 .,:!?'\-\/+#&()]/g, '').replace(/\s+/g, ' ').slice(0, 30);

// ---- LIMITED EVENT machines (v13): never in the wheel or a chest, only built from 10 fragments of their own boss.
// A unit with `ev` keeps a full set of top parts under its own body, so levels, items and fights work like any machine.
// The last number scales HP and attack, so each one lands halfway between a typical EX+ and a typical GOD machine.
export const EVENTS = Object.fromEntries([
  ['leviathan', 'LEVIATHAN', 'ULAR BESI DARI PALUNG BINTANG', 'WARSHIP', 'BRAWLER', '#ff3fd0', 'Melingkar di antara puing bulan, nelen satelit buat sarapan. Jatuh ke orbit kita bareng hujan meteor.', 0.67],
  ['kraken', 'KRAKEN', 'MATA DARI RUANG HAMPA', 'CARRIER', 'DISRUPTOR', '#8dff3a', 'Satu mata, delapan lengan. Nyelinap lewat celah hampa dan narik kapal yang lewat ke dalam gelap.', 0.72],
  ['garuda', 'GARUDA', 'BURUNG API DARI KOMET', 'AIRCRAFT', 'ASSASSIN', '#ffb020', 'Nempel di ekor komet ribuan tahun. Sayapnya bara, bulunya bilah baja.', 0.81],
].map(([key, name, title, kelas, role, col, blurb, k]) => [key, { k, key, id: `ev-${key}`, slot: 'event', name, short: name, title, kelas, role, col, blurb }]));
export const EVENT_KEYS = Object.keys(EVENTS);
export const FRAG_NEED = 10;
export function eventPicks(key) {
  const e = EVENTS[key];
  return WHEELS.slice(0, wheelCount(e.kelas)).map((w) => {
    const items = poolOf(w, e.kelas);
    if (w.special) return (items.find((it) => it.key === (w.special === 'class' ? e.kelas : e.role)) || items[0]).id;
    const top = items.filter((it) => it.tier === 'UNREAL');
    return (top.length ? top : items)[hash(key + w.key) % (top.length || items.length)].id;
  });
}

// Optional combat-calibrated POWER scorer registered by combat.js (avoids circular import).
let powerHook = null;
export function setPowerHook(fn) { powerHook = fn; }

// Summary of a (possibly partial) build: picks is a list of item ids, one per spun wheel.
// acc: { aks1 .. aks6 } accessory ids (optional). Accessories add stats and power, not grade.
// u (optional): the saved unit, for stat points (sp), rank and accessory levels (accLv).
export function summarize(picks, name = '', lv = 1, acc = null, u = null) {
  const items = picks.map((id) => ITEM[id]).filter(Boolean);
  const stats = { tembak: 0, baja: 0, lincah: 0, energi: 0 };
  for (const it of items) for (const k of STAT_KEYS) stats[k] += it.stats[k];
  const partBase = STAT_KEYS.reduce((a, k) => a + stats[k], 0);
  const accs = ACC_SLOTS.map((sl) => ACC[acc?.[sl.key]]).filter(Boolean);
  const fx = Object.fromEntries(Object.keys(ACC_FX).map((k) => [k, 0]));
  for (const it of accs) {
    const k = accLvK(u?.accLv?.[it.slot]);
    for (const sk of STAT_KEYS) stats[sk] += Math.round(it.stats[sk] * k);
    fx[it.fx] += Math.round(it.pct * k) / 100;
  }
  for (const k of STAT_KEYS) stats[k] += u?.sp?.[k] || 0;
  const base = STAT_KEYS.reduce((a, k) => a + stats[k], 0);
  const grade = u?.ev ? 'EVENT' : GRADES.find(([min]) => partBase >= min)[1];
  // every rare part (and half per rare accessory) multiplies HP and attack
  const op = items.reduce((a, it) => a + (TIER[it.tier]?.op || 0) * (it.share || 1), 0) + accs.reduce((a, it) => a + (TIER[it.tier]?.op || 0) * it.opk, 0);
  const rank = u?.rank || 0;
  const rk = (1 + RANK_BONUS * rank) * (u?.ev ? EVENTS[u.ev].k : 1);
  const power = Math.round(base * lvMult(lv) * (1 + op) * rk);
  const by = Object.fromEntries([...items, ...accs].map((it) => [it.slot, it]));
  if (u?.ev) by.event = EVENTS[u.ev];
  const cls = by.kelas ? `${by.kelas.short}${by.rangka ? ` · ${by.rangka.sub}` : ''}` : 'KELAS ???';
  const best = items.filter((it) => TIER[it.tier].budget).reduce((a, it) => (!a || TIER[it.tier].rank > TIER[a.tier].rank ? it : a), null);
  const kelas = by.kelas?.key || null;
  // aura (always on a finished class): class colour + paint, stronger with rank
  const aura = kelas ? { rank, grade, kelas, col: CLASSES[kelas]?.col || '#45e3ff', col2: by.cat?.color || '#ffffff' } : null;
  const out = { items, by, stats, base, power, grade, accs, fx, op, rank, rk, aura, name: name || 'TANPA NAMA', cls, paint: by.cat?.color, best, passive: passiveOf(by), lv, kelas, role: by.role?.key || null, domain: domainOf(by) };
  if (powerHook) out.power = powerHook(out);
  return out;
}
