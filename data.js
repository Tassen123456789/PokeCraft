// === TYPE EFFECTIVENESS DATA ===
const TYPE_CHART = {
  normal:   { rock:0.5, ghost:0, steel:0.5 },
  fire:     { fire:0.5, water:0.5, grass:2, ice:2, bug:2, rock:0.5, dragon:0.5, steel:2 },
  water:    { fire:2, water:0.5, grass:0.5, ground:2, rock:2, dragon:0.5 },
  electric: { water:2, electric:0.5, grass:0.5, ground:0, flying:2, dragon:0.5 },
  grass:    { fire:0.5, water:2, grass:0.5, poison:0.5, ground:2, flying:0.5, bug:0.5, rock:2, dragon:0.5, steel:0.5 },
  ice:      { water:0.5, grass:2, ice:0.5, ground:2, flying:2, dragon:2, steel:0.5 },
  fighting: { normal:2, ice:2, poison:0.5, flying:0.5, psychic:0.5, bug:0.5, rock:2, ghost:0, dark:2, steel:2, fairy:0.5 },
  poison:   { grass:2, poison:0.5, ground:0.5, rock:0.5, ghost:0.5, steel:0, fairy:2 },
  ground:   { fire:2, electric:2, grass:0.5, poison:2, flying:0, bug:0.5, rock:2, steel:2 },
  flying:   { electric:0.5, grass:2, fighting:2, bug:2, rock:0.5, steel:0.5 },
  psychic:  { fighting:2, poison:2, psychic:0.5, dark:0, steel:0.5 },
  bug:      { fire:0.5, grass:2, fighting:0.5, flying:0.5, psychic:2, ghost:0.5, dark:2, steel:0.5, fairy:0.5 },
  rock:     { fire:2, ice:2, fighting:0.5, ground:0.5, flying:2, bug:2, steel:0.5 },
  ghost:    { normal:0, psychic:2, ghost:2, dark:0.5 },
  dragon:   { dragon:2, steel:0.5, fairy:0 },
  dark:     { fighting:0.5, psychic:2, ghost:2, dark:0.5, fairy:0.5 },
  steel:    { fire:0.5, water:0.5, electric:0.5, ice:2, rock:2, steel:0.5, fairy:2 },
  fairy:    { fire:0.5, fighting:2, poison:0.5, dragon:2, dark:2, steel:0.5 }
};

const ALL_TYPES = ['normal','fire','water','electric','grass','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy'];

