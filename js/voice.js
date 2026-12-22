// What the racers shout. Lines are spoken with the browser's own voices and shown as a caption,
// so the jokes still land with the sound off or on a computer without voices.
const LINES = {
  start: ["Yooo, where's my home?!", 'Last one there sleeps under the bridge!', 'Has this thing got brakes? No? Good.', 'I was told there would be soup.', "I don't even own a licence. Or shoes."],
  idle: ["Yooo, where's my home?!", 'I parked my cardboard here somewhere!', "Mind the paintwork, that's genuine rust!", 'Wheee! No fixed address, no speed limit!', 'My other trolley is also a trolley!', 'Spare some change? I need to change lanes!', 'Has anyone seen my left shoe?', "Penthouse? I've got the whole sky, mate!", 'This wheel only goes left! They all only go left!', 'I pay zero rent and zero attention!', 'One pound deposit and she is mine forever!', 'My mattress has better suspension than this!'],
  ouch: ['Ow! My good kidney!', 'Oi! That was my dinner!', "I'm calling my lawyer! He lives in a bin!", 'Not the beard!', 'My trolley! She was a rental!', "That's going on my list! I need a pen!"],
  taunt: ['Special delivery, mate!', 'That was recyclable!', 'Bin day came early!', 'Keep the change!', 'Tell your trolley I said sorry!'],
  duck: ['Too short to hit! Ha!', "Limbo champion, bus station, '94!", 'Years of low doorways, baby!', 'Missed me!'],
  hop: ['I believe I can flyyy!', 'Look mum, no home!', "Boing! That's my cardio done!", 'Up and over, like my rent!'],
  pants: ["Who turned the lights off?!", 'These are not my pants!', 'Still warm! Why are they still warm?!', "Finders keepers, that's Sunday sorted!"],
  bags: ['That was somebody\'s kitchen!', 'Oh no, I know that bag!', 'It got in my mouth!'],
  birds: ['Not the pigeons! They know my name!', 'I already paid you, Steve!', 'Get off! The bread is a lie!'],
  poop: ["That's lucky, right? Right?!", 'My one clean hat!', 'It is in my soup!'],
  fire: ['My bum is on fire! My bum is on fire!', 'Extra hot sauce was a mistake!', 'Hot hot hot hot hot!'],
  out: ['Ahhh. Medium rare.', 'Bum saved!', 'And the pants are now shorts.'],
  boost: ['Wooooo! Out of date and out of control!', 'I can taste colours!'],
  cops: ["It's not loitering if I'm moving!", 'I was never here, officer!', 'Officer, this is an emergency vehicle!'],
  win: ["I'd like to thank my trolley!", "Champion! Do I get a house now?", 'Drinks are on somebody else!'],
  cup: ['Yooo! I still have no home, but look at all this!', "Best day of my life! I won't remember any of it!", 'I am sharing this with nobody! Except Steve the pigeon!', "Champion! Doctor's gonna be furious!"],
  trap: ['Who put that there?!', 'I pay taxes for this road! No I do not!', "I'm fine! I'm fine. I'm not fine.", 'This city is trying to kill me!'],
  lose: ['I let them win. For the soup.', 'I was looking for my home!', 'It was the wheel! It only goes left!'],
};
const TONE = [[.6, .95], [1.5, 1.45], [1.25, .95], [1.75, 1.15], [.3, 1], [.8, .85]]; // pitch and rate for each racer
const Voice = {
  last: {}, now: null,
  pick(kind) { const l = LINES[kind]; let i = Math.floor(Math.random() * l.length); if (i === this.last[kind]) i = (i + 1) % l.length; this.last[kind] = i; return l[i]; },
  // English voices only, preferring ones on this computer; each racer keeps their own when there are enough
  voice(id) { const all = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)), own = all.filter(v => v.localService), l = own.length ? own : all; return l[id % l.length]; },
  speak(id, text) {
    if (!Snd.on || !window.speechSynthesis) return;
    this.hush(); const u = this.now = new SpeechSynthesisUtterance(text), v = this.voice(id); if (v) u.voice = v;
    u.lang = v ? v.lang : 'en-GB'; [u.pitch, u.rate] = TONE[id]; u.volume = 1;
    u.onstart = () => { if (this.now === u) Snd.dip(true); }; u.onend = u.onerror = () => { if (this.now === u) { this.now = null; Snd.dip(false); } };
    speechSynthesis.speak(u);
  },
  hush() { this.now = null; if (window.speechSynthesis) speechSynthesis.cancel(); Snd.dip(false); },
};
if (window.speechSynthesis) speechSynthesis.getVoices(); // starts loading the list
