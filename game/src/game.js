'use strict';
/* STARFORGE RELIQUARY — a roguelike deckbuilder in a clockwork observatory.
   You are the last Reliquary Keeper: climb 12 floors of the Starforge,
   draft a deck from 40 cards, collect 14 relics, and unmake the Archon
   who is forging a dying star into a crown. Mouse + full keyboard. */
const $ = s => document.querySelector(s);
const stage = $('#stage');
const params = new URLSearchParams(location.search);
function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
let rng = mulberry(7);
const ri = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = arr => arr[Math.floor(rng() * arr.length)];
function shuffled(arr) { const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]; } return a; }
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/* ---------------- audio: tiny WebAudio forge sounds ---------------- */
let AC = null;
function tone(freq, dur, type, vol, slide) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, AC.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.08, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + dur);
    o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + dur);
  } catch (e) { /* silent */ }
}
const sfx = {
  play: () => tone(660, .12, 'triangle', .06, 990),
  hit: () => tone(160, .16, 'sawtooth', .07, 70),
  block: () => tone(320, .14, 'square', .045, 240),
  hurt: () => tone(220, .22, 'sawtooth', .08, 110),
  coin: () => { tone(1180, .1, 'sine', .06); setTimeout(() => tone(1560, .16, 'sine', .06), 70); },
  draft: () => { tone(523, .14, 'triangle', .06); setTimeout(() => tone(784, .2, 'triangle', .06), 90); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .3, 'triangle', .07), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, .34, 'triangle', .07), i * 160)),
};

/* ---------------- run state ---------------- */
let G = null;
function newRun(seed) {
  rng = mulberry(seed);
  G = { seed, screen: 'title', hp: 72, maxHp: 72, gold: 99, floor: 0,
    deck: [], relics: [], potions: [], map: null, nodeId: null,
    combat: null, reward: null, shop: null, event: null, log: [],
    stats: { battles: 0, elites: 0, cards: 0, goldEarned: 0, turns: 0 },
    revived: false, selCard: -1, selTarget: 0, msg: '' };
  const starter = ['strike','strike','strike','strike','strike',
    'guard','guard','guard','guard','ember'];
  G.deck = starter.map(id => ({ id, up: false }));
  G.relics = ['heart'];
  G.potions = ['might'];
  G.map = buildMap();
}
const hasRelic = id => G.relics.includes(id);
function gainGold(n) {
  if (hasRelic('purse')) n = Math.round(n * 1.25);
  G.gold += n; G.stats.goldEarned += n;
}
function heal(n) { G.hp = Math.min(G.maxHp, G.hp + n); }

/* ---------------- map: 12 floors, branching ---------------- */
function buildMap() {
  const floors = [];
  const kindsFor = f => {
    if (f === 0) return ['battle'];
    if (f === 11) return ['boss'];
    if (f === 5) return ['treasure'];
    if (f === 10) return ['rest'];
    const pool = ['battle','battle','battle','event','shop','rest'];
    if (f >= 3) pool.push('elite');
    if (f >= 6) pool.push('elite','battle');
    return pool;
  };
  for (let f = 0; f < 12; f++) {
    const count = (f === 0 || f === 11) ? 1 : ri(3, 4);
    const row = [];
    for (let c = 0; c < count; c++) {
      let kind = f === 0 ? 'battle' : f === 11 ? 'boss' : pick(kindsFor(f));
      if (f === 5 && c === 1) kind = 'treasure';
      if (f === 10 && c === 1) kind = 'rest';
      if (f === 1) kind = 'battle';
      row.push({ id: f + '-' + c, floor: f, col: c, cols: count, kind,
        x: count === 1 ? 490 : 95 + c * (790 / (count - 1)) + ri(-22, 22),
        y: 556 - f * 48, links: [], done: false });
    }
    floors.push(row);
  }
  for (let f = 0; f < 11; f++) for (const n of floors[f]) {
    const next = floors[f + 1];
    const near = [...next].sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x));
    n.links = [near[0].id];
    if (near[1] && rng() < 0.72) n.links.push(near[1].id);
  }
  // guarantee every node has an incoming link
  for (let f = 1; f < 12; f++) for (const n of floors[f]) {
    if (!floors[f - 1].some(p => p.links.includes(n.id))) {
      const near = [...floors[f - 1]].sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x))[0];
      near.links.push(n.id);
    }
  }
  return floors.flat();
}
const nodeById = id => G.map.find(n => n.id === id);
function reachable() {
  if (!G.nodeId) return G.map.filter(n => n.floor === 0).map(n => n.id);
  return nodeById(G.nodeId).links;
}