// === POKÉROGUE META MOVESETS per Pokémon (curated, Pokérogue-specific) ===
// Note: wiki.pokerogue.net blocks scraping, so these are manually curated
// from community knowledge. Format: [moveName, reason]
const POKEROGUE_MOVESETS = {
  // Starters & popular picks
  6:   { moves: [['flamethrower','Pålitelig STAB, høy PP'],['air-slash','STAB Flying, flinch-sjanse'],['dragon-pulse','Coverage mot Dragon'],['roost','Overlevelse i lange runs']], note: 'Charizard dominerer med Special Attack. Unngå Rock-typer.' },
  3:   { moves: [['energy-ball','STAB Grass, SpDef debuff'],['sludge-bomb','STAB Poison, forgift-sjanse'],['earthquake','Dekker Steel/Fire/Rock'],['synthesis','Helbredelse i sol']], note: 'Venusaur er en solid status-spreader. Chlorophyll i sol er S-tier i Pokérogue.' },
  9:   { moves: [['surf','STAB Water, AoE'],['ice-beam','Coverage mot Grass/Dragon'],['earthquake','Coverage mot Electric/Steel'],['recover','Overlever bossrunder']], note: 'Blastoise er stabil og bulky. Mega Launcher-ability buffs Water Pulse kraftig.' },
  25:  { moves: [['thunderbolt','Pålitelig STAB, para-sjanse'],['volt-switch','Momentum, safe switch'],['iron-tail','Coverage mot Fairy/Rock'],['quick-attack','Priority STAB']], note: 'Pikachu er niche. Light Ball dobler Attack/SpAtk – nødvendig for å være konkurransedyktig.' },
  94:  { moves: [['shadow-ball','STAB Ghost, SpDef debuff'],['sludge-bomb','STAB Poison, forgift-sjanse'],['thunderbolt','Coverage mot Water/Flying'],['nasty-plot','Setup for sweep']], note: 'Gengar er en rask special sweeper. Cursed Body ability kan blokkere motstanderes trekk.' },
  131: { moves: [['surf','Pålitelig STAB Water'],['ice-beam','STAB Ice, fryse-sjanse'],['thunderbolt','Coverage mot Water'],['recover','Bulky, overlever lenge']], note: 'Lapras er en av de beste bulky water/ice i Pokérogue. Fungerer godt som wall.' },
  130: { moves: [['waterfall','STAB Water, flinch-sjanse'],['bounce','STAB Flying, flinch + semi-invuln'],['earthquake','Coverage mot Electric/Rock'],['dragon-dance','Setup for sweep']], note: 'Gyarados med Dragon Dance er S-tier i Pokérogue. En DD + sweep avgjør kamper.' },
  248: { moves: [['crunch','STAB Dark, SpDef debuff'],['earthquake','Coverage STAB Ground'],['stone-edge','Coverage mot Flying/Ice'],['dragon-dance','Setup sweeper']], note: 'Tyranitar er S-tier. Sandstorm-ability buffs SpDef og skader motstandere passivt.' },
  149: { moves: [['outrage','Massiv STAB Dragon-skadenivå'],['thunder-punch','Coverage mot Water/Flying'],['earthquake','Coverage mot Fire/Rock'],['extreme-speed','Priority for cleanup']], note: 'Dragonite er en av beste i Pokérogue. Multiscale-ability overlever første hit med full HP.' },
  445: { moves: [['earthquake','STAB Ground, høy power'],['dragon-claw','STAB Dragon, pålitelig'],['stone-edge','Coverage mot Flying/Ice'],['swords-dance','Setup for OHKO']], note: 'Garchomp er fast og kraftig. Rough Skin ability returnerer skade på kontakt-moves.' },
  448: { moves: [['close-combat','Kraftig STAB Fighting'],['iron-tail','STAB Steel, forsvar-debuff'],['extreme-speed','Priority cleanup'],['swords-dance','Setup for sweep']], note: 'Lucario er dual STAB Fighting/Steel. Adaptability ability gjør STAB-moves enda kraftigere.' },
  658: { moves: [['water-shuriken','Priority STAB, multi-hit'],['dark-pulse','STAB Dark, flinch-sjanse'],['ice-beam','Coverage mot Grass/Dragon'],['u-turn','Momentum og pivot']], note: 'Greninja er en av de raskeste i spillet. Protean gir STAB på alle trekk. Ash-Greninja har høyere SpAtk.' },
  282: { moves: [['moonblast','STAB Fairy, SpAtk debuff'],['psychic','STAB Psychic, SpDef debuff'],['shadow-ball','Coverage mot Ghost/Psychic'],['calm-mind','Setup for sweep']], note: 'Gardevoir er en solid special sweeper. Trace-ability kopierer motstanders ability.' },
  376: { moves: [['meteor-mash','STAB Steel, Atk buff sjanse'],['psychic','STAB Psychic'],['earthquake','Coverage mot Steel/Fire'],['ice-punch','Coverage mot Dragon/Ground']], note: 'Metagross er en av beste stål-typer. Clear Body hindrer stat-nedgraderinger.' },
  212: { moves: [['bullet-punch','Priority STAB Steel'],['x-scissor','STAB Bug'],['superpower','Coverage mot Normal/Dark/Rock'],['swords-dance','Setup for OHKO-sweep']], note: 'Scizor med Technician+Bullet Punch er en av mest pålitelige priority-brukere i Pokérogue.' },
  700: { moves: [['moonblast','Kraftig STAB Fairy'],['draining-kiss','STAB Fairy, livsstjeling'],['shadow-ball','Coverage mot Ghost'],['calm-mind','Special setup']], note: 'Sylveon med Pixilate gjør Normal-moves til Fairy. Hyper Voice blir massivt kraftig.' },
  350: { moves: [['scald','STAB Water, brannskade-sjanse'],['ice-beam','Coverage'],['recover','Overlever evig'],['toxic','Status-skaldering']], note: 'Milotic er en av beste defensive water. Marvel Scale dobler Def når statused – bruk Flame Orb.' },
  487: { moves: [['shadow-force','Kraftig STAB Ghost, semi-invuln'],['earthquake','Coverage og Def debuff'],['aura-sphere','Never-miss Fighting coverage'],['calm-mind','SpAtk/SpDef setup']], note: 'Giratina Origin har enorm bulk. Levitate gir immunitet mot Ground.' },
  384: { moves: [['draco-meteor','Massiv SpAtk – bruk og bytt'],['flamethrower','Coverage mot Steel/Ice'],['thunderbolt','Coverage mot Water'],['recover','Bulky legendary']], note: 'Rayquaza er blant de sterkeste i Pokérogue. Air Lock nuller vær, Delta Stream som Mega.' },
  150: { moves: [['psystrike','STAB Psychic, treffer fysisk Def'],['ice-beam','Coverage Dragon/Ground'],['aura-sphere','Never-miss Fighting coverage'],['nasty-plot','Setup til galaktisk SpAtk']], note: 'Mewtwo er S-tier. Pressure halverer motstanders PP. Kan OHKO det meste etter Nasty Plot.' },
  196: { moves: [['psychic','STAB Psychic'],['shadow-ball','Coverage Ghost/Psychic'],['dazzling-gleam','Coverage Dark/Dragon'],['calm-mind','Setup for sweep']], note: 'Espeon er rask special sweeper. Magic Bounce reflekterer status-moves tilbake.' },
  197: { moves: [['foul-play','STAB Dark, bruker motstanders Atk'],['moonlight','Helbredelse'],['toxic','Sett opp win-con'],['yawn','Søvn-kontroll']], note: 'Umbreon er en av beste walls i Pokérogue. Synchronize smitter status tilbake på motstanderen.' },
  260: { moves: [['earthquake','STAB Ground, kraftig'],['waterfall','STAB Water'],['ice-punch','Coverage mot Dragon/Grass'],['stealth-rock','Hazard-setup']], note: 'Swampert er dual STAB Water/Ground. Damp blokkerer motstanders Explosion/Self-Destruct.' },
  257: { moves: [['flare-blitz','Massiv STAB Fire, recoil'],['close-combat','STAB Fighting'],['thunder-punch','Coverage mot Water'],['swords-dance','Setup for OHKO']], note: 'Blaziken er Speed Boost-sweeper. Etter 2-3 runder er ingenting raskere. S-tier starter.' },
  254: { moves: [['leaf-blade','STAB Grass, høy crit-rate'],['x-scissor','Coverage Bug'],['earthquake','Coverage Steel/Fire/Rock'],['swords-dance','Fysisk setup']], note: 'Sceptile er rask physical/special hybrid. Unburden dobler speed etter item-tap – deadly.' },
  503: { moves: [['razor-shell','STAB Water, Def debuff'],['sacred-sword','STAB Fighting, ignorer stat-endringer'],['ice-punch','Coverage Dragon/Ground'],['swords-dance','OHKO-setup']], note: 'Samurott er solid dual-STAB fighter. Sheer Force fjerner bieffekter men øker skade.' },
  157: { moves: [['flare-blitz','Kraftig STAB Fire, recoil'],['thunder-punch','Coverage Water'],['extreme-speed','Priority cleanup'],['swords-dance','Setup']], note: 'Typhlosion er en god special attacker. Eruption ved full HP er enormt kraftig.' },
  160: { moves: [['waterfall','STAB Water'],['crunch','Coverage Ghost/Psychic'],['earthquake','Coverage Electric/Rock'],['dragon-dance','Setup for dominans']], note: 'Feraligatr med Sheer Force + Dragon Dance er en av beste physical sweepere i Pokérogue.' },
};

