// Tiny WebAudio synth: card snaps, hits, heals, victory / defeat stings.
let ctx = null, muted = false;
export function setMuted(v){ muted = v; }
export function isMuted(){ return muted; }
function ac(){
  if (!ctx){ try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
export function tone(freq, dur = 0.12, type = "sine", gain = 0.08, slide = 0){
  if (muted) return;
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
export const sfx = {
  play(){ tone(520, .08, "triangle", .06, 240); },
  hit(){ tone(160, .16, "sawtooth", .09, -90); },
  shield(){ tone(340, .14, "sine", .07, 120); },
  heal(){ tone(660, .18, "sine", .06, 220); },
  poison(){ tone(220, .2, "square", .04, -120); },
  draw(){ tone(880, .06, "triangle", .04, 160); },
  chain(n){ tone(440 + n * 110, .12, "triangle", .07); },
  win(){ [523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,.28,"triangle",.08), i*130)); },
  loss(){ [392,330,262,196].forEach((f,i)=>setTimeout(()=>tone(f,.34,"sine",.08), i*170)); },
  click(){ tone(740, .05, "triangle", .04); },
};