/* ---------------- combat ---------------- */
function foeInstance(def, floor) {
  const scale = def.tier >= 9 ? 1 : 1 + floor * 0.045;
  const hp = Math.round(def.hp * scale * (0.92 + rng() * 0.16));
  return { def, name: def.name, art: def.art, hp, maxHp: hp, block: 0,
    str: 0, weak: 0, vuln: 0, scorch: 0, moveIdx: ri(0, def.moves.length - 1),
    intent: null, phase2: false, charged: false };
}
function chooseIntent(foe) {
  const moves = (foe.phase2 && foe.def.phase2Moves) ? foe.def.phase2Moves : foe.def.moves;
  foe.intent = moves[foe.moveIdx % moves.length];
  foe.moveIdx++;
}
function startCombat(kind) {
  const floor = G.floor;
  let defs = [];
  if (kind === 'boss') defs = [BOSS];
  else if (kind === 'elite') defs = [pick(ELITES)];
  else {
    const tier = floor < 3 ? 1 : floor < 7 ? 2 : 3;
    const pool = FOES.filter(f => f.tier <= tier);
    const count = floor === 0 ? 2 : ri(2, 3);
    for (let i = 0; i < count; i++) defs.push(pick(pool));
    if (floor === 0) defs = [FOES[0], FOES[2]];
  }
  const C = { kind, foes: defs.map(d => foeInstance(d, floor)), turn: 0,
    energy: 3, maxEnergy: 3, block: 0, str: 0, dex: 0, plating: 0,
    weak: 0, vuln: 0, charge: 0, firstAttackUsed: false,
    draw: shuffled(G.deck.map(c => ({ ...c }))), hand: [], discard: [], exhaust: [] };
  if (hasRelic('aegis')) C.block += 8;
  if (hasRelic('anvil')) C.str += 1;
  if (hasRelic('mirror')) C.plating += 2;
  if (hasRelic('veil')) C.foes.forEach(f => f.weak += 1);
  G.combat = C; G.screen = 'combat'; G.selCard = -1; G.selTarget = 0;
  G.log = [kind === 'boss' ? '<b>THE STARFORGE ARCHON</b> rises from the crucible!'
    : kind === 'elite' ? '<b>Elite!</b> ' + C.foes[0].name + ' bars the way.'
    : 'Enemies approach: ' + C.foes.map(f => f.name).join(', ') + '.'];
  C.foes.forEach(chooseIntent);
  beginTurn(true);
}
function drawCards(n) {
  const C = G.combat;
  for (let i = 0; i < n; i++) {
    if (!C.draw.length) { C.draw = shuffled(C.discard); C.discard = []; }
    if (!C.draw.length || C.hand.length >= 10) break;
    C.hand.push(C.draw.pop());
  }
}
function beginTurn(first) {
  const C = G.combat;
  C.turn++; G.stats.turns++;
  C.block = C.plating;
  C.energy = C.maxEnergy + C.charge; C.charge = 0;
  if (first && hasRelic('bell')) C.energy += 1;
  if (hasRelic('hourglass') && C.turn % 3 === 0) C.energy += 1;
  drawCards(5 + (first && hasRelic('lens') ? 1 : 0));
  if (C.weak > 0) C.weak--;
  if (C.vuln > 0) C.vuln--;
  G.msg = 'Your turn — play cards, then End Turn (E)';
  render();
}
function cardFx(card) { const d = CARD_BY_ID[card.id]; return card.up ? d.upFx : d.fx; }
function cardText(card) { const d = CARD_BY_ID[card.id]; return card.up ? d.upText : d.text; }
function needsTarget(card) {
  const fx = cardFx(card);
  return (fx.dmg || fx.weak || fx.vuln || fx.scorch || fx.scorchMult) && !fx.aoe && !fx.randomHits;
}
function damageFoe(foe, base, opts) {
  const C = G.combat; opts = opts || {};
  let dmg = base + (opts.fromCard ? C.str : 0);
  if (opts.fromCard && C.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (opts.fromCard && C.hand.some(c => c.id === 'doubt')) dmg = Math.max(0, dmg - 1);
  if (foe.vuln > 0 && opts.fromCard) dmg = Math.floor(dmg * 1.5);
  if (opts.fromCard && !C.firstAttackUsed && hasRelic('fang')) { dmg += 6; C.firstAttackUsed = true; }
  dmg = Math.max(0, dmg);
  const blocked = Math.min(foe.block, dmg);
  foe.block -= blocked; foe.hp -= (dmg - blocked);
  return dmg;
}
function logLine(s) { G.log.unshift(s); G.log = G.log.slice(0, 5); }
function playCard(idx, targetIdx) {
  const C = G.combat; if (!C) return;
  const card = C.hand[idx]; if (!card) return;
  const def = CARD_BY_ID[card.id], fx = cardFx(card);
  if (fx.unplayable) { G.msg = def.name + ' is unplayable.'; render(); return; }
  if (def.cost > C.energy) { G.msg = 'Not enough Energy for ' + def.name + '.'; render(); return; }
  const alive = C.foes.map((f, i) => f.hp > 0 ? i : -1).filter(i => i >= 0);
  let targets = alive;
  if (needsTarget(card)) {
    targets = [targetIdx != null && C.foes[targetIdx] && C.foes[targetIdx].hp > 0
      ? targetIdx : alive[0]];
  }
  C.energy -= def.cost;
  C.hand.splice(idx, 1);
  G.selCard = -1; sfx.play();
  const names = [];
  const hitOne = (foe, base) => {
    const dealt = damageFoe(foe, base, { fromCard: true });
    names.push(foe.name + ' −' + dealt);
    floater(foe, '−' + dealt);
  };
  if (fx.scorchMult) targets.forEach(i => hitOne(C.foes[i], C.foes[i].scorch * fx.scorchMult));
  if (fx.dmg) {
    if (fx.randomHits) for (let h = 0; h < fx.randomHits; h++) {
      const a = C.foes.filter(f => f.hp > 0); if (!a.length) break;
      hitOne(pick(a), fx.dmg);
    } else targets.forEach(i => {
      for (let h = 0; h < (fx.hits || 1); h++) if (C.foes[i].hp > 0) hitOne(C.foes[i], fx.dmg);
      if (fx.scorchBonus && C.foes[i].scorch > 0) hitOne(C.foes[i], fx.scorchBonus);
    });
  }
  targets.forEach(i => { const f = C.foes[i];
    if (fx.weak) f.weak += fx.weak;
    if (fx.vuln) f.vuln += fx.vuln;
    if (fx.scorch) f.scorch += fx.scorch; });
  if (fx.block) { C.block += fx.block + C.dex; sfx.block(); }
  if (fx.draw) drawCards(fx.draw);
  if (fx.energy) C.energy += fx.energy;
  if (fx.charge) C.charge += fx.charge;
  if (fx.str) C.str += fx.str;
  if (fx.dex) C.dex += fx.dex;
  if (fx.plating) { C.plating += fx.plating; C.block += fx.plating; }
  if (fx.heal) heal(fx.heal);
  if (fx.gold) { gainGold(fx.gold); sfx.coin(); }
  logLine('<b>' + def.name + (card.up ? '+' : '') + '</b>' +
    (names.length ? ' → ' + names.join(', ') : ''));
  if (def.type === 'Power' || fx.exhaustSelf) C.exhaust.push(card);
  else C.discard.push(card);
  checkBossPhase();
  if (C.foes.every(f => f.hp <= 0)) return winCombat();
  render();
}
function checkBossPhase() {
  const C = G.combat;
  for (const f of C.foes) if (f.def.phase2Moves && !f.phase2 && f.hp > 0 && f.hp <= f.maxHp / 2) {
    f.phase2 = true; f.str += 2; f.block += 20; f.moveIdx = 0; chooseIntent(f);
    logLine('<b>PHASE 2!</b> The Archon cracks open — a dying star burns inside!');
    G.msg = '⚠ THE ARCHON ENTERS PHASE 2 ⚠';
    sfx.hurt();
  }
}
function hurtHero(dmg, source) {
  const C = G.combat;
  if (C.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(C.block, dmg);
  C.block -= blocked; G.hp -= (dmg - blocked);
  floater(null, '−' + dmg);
  logLine(source + ' hits you for <b>' + dmg + '</b>' + (blocked ? ' (' + blocked + ' blocked)' : ''));
  if (dmg - blocked > 0) sfx.hurt();
}
function endTurn() {
  const C = G.combat; if (!C) return;
  // status cards exhaust, the rest discard
  C.hand.forEach(c => (c.id === 'slagpile' ? C.exhaust : C.discard).push(c));
  C.hand = [];
  for (const foe of C.foes) {
    if (foe.hp <= 0) continue;
    if (foe.scorch > 0) { foe.hp -= foe.scorch; floater(foe, '−' + foe.scorch + ' scorch');
      logLine(foe.name + ' burns for <b>' + foe.scorch + '</b> (Scorch)');
      foe.scorch = Math.max(0, foe.scorch - 1); }
    if (foe.hp <= 0) { logLine('<b>' + foe.name + ' is unmade!</b>'); continue; }
    foe.block = 0;
    const mv = foe.intent;
    if (mv.kind === 'atk') {
      let dmg = mv.dmg + foe.str;
      if (foe.weak > 0) dmg = Math.floor(dmg * 0.75);
      for (let h = 0; h < (mv.hits || 1); h++) hurtHero(Math.max(0, dmg), foe.name);
    } else if (mv.kind === 'block') { foe.block += mv.amt; logLine(foe.name + ' gains ' + mv.amt + ' Block'); }
    else if (mv.kind === 'buff') { foe.str += mv.str; logLine(foe.name + ' gains ' + mv.str + ' Strength'); }
    else if (mv.kind === 'debuff') {
      if (mv.weak) C.weak += mv.weak;
      if (mv.vuln) C.vuln += mv.vuln;
      logLine(foe.name + ' curses you: ' + mv.label.replace('Applies ', ''));
    } else if (mv.kind === 'slag') {
      for (let i = 0; i < mv.n; i++) C.discard.push({ id: 'slagpile', up: false });
      logLine(foe.name + ' fills your discard with Slag');
    } else if (mv.kind === 'charge') logLine('<b>' + foe.name + ' is charging — brace yourself!</b>');
    if (foe.weak > 0) foe.weak--;
    if (foe.vuln > 0) foe.vuln--;
    chooseIntent(foe);
    if (G.hp <= 0) return heroDied();
  }
  checkBossPhase();
  if (C.foes.every(f => f.hp <= 0)) return winCombat();
  beginTurn(false);
}
function heroDied() {
  if (hasRelic('seed') && !G.revived) {
    G.revived = true; G.hp = Math.round(G.maxHp * 0.3);
    logLine('<b>Phoenix Seed!</b> You rise from your own ashes at ' + G.hp + ' HP.');
    G.msg = 'The Phoenix Seed revives you!';
    beginTurn(false); return;
  }
  G.hp = 0; G.screen = 'dead'; sfx.lose(); render();
}
function draftChoices(n) {
  const pool = CARDS.filter(c => ['common','uncommon','rare'].includes(c.rarity));
  const out = [];
  while (out.length < n) {
    const roll = rng();
    const rarity = roll < 0.58 ? 'common' : roll < 0.88 ? 'uncommon' : 'rare';
    const c = pick(pool.filter(x => x.rarity === rarity));
    if (!out.includes(c.id)) out.push(c.id);
  }
  return out;
}
function winCombat() {
  const C = G.combat, kind = C.kind;
  G.stats.battles++; if (kind === 'elite') G.stats.elites++;
  if (hasRelic('heart')) heal(6);
  const gold = kind === 'boss' ? 0 : kind === 'elite' ? ri(55, 80) : ri(14, 30);
  if (gold) gainGold(gold);
  sfx.win();
  if (kind === 'boss') { G.screen = 'win'; G.combat = null; render(); return; }
  G.reward = { cards: draftChoices(3), gold,
    relic: kind === 'elite' ? randomRelic() : null,
    potion: rng() < 0.4 ? pick(POTIONS).id : null };
  G.combat = null; G.screen = 'reward'; render();
}
function randomRelic() {
  const left = RELICS.filter(r => !G.relics.includes(r.id));
  return left.length ? pick(left).id : null;
}
function gainRelic(id) {
  if (!id || G.relics.includes(id)) return;
  G.relics.push(id);
  if (id === 'crown') { G.maxHp += 10; heal(10); }
}
function usePotion(idx) {
  const C = G.combat; if (!C || !G.potions[idx]) return;
  const id = G.potions.splice(idx, 1)[0];
  const mult = hasRelic('flask') ? 2 : 1;
  if (id === 'might') C.str += 3 * mult;
  if (id === 'swift') drawCards(3 * mult);
  if (id === 'stone') C.block += 15 * mult;
  if (id === 'fire') C.foes.forEach(f => { if (f.hp > 0) { f.hp -= 20 * mult; floater(f, '−' + 20 * mult); } });
  if (id === 'vigor') C.energy += 2 * mult;
  if (id === 'regen') heal(18 * mult);
  logLine('Used <b>' + POTIONS.find(p => p.id === id).name + '</b>');
  sfx.draft(); checkBossPhase();
  if (C.foes.every(f => f.hp <= 0)) return winCombat();
  render();
}

/* ---------------- rooms ---------------- */
function enterNode(id) {
  const n = nodeById(id);
  if (!reachable().includes(id)) return;
  G.nodeId = id; G.floor = n.floor; n.done = true;
  if (n.kind === 'battle' || n.kind === 'elite' || n.kind === 'boss') startCombat(n.kind);
  else if (n.kind === 'shop') openShop();
  else if (n.kind === 'rest') { G.screen = 'rest'; render(); }
  else if (n.kind === 'treasure') {
    G.reward = { cards: [], gold: 0, relic: randomRelic(), potion: pick(POTIONS).id, treasure: true };
    gainGold(40); G.reward.gold = 40; G.screen = 'reward'; render();
  } else if (n.kind === 'event') { G.event = pick(EVENTS); G.screen = 'event'; render(); }
}
function openShop() {
  const disc = hasRelic('key') ? 0.8 : 1;
  G.shop = {
    cards: draftChoices(3).map(id => ({ id, price: Math.round(
      ({common: 45, uncommon: 75, rare: 130}[CARD_BY_ID[id].rarity] + ri(-6, 10)) * disc), sold: false })),
    relic: (() => { const r = randomRelic();
      return r ? { id: r, price: Math.round(150 * disc), sold: false } : null; })(),
    potion: { id: pick(POTIONS).id, price: Math.round(40 * disc), sold: false },
    removal: Math.round(75 * disc), removed: false,
  };
  G.screen = 'shop'; render();
}
function applyEvent(fx) {
  const upgradable = G.deck.filter(c => !c.up && CARD_BY_ID[c.id].rarity !== 'status');
  if (fx === 'upgradeRandom' && upgradable.length) pick(upgradable).up = true;
  if (fx === 'goldHurt') { gainGold(70); G.hp -= 6; }
  if (fx === 'removeCard' && G.deck.length > 5)
    G.deck.splice(ri(0, G.deck.length - 1), 1);
  if (fx === 'buyRare' && G.gold >= 50) { G.gold -= 50;
    G.deck.push({ id: pick(CARDS.filter(c => c.rarity === 'rare')).id, up: false }); }
  if (fx === 'relicHurt') { gainRelic(randomRelic()); G.hp -= 8; }
  if (fx === 'healPct') heal(Math.round(G.maxHp * 0.25));
  if (fx === 'doubtRelic') { G.deck.push({ id: 'doubt', up: false }); gainRelic('anvil'); }
  if (fx === 'rareHurt') { G.deck.push({ id: pick(CARDS.filter(c => c.rarity === 'rare')).id, up: false }); G.hp -= 5; }
  if (fx === 'gold') gainGold(90);
  if (fx === 'healFlat') heal(20);
  if (G.hp <= 0) { G.hp = 1; }
  sfx.draft(); G.screen = 'map'; render();
}

/* ---------------- rendering ---------------- */
function fit() {
  const s = Math.min(innerWidth / 1280, innerHeight / 800);
  stage.style.transform = `translate(-50%,-50%) scale(${s})`;
}
addEventListener('resize', fit);
function topbar() {
  const relics = G.relics.map(id => { const r = RELICS.find(x => x.id === id);
    return `<div class="relic" title="${r.name}: ${r.desc}">${r.glyph}</div>`; }).join('');
  const potions = G.potions.map((id, i) => { const p = POTIONS.find(x => x.id === id);
    return `<div class="relic" data-potion="${i}" title="${p.name}: ${p.desc} (click in combat)" style="cursor:pointer">⚗</div>`; }).join('');
  return `<div id="topbar"><div class="logo">✦ STARFORGE RELIQUARY</div>
    <div class="stat">Keeper <span class="hpbar"><i style="width:${Math.max(0, G.hp / G.maxHp * 100)}%"></i></span>
      <b>${G.hp}/${G.maxHp}</b> HP</div>
    <div class="stat">◉ <b>${G.gold}</b> gold</div>
    <div class="stat">Floor <b>${G.floor + 1}/12</b></div>
    <div class="stat">Deck <b>${G.deck.length}</b> <span style="color:#b79cff">(D)</span></div>
    <div class="stat" style="color:#9a8fc0">seed ${G.seed}</div>
    <div id="relics">${potions}${relics}</div></div>`;
}
function chipsFor(f) {
  const c = [];
  if (f.block > 0) c.push(`<span class="chip block">⬟ ${f.block} Block</span>`);
  if (f.str) c.push(`<span class="chip good">+${f.str} Strength</span>`);
  if (f.scorch) c.push(`<span class="chip bad">🔥 ${f.scorch} Scorch</span>`.replace('🔥 ', ''));
  if (f.weak) c.push(`<span class="chip bad">${f.weak} Weak</span>`);
  if (f.vuln) c.push(`<span class="chip bad">${f.vuln} Vulnerable</span>`);
  return c.join('');
}
function cardHTML(card, idx, opts) {
  opts = opts || {};
  const def = CARD_BY_ID[card.id];
  const unplayable = G.combat && (def.cost > G.combat.energy || cardFx(card).unplayable);
  return `<div class="card ${def.rarity} ${def.type === 'Power' ? 'power' : ''}
      ${def.type === 'Status' ? 'status' : ''} ${unplayable && opts.hand ? 'unplayable' : ''}
      ${G.selCard === idx && opts.hand ? 'sel' : ''}"
      ${opts.hand ? `data-card="${idx}"` : ''} ${opts.draft != null ? `data-draft="${opts.draft}"` : ''}>
    <div class="cost">${def.cost}</div>
    <div class="cname">${def.name}${card.up ? '+' : ''}</div>
    <div class="art">${cardArt(def.art, opts.big ? 108 : 84)}</div>
    <div class="ctype">${def.type} · ${def.rarity}</div>
    <div class="ctext">${cardText(card)}</div>
    ${opts.hand ? `<div class="key">${idx + 1}</div>` : ''}</div>`;
}
function combatHTML() {
  const C = G.combat;
  const heroChips = [];
  if (C.block > 0) heroChips.push(`<span class="chip block">⬟ ${C.block} Block</span>`);
  if (C.str) heroChips.push(`<span class="chip good">+${C.str} Strength</span>`);
  if (C.dex) heroChips.push(`<span class="chip good">+${C.dex} Dexterity</span>`);
  if (C.plating) heroChips.push(`<span class="chip good">${C.plating} Plating</span>`);
  if (C.weak) heroChips.push(`<span class="chip bad">${C.weak} Weak</span>`);
  if (C.vuln) heroChips.push(`<span class="chip bad">${C.vuln} Vulnerable</span>`);
  if (C.charge) heroChips.push(`<span class="chip good">+${C.charge} Charge</span>`);
  const foes = C.foes.map((f, i) => {
    const mv = f.intent;
    const cls = mv.kind === 'buff' || mv.kind === 'block' ? 'buff'
      : mv.kind === 'debuff' || mv.kind === 'slag' ? 'debuff' : '';
    const size = f.def.id === 'archon' ? 176 : C.foes.length > 2 ? 178 : 204;
    return `<div class="foe ${f.hp <= 0 ? 'dead' : 'targetable'}" data-foe="${i}" id="foe-${i}">
      ${f.hp > 0 ? `<div class="intent ${cls}">${mv.kind === 'atk' ? '⚔ ' : mv.kind === 'block' ? '⬟ ' : '✦ '}${mv.label}</div>` : '<div class="intent buff">UNMADE</div>'}
      <div>${figureArt(f.art, size)}</div>
      <div class="plate"><div class="nm">${f.name}${f.phase2 ? ' — PHASE 2' : ''}</div>
      <div class="hpwrap"><i style="width:${Math.max(0, f.hp / f.maxHp * 100)}%"></i>
      <span>${Math.max(0, f.hp)} / ${f.maxHp} HP</span></div>
      <div class="chips">${chipsFor(f)}</div></div></div>`;
  }).join('');
  const orbs = Array.from({ length: Math.max(C.maxEnergy, C.energy) }, (_, i) =>
    `<div class="orb ${i < C.energy ? '' : 'spent'}"></div>`).join('');
  return `${starfield(150, G.seed + G.floor)}<div id="field"><div class="floorline"></div>
    <div id="log">${G.log.map(l => `<div>${l}</div>`).join('')}</div>
    <div id="hero"><div>${heroArt(206)}</div>
      <div class="plate"><div class="nm">The Reliquary Keeper</div>
      <div class="hpwrap"><i style="width:${Math.max(0, G.hp / G.maxHp * 100)}%"></i>
      <span>${G.hp} / ${G.maxHp} HP</span></div>
      <div class="chips">${heroChips.join('')}</div></div></div>
    <div id="enemies">${foes}</div></div>
    <div id="handzone">
      <div id="hint">${G.msg || ''}</div>
      <div class="pile" id="drawpile"><div class="stack">${C.draw.length}</div><label>DRAW</label></div>
      <div id="energy"><div class="orbs">${orbs}</div><label>${C.energy}/${C.maxEnergy} ENERGY</label></div>
      <div id="hand">${C.hand.map((c, i) => cardHTML(c, i, { hand: true })).join('')}</div>
      <button id="endturn">END TURN ⏎</button>
      <div class="pile" id="exhaustpile"><div class="stack">${C.exhaust.length}</div><label>EXHAUST</label></div>
      <div class="pile" id="discardpile"><div class="stack">${C.discard.length}</div><label>DISCARD</label></div>
    </div>${topbar()}`;
}
function mapHTML() {
  const reach = reachable();
  const lines = G.map.flatMap(n => n.links.map(id => { const m = nodeById(id);
    const hot = reach.includes(id) && (G.nodeId === n.id || !G.nodeId);
    return `<line x1="${n.x}" y1="${n.y}" x2="${m.x}" y2="${m.y}"
      stroke="${hot ? '#ffc95e' : '#5e548a'}" stroke-width="${hot ? 4 : 2.5}"
      stroke-dasharray="${hot ? '' : '7 7'}" opacity="${hot ? 1 : 0.75}"/>`; })).join('');
  const labels = { battle: 'Battle', elite: 'ELITE', rest: 'Rest', shop: 'Shop',
    event: 'Event', treasure: 'Treasure', boss: 'THE ARCHON' };
  const nodes = G.map.map(n => `<div class="node ${reach.includes(n.id) ? 'reach' : ''}
      ${n.done && G.nodeId !== n.id ? 'done' : ''} ${G.nodeId === n.id ? 'here' : ''}"
      style="left:${n.x}px;top:${n.y - 21}px" ${reach.includes(n.id) ? `data-node="${n.id}"` : ''}>
      <div class="disc">${nodeIcon(n.kind, n.kind === 'boss' ? 34 : 26)}</div>
      <label>${labels[n.kind]}</label></div>`).join('');
  return `${starfield(170, G.seed)}<div class="screen" style="justify-content:flex-start">
    <h2>THE STARFORGE — CHOOSE YOUR PATH</h2>
    <div class="sub">Floor ${G.floor + 1} of 12 · glowing rooms are reachable ·
      the Archon waits at the crown</div>
    <div id="mapwrap"><svg width="980" height="600" style="position:absolute;inset:0">${lines}</svg>${nodes}</div>
    <div class="legend"><span>⚔ Battle</span><span>★ Elite (relic!)</span><span>♥ Rest</span>
      <span>◉ Shop</span><span>? Event</span><span>▣ Treasure</span><span>♛ Boss</span></div>
    </div>${topbar()}`;
}
function rewardHTML() {
  const R = G.reward;
  const relic = R.relic ? RELICS.find(r => r.id === R.relic) : null;
  const potion = R.potion ? POTIONS.find(p => p.id === R.potion) : null;
  return `${starfield(150, G.seed + 99)}<div class="screen">
    <h2>${R.treasure ? '✦ TREASURE OF THE RELIQUARY ✦' : '✦ VICTORY — DRAFT A CARD ✦'}</h2>
    <div class="sub">Spoils: <b style="color:#ffd35e">◉ ${R.gold} gold</b>
      ${relic ? ` · Relic: <b style="color:#ffc95e">${relic.glyph} ${relic.name}</b> — ${relic.desc}` : ''}
      ${potion ? ` · Potion: <b style="color:#9fe8ff">⚗ ${potion.name}</b> — ${potion.desc}` : ''}
      ${hasRelic('heart') && !R.treasure ? ' · Ember Heart healed 6' : ''}</div>
    ${R.cards.length ? `<div class="draftrow">${R.cards.map((id, i) =>
      cardHTML({ id, up: false }, i, { draft: i, big: true })).join('')}</div>
      <button class="ghostbtn" id="skipdraft">Skip — take nothing (S)</button>`
    : `<button class="bigbtn" id="claimloot">Claim the spoils ⏎</button>`}
    </div>${topbar()}`;
}
function shopHTML() {
  const S = G.shop;
  const item = (inner, price, id, sold) => `<div class="shopitem">${inner}
    <div class="price">◉ ${price}</div>
    <button data-buy="${id}" ${sold || G.gold < price ? 'disabled' : ''}>${sold ? 'SOLD' : 'Buy'}</button></div>`;
  return `${starfield(130, G.seed + 7)}<div class="screen">
    <h2>◉ THE GILDED EXCHANGE ◉</h2>
    <div class="sub">"Stars, swords, second chances — everything has a price, Keeper."
      You carry <b style="color:#ffd35e">◉ ${G.gold} gold</b>.</div>
    <div class="shoprow">
      ${S.cards.map((c, i) => item(cardHTML({ id: c.id, up: false }, i, {}), c.price, 'card' + i, c.sold)).join('')}
      ${S.relic ? item(`<div class="panel" style="width:178px;height:252px;text-align:center">
        <div style="font-size:64px;color:#ffc95e">${RELICS.find(r => r.id === S.relic.id).glyph}</div>
        <div style="font-size:20px;font-weight:bold;color:#ffe9b0">${RELICS.find(r => r.id === S.relic.id).name}</div>
        <div style="font-size:15.5px;margin-top:8px;line-height:1.4">${RELICS.find(r => r.id === S.relic.id).desc}</div></div>`,
        S.relic.price, 'relic', S.relic.sold) : ''}
      ${item(`<div class="panel" style="width:178px;height:252px;text-align:center">
        <div style="font-size:64px;color:#9fe8ff">⚗</div>
        <div style="font-size:20px;font-weight:bold;color:#dff2ff">${POTIONS.find(p => p.id === S.potion.id).name}</div>
        <div style="font-size:15.5px;margin-top:8px;line-height:1.4">${POTIONS.find(p => p.id === S.potion.id).desc}</div></div>`,
        S.potion.price, 'potion', S.potion.sold)}
    </div>
    <div style="display:flex;gap:16px;align-items:center">
      <button class="ghostbtn" data-buy="removal" ${S.removed || G.gold < S.removal ? 'disabled style="opacity:.4"' : ''}>
        Remove a card — ◉ ${S.removal}</button>
      <button class="bigbtn" id="leaveshop" style="margin-top:14px">Leave the shop ⏎</button>
    </div></div>${topbar()}`;
}
function restHTML() {
  const upgradable = G.deck.filter(c => !c.up && CARD_BY_ID[c.id].rarity !== 'status');
  return `${starfield(150, G.seed + 3)}<div class="screen">
    <div style="font-size:74px;color:#ff9a3c;text-shadow:0 0 34px rgba(255,150,40,.8)">♥</div>
    <h2>THE BANKED FIRE</h2>
    <div class="sub">A quiet forge-shrine between floors. The Archon's hammer
      sounds far above. Rest, or hone your deck for the climb.</div>
    <button class="choice" id="restheal"><b>Rest</b> — heal ${Math.round(G.maxHp * 0.3)} HP
      (30% of max). You are at ${G.hp}/${G.maxHp}.</button>
    <button class="choice" id="restupgrade" ${upgradable.length ? '' : 'disabled'}>
      <b>Smith</b> — upgrade a random card ${upgradable.length
        ? '(' + upgradable.length + ' upgradable)' : '(none left)'}</button>
    </div>${topbar()}`;
}
function eventHTML() {
  const E = G.event;
  return `${starfield(150, G.seed + 5)}<div class="screen">
    <div style="font-size:64px;color:#b79cff;text-shadow:0 0 30px rgba(150,120,255,.8)">?</div>
    <h2>${E.title.toUpperCase()}</h2>
    <div class="sub" style="font-size:20px">${E.body}</div>
    ${E.choices.map((c, i) => `<button class="choice" data-event="${i}">${c.label}</button>`).join('')}
    </div>${topbar()}`;
}
function titleHTML() {
  return `${starfield(220, G.seed)}<div class="screen">
    <div style="margin-bottom:2px">${figureArt('archon', 168)}</div>
    <h1>STARFORGE<br>RELIQUARY</h1>
    <div class="sub" style="font-size:20.5px">The Archon is forging a dying star into a crown.
      Climb the <b>12 floors</b> of the clockwork observatory, draft a deck from
      <b>40 cards</b>, gather <b>14 relics</b>, and unmake him before the crown is finished.</div>
    <div class="sub" style="font-size:16.5px;color:#b7a8e0">Play cards with <kbd>1</kbd>–<kbd>9</kbd> or mouse ·
      aim with <kbd>←</kbd><kbd>→</kbd> · <kbd>E</kbd>/<kbd>Space</kbd> end turn ·
      <kbd>D</kbd> deck · <kbd>Esc</kbd> close · seed ${G.seed}</div>
    <button class="bigbtn" id="startrun">✦ BEGIN THE CLIMB ⏎</button>
    </div>`;
}
function endHTML(won) {
  const S = G.stats;
  return `${starfield(220, G.seed + 42)}<div class="screen">
    <div>${won ? heroArt(190) : figureArt('archon', 190)}</div>
    <h1 style="font-size:46px">${won ? 'THE STAR IS FREE' : 'THE FORGE CLAIMS YOU'}</h1>
    <div class="sub">${won
      ? 'The crown shatters into a thousand harmless sparks. Above the Reliquary, a rescued star climbs back into the sky — and every clock in the observatory finally agrees on the time.'
      : 'Your deck scatters across the observatory floor, each card a small, cooling star. The Archon\'s hammer does not pause. But the Reliquary remembers its Keepers…'}</div>
    <div class="stats">Floors climbed <b>${G.floor + 1}/12</b> · Battles won <b>${S.battles}</b>
      · Elites unmade <b>${S.elites}</b><br>Cards drafted <b>${S.cards}</b> ·
      Gold earned <b>◉ ${S.goldEarned}</b> · Turns <b>${S.turns}</b> ·
      Relics <b>${G.relics.length}</b> · Seed <b>${G.seed}</b></div>
    <button class="bigbtn" id="newrun">✦ NEW RUN ⏎</button>
    </div>${topbar()}`;
}
function render() {
  const html = { title: titleHTML, map: mapHTML, combat: combatHTML,
    reward: rewardHTML, shop: shopHTML, rest: restHTML, event: eventHTML,
    win: () => endHTML(true), dead: () => endHTML(false) }[G.screen]();
  stage.innerHTML = html + `<div id="overlay"></div>`;
  bind(); fit();
}
function floater(foe, text) {
  requestAnimationFrame(() => {
    const el = document.createElement('div');
    el.className = 'floater'; el.textContent = text;
    let x = 210, y = 300;
    if (foe && G.combat) { const i = G.combat.foes.indexOf(foe);
      const t = document.getElementById('foe-' + i);
      if (t) { x = t.offsetLeft + t.offsetWidth / 2 - 30 + 40; y = 210; } }
    el.style.left = x + 'px'; el.style.top = y + 'px';
    stage.appendChild(el);
    setTimeout(() => el.remove(), 1200);
  });
}
function showDeck() {
  const ov = $('#overlay'); if (!ov) return;
  const sorted = [...G.deck].sort((a, b) =>
    CARD_BY_ID[a.id].name.localeCompare(CARD_BY_ID[b.id].name));
  ov.innerHTML = `<h2 style="font-size:32px;letter-spacing:3px;color:#ffe9b0">
      YOUR DECK — ${G.deck.length} CARDS</h2>
    <div class="grid">${sorted.map((c, i) => cardHTML(c, i, {})).join('')}</div>
    <button class="ghostbtn" id="closedeck">Close (Esc)</button>`;
  ov.style.display = 'flex';
  $('#closedeck').onclick = () => { ov.style.display = 'none'; };
}

/* ---------------- input ---------------- */
function bind() {
  const on = (sel, fn) => { const el = $(sel); if (el) el.onclick = fn; };
  on('#startrun', () => { G.screen = 'map'; sfx.draft(); render(); });
  on('#newrun', () => { newRun(ri(1, 99999)); G.screen = 'map'; render(); });
  on('#endturn', () => endTurn());
  on('#skipdraft', () => finishReward(null));
  on('#claimloot', () => finishReward(null));
  on('#leaveshop', () => { G.screen = 'map'; render(); });
  on('#restheal', () => { heal(Math.round(G.maxHp * 0.3)); sfx.draft(); G.screen = 'map'; render(); });
  on('#restupgrade', () => {
    const up = G.deck.filter(c => !c.up && CARD_BY_ID[c.id].rarity !== 'status');
    if (up.length) pick(up).up = true;
    sfx.draft(); G.screen = 'map'; render(); });
  document.querySelectorAll('[data-node]').forEach(el =>
    el.onclick = () => enterNode(el.dataset.node));
  document.querySelectorAll('[data-draft]').forEach(el =>
    el.onclick = () => finishReward(G.reward.cards[+el.dataset.draft]));
  document.querySelectorAll('[data-event]').forEach(el =>
    el.onclick = () => applyEvent(G.event.choices[+el.dataset.event].fx));
  document.querySelectorAll('[data-potion]').forEach(el =>
    el.onclick = () => usePotion(+el.dataset.potion));
  document.querySelectorAll('[data-buy]').forEach(el => el.onclick = () => buy(el.dataset.buy));
  document.querySelectorAll('[data-card]').forEach(el => el.onclick = () => {
    const idx = +el.dataset.card, card = G.combat.hand[idx];
    if (needsTarget(card) && G.combat.foes.filter(f => f.hp > 0).length > 1
        && G.selCard !== idx) {
      G.selCard = idx; G.msg = 'Choose a target for ' + CARD_BY_ID[card.id].name + ' — click an enemy';
      render(); return;
    }
    playCard(idx, G.selTarget);
  });
  document.querySelectorAll('[data-foe]').forEach(el => el.onclick = () => {
    const i = +el.dataset.foe; G.selTarget = i;
    if (G.selCard >= 0) playCard(G.selCard, i); else render();
  });
}
function finishReward(cardId) {
  const R = G.reward;
  if (cardId) { G.deck.push({ id: cardId, up: false }); G.stats.cards++; sfx.draft(); }
  if (R.relic) gainRelic(R.relic);
  if (R.potion && G.potions.length < 3) G.potions.push(R.potion);
  G.reward = null; G.screen = 'map'; render();
}
function buy(what) {
  const S = G.shop;
  if (what.startsWith('card')) { const c = S.cards[+what.slice(4)];
    if (!c.sold && G.gold >= c.price) { G.gold -= c.price; c.sold = true;
      G.deck.push({ id: c.id, up: false }); G.stats.cards++; sfx.coin(); } }
  else if (what === 'relic' && S.relic && !S.relic.sold && G.gold >= S.relic.price) {
    G.gold -= S.relic.price; S.relic.sold = true; gainRelic(S.relic.id); sfx.coin(); }
  else if (what === 'potion' && !S.potion.sold && G.gold >= S.potion.price
      && G.potions.length < 3) {
    G.gold -= S.potion.price; S.potion.sold = true; G.potions.push(S.potion.id); sfx.coin(); }
  else if (what === 'removal' && !S.removed && G.gold >= S.removal && G.deck.length > 5) {
    G.gold -= S.removal; S.removed = true;
    const basics = G.deck.map((c, i) => ['strike','guard'].includes(c.id) && !c.up ? i : -1)
      .filter(i => i >= 0);
    G.deck.splice(basics.length ? basics[0] : ri(0, G.deck.length - 1), 1); sfx.coin(); }
  render();
}
document.addEventListener('keydown', e => {
  const ov = $('#overlay');
  if (e.key === 'Escape' && ov && ov.style.display === 'flex') { ov.style.display = 'none'; return; }
  if (e.key === 'd' || e.key === 'D') { showDeck(); return; }
  if (G.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
    G.screen = 'map'; render(); return; }
  if ((G.screen === 'win' || G.screen === 'dead') && e.key === 'Enter') {
    newRun(ri(1, 99999)); G.screen = 'map'; render(); return; }
  if (G.screen === 'reward' && (e.key === 's' || e.key === 'S' || e.key === 'Enter')) {
    finishReward(null); return; }
  if (G.screen === 'shop' && e.key === 'Enter') { G.screen = 'map'; render(); return; }
  if (G.screen === 'map' && (e.key === 'Enter' || e.key === ' ')) {
    const r = reachable(); if (r.length) enterNode(r[0]); return; }
  if (G.screen !== 'combat' || !G.combat) return;
  if (e.key === 'e' || e.key === 'E' || e.key === ' ') { e.preventDefault(); endTurn(); return; }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const alive = G.combat.foes.map((f, i) => f.hp > 0 ? i : -1).filter(i => i >= 0);
    let pos = alive.indexOf(G.selTarget);
    pos = (pos + (e.key === 'ArrowRight' ? 1 : -1) + alive.length) % alive.length;
    G.selTarget = alive[pos];
    G.msg = 'Target: ' + G.combat.foes[G.selTarget].name;
    render(); return;
  }
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= 9 && G.combat.hand[n - 1]) {
    const card = G.combat.hand[n - 1];
    if (needsTarget(card) && G.combat.foes.filter(f => f.hp > 0).length > 1
        && G.selCard !== n - 1) {
      G.selCard = n - 1;
      G.msg = 'Aim ' + CARD_BY_ID[card.id].name + ' with ← →, press ' + n + ' again to strike';
      render(); return;
    }
    playCard(n - 1, G.selTarget);
  }
});

