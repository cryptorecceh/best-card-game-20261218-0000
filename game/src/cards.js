// LANTERNFALL card catalogue: four suits, twelve card kinds, five wardens.
export const SUITS = {
  ember: { name: "EMBER", glyph: "♥", color: "#ff5a3c", soft: "#ffb199" },
  wave:  { name: "WAVE",  glyph: "♦", color: "#38b6ff", soft: "#a8ddff" },
  thorn: { name: "THORN", glyph: "♣", color: "#4ade80", soft: "#b7f0c9" },
  star:  { name: "STAR",  glyph: "♠", color: "#c084fc", soft: "#e3c8ff" },
};
export const SUIT_KEYS = Object.keys(SUITS);

// kind: strike|guard|surge|mend|venom|shatter|leech|hex|nova|bloom|ward|echo
export const CARD_KINDS = [
  { kind:"strike",  name:"Ember Jab",     suit:"ember", cost:1, power:5,  icon:"⚔", text:"Deal 5 damage." },
  { kind:"strike",  name:"Cinder Arc",    suit:"ember", cost:2, power:8,  icon:"🔥", text:"Deal 8 damage." },
  { kind:"nova",    name:"Lantern Nova",  suit:"ember", cost:4, power:15, icon:"✸", text:"Deal 15 damage. Chain bonus doubled." },
  { kind:"shatter", name:"Glassbreaker",  suit:"ember", cost:2, power:6,  icon:"💥", text:"Deal 6. Shatter all enemy shield first." },
  { kind:"guard",   name:"Tidewall",      suit:"wave",  cost:1, power:7,  icon:"🛡", text:"Gain 7 shield." },
  { kind:"surge",   name:"Riptide Surge", suit:"wave",  cost:0, power:2,  icon:"≋", text:"Gain 2 energy. Draw 1." },
  { kind:"mend",    name:"Moonwater",     suit:"wave",  cost:2, power:8,  icon:"✚", text:"Heal 8 HP." },
  { kind:"ward",    name:"Harbour Ward",  suit:"wave",  cost:2, power:6,  icon:"⚓", text:"Gain 6 shield and heal 4." },
  { kind:"venom",   name:"Thornspit",     suit:"thorn", cost:1, power:3,  icon:"☠", text:"Apply 3 poison (ticks each turn)." },
  { kind:"leech",   name:"Root Leech",    suit:"thorn", cost:2, power:6,  icon:"🌿", text:"Deal 6. Heal half the damage." },
  { kind:"bloom",   name:"Nightbloom",    suit:"thorn", cost:1, power:3,  icon:"❀", text:"Draw 2. Heal 3." },
  { kind:"strike",  name:"Briar Lash",    suit:"thorn", cost:2, power:7,  icon:"♣", text:"Deal 7. +2 if foe is poisoned." },
  { kind:"hex",     name:"Starless Hex",  suit:"star",  cost:1, power:2,  icon:"☾", text:"Foe weakened: −2 damage, −1 energy." },
  { kind:"echo",    name:"Echo Lantern",  suit:"star",  cost:1, power:0,  icon:"◎", text:"Repeat your last card played." },
  { kind:"strike",  name:"Comet Fall",    suit:"star",  cost:3, power:12, icon:"☄", text:"Deal 12 damage." },
  { kind:"guard",   name:"Astral Aegis",  suit:"star",  cost:2, power:10, icon:"✦", text:"Gain 10 shield." },
];
export function cardByName(name){ return CARD_KINDS.find(c=>c.name===name); }

export const PLAYER_DECK = [
  "Ember Jab","Ember Jab","Cinder Arc","Glassbreaker","Lantern Nova",
  "Tidewall","Tidewall","Riptide Surge","Moonwater","Harbour Ward",
  "Thornspit","Thornspit","Root Leech","Nightbloom","Briar Lash",
  "Starless Hex","Echo Lantern","Comet Fall","Astral Aegis","Ember Jab",
  "Tidewall","Cinder Arc","Briar Lash","Riptide Surge","Moonwater",
  "Thornspit","Comet Fall","Astral Aegis",
];