// === GENERIC ROLE-BASED MOVESETS (fallback) ===
// Per type combination, curated for Pokérogue meta
const TYPE_META_MOVES = {
  fire:     { best: ['flamethrower','fire-blast','flare-blitz','will-o-wisp','nasty-plot','swords-dance'], note: 'Fire-types dominerer mot Grass/Bug/Ice/Steel. Pas opp for Water/Rock/Ground.' },
  water:    { best: ['surf','waterfall','scald','ice-beam','recover','aqua-jet'], note: 'Water er offensivt og defensivt solid. Ice Beam gir god coverage mot Grass/Dragon.' },
  grass:    { best: ['energy-ball','leaf-blade','spore','synthesis','leech-seed','sleep-powder'], note: 'Grass-types er best som support. Spore/Sleep Powder er game-changing i Pokérogue.' },
  electric: { best: ['thunderbolt','volt-switch','thunder-wave','nasty-plot','wild-charge','discharge'], note: 'Thunder Wave kan lamme bossers speed. Volt Switch holder momentum gjennom runs.' },
  psychic:  { best: ['psychic','psyshock','calm-mind','recover','shadow-ball','nasty-plot'], note: 'Psychic-types er svake mot Dark/Ghost/Bug. Shadow Ball som coverage er essensielt.' },
  dragon:   { best: ['dragon-claw','outrage','draco-meteor','dragon-dance','earthquake','fire-blast'], note: 'Dragon er kraftig men svak mot Fairy/Ice/Dragon. Draco Meteor + bytt er effektivt.' },
  dark:     { best: ['crunch','sucker-punch','nasty-plot','knock-off','foul-play','swords-dance'], note: 'Dark-types er immune mot Psychic. Sucker Punch er sterk priority-move.' },
  steel:    { best: ['iron-head','meteor-mash','bullet-punch','stealth-rock','calm-mind','recover'], note: 'Steel er best defensivt. Bullet Punch er viktig priority. Stealth Rock er verdifullt.' },
  fighting: { best: ['close-combat','mach-punch','bulk-up','drain-punch','knock-off','stone-edge'], note: 'Fighting dominerer mot Normal/Rock/Steel/Ice/Dark. Drain Punch gir livsgjenvinnelse.' },
  ghost:    { best: ['shadow-ball','hex','will-o-wisp','calm-mind','nasty-plot','shadow-sneak'], note: 'Ghost er immun mot Normal/Fighting. Will-O-Wisp + Hex combo er effektivt.' },
  poison:   { best: ['sludge-bomb','poison-jab','toxic','venoshock','recover','gunk-shot'], note: 'Poison-types er gode mot Fairy/Grass. Toxic + Venoshock dobler skade på forgifte mål.' },
  ground:   { best: ['earthquake','earth-power','stealth-rock','stone-edge','swords-dance','recover'], note: 'Earthquake er en av beste trekk i spillet. Ground er immun mot Electric.' },
  rock:     { best: ['stone-edge','rock-blast','stealth-rock','earthquake','swords-dance','power-gem'], note: 'Rock-types er svake mot Water/Grass/Fighting. Stealth Rock er nyttig early-game.' },
  ice:      { best: ['ice-beam','blizzard','ice-shard','freeze-dry','swords-dance','icicle-crash'], note: 'Ice er offensivt OK men defensivt svak. Ice Shard priority er viktig for cleanup.' },
  flying:   { best: ['brave-bird','air-slash','roost','tailwind','hurricane','defog'], note: 'Flying er immun mot Ground. Tailwind dobler teamets speed i 3 runder – nyttig mot bossene.' },
  bug:      { best: ['u-turn','quiver-dance','bug-buzz','spore','sticky-web','megahorn'], note: 'Bug-types er best som pivot (U-Turn) eller setup (Quiver Dance). Spore er S-tier.' },
  normal:   { best: ['extreme-speed','return','boomburst','swords-dance','thunder-wave','recover'], note: 'Normal-types har bred movepool. Extreme Speed priority er svært verdifullt.' },
  fairy:    { best: ['moonblast','dazzling-gleam','calm-mind','wish','play-rough','misty-terrain'], note: 'Fairy er immune mot Dragon. Moonblast med SpAtk debuff er essensielt for dragon-coverage.' },
};

