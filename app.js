// === STATE ===
let allPokemon = [];
let filtered = [];
let team = [];
let cache = {};
let moveCache = {};
let abilityCache = {};
let selectedId = null;
let selectedFormId = null;
let customMoveset = {};
let activeDetailTab = 'info';
let currentSlot = 0;

// === INIT ===
function showLangScreen() {
  document.getElementById('lang-screen').style.display = 'flex';
  document.getElementById('app').style.display = 'none';
}

async function init() {
  populateTypeFilter();
  await new Promise(r => setTimeout(r, 100));
  await loadAllPokemon();
}

// On page load: check if language already chosen
window.addEventListener('DOMContentLoaded', () => {
  // Always show splash for 1.2s, then proceed
  const splash = document.getElementById('splash-screen');
  setTimeout(() => {
    if (splash) {
      splash.classList.add('fade-out');
      setTimeout(() => { splash.style.display = 'none'; }, 400);
    }
    const saved = localStorage.getItem('pokerouge_lang');
    if (saved && TRANSLATIONS[saved]) {
      currentLang = saved;
      document.getElementById('lang-screen').style.display = 'none';
      document.getElementById('app').style.display = 'flex';
      applyTranslations();
      init();
    }
    // Otherwise lang screen shows (it's already visible beneath splash)
  }, 1200);
});

function populateTypeFilter() {
  const sel = document.getElementById('type-filter');
  ALL_TYPES.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t;
    opt.textContent = t.charAt(0).toUpperCase() + t.slice(1);
    sel.appendChild(opt);
  });
}

function spriteUrl(id)      { return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`; }
function shinyUrl(id)       { return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${id}.png`; }
function officialArtUrl(id) { return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`; }

async function loadAllPokemon() {
  const progress = document.getElementById('load-progress');

  // === STRATEGY 1: lokal pokemon_db.js (satt som window.POKEMON_DB) – fungerer fra file:// ===
  const db = window.POKEMON_DB;
  console.log('POKEMON_DB check:', db ? db.length + ' entries' : 'not found');
  if (db && Array.isArray(db) && db.length > 0) {
    progress.textContent = 'Laster lokal database...';
    allPokemon = db.map(p => ({
      ...p,
      sprite:      spriteUrl(p.id),
      spriteShiny: shinyUrl(p.id),
      officialArt: officialArtUrl(p.id),
      speciesUrl:  `https://pokeapi.co/api/v2/pokemon-species/${p.id}`
    }));
    filtered = [...allPokemon];
    document.getElementById('header-status').textContent = `${allPokemon.length} Pokémon lastet ✓`;
    document.getElementById('load-progress').textContent = '';
    renderList();
    return;
  }

  // === STRATEGY 2: ingen lokal DB – vis hjelpemelding ===
  progress.textContent = '';
  document.getElementById('header-status').textContent = 'Ingen database funnet';
  document.getElementById('pokemon-list').innerHTML = `
    <div class="no-results" style="padding:20px;line-height:1.8;font-size:13px">
      <strong style="color:var(--text)">Mangler pokemon_db.js</strong><br><br>
      Bruk <strong>lag_database_v2.html</strong> til å generere filen,<br>
      og legg den i samme mappe som index.html.<br><br>
      <span style="color:var(--text3)">Se instruksjonene i chatten.</span>
    </div>
  `;
}

async function fetchBasicPokemon(url) {
  try {
    const res = await fetch(url);
    const p = await res.json();
    const id = p.id;
    // Cache full data immediately so clicking a Pokémon needs 0 extra requests
    if (!cache[id]) cache[id] = { poke: p, species: null, forms: [], formData: { [id]: p } };
    return {
      id,
      name: p.name,
      types: p.types.map(t => t.type.name),
      stats: p.stats.reduce((a,s) => { a[s.stat.name] = s.base_stat; return a; }, {}),
      bst: p.stats.reduce((a,s) => a + s.base_stat, 0),
      sprite:      p.sprites.front_default || spriteUrl(id),
      spriteShiny: p.sprites.front_shiny   || shinyUrl(id),
      officialArt: p.sprites.other?.['official-artwork']?.front_default || officialArtUrl(id),
      moves:       p.moves.map(m => m.move.name),
      abilities:   p.abilities.map(a => ({ name: a.ability.name, hidden: a.is_hidden })),
      speciesUrl:  p.species?.url || `https://pokeapi.co/api/v2/pokemon-species/${id}`,
      height: p.height,
      weight: p.weight
    };
  } catch { return null; }
}

// === LIST RENDERING ===
function renderList() {
  const list = document.getElementById('pokemon-list');
  if (filtered.length === 0) { list.innerHTML = '<div class="no-results">Ingen Pokémon funnet</div>'; return; }
  list.innerHTML = filtered.map(p => `
    <div class="poke-row ${selectedId === p.id ? 'selected' : ''}" id="row-${p.id}" onclick="selectPokemon(${p.id})">
      <img src="${p.sprite}" alt="${p.name}" loading="lazy"
           onerror="this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png'">
      <div class="poke-row-info">
        <div class="poke-row-name">${formatName(p.name)}</div>
        <div class="poke-row-id">#${String(p.id).padStart(4,'0')} · BST ${p.bst}</div>
        <div class="poke-row-types">${p.types.map(t => `<span class="type-chip t-${t}">${t}</span>`).join('')}</div>
      </div>
    </div>
  `).join('');
}

function formatName(name) {
  return name.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('-');
}

// === SEARCH & FILTER ===
document.getElementById('search-input').addEventListener('input', function() {
  document.getElementById('clear-search').style.display = this.value ? 'block' : 'none';
  applyFilters();
});

function clearSearch() {
  document.getElementById('search-input').value = '';
  document.getElementById('clear-search').style.display = 'none';
  applyFilters();
}

function applyFilters() {
  const q = document.getElementById('search-input').value.trim().toLowerCase();
  const type = document.getElementById('type-filter').value;
  const gen = document.getElementById('gen-filter').value;
  const sort = document.getElementById('sort-filter').value;
  const genRanges = {'1':[1,151],'2':[152,251],'3':[252,386],'4':[387,493],'5':[494,649],'6':[650,721],'7':[722,809],'8':[810,905],'9':[906,1025]};
  filtered = allPokemon.filter(p => {
    if (q && !p.name.includes(q) && !String(p.id).includes(q)) return false;
    if (type && !p.types.includes(type)) return false;
    if (gen) { const [lo,hi] = genRanges[gen]; if (p.id < lo || p.id > hi) return false; }
    return true;
  });
  if (sort === 'name') filtered.sort((a,b) => a.name.localeCompare(b.name));
  else if (sort === 'bst') filtered.sort((a,b) => b.bst - a.bst);
  else filtered.sort((a,b) => a.id - b.id);
  renderList();
}

// === SELECT POKEMON ===
async function selectPokemon(id) {
  selectedId = id;
  selectedFormId = id;
  activeDetailTab = 'info';
  document.querySelectorAll('.poke-row').forEach(r => r.classList.remove('selected'));
  const row = document.getElementById('row-'+id);
  if (row) { row.classList.add('selected'); row.scrollIntoView({block:'nearest'}); }
  const det = document.getElementById('pokemon-detail');
  det.innerHTML = `<div class="loading-screen"><div class="pokeball-spin">⚽</div><div class="loading-text">Laster detaljer...</div></div>`;
  try {
    await loadPokemonData(id);
    renderDetail(id);
  } catch(e) {
    det.innerHTML = `<div class="detail-placeholder"><div class="placeholder-icon">⚠️</div><div class="placeholder-text">Feil: ${e.message}</div></div>`;
    console.error('selectPokemon error:', e);
  }
}

async function loadPokemonData(id) {
  if (cache[id]?.poke) return;
  const basic = allPokemon.find(p => p.id === id);

  if (window.POKEMON_DB && basic) {
    const poke = {
      id: basic.id, name: basic.name,
      types: basic.types.map(t => ({ type: { name: t } })),
      stats: Object.entries(basic.stats).map(([name, base_stat]) => ({ stat: { name }, base_stat })),
      abilities: (basic.abilities || []).map(a => ({ ability: { name: a.name }, is_hidden: a.hidden })),
      moves: (basic.moves || []).map(m => ({ move: { name: m } })),
      sprites: {
        front_default: basic.sprite || spriteUrl(id),
        front_shiny:   basic.spriteShiny || shinyUrl(id),
        other: { 'official-artwork': { front_default: basic.officialArt || officialArtUrl(id) } }
      },
      height: basic.height, weight: basic.weight
    };
    // Build synthetic species from v3 DB fields
    const species = {
      flavor_text_entries: basic.flavor ? [{ language: { name: 'en' }, flavor_text: basic.flavor }] : [],
      egg_groups: (basic.eggGroups || []).map(n => ({ name: n })),
      growth_rate: basic.growthRate ? { name: basic.growthRate } : null,
      capture_rate: basic.captureRate ?? null,
      base_happiness: basic.baseHappiness ?? null,
      is_legendary: basic.isLegendary || false,
      is_mythical: basic.isMythical || false,
      generation: basic.generation ? { name: basic.generation } : null,
    };
    // Build forms from varieties (v3 DB has formData inline)
    const formData = { [id]: poke };
    const forms = (basic.varieties || []).map(v => {
      const fd = v.formData;
      if (fd && !v.isDefault) {
        formData[fd.id] = {
          id: fd.id, name: fd.name,
          types: fd.types.map(t => ({ type: { name: t } })),
          stats: Object.entries(fd.stats).map(([name, base_stat]) => ({ stat: { name }, base_stat })),
          abilities: (fd.abilities || []).map(a => ({ ability: { name: a.name }, is_hidden: a.hidden })),
          moves: poke.moves,
          sprites: {
            front_default: fd.sprite || spriteUrl(fd.id),
            front_shiny:   fd.spriteShiny || shinyUrl(fd.id),
            other: { 'official-artwork': { front_default: fd.officialArt || officialArtUrl(fd.id) } }
          },
          height: fd.height, weight: fd.weight
        };
      }
      return { name: v.name, url: fd?.id ? `https://pokeapi.co/api/v2/pokemon/${fd.id}` : '', isDefault: v.isDefault, preloadedId: fd?.id };
    });
    cache[id] = { poke, species, forms, formData, evoChain: basic.evoChain || null };
    return;
  }

  // Online fallback
  try {
    const sUrl = basic?.speciesUrl || `https://pokeapi.co/api/v2/pokemon-species/${id}`;
    const [poke, species] = await Promise.all([
      fetch(`https://pokeapi.co/api/v2/pokemon/${id}`).then(r=>r.json()),
      fetch(sUrl).then(r=>r.json()).catch(()=>null)
    ]);
    if (basic && !basic.moves?.length) basic.moves = poke.moves.map(m => m.move.name);
    const forms = species?.varieties?.map(v => ({name:v.pokemon.name, url:v.pokemon.url, isDefault:v.is_default})) || [];
    cache[id] = { poke, species, forms, formData: { [id]: poke }, evoChain: null };
  } catch(e) { console.error(e); }
}


async function switchForm(formUrl, formName, preloadedId) {
  // Use preloaded form data from DB if available
  if (preloadedId && cache[selectedId]?.formData[preloadedId]) {
    selectedFormId = preloadedId;
    renderDetail(selectedId);
    return;
  }
  // Fallback: fetch from API
  try {
    const url = formUrl || `https://pokeapi.co/api/v2/pokemon/${formName}`;
    const res = await fetch(url);
    const formPoke = await res.json();
    const formId = formPoke.id;
    if (cache[selectedId]) cache[selectedId].formData[formId] = formPoke;
    selectedFormId = formId;
    renderDetail(selectedId);
  } catch(e) { console.error('Could not load form:', e); }
}

// =============================================
// === TEAM FIT ANALYSIS ===
// Returns an object describing how a pokemon fits the current team
function analyzeTeamFit(candidateTypes, candidateId) {
  if (team.length === 0) return null;

  // Current team weaknesses (net, counting each pokemon once)
  const teamWeakMap = {}; // type -> list of pokemon names weak to it
  team.forEach(p => {
    const eff = getTypeEffectiveness(p.types);
    Object.entries(eff).forEach(([t,v]) => {
      if (v >= 2) { if (!teamWeakMap[t]) teamWeakMap[t] = []; teamWeakMap[t].push(formatName(p.name)); }
    });
  });

  // Candidate's defensive profile
  const candEff = getTypeEffectiveness(candidateTypes);
  const candWeaknesses = Object.entries(candEff).filter(([,v])=>v>=2).map(([t])=>t);
  const candResistances = Object.entries(candEff).filter(([,v])=>v<=0.5).map(([t])=>t);
  const candImmunities = Object.entries(candEff).filter(([,v])=>v===0).map(([t])=>t);

  // Weaknesses the candidate COVERS (resists/immune) that the team currently has
  const weaknessesCovered = Object.keys(teamWeakMap).filter(t => candResistances.includes(t) || candImmunities.includes(t));
  // Weaknesses the candidate SHARES with the team
  const weaknessesShared = candWeaknesses.filter(t => teamWeakMap[t]);
  // New weaknesses the candidate brings that team doesn't already have
  const newWeaknesses = candWeaknesses.filter(t => !teamWeakMap[t]);
  // Type overlap (already in team)
  const teamTypes = [...new Set(team.flatMap(p => p.types))];
  const typeOverlap = candidateTypes.filter(t => teamTypes.includes(t));
  const newTypes = candidateTypes.filter(t => !teamTypes.includes(t));
  // Already in team?
  const alreadyInTeam = team.some(p => p.id === candidateId);

  // Score: +3 per weakness covered, -2 per shared weakness, -1 per new weakness, +1 per new type
  let score = weaknessesCovered.length * 3 - weaknessesShared.length * 2 - newWeaknesses.length * 0.5 + newTypes.length;
  let fitLabel, fitColor;
  if (alreadyInTeam) { fitLabel = 'I teamet'; fitColor = '#6c63ff'; }
  else if (team.length >= 6) { fitLabel = 'Teamet er fullt'; fitColor = '#555e78'; }
  else if (score >= 4) { fitLabel = 'Utmerket tilpasning ✦'; fitColor = '#4ade80'; }
  else if (score >= 2) { fitLabel = 'God tilpasning'; fitColor = '#86efac'; }
  else if (score >= 0) { fitLabel = 'Nøytral'; fitColor = '#fbbf24'; }
  else { fitLabel = 'Svak tilpasning'; fitColor = '#f87171'; }

  return { weaknessesCovered, weaknessesShared, newWeaknesses, newTypes, typeOverlap, teamWeakMap, score, fitLabel, fitColor, alreadyInTeam };
}

function renderTeamFitBox(fit, originalId) {
  if (!fit) return '';
  const { weaknessesCovered, weaknessesShared, newWeaknesses, newTypes, typeOverlap, fitLabel, fitColor, alreadyInTeam } = fit;
  return `
    <div class="team-fit-box">
      <div class="fit-header">
        <span class="fit-title">🧩 Passer inn i teamet?</span>
        <span class="fit-label" style="color:${fitColor}">${fitLabel}</span>
      </div>
      ${weaknessesCovered.length ? `
        <div class="fit-row fit-good">
          <span class="fit-icon">🛡️</span>
          <span><strong>Dekker teamets svakheter mot:</strong> ${weaknessesCovered.map(t=>`<span class="type-chip t-${t}" style="color:white;font-size:10px;padding:2px 7px">${t}</span>`).join(' ')}</span>
        </div>` : ''}
      ${newTypes.length ? `
        <div class="fit-row fit-good">
          <span class="fit-icon">✨</span>
          <span><strong>Nye typer til teamet:</strong> ${newTypes.map(t=>`<span class="type-chip t-${t}" style="color:white;font-size:10px;padding:2px 7px">${t}</span>`).join(' ')}</span>
        </div>` : ''}
      ${weaknessesShared.length ? `
        <div class="fit-row fit-bad">
          <span class="fit-icon">⚠️</span>
          <span><strong>Deler svakheter med teamet mot:</strong> ${weaknessesShared.map(t=>`<span class="type-chip t-${t}" style="color:white;font-size:10px;padding:2px 7px">${t}</span>`).join(' ')}</span>
        </div>` : ''}
      ${newWeaknesses.length ? `
        <div class="fit-row fit-warn">
          <span class="fit-icon">➕</span>
          <span><strong>Nye svakheter den bringer:</strong> ${newWeaknesses.map(t=>`<span class="type-chip t-${t}" style="color:white;font-size:10px;padding:2px 7px">${t}</span>`).join(' ')}</span>
        </div>` : ''}
      ${typeOverlap.length && !newTypes.length ? `
        <div class="fit-row fit-warn">
          <span class="fit-icon">🔄</span>
          <span><strong>Overlapper typer med teamet:</strong> ${typeOverlap.map(t=>`<span class="type-chip t-${t}" style="color:white;font-size:10px;padding:2px 7px">${t}</span>`).join(' ')}</span>
        </div>` : ''}
      ${!weaknessesCovered.length && !newTypes.length && !weaknessesShared.length && !newWeaknesses.length ? `
        <div class="fit-row"><span class="fit-icon">ℹ️</span><span>Legg til Pokémon i teamet for å se synergi-analyse</span></div>` : ''}
    </div>
  `;
}
// =============================================