/* ---------------- boot + deterministic screenshot scenes ---------------- */
const seed = parseInt(params.get('seed') || '7', 10) || 7;
newRun(seed);
const shot = params.get('shot');
if (shot === 'combat' || shot === 'boss') {
  // a rich mid-run tableau: drafted deck, relics, statuses, damage in flight
  G.floor = shot === 'boss' ? 11 : 6; G.hp = shot === 'boss' ? 47 : 58;
  G.gold = 164; G.relics = ['heart', 'lens', 'fang', 'aegis', 'veil'];
  G.potions = ['fire', 'swift'];
  G.deck = ['strike','strike','guard','guard','ember','nova','twin','pierce',
    'ward','gaze','stoke','kindle','bulwark','flurry','vent','cleave']
    .map((id, i) => ({ id, up: i === 5 || i === 7 }));
  G.nodeId = G.map.find(n => n.floor === G.floor).id;
  startCombat(shot === 'boss' ? 'boss' : 'battle');
  const C = G.combat;
  if (shot === 'boss') {
    const f = C.foes[0];
    f.hp = Math.round(f.maxHp * 0.46); f.scorch = 6; f.vuln = 2; f.str = 2; f.weak = 0;
    checkBossPhase(); f.intent = f.def.phase2Moves[0];
    C.hand = [{id:'godhammer',up:false},{id:'nova',up:true},{id:'bulwark',up:false},
      {id:'kindle',up:false},{id:'overclock',up:false}];
    C.block = 11; C.str = 3; C.plating = 3; C.energy = 3;
    C.discard = G.deck.slice(0, 6); C.exhaust = [{id:'vent',up:false}];
    G.log = ['<b>PHASE 2!</b> The Archon cracks open — a dying star burns inside!',
      '<b>Supernova+</b> → THE STARFORGE ARCHON −16', 'The Archon burns for <b>6</b> (Scorch)'];
    G.msg = '⚠ PHASE 2 — the Archon attacks 15 × 3. Block or burn him down!';
  } else {
    C.foes = [foeInstance(FOES[5], 6), foeInstance(FOES[6], 6), foeInstance(FOES[4], 6)];
    C.foes.forEach(chooseIntent);
    C.foes[0].hp -= 18; C.foes[0].scorch = 5; C.foes[0].vuln = 2;
    C.foes[1].hp -= 9; C.foes[1].weak = 2;
    C.foes[2].block = 10;
    C.hand = [{id:'nova',up:true},{id:'twin',up:false},{id:'bulwark',up:false},
      {id:'kindle',up:false},{id:'gaze',up:false}];
    C.block = 9; C.str = 2; C.energy = 3;
    C.discard = G.deck.slice(0, 4); C.exhaust = [{id:'vent',up:false}];
    G.log = ['<b>Supernova+</b> → Eclipse Knight −16, Nebula Serpent −16',
      'Eclipse Knight burns for <b>5</b> (Scorch)', 'Star Acolyte gains 10 Block'];
    G.msg = 'Your turn — keys 1–5 play cards, ← → aim, E ends the turn';
  }
  render();
  setTimeout(() => { floater(G.combat.foes[0], '−16'); floater(null, '−9'); }, 60);
} else if (shot === 'map') {
  G.floor = 4; G.hp = 61; G.gold = 132;
  G.relics = ['heart', 'bell', 'aegis'];
  G.deck = G.deck.concat(['nova','twin','ward','gaze','kindle'].map(id => ({ id, up: false })));
  const path = [0, 1, 2, 3, 4].map(f => G.map.filter(n => n.floor === f)[0]);
  path.forEach(n => { n.done = true; });
  G.nodeId = path[4].id;
  // make sure the demo path is actually linked
  for (let f = 0; f < 4; f++) if (!path[f].links.includes(path[f + 1].id))
    path[f].links.push(path[f + 1].id);
  G.screen = 'map'; render();
} else if (shot === 'reward') {
  G.floor = 6; G.hp = 54; G.gold = 187;
  G.relics = ['heart', 'lens', 'fang', 'aegis'];
  G.deck = G.deck.concat(['nova','twin','ward'].map(id => ({ id, up: false })));
  G.reward = { cards: ['singularity', 'flurry', 'eclipse'], gold: 27,
    relic: null, potion: 'fire' };
  G.screen = 'reward'; render();
} else {
  render();
}
fit();