// === POKÉROGUE ROLE TIPS (stats-based, generated per pokemon) ===
// These are populated dynamically in app.js based on actual stats
const ROLE_TIPS = {
  sweeper: [
    'Setup med Dragon Dance / Swords Dance / Nasty Plot i begynnelsen av kamp, sweep resten',
    'Unngå å sende inn mot priority-moves (Mach Punch, Bullet Punch, Aqua Jet)',
    'Bevar til slutten av en boss-kamp for å sikre OHKO etter setup'
  ],
  special_sweeper: [
    'Bruk Nasty Plot / Calm Mind for å booste SpAtk massivt',
    'Life Orb eller Choice Specs maximerer skadeuttak',
    'Prioriter type-coverage over ren power – Pokérogue-bossene har bred type-dekning'
  ],
  wall: [
    'Bruk Recovery-trekk (Recover/Roost/Wish) for å overleve hele bosssekvenser',
    'Toxic eller Will-O-Wisp kombinert med recovery er en vinnende strategi i Pokérogue',
    'Assault Vest eller Leftovers holder deg i kamp lenge nok til å tære ned motstanderen'
  ],
  pivot: [
    'U-Turn eller Volt Switch holder momentum og lar deg bytte trygt',
    'Choice Scarf gjør deg til teamets raskeste – scout boss-movesets',
    'Bruk denne til å introdusere sterkere team-mates etter at trusselen er identifisert'
  ],
  support: [
    'Sett opp Stealth Rock / Spikes tidlig – de akkumuleres mellom kamper i Pokérogue',
    'Thunder Wave halverer motstanders speed og er spesielt effektivt mot raske bosser',
    'Prioriter å holde denne i live – support-rollen er verdifull gjennom hele runnet'
  ],
  breaker: [
    'Bruk Choice Band / Life Orb for å knekke gjennom tanky fiender',
    'To- til tre-hit KO er akseptabelt – breakers trenger ikke OHKO for å være effektive',
    'Parer godt med en setup-sweeper: breaker åpner hull, sweeper avslutter'
  ],
  tank: [
    'Høy HP + Defense gjør denne utmerket mot fysiske attacker',
    'Rocky Helmet returnerer skade på kontakt-moves – effektivt mot mange Pokérogue-fiender',
    'Bruk som lead mot bossene for å absorbere skade mens teamet setter opp'
  ]
};