// === EGG MOVES HELPER ===
function buildEggMovesHtml(pokemonId) {
  try {
    if (typeof POKEROGUE_EGG_MOVES === 'undefined' || !POKEROGUE_EGG_MOVES) return '';
    const eggs = POKEROGUE_EGG_MOVES[pokemonId];
    if (!eggs) return '';
    const common = (eggs.common || []);
    const rare   = (eggs.rare   || []);
    if (!common.length && !rare.length) return '';
    let html = '<div class="section-title" style="margin-top:18px">🥚 Pokérogue Egg Moves</div>';
    html += '<div class="egg-moves-note">Lærbare via egg-drops i Pokérogue – ikke i standard Pokédex</div>';
    html += '<div class="egg-moves-grid">';
    common.forEach(m => {
      html += '<span class="egg-move-chip egg-common" onclick="loadMoveDetail(\"' + m + '\", -1, ' + pokemonId + ')">🥚 ' + formatName(m) + '</span>';
    });
    rare.forEach(m => {
      html += '<span class="egg-move-chip egg-rare" onclick="loadMoveDetail(\"' + m + '\", -1, ' + pokemonId + ')">✨ ' + formatName(m) + ' (Rare)</span>';
    });
    html += '</div>';
    return html;
  } catch(e) { return ''; }
}

// === RENDER DETAIL ===
function renderDetail(originalId) {
  const cached = cache[originalId];
  if (!cached) { console.error('No cache for', originalId); return; }
  const poke = cached.formData[selectedFormId] || cached.poke;
  const species = cached.species;
  const forms = cached.forms || [];
  const evoChain = cached.evoChain || null;
  const basic = allPokemon.find(p => p.id === originalId);
  const types = poke.types.map(t => t.type.name);
  const eff = getTypeEffectiveness(types);
  const weaknesses = Object.entries(eff).filter(([,v])=>v>=2).sort((a,b)=>b[1]-a[1]);
  const resistances = Object.entries(eff).filter(([,v])=>v>0&&v<1);
  const immunities = Object.entries(eff).filter(([,v])=>v===0);
  const flavorEntries = species?.flavor_text_entries?.filter(e => e.language.name === 'en') || [];
  const flavor = flavorEntries.length ? flavorEntries[flavorEntries.length-1].flavor_text.replace(/\f|\n/g,' ') : '';
  const abilities = poke.abilities.map(a => ({name: a.ability.name, hidden: a.is_hidden}));
  const myMoves = poke.moves.map(m => m.move.name);
  const atk = poke.stats.find(s=>s.stat.name==='attack')?.base_stat||0;
  const spa = poke.stats.find(s=>s.stat.name==='special-attack')?.base_stat||0;
  const spd = poke.stats.find(s=>s.stat.name==='speed')?.base_stat||0;
  const hp = poke.stats.find(s=>s.stat.name==='hp')?.base_stat||0;
  const def = poke.stats.find(s=>s.stat.name==='defense')?.base_stat||0;
  const spdef = poke.stats.find(s=>s.stat.name==='special-defense')?.base_stat||0;
  const bst = atk+spa+spd+hp+def+spdef;
  let role = 'breaker', itemTip = ITEM_TIPS.slow_power;
  if ((hp+def+spdef) > (atk+spa)*1.5) { role='wall'; itemTip=ITEM_TIPS.bulk; }
  else if (spd >= 100 && (atk+spa)/2 >= 90) { role='sweeper'; itemTip=ITEM_TIPS.fast; }
  else if (spd >= 85) { role='pivot'; itemTip=ITEM_TIPS.pivot; }
  else if (myMoves.some(m => META_MOVES.status.includes(m))) { role='support'; itemTip=ITEM_TIPS.setup; }
  const tips = ROLE_TIPS[role];
  // inTeam is true if the base OR the currently viewed form is in the team
  const currentFormId = selectedFormId === originalId ? originalId : selectedFormId;
  const inTeam = team.some(t => t.id === originalId || t.id === currentFormId);
  const teamEntryId = inTeam ? (team.find(t => t.id === currentFormId)?.id || team.find(t => t.id === originalId)?.id) : null;

  // Build list of team members that can be replaced by current pokemon/form
  const replaceableUnique = (function() {
    const found = [];
    const seen = new Set();
    const viewingFormId = selectedFormId;
    const viewingName = poke.name.toLowerCase(); // current form name
    const baseName = basic ? basic.name.toLowerCase() : viewingName;

    team.forEach(t => {
      if (seen.has(t.id)) return;
      const tName = t.name.toLowerCase();

      // 1. Skip if already viewing this exact pokemon/form
      if (t.id === viewingFormId) return;

      // 2. Evo chain: team member is in same evo family
      if (evoChain && Array.isArray(evoChain)) {
        const allEvoIds = new Set(evoChain.flat().map(e => e.id));
        if (allEvoIds.has(t.id)) { found.push(t); seen.add(t.id); return; }
      }

      // 3. Name prefix: viewing "charizard-mega-x", team has "charizard"
      if (viewingName.startsWith(tName + '-')) { found.push(t); seen.add(t.id); return; }

      // 4. Name prefix reversed: viewing "charizard", team has "charizard-mega-x"
      if (tName.startsWith(baseName + '-')) { found.push(t); seen.add(t.id); return; }

      // 5. Same base ID: form vs base (e.g. viewing form selectedFormId=10091, team has id=6)
      if (t.id === originalId && viewingFormId !== originalId) { found.push(t); seen.add(t.id); return; }

      // 6. Preloaded form: team member is a form of current base
      if (forms.some(f => f.preloadedId === t.id)) { found.push(t); seen.add(t.id); return; }
    });

    return found;
  })();

  const statOrder = ['hp','attack','defense','special-attack','special-defense','speed'];
  const statLabels = { hp:'HP', attack:'Atk', defense:'Def', 'special-attack':'SpA', 'special-defense':'SpD', speed:'Spe' };
  const frontSprite = poke.sprites.front_default || basic?.sprite || '';
  const shinySprite = poke.sprites.front_shiny || '';
  const officialArt = poke.sprites.other?.['official-artwork']?.front_default || '';

  // Include Pokérogue egg moves in the move pool
  const eggMoveData = (typeof POKEROGUE_EGG_MOVES !== 'undefined' && POKEROGUE_EGG_MOVES) ? (POKEROGUE_EGG_MOVES[originalId] || null) : null;
  const allEggMoves = eggMoveData ? [...(eggMoveData.common||[]), ...(eggMoveData.rare||[])] : [];
  // Combine standard moves with egg moves for suggestion purposes
  const allAvailableMoves = [...new Set([...myMoves, ...allEggMoves])];

  const physMoves = META_MOVES.physical.filter(m => allAvailableMoves.includes(m)).slice(0,2);
  const specMoves = META_MOVES.special.filter(m => allAvailableMoves.includes(m)).slice(0,2);
  const statMoves = META_MOVES.status.filter(m => allAvailableMoves.includes(m)).slice(0,1);
  const covMoves = META_MOVES.coverage.filter(m => allAvailableMoves.includes(m) && ![...physMoves,...specMoves].includes(m)).slice(0,1);
  let suggestedMoves = [...physMoves, ...specMoves, ...statMoves, ...covMoves].slice(0,4);
  if (suggestedMoves.length < 4) {
    const extras = META_MOVES.priority.filter(m => myMoves.includes(m) && !suggestedMoves.includes(m));
    suggestedMoves = [...suggestedMoves, ...extras].slice(0,4);
  }
  if (suggestedMoves.length === 0) suggestedMoves = myMoves.slice(0,4);

  // Use curated Pokérogue moveset if available, filtered to what this pokemon can actually learn
  const curated = POKEROGUE_MOVESETS[originalId];
  if (curated) {
    const curatedFiltered = curated.moves.map(([m]) => m).filter(m => myMoves.includes(m));
    if (curatedFiltered.length >= 2) suggestedMoves = curatedFiltered.slice(0,4);
  } else {
    // Fallback: use type-meta moves
    const typeMeta = TYPE_META_MOVES[types[0]];
    if (typeMeta) {
      const typeFiltered = typeMeta.best.filter(m => myMoves.includes(m));
      if (typeFiltered.length >= 2) suggestedMoves = typeFiltered.slice(0,4);
    }
  }
  if (!customMoveset[originalId]) customMoveset[originalId] = [...suggestedMoves, null, null, null, null].slice(0,4);
  const currentMoveset = customMoveset[originalId];

  // Team fit analysis
  const fit = analyzeTeamFit(types, originalId);

  const det = document.getElementById('pokemon-detail');
  det.innerHTML = `
    <div class="detail-header">
      <div class="detail-sprites">
        <div class="detail-sprite-wrap">
          <img class="detail-sprite" id="main-sprite" src="${officialArt || frontSprite}" alt="${poke.name}">
        </div>
        <div class="sprite-toggles">
          ${frontSprite ? `<img class="sprite-thumb" src="${frontSprite}" onclick="document.getElementById('main-sprite').src='${officialArt||frontSprite}'" title="Normal" alt="Normal">` : ''}
          ${shinySprite ? `<img class="sprite-thumb" src="${shinySprite}" onclick="document.getElementById('main-sprite').src='${shinySprite}'" title="Shiny ✨" alt="Shiny">` : ''}
        </div>
      </div>
      <div class="detail-info">
        <div class="detail-id">#${String(poke.id).padStart(4,'0')} · BST ${bst}</div>
        <div class="detail-name">${formatName(poke.name)}</div>
        <div class="type-chips">${types.map(t => `<span class="type-chip t-${t}">${t}</span>`).join('')}</div>
        <div class="detail-meta-row">
          <span class="meta-pill">📏 ${(poke.height/10).toFixed(1)}m</span>
          <span class="meta-pill">⚖️ ${(poke.weight/10).toFixed(1)}kg</span>
          <span class="meta-pill role-pill">${role}</span>
        </div>
        ${flavor ? `<div class="detail-desc">${flavor}</div>` : ''}
      </div>
    </div>

    ${renderTeamFitBox(fit, originalId)}

    ${forms.length > 1 ? `
    <div class="forms-row">
      <div class="forms-label">Varianter / Former:</div>
      <div class="forms-chips">
        ${forms.map(f => `<button class="form-chip ${f.name === poke.name ? 'active' : ''}" onclick="switchForm('${f.url}', '${f.name}', ${f.preloadedId||'null'})">${formatName(f.name)}</button>`).join('')}
      </div>
    </div>` : ''}

    <div class="detail-tabs">
      <button class="dtab ${activeDetailTab==='info'?'active':''}" onclick="switchDetailTab('info')">📊 Info</button>
      <button class="dtab ${activeDetailTab==='moves'?'active':''}" onclick="switchDetailTab('moves')">⚔️ Trekk</button>
      <button class="dtab ${activeDetailTab==='matchups'?'active':''}" onclick="switchDetailTab('matchups')">🔥 Matchups</button>
      <button class="dtab ${activeDetailTab==='tips'?'active':''}" onclick="switchDetailTab('tips')">💡 Tips</button>
    </div>

    <div id="detail-tab-content">
      ${renderTabContent(activeDetailTab, { poke, species, types, weaknesses, resistances, immunities, abilities, myMoves, currentMoveset, suggestedMoves, statOrder, statLabels, bst, role, itemTip, tips, originalId, curated, evoChain, forms })}
    </div>

    ${(function() {
      if (inTeam) {
        const inTeamEntry = team.find(t => t.id === currentFormId || t.id === originalId);
        const label = inTeamEntry ? '✓ ' + formatName(inTeamEntry.name) + ' er i teamet' : '✓ Allerede i teamet';
        return '<button class="add-team-btn in-team" disabled>' + label + '</button>';
      }
      const viewingForm = selectedFormId !== originalId;
      const formName = viewingForm && cache[originalId]?.formData?.[selectedFormId]
        ? formatName(cache[originalId].formData[selectedFormId].name)
        : null;
      const btnLabel = formName ? '+ Legg til ' + formName : '+ Legg til i team';
      return '<button class="add-team-btn" id="detail-add-btn" onclick="addToTeam(' + originalId + ')">' + btnLabel + '</button>';
    })()}
    ${replaceableUnique.length > 0 ? `
    <div class="replace-section">
      <div class="replace-label">↔️ Erstatt i teamet:</div>
      <div class="replace-btns">
        ${replaceableUnique.map(r => `
          <button class="replace-btn" onclick="replacePokemonInTeam(${r.id}, ${originalId})">
            <img src="${r.sprite || spriteUrl(r.id)}" alt="${r.name}" onerror="this.src='${spriteUrl(r.id)}'">
            <span>${formatName(r.name)} → ${formatName(poke.name)}</span>
          </button>
        `).join('')}
      </div>
    </div>` : ''}
  `;
}