export const WARDENS = [
  { name:"PELL THE LAMPLIGHTER", title:"Warden I · Ember Court", hp:26, energy:3, color:"#ff5a3c",
    face:"🕯", taunt:"Every lantern I light, I can snuff.",
    deck:["Ember Jab","Ember Jab","Cinder Arc","Tidewall","Thornspit","Ember Jab","Cinder Arc","Tidewall","Briar Lash","Riptide Surge","Ember Jab","Glassbreaker","Moonwater","Cinder Arc","Tidewall","Thornspit","Ember Jab","Harbour Ward","Cinder Arc","Briar Lash"] },
  { name:"MOTHER RIPTIDE", title:"Warden II · Drowned Harbour", hp:32, energy:3, color:"#38b6ff",
    face:"🌊", taunt:"The tide always collects its debt.",
    deck:["Tidewall","Harbour Ward","Moonwater","Cinder Arc","Thornspit","Tidewall","Riptide Surge","Briar Lash","Harbour Ward","Comet Fall","Moonwater","Glassbreaker","Tidewall","Root Leech","Cinder Arc","Astral Aegis","Thornspit","Harbour Ward","Briar Lash","Moonwater"] },
  { name:"THE THORNWIDOW", title:"Warden III · Briar Chapel", hp:36, energy:4, color:"#4ade80",
    face:"🕸", taunt:"Kneel, and the briars will be gentle.",
    deck:["Thornspit","Thornspit","Root Leech","Briar Lash","Nightbloom","Thornspit","Briar Lash","Tidewall","Root Leech","Starless Hex","Thornspit","Cinder Arc","Nightbloom","Briar Lash","Astral Aegis","Root Leech","Thornspit","Glassbreaker","Moonwater","Briar Lash"] },
  { name:"ORIN STARLESS", title:"Warden IV · The Dark Observatory", hp:40, energy:4, color:"#c084fc",
    face:"☾", taunt:"I have read your ending. It is short.",
    deck:["Starless Hex","Comet Fall","Astral Aegis","Echo Lantern","Cinder Arc","Starless Hex","Comet Fall","Tidewall","Glassbreaker","Astral Aegis","Thornspit","Comet Fall","Riptide Surge","Starless Hex","Lantern Nova","Moonwater","Briar Lash","Astral Aegis","Comet Fall","Echo Lantern"] },
  { name:"THE LANTERNFALL ITSELF", title:"Final Warden · Where Light Ends", hp:44, energy:4, color:"#ffd166",
    face:"🏮", taunt:"You carry the last light. Put it down.",
    deck:["Lantern Nova","Comet Fall","Thornspit","Astral Aegis","Glassbreaker","Starless Hex","Root Leech","Lantern Nova","Harbour Ward","Comet Fall","Echo Lantern","Cinder Arc","Thornspit","Astral Aegis","Briar Lash","Moonwater","Lantern Nova","Comet Fall","Glassbreaker","Starless Hex"] },
];

export const RELICS = [
  { id:"heart",  icon:"♥", name:"Second Heart",   text:"+8 max HP and heal 8 now." },
  { id:"spark",  icon:"⚡", name:"Kindled Spark",  text:"+1 energy on your first turn of each duel." },
  { id:"thorns", icon:"♣", name:"Briar Coat",     text:"Attackers take 2 damage back." },
  { id:"lens",   icon:"◎", name:"Cartographer's Lens", text:"Draw +1 card every turn." },
  { id:"venom",  icon:"☠", name:"Widow's Vial",   text:"Your poison applies +1 stack." },
  { id:"bell",   icon:"🔔", name:"Dawn Bell",      text:"Heal 2 HP at the start of your turn." },
  { id:"chain",  icon:"⛓", name:"Gilded Chain",   text:"Suit-chain bonus is doubled." },
  { id:"aegis",  icon:"🛡", name:"Harbour Aegis",  text:"Start each duel with 8 shield." },
];