const ITEM_TIPS = {
  fast:       'Choice Scarf / Agility-setup for å outspeede alt',
  slow_power: 'Choice Band (fysisk) eller Choice Specs (spesiell) for max skade',
  bulk:       'Leftovers for gradvis helbredelse, eller Assault Vest for SpDef-bulk',
  setup:      'Life Orb etter Swords Dance / Nasty Plot – best damage output',
  pivot:      'Choice Scarf for å garantere bytt-momentum',
  tank:       'Rocky Helmet reflekterer skade, Sitrus Berry for emergency-healing'
};

// Pokérogue-specific meta knowledge
const POKEROGUE_META_NOTES = {
  general: [
    'I Pokérogue akkumuleres Stealth Rock/Spikes mellom kamper – sett dem opp tidlig',
    'Setup-moves er sterkere enn i vanlig Pokémon fordi stat-boost varer gjennom hele runnet',
    'Priority-moves (Extreme Speed, Mach Punch, Aqua Jet) er ekstra verdifulle mot raske bosser',
    'Held items stacker opp – Leftovers + Rocky Helmet er en effektiv combo på walls'
  ]
};

const META_MOVES = {
  physical: ['earthquake','close-combat','outrage','stone-edge','iron-head','dragon-claw','play-rough',
             'sucker-punch','extreme-speed','aqua-jet','mach-punch','bullet-punch','ice-punch',
             'thunder-punch','fire-punch','drain-punch','superpower','body-slam','facade','waterfall',
             'flare-blitz','leaf-blade','x-scissor','crunch','shadow-claw','psycho-cut','zen-headbutt'],
  special:  ['thunderbolt','flamethrower','ice-beam','surf','shadow-ball','psychic','dazzling-gleam',
             'energy-ball','focus-blast','aura-sphere','moonblast','sludge-bomb','sludge-wave',
             'dark-pulse','flash-cannon','air-slash','hurricane','hydro-pump','fire-blast','blizzard',
             'thunder','solar-beam','dragon-pulse','earth-power','petal-blizzard','discharge'],
  status:   ['swords-dance','calm-mind','nasty-plot','dragon-dance','quiver-dance','recover','roost',
             'wish','will-o-wisp','toxic','substitute','protect','stealth-rock','spikes','leech-seed',
             'bulk-up','agility','shell-smash','coil','work-up','morning-sun','synthesis','slack-off'],
  priority: ['extreme-speed','aqua-jet','mach-punch','bullet-punch','sucker-punch','quick-attack',
             'shadow-sneak','ice-shard','vacuum-wave','water-shuriken'],
  coverage: ['earthquake','ice-punch','thunder-punch','fire-punch','power-gem','u-turn','knock-off',
             'drain-punch','brick-break','rock-slide','poison-jab','leech-life','zen-headbutt',
             'gunk-shot','superpower','aqua-tail','iron-tail','outrage','cross-chop']
};