function renderTabContent(tab, d) {
  const { poke, species, types, weaknesses, resistances, immunities, abilities, myMoves, currentMoveset, suggestedMoves, statOrder, statLabels, bst, role, itemTip, tips, originalId, curated, evoChain, forms } = d;

  if (tab === 'info') {
    const eggGroups = species?.egg_groups?.map(e=>formatName(e.name)).join(', ') || '—';
    const growthRate = formatName(species?.growth_rate?.name || '—');
    const captureRate = species?.capture_rate ?? '—';
    const baseHappy = species?.base_happiness ?? '—';
    const legendary = species?.is_legendary || species?.is_mythical;
    const gen = species?.generation?.name ? formatName(species.generation.name) : '—';
    return `
      <div class="section-title">Base Stats</div>
      <div class="stat-list">
        ${statOrder.map(sn => {
          const val = poke.stats.find(s=>s.stat.name===sn)?.base_stat||0;
          return `<div class="stat-row">
            <span class="stat-name">${statLabels[sn]}</span>
            <div class="stat-bar-bg"><div class="stat-bar" style="width:${Math.min(100,val/255*100)}%;background:${statColor(val)}"></div></div>
            <span class="stat-val" style="color:${statColor(val)}">${val}</span>
          </div>`;
        }).join('')}
        <div class="stat-row">
          <span class="stat-name" style="font-weight:700">Total</span>
          <div class="stat-bar-bg"><div class="stat-bar" style="width:${Math.min(100,bst/780*100)}%;background:#6c63ff"></div></div>
          <span class="stat-val" style="color:#6c63ff;font-weight:700">${bst}</span>
        </div>
      </div>
      <div class="section-title">Abilities</div>
      <div class="ability-list">
        ${abilities.map(a => `
          <div class="ability-card">
            <div class="ability-name">${formatName(a.name)}${a.hidden ? ' <span class="hidden-badge">Skjult ability</span>' : ''}</div>
            <div class="ability-desc" id="ab-${a.name.replace(/-/g,'_')}">
              <span class="ability-load-btn" onclick="loadAbility('${a.name}', '${a.name.replace(/-/g,'_')}')">Klikk for å laste beskrivelse ▾</span>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="section-title">Pokémon-info</div>
      <div class="info-grid">
        ${legendary ? '<div class="info-cell legendary-badge">⭐ Legendary / Mythical</div>' : ''}
        <div class="info-cell"><span class="info-label">Generasjon</span><span class="info-val">${gen}</span></div>
        <div class="info-cell"><span class="info-label">Egg-grupper</span><span class="info-val">${eggGroups}</span></div>
        <div class="info-cell"><span class="info-label">Veksthastighet</span><span class="info-val">${growthRate}</span></div>
        <div class="info-cell"><span class="info-label">Fangst-rate</span><span class="info-val">${captureRate}</span></div>
        <div class="info-cell"><span class="info-label">Base lykke</span><span class="info-val">${baseHappy}</span></div>
      </div>
      ${renderEvoChain(evoChain, poke.id)}
    `;
  }

  if (tab === 'moves') {
    return `
      <div class="section-title">🎮 Ditt moveset (klikk for å endre)</div>
      <div class="moveset-builder">
        ${[0,1,2,3].map(slot => {
          const moveName = currentMoveset[slot] || null;
          return `<div class="moveset-slot" onclick="openMoveSelector(${slot}, ${originalId})">
            <div class="slot-num">Trekk ${slot+1}</div>
            ${moveName
              ? `<div class="moveset-move">
                  <span class="ms-name">${formatName(moveName)}</span>
                  <span class="ms-info-btn" onclick="event.stopPropagation();loadMoveDetail('${moveName}', ${slot}, ${originalId})">ℹ️</span>
                </div>`
              : `<div class="moveset-empty">+ Velg trekk</div>`}
          </div>`;
        }).join('')}
      </div>
      <div id="move-detail-panel" class="move-detail-panel" style="display:none"></div>
      <div class="section-title" style="margin-top:18px">⭐ Anbefalte trekk (Pokérogue meta)</div>
      ${curated ? `<div class="curated-note">📌 Kuratert spesifikt for ${formatName(poke.name)}</div>` : `<div class="curated-note">📊 Basert på ${formatName(types[0])}-type meta</div>`}
      <div class="move-grid">
        ${suggestedMoves.map(m => {
          const reason = curated?.moves?.find(([mn])=>mn===m)?.[1] || TYPE_META_MOVES[types[0]]?.best?.includes(m) && 'God match for '+types[0]+'-type' || '';
          return `<div class="move-card" onclick="loadMoveDetail('${m}', -1, ${originalId})">
            <div class="move-name">${formatName(m)}</div>
            ${reason ? `<div class="move-reason">${reason}</div>` : ''}
            <div class="move-tip">Klikk for full info · Sett i slot</div>
          </div>`;
        }).join('')}
      </div>
      ${buildEggMovesHtml(originalId)}

      <div class="section-title" style="margin-top:18px">📚 Alle trekk (${myMoves.length}) – klikk for info</div>
      <div class="moves-search-wrap">
        <input type="text" class="moves-filter-input" id="moves-filter" placeholder="Filtrer trekk..." oninput="filterAllMoves(this.value, '${originalId}')">
      </div>
      <div class="all-moves-grid" id="all-moves-grid-${originalId}">
        ${myMoves.map(m => `<span class="all-move-chip" onclick="loadMoveDetail('${m}', -1, ${originalId})">${formatName(m)}</span>`).join('')}
      </div>
      <div id="move-selector-modal" class="move-selector-modal" style="display:none">
        <div class="move-selector-inner">
          <div class="move-sel-header">
            <span>Velg trekk for slot <span id="sel-slot-num">1</span></span>
            <button class="move-sel-close" onclick="closeMoveSelector()">✕</button>
          </div>
          <input type="text" id="move-search" placeholder="Søk trekk..." oninput="filterMoves(this.value, ${originalId})" autocomplete="off">
          <div class="move-sel-list" id="move-sel-list">
            ${myMoves.map(m => `<div class="move-sel-item" onclick="selectMoveForSlot('${m}', ${originalId})">${formatName(m)}</div>`).join('')}
          </div>
        </div>
      </div>
    `;
  }

  if (tab === 'matchups') {
    return `
      ${weaknesses.length ? `
      <div class="section-title">⚠️ Svakheter (tar mer skade)</div>
      <div class="matchup-detail-grid">
        ${weaknesses.map(([t,v]) => `<div class="matchup-detail-cell t-${t}">
          <div class="matchup-mult">${v}×</div><div class="matchup-type">${t}</div>
        </div>`).join('')}
      </div>` : '<p style="color:var(--text2);font-size:13px;margin:10px 0">Ingen svakheter!</p>'}
      ${resistances.length ? `
      <div class="section-title">🛡️ Resistanser</div>
      <div class="matchup-detail-grid">
        ${resistances.map(([t,v]) => `<div class="matchup-detail-cell resist">
          <div class="matchup-mult">${v}×</div><div class="matchup-type">${t}</div>
        </div>`).join('')}
      </div>` : ''}
      ${immunities.length ? `
      <div class="section-title">✨ Immuniteter</div>
      <div class="matchup-detail-grid">
        ${immunities.map(([t]) => `<div class="matchup-detail-cell immune">
          <div class="matchup-mult">0×</div><div class="matchup-type">${t}</div>
        </div>`).join('')}
      </div>` : ''}
      <div class="section-title">🗡️ STAB offensiv dekning</div>
      ${types.map(t => `
        <div class="stab-row">
          <span class="type-chip t-${t}" style="color:white">${t} STAB 1.5×</span>
          <div class="stab-eff">Effektivt mot: ${Object.entries(TYPE_CHART[t]||{}).filter(([,v])=>v>=2).map(([e])=>`<span class="stab-target">${e}</span>`).join(' ') || '—'}</div>
        </div>
      `).join('')}
    `;
  }

  if (tab === 'tips') {
    const pokeTips = getPokemonSpecificTips(originalId, poke, types, role, abilities, myMoves, bst);
    return `
      <div class="section-title">Rolle: ${pokeTips.roleLabel}</div>
      <div class="tips-box">
        <div class="tip-item">💼 Item: <strong>${pokeTips.itemTip}</strong></div>
        ${pokeTips.roleTips.map(t => `<div class="tip-item">${t}</div>`).join('')}
      </div>

      ${pokeTips.pokemonNote ? `
      <div class="section-title">Om ${formatName(poke.name)} i Pokérogue</div>
      <div class="tips-box" style="border-left-color:var(--yellow)">
        <div class="tip-item" style="color:var(--text)">${pokeTips.pokemonNote}</div>
      </div>` : ''}

      <div class="section-title">Abilities – hva de gjør</div>
      <div class="tips-box">
        ${pokeTips.abilityTips.map(a => `<div class="tip-item">${a}</div>`).join('')}
      </div>

      <div class="section-title">Styrker og svakheter i Pokérogue</div>
      <div class="tips-box">
        ${pokeTips.statNotes.map(s => `<div class="tip-item">${s}</div>`).join('')}
      </div>

      <div class="section-title">Team-synergi</div>
      <div class="tips-box synergy-box">
        ${getSynergyTips(types).map(s => `<div class="tip-item">${s}</div>`).join('')}
      </div>
    `;
  }
  return '';
}

function switchDetailTab(tab) {
  activeDetailTab = tab;
  renderDetail(selectedId);
}

// === ABILITY LOADING ===
async function loadAbility(abilityName, elemId) {
  const el = document.getElementById('ab-'+elemId);
  if (!el) return;
  el.innerHTML = '<em style="color:var(--text3)">Laster...</em>';
  try {
    if (!abilityCache[abilityName]) {
      const res = await fetch(`https://pokeapi.co/api/v2/ability/${abilityName}`);
      abilityCache[abilityName] = await res.json();
    }
    const data = abilityCache[abilityName];
    const effect = data.effect_entries?.find(e => e.language.name === 'en')?.short_effect
                || data.flavor_text_entries?.find(e => e.language.name === 'en')?.flavor_text
                || 'Ingen beskrivelse tilgjengelig';
    el.innerHTML = `<span class="ability-effect-text">${effect}</span>`;
  } catch { el.innerHTML = '<span style="color:var(--text3)">Kunne ikke laste</span>'; }
}

// === MOVE DETAIL LOADING ===
async function loadMoveDetail(moveName, slot, pokemonId) {
  const panel = document.getElementById('move-detail-panel');
  if (!panel) return;
  panel.style.display = 'block';
  panel.innerHTML = '<em style="color:var(--text3);font-size:13px">Laster trekk-info...</em>';
  try {
    if (!moveCache[moveName]) {
      const res = await fetch(`https://pokeapi.co/api/v2/move/${moveName}`).catch(() => null);
      if (res && res.ok) moveCache[moveName] = await res.json();
    }
    // If not in cache (e.g. egg move offline), show minimal info with slot buttons
    if (!moveCache[moveName]) {
      const isEgg = (typeof POKEROGUE_EGG_MOVES !== 'undefined') &&
        Object.values(POKEROGUE_EGG_MOVES || {}).some(e =>
          (e.common||[]).includes(moveName) || (e.rare||[]).includes(moveName)
        );
      panel.innerHTML = `
        <div class="move-detail-card">
          <div class="move-detail-header">
            <span class="move-detail-name">${formatName(moveName)}${isEgg ? ' 🥚' : ''}</span>
            <button onclick="document.getElementById('move-detail-panel').style.display='none'" class="move-close-btn">✕</button>
          </div>
          <div class="move-detail-effect" style="color:var(--text3)">${isEgg ? 'Pokérogue Egg Move – full info ikke tilgjengelig offline' : 'Offline – full info ikke tilgjengelig'}</div>
          <div class="move-slot-picker">
            <span style="font-size:12px;color:var(--text2)">Sett i slot:</span>
            ${[0,1,2,3].map(s => `<button class="slot-pick-btn" onclick="assignMove('${moveName}', ${s}, ${pokemonId})">${s+1}</button>`).join('')}
          </div>
        </div>`;
      return;
    }
    const m = moveCache[moveName];
    const effectEntry = m.effect_entries?.find(e => e.language.name === 'en');
    const flavorEntry = m.flavor_text_entries?.find(e => e.language.name === 'en');
    const effect = (effectEntry?.short_effect || flavorEntry?.flavor_text || '—').replace('$effect_chance', m.effect_chance || '');
    const moveType = m.type?.name || '—';
    const dmgClass = m.damage_class?.name || '—';
    const power = m.power || '—';
    const acc = m.accuracy ? m.accuracy + '%' : '—';
    const pp = m.pp || '—';
    const priority = m.priority || 0;
    const dmgIcon = dmgClass === 'physical' ? '⚔️ Fysisk' : dmgClass === 'special' ? '✨ Spesiell' : '🔧 Status';
    panel.innerHTML = `
      <div class="move-detail-card">
        <div class="move-detail-header">
          <span class="move-detail-name">${formatName(moveName)}</span>
          <button onclick="document.getElementById('move-detail-panel').style.display='none'" class="move-close-btn">✕</button>
        </div>
        <div class="move-detail-stats">
          <span class="type-chip t-${moveType}" style="color:white">${moveType}</span>
          <span class="meta-pill">${dmgIcon}</span>
          <span class="meta-pill">💥 ${power}</span>
          <span class="meta-pill">🎯 ${acc}</span>
          <span class="meta-pill">PP ${pp}</span>
          ${priority !== 0 ? `<span class="meta-pill" style="color:${priority>0?'var(--green)':'var(--red)'}">Prioritet ${priority>0?'+':''}${priority}</span>` : ''}
        </div>
        <div class="move-detail-effect">${effect}</div>
        ${slot >= 0
          ? `<button class="use-move-btn" onclick="assignMove('${moveName}', ${slot}, ${pokemonId})">→ Sett i slot ${slot+1}</button>`
          : `<div class="move-slot-picker">
              <span style="font-size:12px;color:var(--text2)">Sett i slot:</span>
              ${[0,1,2,3].map(s => `<button class="slot-pick-btn" onclick="assignMove('${moveName}', ${s}, ${pokemonId})">${s+1}</button>`).join('')}
            </div>`
        }
      </div>
    `;
  } catch { panel.innerHTML = '<span style="color:var(--text3)">Kunne ikke laste trekk-info</span>'; }
}

// === MOVE SELECTOR ===
function openMoveSelector(slot, pokemonId) {
  currentSlot = slot;
  const modal = document.getElementById('move-selector-modal');
  if (!modal) return;
  document.getElementById('sel-slot-num').textContent = slot + 1;
  const searchInput = document.getElementById('move-search');
  if (searchInput) searchInput.value = '';
  modal.style.display = 'flex';
  filterMoves('', pokemonId);
}

function closeMoveSelector() {
  const modal = document.getElementById('move-selector-modal');
  if (modal) modal.style.display = 'none';
}

function filterMoves(q, pokemonId) {
  const basic = allPokemon.find(p => p.id === pokemonId);
  if (!basic) return;
  const list = document.getElementById('move-sel-list');
  if (!list) return;

  // Combine standard moves with egg moves
  const eggMoves = (typeof POKEROGUE_EGG_MOVES !== 'undefined' && POKEROGUE_EGG_MOVES?.[pokemonId])
    ? [...(POKEROGUE_EGG_MOVES[pokemonId].common||[]), ...(POKEROGUE_EGG_MOVES[pokemonId].rare||[])]
    : [];
  const allMoves = [...new Set([...basic.moves, ...eggMoves])];

  const ql = q.toLowerCase();
  const filtered = q ? allMoves.filter(m => m.includes(ql)) : allMoves;

  list.innerHTML = filtered.slice(0, 400).map(m => {
    const isEggCommon = eggMoves.includes(m) && (POKEROGUE_EGG_MOVES?.[pokemonId]?.common||[]).includes(m);
    const isEggRare   = eggMoves.includes(m) && (POKEROGUE_EGG_MOVES?.[pokemonId]?.rare||[]).includes(m);
    const badge = isEggRare ? ' <span style="color:var(--yellow);font-size:10px">✨Rare</span>'
                : isEggCommon ? ' <span style="color:var(--accent);font-size:10px">🥚Egg</span>' : '';
    return `<div class="move-sel-item" onclick="selectMoveForSlot('${m}', ${pokemonId})">${formatName(m)}${badge}</div>`;
  }).join('');
}

function filterAllMoves(q, pokemonId) {
  const basic = allPokemon.find(p => p.id === parseInt(pokemonId));
  if (!basic) return;
  const grid = document.getElementById('all-moves-grid-' + pokemonId);
  if (!grid) return;
  const pid = parseInt(pokemonId);
  const eggMoves = (typeof POKEROGUE_EGG_MOVES !== 'undefined' && POKEROGUE_EGG_MOVES?.[pid])
    ? [...(POKEROGUE_EGG_MOVES[pid].common||[]), ...(POKEROGUE_EGG_MOVES[pid].rare||[])]
    : [];
  const allMoves = [...new Set([...basic.moves, ...eggMoves])];
  const filtered = q ? allMoves.filter(m => m.includes(q.toLowerCase())) : allMoves;
  grid.innerHTML = filtered.map(m => {
    const isEgg = eggMoves.includes(m);
    const cls = isEgg ? 'all-move-chip egg-chip' : 'all-move-chip';
    return `<span class="${cls}" onclick="loadMoveDetail('${m}', -1, ${pokemonId})">${formatName(m)}</span>`;
  }).join('');
}

function selectMoveForSlot(moveName, pokemonId) {
  if (!customMoveset[pokemonId]) customMoveset[pokemonId] = [null,null,null,null];
  customMoveset[pokemonId][currentSlot] = moveName;
  closeMoveSelector();
  renderDetail(pokemonId);
}

function assignMove(moveName, slot, pokemonId) {
  if (!customMoveset[pokemonId]) customMoveset[pokemonId] = [null,null,null,null];
  customMoveset[pokemonId][slot] = moveName;
  const panel = document.getElementById('move-detail-panel');
  if (panel) panel.style.display = 'none';
  renderDetail(pokemonId);
}

