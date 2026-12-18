// LANTERNFALL — Suitbound Duel. Campaign of five wardens, suit chains,
// poison / shield / hex, relics between duels. Mouse + keyboard (1-7, Space).
import { SUITS, WARDENS, RELICS, CARD_KINDS } from "./cards.js";
import { startDuel, beginPlayerTurn, resolveCard, checkOver, makeCard } from "./engine.js";
import { planIntent, playFoeTurn } from "./ai.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const app = document.getElementById("app");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");
let seed = Number(params.get("seed") || 20261218);
let mode = "campaign";           // campaign | quick
let wardenIndex = 0, relics = new Set(), playerMaxHp = 34, score = 0, wins = 0;
let state = null, busy = false, floats = [];

const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function energyPips(f){
  let out = "";
  for (let i = 0; i < Math.max(f.maxEnergy, f.energy); i++)
    out += i < f.energy ? "◆" : "◇";
  return out;
}
function cardHtml(card, i, playable){
  const s = SUITS[card.suit];
  return `<button class="card" data-play="${i}" ${playable ? "" : "disabled"}
    style="border-color:${s.color}" title="${esc(card.name)} — ${esc(card.text)}">
    <span class="cost">${card.cost}</span>
    <span class="suit" style="color:${s.color}">${s.glyph} ${s.name}</span>
    <span class="cname">${esc(card.name)}</span>
    <span class="icon">${card.icon}</span>
    <span class="power" style="color:${s.color}">${card.power || "✦"}</span>
    <span class="ctext">${esc(card.text)}</span>
    <span class="key">[${i + 1}]</span></button>`;
}
function fighterHtml(f, isFoe){
  const pct = Math.max(0, Math.round(100 * f.hp / f.maxHp));
  return `<div class="fighter" id="${isFoe ? "foeBox" : "meBox"}">
    <div class="portrait" style="border-color:${isFoe ? state.warden.color : "#7be495"}">
      <div class="face">${isFoe ? state.warden.face : "🏮"}</div>
      <div class="fname">${isFoe ? esc(state.warden.title) : "THE LAST LAMPLIGHTER"}</div></div>
    <div class="bars"><h2>${esc(f.name)}</h2>
      <div class="hpwrap"><div class="hpbar"><div class="hpfill ${isFoe ? "" : "me"}" style="width:${pct}%"></div></div>
      <div class="hpnum">♥ ${f.hp} / ${f.maxHp}</div></div>
      <div class="stats">
        <span class="stat">🛡 Shield <b>${f.shield}</b></span>
        <span class="stat">☠ Poison <b>${f.poison}</b></span>
        <span class="stat">⚡ Energy <b>${f.energy}</b> ${energyPips(f)}</span>
        <span class="stat">🂠 Deck <b>${f.deck.length}</b></span>
        ${f.weaken ? `<span class="stat">☾ Weakened <b>−2 dmg</b></span>` : ""}
      </div>
      ${isFoe ? `<div class="intent">⚠ ${esc(planIntent(state).label)}</div>` : ""}
    </div></div>`;
}
function topbar(){
  return `<div class="topbar"><div class="logo">🏮 LANTERNFALL<small>SUITBOUND DUEL</small></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
    <span class="pill">${mode === "campaign" ? `WARDEN <b>${wardenIndex + 1} / 5</b>` : "QUICK DUEL"}</span>
    <span class="pill">TURN <b>${state ? state.turn : "–"}</b></span>
    <span class="pill">SCORE <b>${score}</b></span>
    <span class="pill">RELICS <b>${relics.size}</b> ${[...relics].map(id => RELICS.find(r => r.id === id).icon).join(" ")}</span>
    <button class="ghost" id="muteBtn">${isMuted() ? "🔇 M" : "🔊 M"}</button></div></div>`;
}
function render(){
  if (!state) return renderTitle();
  const p = state.player, foe = state.foe;
  app.innerHTML = topbar() + fighterHtml(foe, true) +
    `<div class="hand foe">${foe.hand.map(() => `<div class="card back">🏮</div>`).join("")}</div>
     <div class="mid"><div id="log">${state.log.slice(-4).map(l => `<div>${esc(l)}</div>`).join("")}</div>
       <div class="chainbox"><div class="n">${state.chain > 1 ? "×" + state.chain : "—"}</div>
         <div class="t">SUIT CHAIN<br>${state.lastSuit ? SUITS[state.lastSuit].glyph + " " + SUITS[state.lastSuit].name : "play same suit!"}</div></div>
       <div class="controls">
         <button class="bigbtn" id="endBtn" ${busy || state.over ? "disabled" : ""}>END TURN ⏎</button>
         <button class="ghost" id="restartBtn">↻ Restart duel (R)</button>
       </div></div>` +
    fighterHtml(p, false) +
    `<div class="hand">${p.hand.map((c, i) =>
       cardHtml(c, i, !busy && !state.over && c.cost <= p.energy)).join("") ||
       `<div class="pill">No cards — end your turn.</div>`}</div>
     <div style="text-align:center;color:#cbb8ff">Click a card or press <b>1–7</b> · same suit in a row builds a <b style="color:#ff7b54">CHAIN</b> (+1 power each) · <b>Space</b> ends turn</div>`;
  app.querySelectorAll("[data-play]").forEach(b =>
    b.onclick = () => playCard(Number(b.dataset.play)));
  const end = document.getElementById("endBtn"); if (end) end.onclick = endTurn;
  document.getElementById("restartBtn").onclick = () => startCurrent();
  document.getElementById("muteBtn").onclick = toggleMute;
  flushFloats();
}
function addFloat(who, text, cls){
  floats.push({ who, text, cls });
}
function flushFloats(){
  for (const f of floats){
    const box = document.getElementById(f.who === "foe" ? "foeBox" : "meBox");
    if (!box) continue;
    const el = document.createElement("div");
    el.className = "float " + f.cls; el.textContent = f.text;
    const r = box.getBoundingClientRect(), a = app.getBoundingClientRect();
    el.style.left = (r.left - a.left + r.width * (0.35 + Math.random() * 0.3)) + "px";
    el.style.top = (r.top - a.top + 30) + "px";
    app.appendChild(el); setTimeout(() => el.remove(), 1200);
    if (f.cls === "hurt"){ box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake"); }
  }
  floats = [];
}
function narrate(events, cardName){
  for (const e of events){
    if (e.type === "damage"){
      state.damageDealt += e.dealt;
      state.log.push(`You play ${cardName}: −${e.dealt} HP${e.blocked ? ` (${e.blocked} blocked)` : ""}${state.chain > 1 ? ` · CHAIN ×${state.chain}!` : ""}`);
      addFloat("foe", `−${e.dealt}`, "hurt"); sfx.hit();
    } else if (e.type === "shield"){ state.log.push(`${cardName}: +${e.amount} shield`); addFloat("player", `+${e.amount} 🛡`, "shield"); sfx.shield(); }
    else if (e.type === "heal" && e.amount){ state.log.push(`${cardName}: heal ${e.amount} HP`); addFloat("player", `+${e.amount} ✚`, "heal"); sfx.heal(); }
    else if (e.type === "poison"){ state.log.push(`${cardName}: poison +${e.amount} ☠`); addFloat("foe", `+${e.amount} ☠`, "poison"); sfx.poison(); }
    else if (e.type === "shatter" && e.amount){ state.log.push(`💥 Shield shattered (${e.amount})!`); addFloat("foe", "SHATTERED 💥", "hurt"); }
    else if (e.type === "hex"){ state.log.push(`${cardName}: foe hexed ☾ weakened`); addFloat("foe", "HEXED ☾", "poison"); sfx.poison(); }
    else if (e.type === "energy"){ state.log.push(`${cardName}: +${e.amount} energy, draw 1`); sfx.draw(); }
    else if (e.type === "echo"){ state.log.push(`◎ Echo repeats ${e.label}!`); sfx.chain(3); }
    else if (e.type === "fizzle"){ state.log.push(`◎ Echo fizzles — no last card.`); }
  }
}
function playCard(i){
  if (busy || !state || state.over) return;
  const p = state.player, card = p.hand[i];
  if (!card || card.cost > p.energy) return;
  p.hand.splice(i, 1); p.energy -= card.cost; p.discard.push(card);
  state.chain = card.suit === state.lastSuit ? state.chain + 1 : 1;
  state.lastSuit = card.suit;
  state.bestChain = Math.max(state.bestChain, state.chain);
  state.cardsPlayed++;
  sfx.play(); if (state.chain > 1) sfx.chain(state.chain);
  const events = resolveCard(p, state.foe, card, { chain: state.chain, relics, rng: state.rng });
  narrate(events, card.name);
  score += events.filter(e => e.type === "damage").reduce((a, e) => a + e.dealt, 0) * 10;
  render();
  if (checkOver(state)) return finishDuel();
}
function endTurn(){
  if (busy || !state || state.over) return;
  busy = true; render();
  setTimeout(() => {
    const events = playFoeTurn(state, relics);
    for (const e of events){ state.log.push(e.text); if (e.float) addFloat(e.float.who, e.float.text, e.float.cls); }
    if (events.some(e => e.float && e.float.cls === "hurt")) sfx.hit();
    busy = false;
    if (checkOver(state)){ render(); return finishDuel(); }
    state.turn++;
    const tick = beginPlayerTurn(state, relics);
    for (const e of tick)
      if (e.type === "poisonTick"){ state.log.push(`☠ Poison ticks on you: −${e.amount} HP`); addFloat("player", `−${e.amount} ☠`, "poison"); }
    if (checkOver(state)){ render(); return finishDuel(); }
    state.log.push(`— Turn ${state.turn}: your move. Chain reset, energy refilled. —`);
    render();
  }, shot ? 0 : 650);
}
function finishDuel(){
  const won = state.over === "win";
  if (won){ wins++; score += 500 + state.player.hp * 10; sfx.win(); } else sfx.loss();
  setTimeout(() => renderVerdict(won), shot ? 0 : 900);
}
function statGrid(){
  return `<div class="statgrid">
    <span class="stat">TURNS<b>${state.turn}</b></span>
    <span class="stat">CARDS PLAYED<b>${state.cardsPlayed}</b></span>
    <span class="stat">DAMAGE DEALT<b>${state.damageDealt}</b></span>
    <span class="stat">BEST CHAIN<b>×${Math.max(1, state.bestChain)}</b></span>
    <span class="stat">SCORE<b>${score}</b></span></div>`;
}
function renderVerdict(won){
  const last = wardenIndex >= WARDENS.length - 1;
  let extra = "";
  if (won && mode === "campaign" && !last){
    const pool = RELICS.filter(r => !relics.has(r.id));
    const picks = [pool[seed % pool.length], pool[(seed + 3) % pool.length], pool[(seed + 5) % pool.length]]
      .filter((v, i, a) => a.indexOf(v) === i);
    extra = `<h2 style="letter-spacing:3px;color:#ffd166">CHOOSE A RELIC FOR THE NEXT WARDEN</h2>
      <div class="relics">${picks.map(r =>
        `<button class="relic" data-relic="${r.id}"><span class="icon">${r.icon}</span><b>${r.name}</b>${r.text}</button>`).join("")}</div>`;
  }
  app.innerHTML = `<div class="screen">
    <div style="font-size:64px">${won ? "🏮✨" : "🌑"}</div>
    <div class="verdict ${won ? "win" : "loss"}">${won ? (last && mode === "campaign" ? "DAWN BREAKS!" : "VICTORY!") : "DEFEAT"}</div>
    <p style="font-size:21px;margin-top:8px">${won
      ? `${esc(state.warden.name)} is snuffed out. The lanterns burn on.`
      : `${esc(state.warden.name)} snuffs your last lantern… this time.`}</p>
    ${statGrid()}${extra}
    <div class="menu">
      ${won && mode === "campaign" && !last ? "" :
        `<button class="bigbtn" id="againBtn">${won ? "▶ PLAY AGAIN" : "↻ RETRY DUEL"}</button>`}
      <button class="ghost" id="titleBtn">Title screen</button></div></div>`;
  app.querySelectorAll("[data-relic]").forEach(b => b.onclick = () => {
    relics.add(b.dataset.relic);
    if (b.dataset.relic === "heart") playerMaxHp += 8;
    wardenIndex++; seed += 977; startCurrent();
  });
  const again = document.getElementById("againBtn");
  if (again) again.onclick = () => { if (!won || mode === "quick") startCurrent(); else { wardenIndex = 0; relics = new Set(); playerMaxHp = 34; score = 0; startCurrent(); } };
  document.getElementById("titleBtn").onclick = () => { state = null; renderTitle(); };
}
function renderTitle(){
  const fan = ["Lantern Nova","Comet Fall","Tidewall","Thornspit","Astral Aegis"]
    .map(n => CARD_KINDS.find(c => c.name === n));
  app.innerHTML = `<div class="screen">
    <div style="font-size:54px">🏮</div>
    <div class="title">LANTERNFALL</div>
    <div class="subtitle">— SUITBOUND DUEL —</div>
    <div class="fan">${fan.map((c, i) => cardHtml(c, i, true)).join("")}</div>
    <div class="howto">⚔ <b>Duel five wardens</b> with a 28-card deck of four suits —
      <b style="color:#ff5a3c">♥ EMBER</b> damage, <b style="color:#38b6ff">♦ WAVE</b> shield &amp; healing,
      <b style="color:#4ade80">♣ THORN</b> poison &amp; leech, <b style="color:#c084fc">♠ STAR</b> hex &amp; echo.<br>
      🔗 Play the <b>same suit in a row</b> to build a CHAIN: +1 power per link.
      Watch the warden's <b>telegraphed intent</b>, spend ⚡ energy wisely, win a <b>relic</b> after each duel.
      Mouse or keys <b>1–7</b>, <b>Space</b> ends turn.</div>
    <div class="wardens">${WARDENS.map((w, i) =>
      `<div class="warden"><span class="face">${w.face}</span><b>${esc(w.name)}</b>
       <span>${esc(w.title)} · ♥ ${w.hp} HP</span></div>`).join("")}</div>
    <div class="menu">
      <button class="bigbtn" id="campBtn">▶ CAMPAIGN — 5 WARDENS</button>
      <button class="bigbtn" id="quickBtn" style="background:linear-gradient(180deg,#c084fc,#7c3aed);color:#fff">⚔ QUICK DUEL</button>
    </div></div>`;
  document.getElementById("campBtn").onclick = () => {
    mode = "campaign"; wardenIndex = 0; relics = new Set(); playerMaxHp = 34; score = 0; wins = 0; startCurrent();
  };
  document.getElementById("quickBtn").onclick = () => {
    mode = "quick"; wardenIndex = Math.floor(Math.random() * WARDENS.length); startCurrent();
  };
}
function startCurrent(){
  busy = false; floats = [];
  state = startDuel(wardenIndex, seed + wardenIndex * 131, relics, playerMaxHp);
  beginPlayerTurn(state, relics);
  state.log.push(`Turn 1: your move — chain same suits for bonus power!`);
  render();
}
function toggleMute(){ setMuted(!isMuted()); render(); }
document.addEventListener("keydown", e => {
  if (e.key >= "1" && e.key <= "7") playCard(Number(e.key) - 1);
  else if (e.key === " " || e.key === "Enter"){ e.preventDefault(); if (state && !state.over) endTurn(); }
  else if (e.key === "m" || e.key === "M") toggleMute();
  else if ((e.key === "r" || e.key === "R") && state) startCurrent();
});

// Deterministic screenshot states: ?shot=table|title|win|loss&seed=N
function shotState(kind){
  mode = "campaign"; wardenIndex = kind === "table" ? 2 : 4;
  relics = new Set(["chain", "thorns", "bell"]); playerMaxHp = 42; score = 1840;
  state = startDuel(wardenIndex, 424242, relics, playerMaxHp);
  beginPlayerTurn(state, relics);
  const p = state.player, foe = state.foe;
  p.hand = ["Lantern Nova","Cinder Arc","Tidewall","Thornspit","Comet Fall","Echo Lantern"].map(makeCard);
  foe.hand = foe.hand.slice(0, 5);
  p.hp = 27; p.shield = 9; p.poison = 2; p.energy = 5; p.maxEnergy = 5;
  foe.hp = kind === "table" ? 21 : foe.hp; foe.shield = 6; foe.poison = 4;
  state.turn = 6; state.chain = 3; state.lastSuit = "ember"; state.bestChain = 4;
  state.cardsPlayed = 14; state.damageDealt = 63;
  state.log = ["☠ Poison ticks on THE THORNWIDOW: −4 HP",
    "You play Ember Jab: −5 HP · CHAIN ×2!",
    "You play Cinder Arc: −10 HP (6 blocked) · CHAIN ×3!",
    "— Turn 6: your move. Chain is hot: another ♥ EMBER hits +2! —"];
  if (kind === "win"){ state.over = "win"; foe.hp = 0; renderVerdict(true); }
  else if (kind === "loss"){ state.over = "loss"; p.hp = 0; renderVerdict(false); }
  else render();
}
if (shot === "title") renderTitle();
else if (shot) shotState(shot);
else renderTitle();
