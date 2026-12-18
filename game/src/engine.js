// LANTERNFALL duel engine: seeded RNG, turns, chains, poison, shields.
import { PLAYER_DECK, WARDENS, cardByName } from "./cards.js";

export function makeRng(seed){
  let s = (seed >>> 0) || 1;
  return function rng(){
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
export function shuffled(list, rng){
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--){
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
let uid = 1;
export function makeCard(name){ return { ...cardByName(name), uid: uid++ }; }
export function buildDeck(names, rng){ return shuffled(names.map(makeCard), rng); }

export function newFighter(name, hp, deckNames, rng){
  return { name, hp, maxHp: hp, shield: 0, poison: 0, weaken: 0,
           energy: 0, maxEnergy: 3, hand: [], deck: buildDeck(deckNames, rng),
           discard: [], lastPlayed: null };
}
export function drawCards(f, n, rng){
  const drawn = [];
  for (let i = 0; i < n; i++){
    if (f.hand.length >= 7) break;
    if (!f.deck.length){
      if (!f.discard.length) break;
      f.deck = shuffled(f.discard, rng); f.discard = [];
    }
    const c = f.deck.pop(); f.hand.push(c); drawn.push(c);
  }
  return drawn;
}
export function dealDamage(target, amount){
  let left = Math.max(0, amount);
  const blocked = Math.min(target.shield, left);
  target.shield -= blocked; left -= blocked;
  target.hp = Math.max(0, target.hp - left);
  return { blocked, dealt: left };
}
export function heal(f, amount){
  const before = f.hp;
  f.hp = Math.min(f.maxHp, f.hp + amount);
  return f.hp - before;
}

// Resolve one card. ctx: {chain, relics:Set, rng, log:[]}
export function resolveCard(attacker, defender, card, ctx){
  const events = [];
  const chainBonus = ctx.chain > 1 ? (ctx.chain - 1) * (ctx.relics.has("chain") ? 2 : 1) : 0;
  const weak = attacker.weaken > 0 ? 2 : 0;
  const hit = (base, label) => {
    const total = Math.max(0, base + chainBonus - weak);
    const r = dealDamage(defender, total);
    events.push({ type:"damage", label, amount:r.dealt, blocked:r.blocked, total });
    return r;
  };
  switch (card.kind){
    case "strike": {
      let base = card.power;
      if (card.name === "Briar Lash" && defender.poison > 0) base += 2;
      hit(base, card.name); break;
    }
    case "nova": hit(card.power + chainBonus, card.name); break;
    case "shatter": {
      const broken = defender.shield; defender.shield = 0;
      events.push({ type:"shatter", amount:broken });
      hit(card.power, card.name); break;
    }
    case "guard": attacker.shield += card.power + chainBonus;
      events.push({ type:"shield", amount:card.power + chainBonus }); break;
    case "ward": attacker.shield += card.power;
      events.push({ type:"shield", amount:card.power });
      events.push({ type:"heal", amount:heal(attacker, 4 + chainBonus) }); break;
    case "mend": events.push({ type:"heal", amount:heal(attacker, card.power + chainBonus) }); break;
    case "surge": attacker.energy += card.power;
      drawCards(attacker, 1, ctx.rng);
      events.push({ type:"energy", amount:card.power }); break;
    case "venom": {
      const stacks = card.power + (ctx.relics.has("venom") ? 1 : 0);
      defender.poison += stacks;
      events.push({ type:"poison", amount:stacks }); break;
    }
    case "leech": {
      const r = hit(card.power, card.name);
      events.push({ type:"heal", amount:heal(attacker, Math.ceil(r.dealt / 2)) }); break;
    }
    case "bloom": drawCards(attacker, 2, ctx.rng);
      events.push({ type:"heal", amount:heal(attacker, card.power) });
      events.push({ type:"draw", amount:2 }); break;
    case "hex": defender.weaken = 2; defender.energy = Math.max(0, defender.energy - 1);
      events.push({ type:"hex", amount:2 }); break;
    case "echo": {
      const last = attacker.lastPlayed;
      if (last && last.kind !== "echo"){
        events.push({ type:"echo", label:last.name });
        events.push(...resolveCard(attacker, defender, last, { ...ctx, chain:1 }));
      } else events.push({ type:"fizzle" });
      break;
    }
  }
  if (card.kind !== "echo") attacker.lastPlayed = card;
  return events;
}

export function startDuel(wardenIndex, seed, relics, playerMaxHp){
  const rng = makeRng(seed);
  const w = WARDENS[wardenIndex];
  const player = newFighter("YOU · THE LAST LAMPLIGHTER", playerMaxHp, PLAYER_DECK, rng);
  const foe = newFighter(w.name, w.hp, w.deck, rng);
  foe.maxEnergy = w.energy;
  if (relics.has("aegis")) player.shield = 8;
  drawCards(player, 5, rng);
  drawCards(foe, 5, rng);
  return { rng, warden:w, wardenIndex, player, foe, turn:1, phase:"player",
           chain:0, lastSuit:null, bestChain:0, cardsPlayed:0, damageDealt:0,
           log:[`${w.name} — “${w.taunt}”`], over:null, seed };
}
export function beginPlayerTurn(state, relics){
  const p = state.player;
  const events = [];
  if (p.poison > 0){
    const r = dealDamage(p, p.poison);
    events.push({ type:"poisonTick", who:"player", amount:r.dealt });
    p.poison = Math.max(0, p.poison - 1);
  }
  if (relics.has("bell")) events.push({ type:"heal", amount:heal(p, 2) });
  p.maxEnergy = Math.min(6, 3 + Math.floor((state.turn - 1) / 2));
  p.energy = p.maxEnergy + (state.turn === 1 && relics.has("spark") ? 1 : 0);
  if (p.weaken > 0) p.weaken--;
  state.chain = 0; state.lastSuit = null;
  drawCards(p, 2 + (relics.has("lens") ? 1 : 0), state.rng);
  state.phase = "player";
  return events;
}
export function checkOver(state){
  if (state.foe.hp <= 0) state.over = "win";
  else if (state.player.hp <= 0) state.over = "loss";
  return state.over;
}