// === PER-POKEMON SPECIFIC TIPS ===
function getPokemonSpecificTips(id, poke, types, role, abilities, myMoves, bst) {
  const atk = poke.stats.find(s=>s.stat.name==='attack')?.base_stat||0;
  const spa = poke.stats.find(s=>s.stat.name==='special-attack')?.base_stat||0;
  const spd = poke.stats.find(s=>s.stat.name==='speed')?.base_stat||0;
  const hp  = poke.stats.find(s=>s.stat.name==='hp')?.base_stat||0;
  const def = poke.stats.find(s=>s.stat.name==='defense')?.base_stat||0;
  const spdef = poke.stats.find(s=>s.stat.name==='special-defense')?.base_stat||0;
  const isPhysical = atk > spa;
  const isFast = spd >= 100;
  const isBulky = (hp + def + spdef) > 250;
  const isSetup = ['swords-dance','dragon-dance','nasty-plot','quiver-dance','calm-mind','bulk-up','coil'].some(m => myMoves.includes(m));
  const hasPriority = ['extreme-speed','mach-punch','bullet-punch','aqua-jet','sucker-punch','quick-attack','shadow-sneak','ice-shard'].some(m => myMoves.includes(m));
  const hasRecovery = ['recover','roost','wish','moonlight','morning-sun','synthesis','slack-off','soft-boiled'].some(m => myMoves.includes(m));
  const hasStatus = ['toxic','will-o-wisp','thunder-wave','spore','sleep-powder','stun-spore'].some(m => myMoves.includes(m));

  // Curated per-pokemon data
  const curated = POKEROGUE_MOVESETS[id];

  // Role label
  let roleLabel = role.charAt(0).toUpperCase() + role.slice(1);
  if (isPhysical && role === 'sweeper') roleLabel = 'Fysisk Sweeper';
  if (!isPhysical && role === 'sweeper') roleLabel = 'Special Sweeper';
  if (isBulky && hasRecovery) roleLabel = 'Bulky Wall';
  if (isBulky && hasStatus) roleLabel = 'Status Wall';

  // Item tip
  let itemTip = ITEM_TIPS.slow_power;
  if (role === 'wall' || isBulky) itemTip = hasRecovery ? 'Leftovers – gradvis helbredelse over hele runnet' : 'Assault Vest – +50% SpDef uten recovery';
  else if (isFast && isSetup) itemTip = 'Life Orb – +30% skade etter setup, perfekt combo';
  else if (isFast && !isSetup) itemTip = 'Choice Scarf – garanterer at du outspeeder selv raske bosser';
  else if (isPhysical && isSetup) itemTip = 'Life Orb – skalerbar skade etter Swords Dance';
  else if (!isPhysical && isSetup) itemTip = 'Life Orb – enorm SpAtk etter Nasty Plot';
  else if (hasPriority) itemTip = 'Choice Band / Life Orb – priority + boost = OHKO cleanup';
  else if (isPhysical) itemTip = 'Choice Band – maks fysisk skade';
  else itemTip = 'Choice Specs – maks special skade';

  // Role tips (stats-based, unique per pokemon)
  const roleTips = [];
  if (isSetup) roleTips.push(`Setup med ${isPhysical ? 'Swords Dance/Dragon Dance' : 'Nasty Plot/Calm Mind'} – i Pokérogue varer boost gjennom hele runnet`);
  if (hasPriority) roleTips.push(`Priority-trekk er din redning mot raske motstandere – bruk til cleanup på lav HP`);
  if (hasRecovery) roleTips.push(`Recovery-trekk gjør denne langtidsholdbar – ikke kast bort PP på usikre kamper`);
  if (hasStatus) roleTips.push(`Status-trekk (${types.includes('ghost')?'Will-O-Wisp':'Toxic/Thunder Wave'}) er spesielt effektivt mot tøffe bossere i Pokérogue`);
  if (isFast && !isSetup) roleTips.push(`${spd} Speed lar deg outspeede de fleste – kjem inn etter en KO og rens opp med STAB`);
  if (isBulky) roleTips.push(`${hp + def + spdef} total bulk – bruk som lead mot bossere for å absorbere slagene`);
  if (atk >= 120 || spa >= 120) roleTips.push(`Ekstremt høy ${isPhysical ? 'Atk' : 'SpAtk'} (${isPhysical ? atk : spa}) – kan OHKO mange ting uten setup`);
  if (spd <= 50) roleTips.push(`Lav Speed (${spd}) – bruk Trick Room eller pass på at du kommer inn trygt etter en bytt`);
  if (roleTips.length === 0) roleTips.push(`Solid allrounder med BST ${bst} – fungerer godt i de fleste lag-sammensetninger`);

  // Stat notes
  const statNotes = [];
  const statList = [
    { name: 'HP', val: hp }, { name: 'Atk', val: atk }, { name: 'Def', val: def },
    { name: 'SpAtk', val: spa }, { name: 'SpDef', val: spdef }, { name: 'Speed', val: spd }
  ];
  const best = statList.reduce((a,b) => a.val > b.val ? a : b);
  const worst = statList.reduce((a,b) => a.val < b.val ? a : b);
  statNotes.push(`Beste stat: ${best.name} (${best.val}) – bygg rundt dette`);
  statNotes.push(`Svakeste stat: ${worst.name} (${worst.val}) – unngå kampsituasjoner som treffer her`);
  if (types.length > 1) {
    const eff = getTypeEffectiveness(types);
    const quads = Object.entries(eff).filter(([,v])=>v>=4);
    if (quads.length) statNotes.push(`⚠️ 4× svakhet mot: ${quads.map(([t])=>t).join(', ')} – unngå disse for enhver pris`);
    const immune = Object.entries(eff).filter(([,v])=>v===0);
    if (immune.length) statNotes.push(`✨ Immun mot: ${immune.map(([t])=>t).join(', ')} – bruk dette for gratis byttemuligheter`);
  }

  // Ability tips
  const abilityTips = abilities.map(a => {
    const abilityNotes = {
      'intimidate': `${formatName(a.name)}: Senker motstanders Atk ved innbytte – veldig nyttig mot fysiske bosser`,
      'levitate': `${formatName(a.name)}: Immun mot Ground-angrep og Spikes – gratis switch-in mot Earthquake`,
      'speed-boost': `${formatName(a.name)}: Speed øker hver runde – etter 2-3 runder outspeeder du alt. S-TIER i Pokérogue`,
      'protean': `${formatName(a.name)}: Endrer type til trekkets type og gir STAB på ALT – gjør alle trekk 50% sterkere`,
      'adaptability': `${formatName(a.name)}: STAB-bonus øker fra 1.5× til 2× – alle STAB-trekk gjør dramatisk mer skade`,
      'multiscale': `${formatName(a.name)}: Halverer skade ved full HP – bygg rundt dette, hold HP oppe`,
      'technician': `${formatName(a.name)}: Svake trekk (≤60 power) får +50% – Bullet Punch/Mach Punch blir latterlig sterke`,
      'magic-bounce': `${formatName(a.name)}: Reflekterer status-moves tilbake – motstander kan ikke Toxic/Thunder Wave deg`,
      'regenerator': `${formatName(a.name)}: Gjenoppretter 33% HP ved utbytte – bytt ut og inn for gratis healing`,
      'drought': `${formatName(a.name)}: Setter sol – dobler Fire-moves og reduserer Water med 50%. Sett i team med sol-brukere`,
      'drizzle': `${formatName(a.name)}: Setter regn – dobler Water-moves. Sett i team med Swift Swim-Pokémon`,
      'sand-stream': `${formatName(a.name)}: Setter sandstorm – passiv SpDef-buff til Rock-types og skadefritt for Sand Force/Rush-Pokémon`,
      'chlorophyll': `${formatName(a.name)}: Dobler Speed i sol – noen av de raskeste runs er sol-teams med Chlorophyll-sweepere`,
      'swift-swim': `${formatName(a.name)}: Dobler Speed i regn – ekstremt kraftig i regn-team`,
      'huge-power': `${formatName(a.name)}: Dobler effektiv Atk – denne Pokémon slår like hardt som legendarer`,
      'cursed-body': `${formatName(a.name)}: 30% sjanse for å deaktivere trekket som skadet deg – kan låse motstanderens beste trekk`,
      'guts': `${formatName(a.name)}: +50% Atk når statused – bruk med Flame Orb for garantert buff`,
      'marvel-scale': `${formatName(a.name)}: +50% Def når statused – bruk Flame Orb for defensiv buff`,
      'unburden': `${formatName(a.name)}: Dobler Speed når held item er tapt – bruk med forbruksitems for speed-boost`,
      'natural-cure': `${formatName(a.name)}: Kurerer status ved utbytte – motstander kan ikke permanent status deg`,
      'synchronize': `${formatName(a.name)}: Smitter status tilbake – motstander tenker seg om to ganger før de stater deg`,
      'pressure': `${formatName(a.name)}: Motstander bruker dobbel PP – utmatter fiender i lange kamper`,
      'sturdy': `${formatName(a.name)}: Overlever OHKO-forsøk med 1 HP – bruk til å garantere minimum ett trekk`,
      'wonder-guard': `${formatName(a.name)}: Immun mot alt unntatt super-effektive trekk – det mest broken ability i spillet`,
    };
    return abilityNotes[a.name] || `${a.hidden ? '🔒 Skjult: ' : ''}${formatName(a.name)} – klikk på Info-fanen for full beskrivelse`;
  });

  return {
    roleLabel,
    itemTip,
    roleTips,
    pokemonNote: curated?.note || TYPE_META_MOVES[types[0]]?.note || null,
    abilityTips,
    statNotes
  };
}

// === SYNERGY TIPS ===
function getSynergyTips(types) {
  const tips = [];
  const synergyMap = {
    fire:     'Pair med Water/Ground-type for å dekke Rock/Ground/Water svakheter',
    water:    'Pair med Grass eller Electric for å dekke Grass/Electric-speil',
    grass:    'Grass har 5 svakheter – Steel eller Water som partner er nesten obligatorisk',
    electric: 'Electric er kun svak mot Ground – Flying- eller Levitate-Pokémon er ideelle partnere',
    psychic:  'Psychic er svak mot Bug/Ghost/Dark – Dark-type er immun mot Psychic-angrep',
    dragon:   'Dragon er svak mot Ice/Dragon/Fairy – Steel- eller Fairy-type som buffer er essensielt',
    dark:     'Dark/Ghost er klassisk combo – mørke immun mot Psychic, Ghost immun mot Normal/Fighting',
    ghost:    'Ghost/Dark er klassisk combo – begge håndterer hverandres svakheter godt',
    steel:    'Steel er super defensivt men trenger partner som takler Fire/Ground/Fighting',
    fighting: 'Fighting er svak mot Psychic/Flying/Fairy – Ghost-type er immun mot Fighting',
    ice:      'Ice er defensivt svak – pair med Steel eller Water for bedre overlevelse',
    rock:     'Rock er svak mot Water/Grass/Fighting/Ground/Steel – trenger mange coverage-partnere',
    ground:   'Ground er immun mot Electric – bruk som switch-in mot Thunderbolt',
    flying:   'Flying er immun mot Ground – perfekt partner mot Ground/Earthquake-spam',
    bug:      'Bug er svak mot mye – best som pivot (U-Turn) eller support (Spore)',
    poison:   'Poison er en av beste Fairy-counters. Pair med Ground for Steel-coverage',
    normal:   'Normal har bredt movepool men ingen sterk type-synergi – fokuser på stats',
    fairy:    'Fairy er immun mot Dragon – essensielt i team mot Dragon-tunge bossere'
  };
  types.forEach(t => { if (synergyMap[t]) tips.push(synergyMap[t]); });
  tips.push('I Pokérogue: setup-moves beholder boost gjennom hele runnet – prioriter Pokémon med setup');
  return tips;
}

// === TYPE EFFECTIVENESS ===
function getTypeEffectiveness(types) {
  const eff = {};
  ALL_TYPES.forEach(atk => {
    let mult = 1;
    types.forEach(def => { if (TYPE_CHART[atk]?.[def] !== undefined) mult *= TYPE_CHART[atk][def]; });
    if (mult !== 1) eff[atk] = mult;
  });
  return eff;
}

function statColor(v) {
  if (v >= 110) return '#4ade80';
  if (v >= 80) return '#86efac';
  if (v >= 60) return '#fbbf24';
  if (v >= 40) return '#fb923c';
  return '#f87171';
}

// === TEAM MANAGEMENT ===

// === EVOLUTION CHAIN RENDERER ===
function renderEvoChain(evoChain, currentId) {
  if (!evoChain || !Array.isArray(evoChain) || evoChain.length <= 1) return '';
  const stagesHtml = evoChain.map((stage, si) => {
    const isFirst = si === 0;
    const stageHtml = stage.map(p => {
      const basic = allPokemon.find(x => x.id === p.id);
      const sprite = basic ? basic.sprite : spriteUrl(p.id);
      const isCurrent = p.id === currentId;
      const typeChips = basic ? basic.types.map(t =>
        '<span class="type-chip t-' + t + '" style="font-size:9px;padding:1px 5px;color:white;border-radius:3px">' + t + '</span>'
      ).join('') : '';
      return '<div class="evo-card ' + (isCurrent ? 'evo-current' : '') + '" onclick="selectPokemon(' + p.id + ')">' +
        '<img src="' + sprite + '" alt="' + p.name + '" class="evo-sprite">' +
        '<div class="evo-name">' + formatName(p.name) + '</div>' +
        (typeChips ? '<div class="evo-types">' + typeChips + '</div>' : '') +
        (basic ? '<div class="evo-bst">BST ' + basic.bst + '</div>' : '') +
        '</div>';
    }).join('');
    const arrowHtml = isFirst ? '' :
      '<div class="evo-arrow"><div class="evo-arrow-line"></div><div class="evo-methods">' +
      stage.map(p => p.method ? '<span class="evo-method">' + formatName(p.method) + '</span>' : '').join('') +
      '</div></div>';
    return arrowHtml + '<div class="evo-stage">' + stageHtml + '</div>';
  }).join('');
  return '<div class="section-title">🔄 Evolusjons-kjede</div><div class="evo-chain">' + stagesHtml + '</div>';
}


function replacePokemonInTeam(oldId, newId) {
  const idx = team.findIndex(t => t.id === oldId);
  if (idx === -1) return;
  const oldName = formatName(team[idx].name);

  // Figure out what we're replacing with - form or base pokemon
  const formId = (selectedId && selectedFormId !== selectedId) ? selectedFormId : newId;
  const formPoke = cache[newId]?.formData?.[formId];
  let newEntry;
  if (formPoke && formId !== newId) {
    newEntry = buildTeamEntry(formId, formPoke);
  } else {
    newEntry = allPokemon.find(p => p.id === newId) || { id: newId, name: String(newId), types: [], bst: 0, sprite: spriteUrl(newId) };
  }

  team[idx] = newEntry;
  if (customMoveset[oldId]) customMoveset[newEntry.id] = customMoveset[oldId];
  document.getElementById('team-badge').textContent = team.length + '/6';
  renderDetail(selectedId);
  renderTeamSlots();
  analyzeTeam();
  const btn = document.getElementById('detail-add-btn');
  if (btn) { btn.textContent = '✓ Erstattet ' + oldName + '!'; btn.disabled = true; btn.classList.add('in-team'); }
}

function buildTeamEntry(id, formPoke) {
  // Build a team entry from a poke object (form or base)
  const types = formPoke.types.map(t => t.type?.name || t);
  const bst = formPoke.stats.reduce((a,s) => a + (s.base_stat || s), 0);
  const sprite = formPoke.sprites?.front_default || spriteUrl(id);
  return { id, name: formPoke.name, types, bst, sprite };
}

function addToTeam(id) {
  // If we're viewing a form (selectedFormId != originalId), add that form instead
  const formId = (selectedId === id && selectedFormId !== id) ? selectedFormId : id;
  const formPoke = cache[id]?.formData?.[formId];

  if (team.length >= 6 || team.some(t => t.id === formId)) return;

  let entry;
  if (formPoke && formId !== id) {
    // Adding an alternate form
    entry = buildTeamEntry(formId, formPoke);
  } else {
    // Adding base pokemon
    const basic = allPokemon.find(p => p.id === id);
    entry = basic || { id, name: String(id), types: [], bst: 0, sprite: spriteUrl(id) };
  }

  team.push(entry);
  document.getElementById('team-badge').textContent = `${team.length}/6`;
  const btn = document.getElementById('detail-add-btn');
  if (btn) { btn.disabled = true; btn.textContent = '✓ Allerede i teamet'; btn.classList.add('in-team'); }
  if (selectedId) renderDetail(selectedId);
  renderTeamSlots();
  analyzeTeam();
}