// === POKÉROGUE EGG MOVES ===
// These are moves obtainable via egg drops in Pokérogue, not in standard PokéAPI
// Format: { common: [...], rare: [...] }
// Source: wiki.pokerogue.net
const POKEROGUE_EGG_MOVES = {
  // Gen 1
  1:   { common: ['petal-blizzard','synthesis','grassy-terrain'], rare: ['leaf-storm'] },          // Bulbasaur
  4:   { common: ['dragon-dance','flare-blitz','crunch'], rare: ['blast-burn'] },                   // Charmander
  7:   { common: ['aqua-jet','ice-punch','mirror-coat'], rare: ['water-spout'] },                   // Squirtle
  25:  { common: ['volt-tackle','nuzzle','electric-terrain'], rare: ['thunder-cage'] },              // Pikachu
  39:  { common: ['wish','heal-pulse','moonblast'], rare: ['double-edge'] },                         // Jigglypuff
  52:  { common: ['parting-shot','fake-out','throat-chop'], rare: ['baddy-bad'] },                  // Meowth
  54:  { common: ['aqua-jet','refresh','muddy-water'], rare: ['hydro-pump'] },                      // Psyduck
  58:  { common: ['morning-sun','heat-wave','roar'], rare: ['sacred-fire'] },                       // Growlithe
  63:  { common: ['nasty-plot','psych-up','barrier'], rare: ['telekinesis'] },                      // Abra
  74:  { common: ['stealth-rock','rock-blast','rollout'], rare: ['diamond-storm'] },                // Geodude
  77:  { common: ['morning-sun','high-horsepower','agility'], rare: ['volt-tackle'] },              // Ponyta
  92:  { common: ['shadow-sneak','spite','grudge'], rare: ['poltergeist'] },                        // Gastly
  104: { common: ['headbutt','iron-head','perish-song'], rare: ['skull-bash'] },                    // Cubone
  113: { common: ['wish','heal-bell','aromatherapy'], rare: ['soft-boiled'] },                      // Chansey
  116: { common: ['muddy-water','aqua-jet','dragon-dance'], rare: ['spacial-rend'] },               // Horsea
  123: { common: ['night-slash','dual-chop','quick-guard'], rare: ['x-scissor'] },                 // Scyther
  129: { common: ['aqua-jet','dragon-dance','bounce'], rare: ['hydro-pump'] },                      // Magikarp
  131: { common: ['calm-mind','freeze-dry','disable'], rare: ['origin-pulse'] },                   // Lapras
  133: { common: ['wish','charm','covet'], rare: ['veevee-volley'] },                               // Eevee
  143: { common: ['heavy-slam','curse','whirlwind'], rare: ['belly-drum'] },                        // Snorlax
  147: { common: ['dragon-dance','iron-tail','dragon-rush'], rare: ['draco-meteor'] },              // Dratini
  150: { common: ['meteor-mash','moonblast','thunderous-kick'], rare: ['photon-geyser'] },          // Mewtwo

  // Gen 2
  152: { common: ['synthesis','magical-leaf','aromatherapy'], rare: ['leaf-storm'] },               // Chikorita
  155: { common: ['eruption','heat-wave','flame-charge'], rare: ['blast-burn'] },                   // Cyndaquil
  158: { common: ['aqua-jet','dragon-dance','waterfall'], rare: ['water-spout'] },                 // Totodile
  175: { common: ['nasty-plot','stored-power','psychic-terrain'], rare: ['sparkling-aria'] },       // Togepi
  179: { common: ['electric-terrain','discharge','magnet-rise'], rare: ['thunder-cage'] },          // Mareep
  183: { common: ['aqua-ring','mud-shot','muddy-water'], rare: ['muddy-water'] },                   // Marill
  187: { common: ['worry-seed','leech-seed','grassy-terrain'], rare: ['seed-bomb'] },               // Hoppip
  196: { common: ['calm-mind','psych-up','morning-sun'], rare: ['lumina-crash'] },                  // Espeon
  197: { common: ['wish','heal-bell','moonlight'], rare: ['dark-pulse'] },                          // Umbreon
  246: { common: ['crunch','curse','ancient-power'], rare: ['body-press'] },                        // Larvitar

  // Gen 3
  252: { common: ['synthesis','dragon-dance','leech-seed'], rare: ['leaf-storm'] },                // Treecko
  255: { common: ['heat-wave','flame-charge','flare-blitz'], rare: ['blast-burn'] },               // Torchic
  258: { common: ['aqua-jet','muddy-water','waterfall'], rare: ['water-spout'] },                  // Mudkip
  280: { common: ['moonblast','stored-power','healing-wish'], rare: ['mystical-fire'] },            // Ralts
  302: { common: ['moonlight','sucker-punch','knock-off'], rare: ['baddy-bad'] },                  // Sableye
  334: { common: ['dragon-dance','dragon-pulse','iron-head'], rare: ['dragon-energy'] },            // Altaria
  337: { common: ['calm-mind','cosmic-power','gravity'], rare: ['meteor-beam'] },                   // Lunatone
  374: { common: ['meteor-mash','iron-defense','gravity'], rare: ['flash-cannon'] },                // Beldum
  380: { common: ['calm-mind','moonblast','healing-wish'], rare: ['lumina-crash'] },               // Latias
  381: { common: ['dragon-dance','outrage','dragon-pulse'], rare: ['draco-meteor'] },              // Latios
  382: { common: ['calm-mind','muddy-water','aqua-ring'], rare: ['origin-pulse'] },                // Kyogre
  383: { common: ['eruption','heat-wave','solar-beam'], rare: ['precipice-blades'] },              // Groudon
  384: { common: ['dragon-dance','outrage','extreme-speed'], rare: ['breaking-swipe'] },           // Rayquaza

  // Gen 4
  387: { common: ['synthesis','seed-bomb','grassy-terrain'], rare: ['frenzy-plant'] },             // Turtwig
  390: { common: ['blaze-kick','heat-wave','mach-punch'], rare: ['blast-burn'] },                  // Chimchar
  393: { common: ['aqua-jet','hydro-pump','aqua-ring'], rare: ['water-spout'] },                   // Piplup
  403: { common: ['wild-charge','electric-terrain','nuzzle'], rare: ['thunder-cage'] },             // Shinx
  408: { common: ['head-smash','ancient-power','crunch'], rare: ['diamond-storm'] },               // Cranidos
  433: { common: ['moonblast','stored-power','calm-mind'], rare: ['lumina-crash'] },               // Chingling
  443: { common: ['dragon-dance','outrage','crunch'], rare: ['draco-meteor'] },                    // Gible
  447: { common: ['bullet-punch','high-jump-kick','vacuum-wave'], rare: ['aura-sphere'] },         // Riolu
  479: { common: ['thunder-wave','hex','will-o-wisp'], rare: ['parabolic-charge'] },               // Rotom
  483: { common: ['dragon-dance','outrage','aura-sphere'], rare: ['roar-of-time'] },               // Dialga
  484: { common: ['aqua-tail','dragon-dance','hydro-pump'], rare: ['spacial-rend'] },              // Palkia
  487: { common: ['calm-mind','dark-pulse','shadow-ball'], rare: ['shadow-force'] },               // Giratina
  490: { common: ['moonblast','calm-mind','healing-wish'], rare: ['heart-stamp'] },                // Manaphy

  // Gen 5
  495: { common: ['synthesis','energy-ball','grassy-terrain'], rare: ['frenzy-plant'] },           // Snivy
  498: { common: ['heat-wave','flame-charge','incinerate'], rare: ['blast-burn'] },                // Tepig
  501: { common: ['aqua-jet','ice-beam','hydro-pump'], rare: ['water-spout'] },                   // Oshawott
  570: { common: ['night-daze','foul-play','parting-shot'], rare: ['baddy-bad'] },                 // Zorua
  607: { common: ['hex','will-o-wisp','inferno'], rare: ['shadow-ball'] },                         // Litwick
  633: { common: ['dragon-dance','dragon-rush','crunch'], rare: ['draco-meteor'] },               // Deino
  641: { common: ['air-slash','hurricane','tailwind'], rare: ['bleakwind-storm'] },                // Tornadus
  642: { common: ['thunder-wave','discharge','electric-terrain'], rare: ['wildbolt-storm'] },      // Thundurus
  643: { common: ['fusion-flare','heat-wave','fire-blast'], rare: ['v-create'] },                  // Reshiram
  644: { common: ['fusion-bolt','thunder','discharge'], rare: ['thunder'] },                       // Zekrom
  646: { common: ['freeze-dry','blizzard','ice-burn'], rare: ['glacial-lance'] },                  // Kyurem

  // Gen 6
  650: { common: ['synthesis','pin-missile','grassy-terrain'], rare: ['frenzy-plant'] },           // Chespin
  653: { common: ['heat-wave','mystical-fire','incinerate'], rare: ['blast-burn'] },               // Fennekin
  656: { common: ['aqua-jet','bounce','hydro-pump'], rare: ['water-spout'] },                     // Froakie
  658: { common: ['water-shuriken','dark-pulse','ice-beam'], rare: ['hydro-cannon'] },             // Greninja
  669: { common: ['moonblast','petal-blizzard','aromatherapy'], rare: ['floral-healing'] },        // Flabébé
  677: { common: ['nasty-plot','psyshock','psychic-terrain'], rare: ['lumina-crash'] },            // Espurr
  700: { common: ['moonblast','calm-mind','heal-pulse'], rare: ['sparkling-aria'] },               // Sylveon
  716: { common: ['moonblast','moonlight','calm-mind'], rare: ['oblivion-wing'] },                 // Xerneas
  717: { common: ['dark-pulse','shadow-ball','snarl'], rare: ['hyperspace-fury'] },               // Yveltal
  718: { common: ['dragon-pulse','ancient-power','draco-meteor'], rare: ['core-enforcer'] },       // Zygarde

  // Gen 7
  722: { common: ['brave-bird','roost','tailwind'], rare: ['oblivion-wing'] },                    // Rowlet
  725: { common: ['flare-blitz','darkest-lariat','incinerate'], rare: ['blast-burn'] },           // Litten
  728: { common: ['aqua-jet','aqua-ring','sparkling-aria'], rare: ['water-spout'] },              // Popplio
  741: { common: ['revelation-dance','quiver-dance','hurricane'], rare: ['fiery-dance'] },         // Oricorio
  745: { common: ['accelerock','stone-edge','howl'], rare: ['stone-axe'] },                       // Lycanroc
  778: { common: ['shadow-sneak','play-rough','shadow-claw'], rare: ['shadow-force'] },            // Mimikyu
  785: { common: ['moonblast','calm-mind','moonlight'], rare: ['searing-sunraze-smash'] },         // Tapu Koko
  800: { common: ['moongeist-beam','moonblast','shadow-ball'], rare: ['menacing-moonraze-maelstrom'] }, // Lunala
  802: { common: ['close-combat','drain-punch','bulk-up'], rare: ['all-out-pummeling'] },          // Marshadow

  // Gen 8
  810: { common: ['bullet-seed','grassy-terrain','drum-beating'], rare: ['frenzy-plant'] },        // Grookey
  813: { common: ['pyro-ball','heat-wave','flame-charge'], rare: ['blast-burn'] },                 // Scorbunny
  816: { common: ['aqua-jet','flip-turn','hydro-pump'], rare: ['water-spout'] },                  // Sobble
  831: { common: ['wish','heal-bell','cotton-guard'], rare: ['double-edge'] },                     // Wooloo
  842: { common: ['apple-acid','energy-ball','giga-drain'], rare: ['frenzy-plant'] },              // Appletun
  858: { common: ['moonblast','draining-kiss','mystical-fire'], rare: ['lumina-crash'] },          // Hatterene
  876: { common: ['calm-mind','psychic-terrain','expanding-force'], rare: ['lumina-crash'] },      // Indeedee
  888: { common: ['close-combat','sacred-sword','wild-charge'], rare: ['behemoth-blade'] },        // Zacian
  889: { common: ['heavy-slam','body-press','iron-defense'], rare: ['behemoth-bash'] },            // Zamazenta
  890: { common: ['origin-pulse','calm-mind','ice-beam'], rare: ['origin-pulse'] },                // Eternatus

  // Gen 9
  906: { common: ['grassy-terrain','seed-bomb','synthesis'], rare: ['frenzy-plant'] },             // Sprigatito
  909: { common: ['torch-song','heat-wave','flame-charge'], rare: ['blast-burn'] },                // Fuecoco
  912: { common: ['aqua-cutter','aqua-jet','flip-turn'], rare: ['water-spout'] },                 // Quaxly
  935: { common: ['moonblast','moonlight','calm-mind'], rare: ['mystical-power'] },                // Flutter Mane
  983: { common: ['close-combat','iron-head','sacred-sword'], rare: ['sacred-sword'] },            // Chien-Pao
  991: { common: ['moonblast','draining-kiss','calm-mind'], rare: ['lumina-crash'] },              // Iron Valiant
  1007:{ common: ['outrage','dragon-dance','breaking-swipe'], rare: ['roar-of-time'] },            // Koraidon
  1008:{ common: ['hydro-pump','calm-mind','aura-sphere'], rare: ['spacial-rend'] },               // Miraidon
};
