// Warden AI: scores every affordable card, chains suits, telegraphs intent.
import { resolveCard, drawCards, dealDamage, checkOver } from "./engine.js";

export function scoreCardForAi(card, foe, player, lastSuit){
  let s = card.power * 1.0;
  if (card.suit === lastSuit) s += 3;                       // keep the chain alive
  if (card.kind === "strike" || card.kind === "nova") s += player.hp <= card.power ? 40 : 2;
  if (card.kind === "shatter") s += player.shield > 0 ? 6 : -2;
  if (card.kind === "guard" || card.kind === "ward") s += foe.hp < foe.maxHp * 0.5 ? 5 : 0;
  if (card.kind === "mend") s += foe.hp < foe.maxHp * 0.6 ? 7 : -6;
  if (card.kind === "venom") s += player.poison === 0 ? 5 : 1;
  if (card.kind === "hex") s += 3;
  if (card.kind === "surge") s += 4;
  if (card.kind === "echo") s += foe.lastPlayed ? 4 : -8;
  s -= card.cost * 0.6;
  return s;
}
export function planIntent(state){
  const { foe, player } = state;
  const affordable = foe.hand.filter(c => c.cost <= foe.maxEnergy);
  if (!affordable.length) return { label:"INTENT: regrouping…", kind:"wait" };
  const best = affordable.slice().sort((a,b) =>
    scoreCardForAi(b, foe, player, null) - scoreCardForAi(a, foe, player, null))[0];
  const verbs = { strike:"attack", nova:"unleash a NOVA", shatter:"shatter your shield",
    guard:"raise a shield", ward:"ward itself", mend:"heal", venom:"poison you",
    leech:"drain you", hex:"hex you", surge:"surge", bloom:"bloom", echo:"echo" };
  return { label:`INTENT: ${verbs[best.kind] || "act"} · ${best.name} ${best.power || ""}`.trim(),
           kind: best.kind, card: best };
}

// Plays the foe's whole turn; returns narrated events for the log + floats.
export function playFoeTurn(state, relics){
  const { foe, player } = state;
  const events = [];
  if (foe.poison > 0){
    const r = dealDamage(foe, foe.poison);
    events.push({ text:`☠ Poison ticks on ${foe.name}: −${r.dealt} HP`, float:{ who:"foe", text:`−${r.dealt} ☠`, cls:"poison" } });
    foe.poison = Math.max(0, foe.poison - 1);
    if (checkOver(state)) return events;
  }
  foe.energy = foe.maxEnergy;
  drawCards(foe, 2, state.rng);
  let chain = 0, lastSuit = null, guard = 0;
  while (guard++ < 8){
    const affordable = foe.hand.filter(c => c.cost <= foe.energy);
    if (!affordable.length) break;
    affordable.sort((a,b) => scoreCardForAi(b, foe, player, lastSuit) -
                             scoreCardForAi(a, foe, player, lastSuit));
    const card = affordable[0];
    if (scoreCardForAi(card, foe, player, lastSuit) < -4) break;
    foe.hand.splice(foe.hand.indexOf(card), 1);
    foe.energy -= card.cost;
    foe.discard.push(card);
    chain = card.suit === lastSuit ? chain + 1 : 1;
    lastSuit = card.suit;
    const evs = resolveCard(foe, player, card, { chain, relics:new Set(), rng:state.rng });
    for (const e of evs){
      if (e.type === "damage"){
        events.push({ text:`${foe.name} plays ${card.name}: −${e.dealt} HP${e.blocked ? ` (${e.blocked} blocked)` : ""}`,
                      float:{ who:"player", text:`−${e.dealt}`, cls:"hurt" } });
        if (relics.has("thorns") && e.dealt > 0){
          const back = dealDamage(foe, 2);
          events.push({ text:`♣ Briar Coat bites back: −${back.dealt} HP`,
                        float:{ who:"foe", text:`−${back.dealt} ♣`, cls:"poison" } });
        }
      } else if (e.type === "shield") events.push({ text:`${foe.name} gains ${e.amount} shield (${card.name})`, float:{ who:"foe", text:`+${e.amount} 🛡`, cls:"shield" } });
      else if (e.type === "heal" && e.amount) events.push({ text:`${foe.name} heals ${e.amount} (${card.name})`, float:{ who:"foe", text:`+${e.amount} ✚`, cls:"heal" } });
      else if (e.type === "poison") events.push({ text:`${foe.name} poisons you +${e.amount} (${card.name})`, float:{ who:"player", text:`+${e.amount} ☠`, cls:"poison" } });
      else if (e.type === "hex") events.push({ text:`${foe.name} hexes you: weakened (${card.name})`, float:{ who:"player", text:"HEXED ☾", cls:"poison" } });
      else events.push({ text:`${foe.name} plays ${card.name}` });
    }
    if (checkOver(state)) break;
  }
  if (foe.weaken > 0) foe.weaken--;
  return events;
}