// Add by name (used by suggestion click)
function addToTeamByName(name) {
  const lc = name.toLowerCase().replace(/\s+/g,'-');
  const found = allPokemon.find(p => p.name === lc || p.name.startsWith(lc));
  if (!found) { alert(`Fant ikke "${name}" i databasen – prøv å søke manuelt.`); return; }
  if (team.some(t => t.id === found.id)) { alert(`${formatName(found.name)} er allerede i teamet!`); return; }
  if (team.length >= 6) { alert('Teamet er fullt (6/6)!'); return; }
  addToTeam(found.id);
  // Jump to pokemon in pokedex
  goToPokemon(found.id);
}

function removeFromTeam(id) {
  team = team.filter(t => t.id !== id);
  document.getElementById('team-badge').textContent = `${team.length}/6`;
  if (selectedId === id) {
    const btn = document.getElementById('detail-add-btn');
    if (btn) { btn.disabled = false; btn.textContent = '+ Legg til i team'; btn.classList.remove('in-team'); }
  }
  if (selectedId) renderDetail(selectedId);
  renderTeamSlots();
  analyzeTeam();
}

function renderTeamSlots() {
  const slots = document.getElementById('team-slots');
  let html = team.map(p => `
    <div class="team-slot filled" onclick="goToPokemon(${p.id})">
      <button class="slot-remove" onclick="event.stopPropagation();removeFromTeam(${p.id})" title="Fjern">✕</button>
      <img src="${p.sprite}" alt="${p.name}">
      <div class="slot-name">${formatName(p.name)}</div>
      <div class="slot-types">${p.types.map(t => `<span class="type-chip t-${t}" style="font-size:9px;padding:1px 5px;color:white;border-radius:3px">${t}</span>`).join('')}</div>
      ${customMoveset[p.id]?.filter(Boolean).length ? `<div class="slot-moveset">${customMoveset[p.id].filter(Boolean).map(m=>`<span>${formatName(m)}</span>`).join('<br>')}</div>` : ''}
    </div>
  `).join('');
  for (let i = team.length; i < 6; i++) html += `<div class="team-slot"><span class="slot-empty-text">Tomt</span></div>`;
  slots.innerHTML = html;
}

function goToPokemon(id) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  document.querySelector('[data-tab="pokedex"]').classList.add('active');
  document.getElementById('tab-pokedex').classList.add('active');
  selectPokemon(id);
}

// =============================================
// === ANALYZE TEAM (with offensive coverage table) ===
function analyzeTeam() {
  const panel = document.getElementById('team-analysis');
  if (team.length === 0) {
    panel.innerHTML = `<div class="detail-placeholder"><div class="placeholder-icon">🛡️</div><div class="placeholder-text">Legg til Pokémon for å se teamanalyse</div></div>`;
    return;
  }

  // Build weakness map: for each attacker type, sum how many team pokemon take super effective
  const weakCount = {};   // type -> count (how many team members are weak)
  const resistCount = {}; // type -> count (how many team members resist/immune)
  team.forEach(p => {
    const eff = getTypeEffectiveness(p.types);
    ALL_TYPES.forEach(t => {
      const v = eff[t] || 1;
      if (v >= 2)       weakCount[t]   = (weakCount[t]   || 0) + (v >= 4 ? 2 : 1);
      if (v <= 0.5)     resistCount[t] = (resistCount[t] || 0) + 1;
    });
  });

  // Net: types where the team has MORE weaknesses than resistances = actual problem
  const netWeak = {};
  const netStrong = {};
  ALL_TYPES.forEach(t => {
    const w = weakCount[t] || 0;
    const r = resistCount[t] || 0;
    if (w > r)       netWeak[t]   = w - r;   // still a weakness net
    else if (r > w)  netStrong[t] = r - w;   // net advantage
  });

  const sortedWeak   = Object.entries(netWeak).sort((a,b) => b[1]-a[1]);
  const sortedStrong = Object.entries(netStrong).sort((a,b) => b[1]-a[1]);
  const maxW = sortedWeak[0]?.[1]   || 1;
  const maxS = sortedStrong[0]?.[1] || 1;

  const offenseTypes = [...new Set(team.flatMap(p => p.types))];
  const avgBst = Math.round(team.reduce((a,p)=>a+p.bst,0)/team.length);
  const typeDiv = new Set(team.flatMap(p=>p.types)).size;
  let score = Math.min(100, Math.round((avgBst/600*40) + (typeDiv/10*30) + Math.max(0,(9-sortedWeak.length)*3.3)));
  let scoreLabel = score >= 80 ? 'Sterkt team!' : score >= 60 ? 'Bra team' : score >= 40 ? 'OK team' : 'Trenger forbedring';

  // Suggestions map: weakness type -> recommended pokemon names (clickable)
  const suggestions = {
    fire:    [{n:'Vaporeon',id:134},{n:'Gyarados',id:130},{n:'Swampert',id:260}],
    water:   [{n:'Jolteon',id:135},{n:'Magnezone',id:462},{n:'Venusaur',id:3}],
    ground:  [{n:'Gyarados',id:130},{n:'Skarmory',id:227},{n:'Salamence',id:373}],
    ice:     [{n:'Arcanine',id:59},{n:'Heatran',id:485},{n:'Blaziken',id:257}],
    electric:[{n:'Gastrodon',id:423},{n:'Rhyperior',id:464},{n:'Swampert',id:260}],
    grass:   [{n:'Charizard',id:6},{n:'Arcanine',id:59},{n:'Scizor',id:212}],
    rock:    [{n:'Swampert',id:260},{n:'Vaporeon',id:134},{n:'Machamp',id:68}],
    psychic: [{n:'Gengar',id:94},{n:'Umbreon',id:197},{n:'Darkrai',id:491}],
    dark:    [{n:'Sylveon',id:700},{n:'Togekiss',id:468},{n:'Gardevoir',id:282}],
    fairy:   [{n:'Metagross',id:376},{n:'Gengar',id:94},{n:'Nihilego',id:793}],
    dragon:  [{n:'Sylveon',id:700},{n:'Clefable',id:36},{n:'Togekiss',id:468}],
    fighting:[{n:'Alakazam',id:65},{n:'Gengar',id:94},{n:'Espeon',id:196}],
    poison:  [{n:'Landorus',id:645},{n:'Garchomp',id:445},{n:'Excadrill',id:530}],
    flying:  [{n:'Magnezone',id:462},{n:'Jolteon',id:135},{n:'Rotom',id:479}],
    bug:     [{n:'Charizard',id:6},{n:'Arcanine',id:59},{n:'Volcarona',id:637}],
    ghost:   [{n:'Umbreon',id:197},{n:'Sableye',id:302},{n:'Darkrai',id:491}],
    steel:   [{n:'Charizard',id:6},{n:'Rhyperior',id:464},{n:'Landorus',id:645}],
    normal:  [{n:'Machamp',id:68},{n:'Lucario',id:448},{n:'Breloom',id:286}]
  };

  const topWeaknesses = sortedWeak.slice(0,4).map(([t])=>t);

  panel.innerHTML = `
    <div class="team-rating">
      <div class="rating-score">${score}</div>
      <div><div class="rating-label">${scoreLabel}</div>
      <div class="rating-desc">Snitt BST: ${avgBst} · ${typeDiv} typer · ${team.length} Pokémon</div></div>
    </div>

    <div class="section-title">Team Movesets</div>
    <div class="team-moveset-overview">
      ${team.map(p => `
        <div class="team-ms-row" onclick="goToPokemon(${p.id})">
          <img src="${p.sprite}" alt="${p.name}" style="width:30px;height:30px;image-rendering:pixelated;flex-shrink:0">
          <div>
            <div style="font-size:12px;font-weight:600;color:var(--text)">${formatName(p.name)}</div>
            <div style="font-size:11px;color:var(--text2)">${(customMoveset[p.id]||[]).filter(Boolean).map(m=>formatName(m)).join(' / ') || 'Ingen trekk valgt – klikk for å sette'}</div>
          </div>
        </div>
      `).join('')}
    </div>

    <div class="dual-table-wrap">
      <div class="dual-table-col">
        <div class="section-title">⚠️ Netto svakheter</div>
        <div class="weakness-bars">
          ${sortedWeak.length === 0
            ? '<div class="no-weakness-msg">✅ Ingen netto svakheter!</div>'
            : sortedWeak.slice(0,9).map(([t,v]) => {
              const pct = Math.round(v/maxW*100);
              const col = v >= 3 ? '#f87171' : v >= 2 ? '#fb923c' : '#fbbf24';
              return `<div class="weakness-row">
                <span class="weakness-type-label">${t}</span>
                <div class="weakness-bar-bg"><div class="weakness-bar-fill" style="width:${pct}%;background:${col}">${v}</div></div>
              </div>`;
            }).join('')}
        </div>
      </div>
      <div class="dual-table-col">
        <div class="section-title">🛡️ Netto styrker</div>
        <div class="weakness-bars">
          ${sortedStrong.length === 0
            ? '<div class="no-weakness-msg" style="color:var(--text3)">Ingen netto styrker ennå</div>'
            : sortedStrong.slice(0,9).map(([t,v]) => {
              const pct = Math.round(v/maxS*100);
              return `<div class="weakness-row">
                <span class="weakness-type-label">${t}</span>
                <div class="weakness-bar-bg"><div class="weakness-bar-fill" style="width:${pct}%;background:#4ade80">${v}</div></div>
              </div>`;
            }).join('')}
        </div>
      </div>
    </div>

    <div class="section-title">Offensiv type-dekning</div>
    <div class="coverage-grid">
      ${offenseTypes.map(t => `<span class="type-chip t-${t}" style="color:white;font-size:11px;padding:3px 10px">${t}</span>`).join('')}
    </div>

    ${topWeaknesses.length ? `
    <div class="section-title">Anbefalte tillegg – klikk for å legge til</div>
    <div class="suggest-list">
      ${topWeaknesses.map(t => {
        const suggs = suggestions[t] || [];
        return `<div class="suggest-card">
          <div class="suggest-header">Dekk svakhet mot ${t}:</div>
          <div class="suggest-body">
            ${suggs.map(s => `<span class="suggest-name-btn" onclick="addToTeamByName('${s.n}')" title="Klikk for å legge til i teamet">${s.n} +</span>`).join(' ')}
          </div>
        </div>`;
      }).join('')}
    </div>` : ''}
  `;
}
// =============================================
// === COMPARE SYSTEM ===
let compareSlot = null; // 'A' or 'B'
let compareA = null;
let compareB = null;

function openComparePicker(slot) {
  compareSlot = slot;
  document.getElementById('compare-picker-title').textContent = `Velg Pokémon ${slot}`;
  document.getElementById('compare-picker').style.display = 'flex';
  document.getElementById('compare-search').value = '';
  renderComparePickerList('');
}

function closeComparePicker() {
  document.getElementById('compare-picker').style.display = 'none';
}

function filterComparePicker(q) {
  renderComparePickerList(q);
}

function renderComparePickerList(q) {
  const list = document.getElementById('compare-picker-list');
  const items = q ? allPokemon.filter(p => p.name.includes(q.toLowerCase()) || String(p.id).includes(q)) : allPokemon;
  list.innerHTML = items.slice(0, 200).map(p => `
    <div class="compare-pick-item" onclick="selectCompare(${p.id})">
      <img src="${p.sprite}" alt="${p.name}">
      <div>
        <div class="compare-pick-name">${formatName(p.name)}</div>
        <div class="compare-pick-meta">#${String(p.id).padStart(4,'0')} · BST ${p.bst}</div>
      </div>
    </div>
  `).join('');
}

async function selectCompare(id) {
  closeComparePicker();
  await loadPokemonData(id);
  const basic = allPokemon.find(p => p.id === id);
  if (compareSlot === 'A') compareA = id;
  else compareB = id;
  renderCompareSlot(compareSlot, basic);
  if (compareA && compareB) renderComparison();
}

function renderCompareSlot(slot, basic) {
  const el = document.getElementById('compare-slot-' + slot);
  if (!basic) return;
  el.innerHTML = `
    <div class="compare-slot-filled" onclick="openComparePicker('${slot}')">
      <img src="${basic.sprite}" alt="${basic.name}" class="compare-slot-sprite">
      <div class="compare-slot-name">${formatName(basic.name)}</div>
      <div class="compare-slot-types">${basic.types.map(t => `<span class="type-chip t-${t}" style="color:white;font-size:10px;padding:2px 7px">${t}</span>`).join('')}</div>
      <div class="compare-slot-bst">BST ${basic.bst}</div>
      <div class="compare-slot-change">🔄 Bytt</div>
    </div>
  `;
}

function renderComparison() {
  const pA = allPokemon.find(p => p.id === compareA);
  const pB = allPokemon.find(p => p.id === compareB);
  const cachedA = cache[compareA];
  const cachedB = cache[compareB];
  if (!pA || !pB || !cachedA || !cachedB) return;

  const pokeA = cachedA.poke;
  const pokeB = cachedB.poke;
  const typesA = pokeA.types.map(t => t.type.name);
  const typesB = pokeB.types.map(t => t.type.name);
  const effA = getTypeEffectiveness(typesA);
  const effB = getTypeEffectiveness(typesB);

  const statOrder = ['hp','attack','defense','special-attack','special-defense','speed'];
  const statLabels = { hp:'HP', attack:'Atk', defense:'Def', 'special-attack':'SpAtk', 'special-defense':'SpDef', speed:'Speed' };

  // Who wins each stat
  function getStat(poke, name) { return poke.stats.find(s=>s.stat.name===name)?.base_stat||0; }
  const bstA = statOrder.reduce((a,s) => a + getStat(pokeA,s), 0);
  const bstB = statOrder.reduce((a,s) => a + getStat(pokeB,s), 0);

  // Type advantage: does A's STAB hurt B?
  function calcOffAdvantage(attackerTypes, defenderTypes) {
    let best = 0;
    attackerTypes.forEach(atk => {
      let mult = 1;
      defenderTypes.forEach(def => { if (TYPE_CHART[atk]?.[def] !== undefined) mult *= TYPE_CHART[atk][def]; });
      if (mult > best) best = mult;
    });
    return best;
  }
  const aHitsB = calcOffAdvantage(typesA, typesB);
  const bHitsA = calcOffAdvantage(typesB, typesA);

  // Shared weaknesses
  const weakA = Object.entries(effA).filter(([,v])=>v>=2).map(([t])=>t);
  const weakB = Object.entries(effB).filter(([,v])=>v>=2).map(([t])=>t);
  const shared = weakA.filter(t => weakB.includes(t));
  const onlyA = weakA.filter(t => !weakB.includes(t));
  const onlyB = weakB.filter(t => !weakA.includes(t));

  const result = document.getElementById('compare-result');
  result.innerHTML = `
    <div class="compare-stats-section">
      <div class="section-title">📊 Stats side om side</div>
      <div class="compare-stats-grid">
        <div class="compare-stats-header">
          <span class="cs-label"></span>
          <span class="cs-a">${formatName(pA.name)}</span>
          <span class="cs-winner"></span>
          <span class="cs-b">${formatName(pB.name)}</span>
        </div>
        ${statOrder.map(sn => {
          const vA = getStat(pokeA, sn);
          const vB = getStat(pokeB, sn);
          const winA = vA > vB, winB = vB > vA;
          const maxVal = Math.max(vA, vB, 1);
          return `<div class="compare-stat-row">
            <span class="cs-label">${statLabels[sn]}</span>
            <span class="cs-a-val ${winA ? 'cs-winner-val' : ''}">${vA}</span>
            <div class="cs-bars">
              <div class="cs-bar-a" style="width:${vA/255*100}%;background:${winA?'#4ade80':statColor(vA)};opacity:${winA?1:0.5}"></div>
              <div class="cs-bar-sep"></div>
              <div class="cs-bar-b" style="width:${vB/255*100}%;background:${winB?'#4ade80':statColor(vB)};opacity:${winB?1:0.5}"></div>
            </div>
            <span class="cs-b-val ${winB ? 'cs-winner-val' : ''}">${vB}</span>
          </div>`;
        }).join('')}
        <div class="compare-stat-row cs-total-row">
          <span class="cs-label">BST</span>
          <span class="cs-a-val ${bstA > bstB ? 'cs-winner-val' : ''}">${bstA}</span>
          <div class="cs-bars">
            <div class="cs-bar-a" style="width:${bstA/780*100}%;background:${bstA>=bstB?'#6c63ff':'#444'}"></div>
            <div class="cs-bar-sep"></div>
            <div class="cs-bar-b" style="width:${bstB/780*100}%;background:${bstB>=bstA?'#6c63ff':'#444'}"></div>
          </div>
          <span class="cs-b-val ${bstB > bstA ? 'cs-winner-val' : ''}">${bstB}</span>
        </div>
      </div>
    </div>

    <div class="compare-matchup-section">
      <div class="section-title">⚔️ Type-fordel</div>
      <div class="compare-matchup-cards">
        <div class="cmc ${aHitsB >= 2 ? 'cmc-good' : aHitsB > 1 ? 'cmc-neutral' : 'cmc-bad'}">
          <div class="cmc-label">${formatName(pA.name)} → ${formatName(pB.name)}</div>
          <div class="cmc-val">${aHitsB}×</div>
          <div class="cmc-desc">${aHitsB >= 4 ? '💥 4× – totalt dominans!' : aHitsB >= 2 ? '✅ Super effektivt' : aHitsB === 1 ? '😐 Nøytral' : aHitsB > 0 ? '🛡️ Ikke effektivt' : '❌ Immun'}</div>
        </div>
        <div class="cmc ${bHitsA >= 2 ? 'cmc-good' : bHitsA > 1 ? 'cmc-neutral' : 'cmc-bad'}">
          <div class="cmc-label">${formatName(pB.name)} → ${formatName(pA.name)}</div>
          <div class="cmc-val">${bHitsA}×</div>
          <div class="cmc-desc">${bHitsA >= 4 ? '💥 4× – totalt dominans!' : bHitsA >= 2 ? '✅ Super effektivt' : bHitsA === 1 ? '😐 Nøytral' : bHitsA > 0 ? '🛡️ Ikke effektivt' : '❌ Immun'}</div>
        </div>
      </div>
    </div>

    <div class="compare-weak-section">
      <div class="section-title">🔍 Svakheter sammenlignet</div>
      <div class="compare-weak-cols">
        <div class="compare-weak-col">
          <div class="cwc-title" style="color:#f87171">Kun ${formatName(pA.name)} er svak mot</div>
          <div class="cwc-chips">${onlyA.length ? onlyA.map(t=>`<span class="type-chip t-${t}" style="color:white;font-size:11px;padding:3px 9px">${t}</span>`).join('') : '<span style="color:var(--text3);font-size:12px">Ingen unike svakheter</span>'}</div>
        </div>
        <div class="compare-weak-col">
          <div class="cwc-title" style="color:#fbbf24">Begge er svake mot</div>
          <div class="cwc-chips">${shared.length ? shared.map(t=>`<span class="type-chip t-${t}" style="color:white;font-size:11px;padding:3px 9px">${t}</span>`).join('') : '<span style="color:var(--green);font-size:12px">✅ Ingen felles svakheter</span>'}</div>
        </div>
        <div class="compare-weak-col">
          <div class="cwc-title" style="color:#f87171">Kun ${formatName(pB.name)} er svak mot</div>
          <div class="cwc-chips">${onlyB.length ? onlyB.map(t=>`<span class="type-chip t-${t}" style="color:white;font-size:11px;padding:3px 9px">${t}</span>`).join('') : '<span style="color:var(--text3);font-size:12px">Ingen unike svakheter</span>'}</div>
        </div>
      </div>
    </div>

    <div class="compare-verdict">
      <div class="section-title">🏆 Pokérogue-vurdering</div>
      <div class="compare-verdict-cards">
        ${renderVerdictCard(pA, pokeA, typesA, bstA, cachedA.species)}
        ${renderVerdictCard(pB, pokeB, typesB, bstB, cachedB.species)}
      </div>
    </div>
  `;
}

function renderVerdictCard(basic, poke, types, bst, species) {
  const atk = poke.stats.find(s=>s.stat.name==='attack')?.base_stat||0;
  const spa = poke.stats.find(s=>s.stat.name==='special-attack')?.base_stat||0;
  const spd = poke.stats.find(s=>s.stat.name==='speed')?.base_stat||0;
  const hp  = poke.stats.find(s=>s.stat.name==='hp')?.base_stat||0;
  const def = poke.stats.find(s=>s.stat.name==='defense')?.base_stat||0;
  const spdef = poke.stats.find(s=>s.stat.name==='special-defense')?.base_stat||0;
  const weakCount = Object.values(getTypeEffectiveness(types)).filter(v=>v>=2).length;
  const curated = POKEROGUE_MOVESETS[basic.id];
  const tierScore = Math.round(
    (bst / 600 * 40) +
    (Math.max(atk,spa) >= 120 ? 20 : Math.max(atk,spa) >= 100 ? 12 : 5) +
    (spd >= 110 ? 15 : spd >= 90 ? 10 : spd >= 70 ? 5 : 0) +
    ((hp+def+spdef) >= 280 ? 15 : (hp+def+spdef) >= 220 ? 8 : 3) +
    (weakCount <= 2 ? 10 : weakCount <= 4 ? 5 : 0) +
    (species?.is_legendary || species?.is_mythical ? 10 : 0)
  );
  const tier = tierScore >= 85 ? 'S' : tierScore >= 70 ? 'A' : tierScore >= 55 ? 'B' : tierScore >= 40 ? 'C' : 'D';
  const tierColor = { S:'#fbbf24', A:'#4ade80', B:'#6c63ff', C:'#fb923c', D:'#f87171' }[tier];
  return `
    <div class="verdict-card">
      <div class="verdict-header">
        <img src="${basic.sprite}" alt="${basic.name}" style="width:48px;height:48px;image-rendering:pixelated">
        <div>
          <div class="verdict-name">${formatName(basic.name)}</div>
          <div class="type-chips">${types.map(t=>`<span class="type-chip t-${t}" style="color:white;font-size:10px;padding:2px 7px">${t}</span>`).join('')}</div>
        </div>
        <div class="verdict-tier" style="color:${tierColor}">${tier}</div>
      </div>
      ${curated ? `<div class="verdict-note">${curated.note}</div>` : `<div class="verdict-note">${TYPE_META_MOVES[types[0]]?.note || 'Solid Pokémon med bred brukbarhet.'}</div>`}
      <div class="verdict-badges">
        ${spd >= 100 ? '<span class="vbadge vbadge-good">⚡ Rask</span>' : ''}
        ${Math.max(atk,spa) >= 120 ? '<span class="vbadge vbadge-good">💥 Kraftig</span>' : ''}
        ${(hp+def+spdef) >= 280 ? '<span class="vbadge vbadge-good">🛡️ Bulky</span>' : ''}
        ${weakCount <= 2 ? '<span class="vbadge vbadge-good">✅ Lite svakheter</span>' : weakCount >= 5 ? '<span class="vbadge vbadge-bad">⚠️ Mange svakheter</span>' : ''}
        ${species?.is_legendary || species?.is_mythical ? '<span class="vbadge vbadge-legend">⭐ Legendary</span>' : ''}
      </div>
    </div>
  `;
}
// =============================================
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', function() {
    const target = this.dataset.tab;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    this.classList.add('active');
    document.getElementById('tab-'+target).classList.add('active');
    if (target === 'team') { renderTeamSlots(); analyzeTeam(); }
    if (target === 'teamvsteam') { renderTeamVsTeam(); }
  });
});

// === START ===
renderTeamSlots();
init();

// =============================================
// === TEAM VS TEAM ===
// =============================================
let enemyTeam = [];

function renderTeamVsTeam() {
  const panel = document.getElementById('tvt-panel');
  if (!panel) return;

  // Build team slots HTML for both sides
  function teamSlotsHTML(t, side) {
    let html = '';
    for (let i = 0; i < 6; i++) {
      const p = t[i];
      if (p) {
        html += `<div class="tvt-slot filled" onclick="tvtRemove(${i},'${side}')">
          <img src="${p.sprite}" alt="${p.name}">
          <div class="tvt-slot-name">${formatName(p.name)}</div>
          <div class="tvt-slot-types">${p.types.map(tp=>`<span class="type-chip t-${tp}" style="font-size:9px;padding:1px 5px;color:white;border-radius:3px">${tp}</span>`).join('')}</div>
          <span class="tvt-remove">✕</span>
        </div>`;
      } else {
        html += `<div class="tvt-slot empty" onclick="tvtOpenPicker('${side}')">
          <span class="tvt-empty-text">+ Legg til</span>
        </div>`;
      }
    }
    return html;
  }

  // Analysis for one team
  function teamAnalysisData(t) {
    const weakMap = {};
    const resistMap = {};
    t.forEach(p => {
      const eff = getTypeEffectiveness(p.types);
      ALL_TYPES.forEach(tp => {
        const v = eff[tp] || 1;
        if (v >= 2)  { weakMap[tp]   = (weakMap[tp]  ||0) + (v>=4?2:1); }
        if (v <= 0.5){ resistMap[tp] = (resistMap[tp]||0) + 1; }
      });
    });
    const offTypes = [...new Set(t.flatMap(p=>p.types))];
    const avgBst   = t.length ? Math.round(t.reduce((a,p)=>a+p.bst,0)/t.length) : 0;
    return { weakMap, resistMap, offTypes, avgBst };
  }

  const myData  = teamAnalysisData(team);
  const enData  = teamAnalysisData(enemyTeam);

  // Net score
  function teamScore(t, d) {
    if (!t.length) return 0;
    const wCount = Object.values(d.weakMap).filter(v=>v>=2).length;
    return Math.min(100, Math.round((d.avgBst/600*40) + (d.offTypes.length/10*30) + Math.max(0,(9-wCount)*3.3)));
  }
  const myScore = teamScore(team, myData);
  const enScore = teamScore(enemyTeam, enData);

  // Which of MY weaknesses does ENEMY cover offensively (i.e. enemy has that type)?
  function offensiveThreat(attackerOffTypes, defenderWeakMap) {
    const threats = {};
    attackerOffTypes.forEach(tp => {
      if (defenderWeakMap[tp]) threats[tp] = defenderWeakMap[tp];
    });
    return threats;
  }
  const enemyThreatsToMe = offensiveThreat(enData.offTypes, myData.weakMap);
  const myThreatsToEnemy = offensiveThreat(myData.offTypes, enData.weakMap);

  // All types to display (union of both teams' weaknesses)
  const allWeakTypes = [...new Set([...Object.keys(myData.weakMap), ...Object.keys(enData.weakMap)])].sort();

  panel.innerHTML = `
    <!-- Teams row -->
    <div class="tvt-teams-row">
      <div class="tvt-team-col">
        <div class="tvt-team-label my-label">🛡️ Mitt lag</div>
        <div class="tvt-slots-grid">${teamSlotsHTML(team,'my')}</div>
        ${team.length===0?'<div class="tvt-hint">Legg til Pokémon fra Pokédex-fanen</div>':''}
      </div>
      <div class="tvt-vs-col">VS</div>
      <div class="tvt-team-col">
        <div class="tvt-team-label en-label">⚔️ Motstanders lag</div>
        <div class="tvt-slots-grid">${teamSlotsHTML(enemyTeam,'enemy')}</div>
        <div class="tvt-hint">Klikk på tomme slots for å legge til</div>
      </div>
    </div>

    ${(team.length && enemyTeam.length) ? `

    <!-- Score bar -->
    <div class="tvt-score-row">
      <div class="tvt-score-block my-score">
        <div class="tvt-score-num">${myScore}</div>
        <div class="tvt-score-label">Mitt lag</div>
      </div>
      <div class="tvt-score-bar-wrap">
        <div class="tvt-score-bar">
          <div class="tvt-bar-my"  style="width:${myScore/(myScore+enScore)*100}%"></div>
          <div class="tvt-bar-en"  style="width:${enScore/(myScore+enScore)*100}%"></div>
        </div>
        <div class="tvt-verdict">${myScore>enScore+10?'🏆 Ditt lag er sterkere!':enScore>myScore+10?'⚠️ Motstanderens lag er sterkere':' ⚖️ Jevnbyrdig kamp'}</div>
      </div>
      <div class="tvt-score-block en-score">
        <div class="tvt-score-num">${enScore}</div>
        <div class="tvt-score-label">Motst. lag</div>
      </div>
    </div>

    <!-- Side by side weakness tables -->
    <div class="tvt-analysis-row">
      <div class="tvt-analysis-col">
        <div class="tvt-col-head my-label">Mitt lags svakheter</div>
        ${Object.keys(myData.weakMap).length===0
          ? '<div class="tvt-none-msg">✅ Ingen store svakheter!</div>'
          : Object.entries(myData.weakMap).sort((a,b)=>b[1]-a[1]).map(([tp,v])=>`
            <div class="tvt-weak-row ${enData.offTypes.includes(tp)?'tvt-threatened':''}">
              <span class="type-chip t-${tp}" style="color:white;font-size:11px;padding:2px 8px">${tp}</span>
              <div class="tvt-weak-bar-bg"><div class="tvt-weak-bar" style="width:${Math.min(100,v/4*100)}%;background:${v>=3?'#f87171':v>=2?'#fb923c':'#fbbf24'}"></div></div>
              <span class="tvt-weak-count">${v}</span>
              ${enData.offTypes.includes(tp)?'<span class="tvt-threat-badge">⚠️ Trussel</span>':''}
            </div>`).join('')}
        <div class="tvt-col-head my-label" style="margin-top:12px">Mitt lags styrker</div>
        ${myData.offTypes.map(tp=>`<span class="type-chip t-${tp}" style="color:white;font-size:11px;padding:3px 9px;margin:2px;display:inline-block">${tp}</span>`).join('')}
      </div>

      <div class="tvt-analysis-mid">
        <div class="tvt-col-head" style="color:var(--text3)">Felles<br>svakheter</div>
        ${allWeakTypes.filter(tp=>myData.weakMap[tp]&&enData.weakMap[tp]).map(tp=>`
          <div style="margin:4px 0;text-align:center"><span class="type-chip t-${tp}" style="color:white;font-size:11px;padding:2px 8px">${tp}</span></div>`).join('') || '<div style="color:var(--green);font-size:12px;margin-top:8px">Ingen felles svakheter</div>'}
      </div>

      <div class="tvt-analysis-col">
        <div class="tvt-col-head en-label">Motstanders svakheter</div>
        ${Object.keys(enData.weakMap).length===0
          ? '<div class="tvt-none-msg">✅ Ingen store svakheter!</div>'
          : Object.entries(enData.weakMap).sort((a,b)=>b[1]-a[1]).map(([tp,v])=>`
            <div class="tvt-weak-row ${myData.offTypes.includes(tp)?'tvt-opportunity':''}">
              <span class="type-chip t-${tp}" style="color:white;font-size:11px;padding:2px 8px">${tp}</span>
              <div class="tvt-weak-bar-bg"><div class="tvt-weak-bar" style="width:${Math.min(100,v/4*100)}%;background:${v>=3?'#f87171':v>=2?'#fb923c':'#fbbf24'}"></div></div>
              <span class="tvt-weak-count">${v}</span>
              ${myData.offTypes.includes(tp)?'<span class="tvt-opp-badge">✅ Du dekker!</span>':''}
            </div>`).join('')}
        <div class="tvt-col-head en-label" style="margin-top:12px">Motstanders styrker</div>
        ${enData.offTypes.map(tp=>`<span class="type-chip t-${tp}" style="color:white;font-size:11px;padding:3px 9px;margin:2px;display:inline-block">${tp}</span>`).join('')}
      </div>
    </div>

    <!-- Tactical summary -->
    <div class="tvt-tactics">
      <div class="section-title">⚔️ Taktisk oppsummering</div>
      <div class="tvt-tactic-grid">
        <div class="tvt-tactic-card tvt-tactic-good">
          <div class="tvt-tactic-head">Dine offensive muligheter</div>
          ${Object.keys(myThreatsToEnemy).length
            ? Object.entries(myThreatsToEnemy).map(([tp,v])=>`<div class="tvt-tactic-item">✅ <span class="type-chip t-${tp}" style="color:white;font-size:10px;padding:1px 6px">${tp}</span> treffer ${v} av motstanders Pokémon hardt</div>`).join('')
            : '<div class="tvt-tactic-item">Ingen åpenbare type-fordeler – fokuser på BST og setup</div>'}
        </div>
        <div class="tvt-tactic-card tvt-tactic-bad">
          <div class="tvt-tactic-head">Trusler mot deg</div>
          ${Object.keys(enemyThreatsToMe).length
            ? Object.entries(enemyThreatsToMe).map(([tp,v])=>`<div class="tvt-tactic-item">⚠️ <span class="type-chip t-${tp}" style="color:white;font-size:10px;padding:1px 6px">${tp}</span> treffer ${v} av dine Pokémon hardt</div>`).join('')
            : '<div class="tvt-tactic-item">Motstanderens typer er ikke noen stor trussel mot deg!</div>'}
        </div>
      </div>
    </div>` : `<div class="tvt-placeholder">Legg til Pokémon i begge lag for å se analyse</div>`}

    <!-- Picker modal -->
    <div id="tvt-picker" class="compare-picker" style="display:none">
      <div class="compare-picker-inner">
        <div class="compare-picker-header">
          <span id="tvt-picker-title">Legg til Pokémon</span>
          <button onclick="tvtClosePicker()">✕</button>
        </div>
        <input type="text" id="tvt-search" placeholder="Søk..." oninput="tvtFilterPicker(this.value)" autocomplete="off">
        <div id="tvt-picker-list" class="compare-picker-list"></div>
      </div>
    </div>
  `;
}

let tvtPickerSide = 'enemy';
function tvtOpenPicker(side) {
  tvtPickerSide = side;
  document.getElementById('tvt-picker-title').textContent = side==='my' ? 'Legg til i mitt lag' : 'Legg til i motstanders lag';
  document.getElementById('tvt-picker').style.display = 'flex';
  document.getElementById('tvt-search').value = '';
  tvtFilterPicker('');
}
function tvtClosePicker() { document.getElementById('tvt-picker').style.display = 'none'; }
function tvtFilterPicker(q) {
  const list = document.getElementById('tvt-picker-list');
  const items = q ? allPokemon.filter(p=>p.name.includes(q.toLowerCase())||String(p.id).includes(q)) : allPokemon;
  list.innerHTML = items.slice(0,200).map(p=>`
    <div class="compare-pick-item" onclick="tvtAdd(${p.id})">
      <img src="${p.sprite}" alt="${p.name}">
      <div>
        <div class="compare-pick-name">${formatName(p.name)}</div>
        <div class="compare-pick-meta">#${String(p.id).padStart(4,'0')} · BST ${p.bst}</div>
      </div>
    </div>`).join('');
}
function tvtAdd(id) {
  const p = allPokemon.find(x=>x.id===id);
  if (!p) return;
  if (tvtPickerSide==='my') {
    if (team.length>=6||team.some(t=>t.id===id)) { tvtClosePicker(); renderTeamVsTeam(); return; }
    team.push(p);
    document.getElementById('team-badge').textContent = `${team.length}/6`;
  } else {
    if (enemyTeam.length>=6||enemyTeam.some(t=>t.id===id)) { tvtClosePicker(); renderTeamVsTeam(); return; }
    enemyTeam.push(p);
  }
  tvtClosePicker();
  renderTeamVsTeam();
}
function tvtRemove(idx, side) {
  if (side==='my') {
    team.splice(idx,1);
    document.getElementById('team-badge').textContent = `${team.length}/6`;
  } else {
    enemyTeam.splice(idx,1);
  }
  renderTeamVsTeam();
}

// =============================================
// === EVOLUTION CHAIN ===
// =============================================
let evoCache = {};

async function loadEvolutionChain(speciesData) {
  if (!speciesData?.evolution_chain?.url) return null;
  const url = speciesData.evolution_chain.url;
  if (evoCache[url]) return evoCache[url];
  try {
    const res = await fetch(url);
    const data = await res.json();
    evoCache[url] = data;
    return data;
  } catch { return null; }
}

function parseEvoChain(chain) {
  const stages = [];
  function walk(node, stage) {
    const name = node.species.name;
    const id = parseInt(node.species.url.split('/').filter(Boolean).pop());
    const details = node.evolution_details?.[0] || {};
    const trigger = details.trigger?.name || null;
    let method = '';
    if (trigger === 'level-up') {
      if (details.min_level) method = `Nivå ${details.min_level}`;
      else if (details.min_happiness) method = `Vennlighet ${details.min_happiness}+`;
      else if (details.held_item) method = `Hold ${formatName(details.held_item.name)}`;
      else if (details.known_move) method = `Lær ${formatName(details.known_move.name)}`;
      else method = 'Level up';
    } else if (trigger === 'use-item') {
      method = details.item ? `Bruk ${formatName(details.item.name)}` : 'Stone';
    } else if (trigger === 'trade') {
      method = details.held_item ? `Trade m/${formatName(details.held_item.name)}` : 'Trade';
    } else if (trigger) {
      method = formatName(trigger);
    }
    if (!stages[stage]) stages[stage] = [];
    stages[stage].push({ name, id, method });
    if (node.evolves_to?.length) {
      node.evolves_to.forEach(next => walk(next, stage+1));
    }
  }
  walk(chain, 0);
  return stages;
}

async function renderEvolutionChain(speciesData, currentId) {
  const chain = await loadEvolutionChain(speciesData);
  if (!chain) return '';
  const stages = parseEvoChain(chain.chain);
  if (stages.length <= 1 && stages[0]?.length <= 1) return '';

  const html = stages.map((stage, si) => {
    const isFirst = si === 0;
    return `
      ${!isFirst ? `<div class="evo-arrow">
        <div class="evo-arrow-line"></div>
        <div class="evo-methods">${stage.map(p=>`<span class="evo-method">${p.method||'→'}</span>`).join('')}</div>
      </div>` : ''}
      <div class="evo-stage">
        ${stage.map(p => {
          const basic = allPokemon.find(x=>x.id===p.id);
          const sprite = basic?.sprite || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png`;
          const isCurrent = p.id === currentId;
          return `<div class="evo-card ${isCurrent?'evo-current':''}" onclick="selectPokemon(${p.id})">
            <img src="${sprite}" alt="${p.name}" class="evo-sprite">
            <div class="evo-name">${formatName(p.name)}</div>
            ${basic ? `<div class="evo-types">${basic.types.map(t=>`<span class="type-chip t-${t}" style="font-size:9px;padding:1px 5px;color:white;border-radius:3px">${t}</span>`).join('')}</div>` : ''}
            ${basic ? `<div class="evo-bst">BST ${basic.bst}</div>` : ''}
          </div>`;
        }).join('')}
      </div>
    `;
  }).join('');

  return `
    <div class="section-title">🔄 Evolusjons-kjede</div>
    <div class="evo-chain">${html}</div>
  `;
}

// =============================================
// === LANGUAGE / TRANSLATIONS ===
// =============================================
const TRANSLATIONS = {
  no: {
    loading: 'Laster Pokémon-database...',
    loaded: 'Pokémon lastet ✓',
    searchPlaceholder: 'Søk på navn eller nummer...',
    allTypes: 'Alle typer',
    allGens: 'Alle gen.',
    sortNum: 'Sorter: #',
    sortName: 'Sorter: Navn',
    sortBst: 'Sorter: BST ↓',
    tabPokedex: '📖 Pokédex',
    tabCompare: '⚖️ Sammenlign',
    tabTeamVsTeam: '⚔️ Lag vs Lag',
    tabTeam: '🛡️ Team',
    selectPokemon: 'Velg en Pokémon fra listen',
    addToTeam: '+ Legg til i team',
    alreadyInTeam: '✓ Allerede i teamet',
    inTeam: '✓ i teamet',
    replaceLabel: '↔️ Erstatt i teamet:',
    tabInfo: '📊 Info',
    tabMoves: '⚔️ Trekk',
    tabMatchups: '🔥 Matchups',
    tabTips: '💡 Tips',
    baseStats: 'Base Stats',
    abilities: 'Abilities',
    pokemonInfo: 'Pokémon-info',
    generation: 'Generasjon',
    eggGroups: 'Egg-grupper',
    growthRate: 'Veksthastighet',
    captureRate: 'Fangst-rate',
    baseHappy: 'Base lykke',
    evoChain: '🔄 Evolusjons-kjede',
    weaknesses: '⚠️ Svakheter',
    resistances: '🛡️ Resistanser',
    immunities: '✨ Immuniteter',
    stabSection: '🗡️ Offensiv dekning (STAB)',
    recommMoves: '⭐ Anbefalte trekk (Pokérogue meta)',
    allMoves: '📚 Alle trekk',
    eggMoves: '🥚 Pokérogue Egg Moves',
    eggMovesNote: 'Lærbare via egg-drops i Pokérogue',
    myTeam: '🛡️ Mitt lag',
    enemyTeam: '⚔️ Motstanders lag',
    teamPlaceholder: 'Legg til Pokémon i begge lag for å se analyse',
    emptySlot: '+ Legg til',
    yourTeam: 'Ditt team',
    addPokemonHint: 'Velg en Pokémon i Pokédex og trykk «Legg til i team». Klikk på en slot for å gå til Pokémonen.',
    variants: 'Varianter / Former:',
    role: {
      sweeper: 'Sweeper', wall: 'Wall', pivot: 'Pivot', support: 'Support', breaker: 'Breaker'
    },
    noResults: 'Ingen Pokémon funnet',
    legendary: '⭐ Legendary / Mythical',
  },
  en: {
    loading: 'Loading Pokémon database...',
    loaded: 'Pokémon loaded ✓',
    searchPlaceholder: 'Search by name or number...',
    allTypes: 'All types',
    allGens: 'All gen.',
    sortNum: 'Sort: #',
    sortName: 'Sort: Name',
    sortBst: 'Sort: BST ↓',
    tabPokedex: '📖 Pokédex',
    tabCompare: '⚖️ Compare',
    tabTeamVsTeam: '⚔️ Team vs Team',
    tabTeam: '🛡️ Team',
    selectPokemon: 'Select a Pokémon from the list',
    addToTeam: '+ Add to team',
    alreadyInTeam: '✓ Already in team',
    inTeam: '✓ in team',
    replaceLabel: '↔️ Replace in team:',
    tabInfo: '📊 Info',
    tabMoves: '⚔️ Moves',
    tabMatchups: '🔥 Matchups',
    tabTips: '💡 Tips',
    baseStats: 'Base Stats',
    abilities: 'Abilities',
    pokemonInfo: 'Pokémon Info',
    generation: 'Generation',
    eggGroups: 'Egg groups',
    growthRate: 'Growth rate',
    captureRate: 'Capture rate',
    baseHappy: 'Base happiness',
    evoChain: '🔄 Evolution chain',
    weaknesses: '⚠️ Weaknesses',
    resistances: '🛡️ Resistances',
    immunities: '✨ Immunities',
    stabSection: '🗡️ Offensive coverage (STAB)',
    recommMoves: '⭐ Recommended moves (Pokérogue meta)',
    allMoves: '📚 All moves',
    eggMoves: '🥚 Pokérogue Egg Moves',
    eggMovesNote: 'Learnable via egg drops in Pokérogue',
    myTeam: '🛡️ My team',
    enemyTeam: '⚔️ Opponent\'s team',
    teamPlaceholder: 'Add Pokémon to both teams to see analysis',
    emptySlot: '+ Add',
    yourTeam: 'Your team',
    addPokemonHint: 'Select a Pokémon in the Pokédex and press «Add to team».',
    variants: 'Variants / Forms:',
    role: {
      sweeper: 'Sweeper', wall: 'Wall', pivot: 'Pivot', support: 'Support', breaker: 'Breaker'
    },
    noResults: 'No Pokémon found',
    legendary: '⭐ Legendary / Mythical',
  },
  de: {
    loading: 'Lade Pokémon-Datenbank...',
    loaded: 'Pokémon geladen ✓',
    searchPlaceholder: 'Nach Name oder Nummer suchen...',
    allTypes: 'Alle Typen', allGens: 'Alle Gen.', sortNum: 'Sort: #', sortName: 'Sort: Name', sortBst: 'Sort: BST ↓',
    tabPokedex: '📖 Pokédex', tabCompare: '⚖️ Vergleich', tabTeamVsTeam: '⚔️ Team vs Team', tabTeam: '🛡️ Team',
    selectPokemon: 'Wähle ein Pokémon aus der Liste', addToTeam: '+ Zum Team hinzufügen',
    alreadyInTeam: '✓ Bereits im Team', inTeam: '✓ im Team', replaceLabel: '↔️ Im Team ersetzen:',
    tabInfo: '📊 Info', tabMoves: '⚔️ Attacken', tabMatchups: '🔥 Matchups', tabTips: '💡 Tipps',
    baseStats: 'Basiswerte', abilities: 'Fähigkeiten', pokemonInfo: 'Pokémon-Info',
    generation: 'Generation', eggGroups: 'Ei-Gruppen', growthRate: 'Wachstumsrate',
    captureRate: 'Fangrate', baseHappy: 'Grundfreundschaft', evoChain: '🔄 Entwicklungsreihe',
    weaknesses: '⚠️ Schwächen', resistances: '🛡️ Resistenzen', immunities: '✨ Immunitäten',
    stabSection: '🗡️ Offensive Abdeckung (STAB)', recommMoves: '⭐ Empfohlene Attacken (Pokérogue)',
    allMoves: '📚 Alle Attacken', eggMoves: '🥚 Pokérogue Ei-Attacken',
    eggMovesNote: 'Über Ei-Drops in Pokérogue lernbar',
    myTeam: '🛡️ Mein Team', enemyTeam: '⚔️ Gegnerisches Team',
    teamPlaceholder: 'Füge Pokémon zu beiden Teams hinzu', emptySlot: '+ Hinzufügen',
    yourTeam: 'Dein Team', addPokemonHint: 'Wähle ein Pokémon im Pokédex.',
    variants: 'Varianten / Formen:', role: { sweeper:'Sweeper',wall:'Wall',pivot:'Pivot',support:'Support',breaker:'Breaker' },
    noResults: 'Keine Pokémon gefunden', legendary: '⭐ Legendary / Mythical',
  },
  fr: {
    loading: 'Chargement de la base de données...',
    loaded: 'Pokémon chargés ✓',
    searchPlaceholder: 'Rechercher par nom ou numéro...',
    allTypes: 'Tous les types', allGens: 'Toutes gen.', sortNum: 'Tri: #', sortName: 'Tri: Nom', sortBst: 'Tri: BST ↓',
    tabPokedex: '📖 Pokédex', tabCompare: '⚖️ Comparer', tabTeamVsTeam: '⚔️ Équipe vs Équipe', tabTeam: '🛡️ Équipe',
    selectPokemon: 'Sélectionner un Pokémon', addToTeam: '+ Ajouter à l\'équipe',
    alreadyInTeam: '✓ Déjà dans l\'équipe', inTeam: '✓ dans l\'équipe', replaceLabel: '↔️ Remplacer dans l\'équipe:',
    tabInfo: '📊 Info', tabMoves: '⚔️ Capacités', tabMatchups: '🔥 Matchups', tabTips: '💡 Conseils',
    baseStats: 'Stats de base', abilities: 'Talents', pokemonInfo: 'Info Pokémon',
    generation: 'Génération', eggGroups: 'Groupes Œuf', growthRate: 'Taux de croissance',
    captureRate: 'Taux de capture', baseHappy: 'Bonheur de base', evoChain: '🔄 Chaîne d\'évolution',
    weaknesses: '⚠️ Faiblesses', resistances: '🛡️ Résistances', immunities: '✨ Immunités',
    stabSection: '🗡️ Couverture offensive (STAB)', recommMoves: '⭐ Capacités recommandées',
    allMoves: '📚 Toutes les capacités', eggMoves: '🥚 Capacités Œuf Pokérogue',
    eggMovesNote: 'Apprenables via les drops d\'œufs dans Pokérogue',
    myTeam: '🛡️ Mon équipe', enemyTeam: '⚔️ Équipe adverse',
    teamPlaceholder: 'Ajoutez des Pokémon aux deux équipes', emptySlot: '+ Ajouter',
    yourTeam: 'Votre équipe', addPokemonHint: 'Choisissez un Pokémon dans le Pokédex.',
    variants: 'Variantes / Formes:', role: { sweeper:'Sweeper',wall:'Mur',pivot:'Pivot',support:'Support',breaker:'Casseur' },
    noResults: 'Aucun Pokémon trouvé', legendary: '⭐ Légendaire / Mythique',
  },
  es: {
    loading: 'Cargando base de datos de Pokémon...',
    loaded: 'Pokémon cargados ✓',
    searchPlaceholder: 'Buscar por nombre o número...',
    allTypes: 'Todos los tipos', allGens: 'Todos gen.', sortNum: 'Ord: #', sortName: 'Ord: Nombre', sortBst: 'Ord: BST ↓',
    tabPokedex: '📖 Pokédex', tabCompare: '⚖️ Comparar', tabTeamVsTeam: '⚔️ Equipo vs Equipo', tabTeam: '🛡️ Equipo',
    selectPokemon: 'Selecciona un Pokémon', addToTeam: '+ Añadir al equipo',
    alreadyInTeam: '✓ Ya en el equipo', inTeam: '✓ en el equipo', replaceLabel: '↔️ Reemplazar en el equipo:',
    tabInfo: '📊 Info', tabMoves: '⚔️ Movimientos', tabMatchups: '🔥 Matchups', tabTips: '💡 Consejos',
    baseStats: 'Stats base', abilities: 'Habilidades', pokemonInfo: 'Info Pokémon',
    generation: 'Generación', eggGroups: 'Grupos huevo', growthRate: 'Tasa de crecimiento',
    captureRate: 'Tasa de captura', baseHappy: 'Felicidad base', evoChain: '🔄 Cadena evolutiva',
    weaknesses: '⚠️ Debilidades', resistances: '🛡️ Resistencias', immunities: '✨ Inmunidades',
    stabSection: '🗡️ Cobertura ofensiva (STAB)', recommMoves: '⭐ Movimientos recomendados',
    allMoves: '📚 Todos los movimientos', eggMoves: '🥚 Movimientos Huevo Pokérogue',
    eggMovesNote: 'Aprendibles mediante drops de huevo en Pokérogue',
    myTeam: '🛡️ Mi equipo', enemyTeam: '⚔️ Equipo rival',
    teamPlaceholder: 'Añade Pokémon a ambos equipos', emptySlot: '+ Añadir',
    yourTeam: 'Tu equipo', addPokemonHint: 'Elige un Pokémon en el Pokédex.',
    variants: 'Variantes / Formas:', role: { sweeper:'Sweeper',wall:'Muro',pivot:'Pivot',support:'Soporte',breaker:'Rompe' },
    noResults: 'No se encontraron Pokémon', legendary: '⭐ Legendario / Mítico',
  },
  it: {
    loading: 'Caricamento database Pokémon...',
    loaded: 'Pokémon caricati ✓',
    searchPlaceholder: 'Cerca per nome o numero...',
    allTypes: 'Tutti i tipi', allGens: 'Tutti gen.', sortNum: 'Ord: #', sortName: 'Ord: Nome', sortBst: 'Ord: BST ↓',
    tabPokedex: '📖 Pokédex', tabCompare: '⚖️ Confronta', tabTeamVsTeam: '⚔️ Team vs Team', tabTeam: '🛡️ Team',
    selectPokemon: 'Seleziona un Pokémon', addToTeam: '+ Aggiungi al team',
    alreadyInTeam: '✓ Già nel team', inTeam: '✓ nel team', replaceLabel: '↔️ Sostituisci nel team:',
    tabInfo: '📊 Info', tabMoves: '⚔️ Mosse', tabMatchups: '🔥 Matchup', tabTips: '💡 Consigli',
    baseStats: 'Statistiche base', abilities: 'Abilità', pokemonInfo: 'Info Pokémon',
    generation: 'Generazione', eggGroups: 'Gruppi Uovo', growthRate: 'Tasso di crescita',
    captureRate: 'Tasso di cattura', baseHappy: 'Felicità base', evoChain: '🔄 Catena evolutiva',
    weaknesses: '⚠️ Debolezze', resistances: '🛡️ Resistenze', immunities: '✨ Immunità',
    stabSection: '🗡️ Copertura offensiva (STAB)', recommMoves: '⭐ Mosse consigliate',
    allMoves: '📚 Tutte le mosse', eggMoves: '🥚 Mosse Uovo Pokérogue',
    eggMovesNote: 'Apprendibili tramite drop uova in Pokérogue',
    myTeam: '🛡️ Il mio team', enemyTeam: '⚔️ Team avversario',
    teamPlaceholder: 'Aggiungi Pokémon a entrambi i team', emptySlot: '+ Aggiungi',
    yourTeam: 'Il tuo team', addPokemonHint: 'Scegli un Pokémon nel Pokédex.',
    variants: 'Varianti / Forme:', role: { sweeper:'Sweeper',wall:'Wall',pivot:'Pivot',support:'Supporto',breaker:'Breaker' },
    noResults: 'Nessun Pokémon trovato', legendary: '⭐ Leggendario / Mitico',
  },
  pt: {
    loading: 'Carregando banco de dados...',
    loaded: 'Pokémon carregados ✓',
    searchPlaceholder: 'Buscar por nome ou número...',
    allTypes: 'Todos os tipos', allGens: 'Todas gen.', sortNum: 'Ord: #', sortName: 'Ord: Nome', sortBst: 'Ord: BST ↓',
    tabPokedex: '📖 Pokédex', tabCompare: '⚖️ Comparar', tabTeamVsTeam: '⚔️ Time vs Time', tabTeam: '🛡️ Time',
    selectPokemon: 'Selecione um Pokémon', addToTeam: '+ Adicionar ao time',
    alreadyInTeam: '✓ Já no time', inTeam: '✓ no time', replaceLabel: '↔️ Substituir no time:',
    tabInfo: '📊 Info', tabMoves: '⚔️ Golpes', tabMatchups: '🔥 Matchups', tabTips: '💡 Dicas',
    baseStats: 'Stats base', abilities: 'Habilidades', pokemonInfo: 'Info Pokémon',
    generation: 'Geração', eggGroups: 'Grupos Ovo', growthRate: 'Taxa de crescimento',
    captureRate: 'Taxa de captura', baseHappy: 'Felicidade base', evoChain: '🔄 Cadeia evolutiva',
    weaknesses: '⚠️ Fraquezas', resistances: '🛡️ Resistências', immunities: '✨ Imunidades',
    stabSection: '🗡️ Cobertura ofensiva (STAB)', recommMoves: '⭐ Golpes recomendados',
    allMoves: '📚 Todos os golpes', eggMoves: '🥚 Golpes Ovo Pokérogue',
    eggMovesNote: 'Aprendíveis via drops de ovos no Pokérogue',
    myTeam: '🛡️ Meu time', enemyTeam: '⚔️ Time adversário',
    teamPlaceholder: 'Adicione Pokémon a ambos os times', emptySlot: '+ Adicionar',
    yourTeam: 'Seu time', addPokemonHint: 'Escolha um Pokémon no Pokédex.',
    variants: 'Variantes / Formas:', role: { sweeper:'Sweeper',wall:'Muralha',pivot:'Pivot',support:'Suporte',breaker:'Breaker' },
    noResults: 'Nenhum Pokémon encontrado', legendary: '⭐ Lendário / Mítico',
  },
  ja: {
    loading: 'ポケモンデータベースを読み込み中...',
    loaded: 'ポケモン読み込み完了 ✓',
    searchPlaceholder: '名前または番号で検索...',
    allTypes: 'すべてのタイプ', allGens: 'すべての世代', sortNum: '並び替え: #', sortName: '並び替え: 名前', sortBst: '並び替え: BST ↓',
    tabPokedex: '📖 ポケモン図鑑', tabCompare: '⚖️ 比較', tabTeamVsTeam: '⚔️ チーム対決', tabTeam: '🛡️ チーム',
    selectPokemon: 'リストからポケモンを選択', addToTeam: '+ チームに追加',
    alreadyInTeam: '✓ すでにチームにいます', inTeam: '✓ チームにいます', replaceLabel: '↔️ チームで交代:',
    tabInfo: '📊 情報', tabMoves: '⚔️ わざ', tabMatchups: '🔥 相性', tabTips: '💡 ヒント',
    baseStats: '基本ステータス', abilities: 'とくせい', pokemonInfo: 'ポケモン情報',
    generation: '世代', eggGroups: 'タマゴグループ', growthRate: '成長速度',
    captureRate: '捕捉率', baseHappy: '基本なつき度', evoChain: '🔄 進化系統',
    weaknesses: '⚠️ 弱点', resistances: '🛡️ 耐性', immunities: '✨ 無効',
    stabSection: '🗡️ 攻撃相性 (STAB)', recommMoves: '⭐ おすすめわざ (Pokérogue)',
    allMoves: '📚 全わざ', eggMoves: '🥚 Pokérogue タマゴわざ',
    eggMovesNote: 'Pokérogue のタマゴドロップで習得可能',
    myTeam: '🛡️ 自分のチーム', enemyTeam: '⚔️ 相手チーム',
    teamPlaceholder: '両チームにポケモンを追加してください', emptySlot: '+ 追加',
    yourTeam: '自分のチーム', addPokemonHint: '図鑑でポケモンを選択してください。',
    variants: 'フォルム:', role: { sweeper:'アタッカー',wall:'クッション',pivot:'ピボット',support:'サポート',breaker:'ブレイカー' },
    noResults: 'ポケモンが見つかりません', legendary: '⭐ 伝説 / 幻',
  },
  ko: {
    loading: '포켓몬 데이터베이스 로딩 중...',
    loaded: '포켓몬 로드 완료 ✓',
    searchPlaceholder: '이름 또는 번호로 검색...',
    allTypes: '모든 타입', allGens: '모든 세대', sortNum: '정렬: #', sortName: '정렬: 이름', sortBst: '정렬: BST ↓',
    tabPokedex: '📖 포켓몬도감', tabCompare: '⚖️ 비교', tabTeamVsTeam: '⚔️ 팀 대결', tabTeam: '🛡️ 팀',
    selectPokemon: '목록에서 포켓몬 선택', addToTeam: '+ 팀에 추가',
    alreadyInTeam: '✓ 이미 팀에 있음', inTeam: '✓ 팀에 있음', replaceLabel: '↔️ 팀에서 교체:',
    tabInfo: '📊 정보', tabMoves: '⚔️ 기술', tabMatchups: '🔥 상성', tabTips: '💡 팁',
    baseStats: '기본 능력치', abilities: '특성', pokemonInfo: '포켓몬 정보',
    generation: '세대', eggGroups: '알 그룹', growthRate: '성장 속도',
    captureRate: '포획률', baseHappy: '기본 친밀도', evoChain: '🔄 진화 계통',
    weaknesses: '⚠️ 약점', resistances: '🛡️ 반감', immunities: '✨ 무효',
    stabSection: '🗡️ 공격 상성 (STAB)', recommMoves: '⭐ 추천 기술 (Pokérogue)',
    allMoves: '📚 모든 기술', eggMoves: '🥚 Pokérogue 알 기술',
    eggMovesNote: 'Pokérogue의 알 드랍으로 습득 가능',
    myTeam: '🛡️ 내 팀', enemyTeam: '⚔️ 상대 팀',
    teamPlaceholder: '양 팀에 포켓몬을 추가하세요', emptySlot: '+ 추가',
    yourTeam: '내 팀', addPokemonHint: '포켓덱스에서 포켓몬을 선택하세요.',
    variants: '폼:', role: { sweeper:'스위퍼',wall:'월',pivot:'피벗',support:'서포트',breaker:'브레이커' },
    noResults: '포켓몬을 찾을 수 없음', legendary: '⭐ 전설 / 환상',
  },
  zh: {
    loading: '正在加载宝可梦数据库...',
    loaded: '宝可梦加载完成 ✓',
    searchPlaceholder: '按名称或编号搜索...',
    allTypes: '所有属性', allGens: '所有世代', sortNum: '排序: #', sortName: '排序: 名称', sortBst: '排序: BST ↓',
    tabPokedex: '📖 图鉴', tabCompare: '⚖️ 比较', tabTeamVsTeam: '⚔️ 队伍对战', tabTeam: '🛡️ 队伍',
    selectPokemon: '从列表中选择宝可梦', addToTeam: '+ 加入队伍',
    alreadyInTeam: '✓ 已在队伍中', inTeam: '✓ 在队伍中', replaceLabel: '↔️ 替换队伍成员:',
    tabInfo: '📊 信息', tabMoves: '⚔️ 招式', tabMatchups: '🔥 克制关系', tabTips: '💡 建议',
    baseStats: '基础能力值', abilities: '特性', pokemonInfo: '宝可梦信息',
    generation: '世代', eggGroups: '蛋组', growthRate: '成长速度',
    captureRate: '捕获率', baseHappy: '基础亲密度', evoChain: '🔄 进化链',
    weaknesses: '⚠️ 弱点', resistances: '🛡️ 抵抗', immunities: '✨ 无效',
    stabSection: '🗡️ 进攻相克 (STAB)', recommMoves: '⭐ 推荐招式 (Pokérogue)',
    allMoves: '📚 所有招式', eggMoves: '🥚 Pokérogue 蛋招式',
    eggMovesNote: '可通过Pokérogue中的蛋掉落学习',
    myTeam: '🛡️ 我的队伍', enemyTeam: '⚔️ 对手队伍',
    teamPlaceholder: '向双方队伍添加宝可梦以查看分析', emptySlot: '+ 添加',
    yourTeam: '你的队伍', addPokemonHint: '在图鉴中选择宝可梦。',
    variants: '形态:', role: { sweeper:'攻击手',wall:'盾牌',pivot:'枢纽',support:'辅助',breaker:'破墙手' },
    noResults: '未找到宝可梦', legendary: '⭐ 传说 / 幻象',
  }
};

let currentLang = 'no';
function t(key) {
  const parts = key.split('.');
  let val = TRANSLATIONS[currentLang];
  for (const p of parts) val = val?.[p];
  if (val !== undefined) return val;
  // Fallback to English
  val = TRANSLATIONS['en'];
  for (const p of parts) val = val?.[p];
  return val || key;
}

function selectLang(lang) {
  currentLang = lang;
  localStorage.setItem('pokerouge_lang', lang);
  document.getElementById('lang-screen').style.display = 'none';
  document.getElementById('app').style.display = 'flex';
  applyTranslations();
  init();
}

function applyTranslations() {
  // Header
  const hs = document.getElementById('header-status');
  if (hs) hs.textContent = t('loading');

  // Tabs
  const tabs = document.querySelectorAll('.tab[data-tab]');
  tabs.forEach(tab => {
    const key = 'tab' + tab.dataset.tab.charAt(0).toUpperCase() + tab.dataset.tab.slice(1).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    const label = TRANSLATIONS[currentLang]['tab' + tab.dataset.tab.charAt(0).toUpperCase() + tab.dataset.tab.slice(1).replace(/-./g, m => m[1].toUpperCase())];
    if (label) {
      const badge = tab.querySelector('.badge');
      tab.textContent = label;
      if (badge) tab.appendChild(badge);
    }
  });

  // Search placeholder
  const si = document.getElementById('search-input');
  if (si) si.placeholder = t('searchPlaceholder');

  // Filters
  const typeFilter = document.getElementById('type-filter');
  if (typeFilter?.options[0]) typeFilter.options[0].text = t('allTypes');
  const genFilter = document.getElementById('gen-filter');
  if (genFilter?.options[0]) genFilter.options[0].text = t('allGens');
  const sortFilter = document.getElementById('sort-filter');
  if (sortFilter?.options[0]) { sortFilter.options[0].text = t('sortNum'); sortFilter.options[1].text = t('sortName'); sortFilter.options[2].text = t('sortBst'); }

  // Placeholder text
  const dp = document.querySelector('.detail-placeholder .placeholder-text');
  if (dp) dp.textContent = t('selectPokemon');

  // Team note
  const tn = document.querySelector('.team-note');
  if (tn) tn.textContent = t('addPokemonHint');
}
