// The game's sounds, made with the Web Audio API on the context Phaser already
// owns — there is no audio file to ship. Everything goes through one master
// gain, so the speaker button silences the whole game at once.

const KEY = 'team-ab:sound';

let context = null;
let master = null;
let sfx = null;
let music = null;
let enabled = readPreference();

let ambient = null;
let ambientTimer = null;
let lastAmbient = null;
let noise = null;

let musicTimer = null;
let musicStarted = false;
let barIndex = 0;

const BAR_SECONDS = 0.62;
const PATTERN = [0, 3, 5, 7, 10, 7, 5, 3];
const ROOT_HZ = 220;

function readPreference() {
  try {
    return window.localStorage.getItem(KEY) !== 'off';
  } catch (error) {
    return true;
  }
}

function writePreference(on) {
  try {
    window.localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch (error) {
    // No storage: the choice lasts for this session only.
  }
}

export function soundOn() {
  return enabled;
}

/// Takes the game's own AudioContext once, and builds the two gain stages.
export function attachAudio(scene) {
  if (context) return;

  const sound = scene.sound;
  if (!sound || !sound.context) return;

  context = sound.context;
  master = context.createGain();
  master.gain.value = enabled ? 0.5 : 0;
  master.connect(sound.destination || context.destination);

  sfx = context.createGain();
  sfx.gain.value = 0.55;
  sfx.connect(master);

  music = context.createGain();
  music.gain.value = 0.22;
  music.connect(master);

  ambient = context.createGain();
  ambient.gain.value = 0.5;
  ambient.connect(master);
}

export function setSoundOn(on) {
  enabled = Boolean(on);
  writePreference(enabled);

  if (master && context) {
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(enabled ? 0.5 : 0, context.currentTime, 0.04);
  }

  if (enabled) {
    if (partyOn) startPartyMusic();
    else startMusic();
    if (lastAmbient) startAmbient(lastAmbient);
  } else {
    clearPartyTimer();
    stopMusic();
    stopAmbient();
  }
}

function resume() {
  if (!context) return false;
  if (context.state === 'suspended' && typeof context.resume === 'function') context.resume();
  return true;
}

function tone(frequency, when, duration, destination, type = 'sine', level = 0.4, glide = 0) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, when);
  if (glide > 0) {
    oscillator.frequency.exponentialRampToValueAtTime(frequency * glide, when + duration * 0.8);
  }

  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(level, when + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

  oscillator.connect(gain);
  gain.connect(destination);
  oscillator.start(when);
  oscillator.stop(when + duration + 0.05);
}

/// The sound that goes with a named feedback event: a bright plink for a drop,
/// two soft low notes for a mistake, a small tick for a tap.
export function playSound(name) {
  if (!context || !enabled) return;
  resume();

  const now = context.currentTime + 0.005;

  if (name === 'drop' || name === 'unlock') {
    tone(1250, now, 0.18, sfx, 'sine', 0.45, 0.62);
    tone(2500, now, 0.07, sfx, 'triangle', 0.14);
  } else if (name === 'wrong') {
    tone(300, now, 0.16, sfx, 'sine', 0.3);
    tone(236, now + 0.14, 0.24, sfx, 'sine', 0.26);
  } else {
    tone(720, now, 0.06, sfx, 'triangle', 0.16);
  }
}

function playBar(startTime) {
  for (let index = 0; index < PATTERN.length; index++) {
    const when = startTime + index * BAR_SECONDS;
    const semitone = PATTERN[(index + barIndex) % PATTERN.length];
    const frequency = ROOT_HZ * Math.pow(2, semitone / 12);

    tone(frequency, when, 1.2, music, 'sine', 0.22);
    if (index % 4 === 0) {
      tone(frequency / 2, when, 2.4, music, 'sine', 0.14);
    }
  }
  barIndex += 1;
}

/// A quiet, wordless loop that keeps playing across the screens.
export function startMusic() {
  musicStarted = true;
  if (!context || !enabled || musicTimer) return;
  resume();

  const schedule = () => {
    const barMs = PATTERN.length * BAR_SECONDS * 1000;
    playBar(context.currentTime + 0.2);
    musicTimer = window.setTimeout(schedule, barMs);
  };
  schedule();
}

export function stopMusic() {
  if (musicTimer) {
    window.clearTimeout(musicTimer);
    musicTimer = null;
  }
}

export function musicPlaying() {
  return musicStarted && Boolean(musicTimer);
}

// --- the second, slower and happier music of the party screens ---

const PARTY_SECONDS = 0.75;
const PARTY_PATTERN = [0, 4, 7, 12, 7, 4, 2, 6];
const PARTY_ROOT_HZ = 196;

let partyTimer = null;
let partyIndex = 0;
let partyOn = false;

function clearPartyTimer() {
  if (partyTimer) {
    window.clearTimeout(partyTimer);
    partyTimer = null;
  }
}

function playPartyBar(startTime) {
  for (let index = 0; index < PARTY_PATTERN.length; index++) {
    const when = startTime + index * PARTY_SECONDS;
    const semitone = PARTY_PATTERN[(index + partyIndex) % PARTY_PATTERN.length];
    const frequency = PARTY_ROOT_HZ * Math.pow(2, semitone / 12);

    tone(frequency, when, 1.4, music, 'triangle', 0.2);
    if (index % 2 === 0) {
      tone(frequency / 2, when, 2.2, music, 'sine', 0.12);
    }
  }
  partyIndex += 1;
}

/// The party music: slower and happier, and only on the end and party screens.
export function startPartyMusic() {
  partyOn = true;
  stopMusic();

  if (!context || !enabled) return;

  clearPartyTimer();
  resume();

  const schedule = () => {
    playPartyBar(context.currentTime + 0.2);
    partyTimer = window.setTimeout(schedule, PARTY_PATTERN.length * PARTY_SECONDS * 1000);
  };
  schedule();
}

/// Back to the usual music, once the party screen is left.
export function stopPartyMusic() {
  clearPartyTimer();
  partyOn = false;
  if (enabled) startMusic();
}

// --- the quiet sound of each neighborhood, heard only while it is open ---

let ambientId = null;

function noiseBuffer() {
  if (noise || !context) return noise;

  const length = Math.floor(context.sampleRate);
  noise = context.createBuffer(1, length, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let index = 0; index < length; index++) samples[index] = Math.random() * 2 - 1;
  return noise;
}

function hiss(when, duration, level, frequency, destination = ambient) {
  const source = context.createBufferSource();
  source.buffer = noiseBuffer();

  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = 0.8;

  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(level, when + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  source.start(when);
  source.stop(when + duration + 0.05);
}

const AMBIENTS = {
  home: {
    every: 2.2,
    play: (when) => {
      hiss(when, 0.9, 0.05, 1500);
      tone(620, when + 0.1, 0.12, ambient, 'sine', 0.03, 1.5);
      tone(760, when + 0.45, 0.1, ambient, 'sine', 0.025, 1.4);
    }
  },
  school: {
    every: 1.6,
    play: (when) => {
      tone(900, when, 0.09, ambient, 'sine', 0.05, 0.55);
      tone(1800, when, 0.05, ambient, 'triangle', 0.02);
    }
  },
  yard: {
    every: 3,
    play: (when) => {
      tone(180, when, 0.5, ambient, 'triangle', 0.03);
      tone(410, when + 0.02, 0.35, ambient, 'sine', 0.02);
    }
  },
  abpari: {
    every: 2.4,
    play: (when) => {
      hiss(when, 1.4, 0.04, 3200);
      tone(300, when + 0.2, 0.2, ambient, 'sine', 0.02, 0.7);
    }
  },
  garden: {
    every: 3.4,
    play: (when) => {
      tone(2300, when, 0.09, ambient, 'sine', 0.035, 1.25);
      tone(2600, when + 0.14, 0.08, ambient, 'sine', 0.03, 1.2);
    }
  }
};

/// Starts the quiet background sound of one neighborhood, and swaps it out for
/// another when the child moves on.
export function startAmbient(id) {
  lastAmbient = id;
  stopAmbient(false);

  if (!context || !enabled || !ambient) return;
  const recipe = AMBIENTS[id];
  if (!recipe) return;

  ambientId = id;
  resume();

  const schedule = () => {
    const current = AMBIENTS[ambientId];
    if (!current) return;
    current.play(context.currentTime + 0.15);
    ambientTimer = window.setTimeout(schedule, current.every * 1000);
  };
  schedule();
}

/// Stops whatever neighborhood is being heard, when its screen is left.
export function stopAmbient(forget = true) {
  if (ambientTimer) {
    window.clearTimeout(ambientTimer);
    ambientTimer = null;
  }
  ambientId = null;
  if (forget) lastAmbient = null;
}

/// The short sound of one member of the water team, played when the child taps
/// their card in «تیم من».
export function playMember(id) {
  if (!context || !enabled) return;
  resume();

  const now = context.currentTime + 0.005;

  if (id === 'mirab') {
    tone(680, now, 0.07, sfx, 'triangle', 0.2);
  } else if (id === 'ghatreban') {
    tone(420, now, 0.1, sfx, 'sine', 0.18, 1.35);
    tone(900, now + 0.06, 0.05, sfx, 'triangle', 0.1);
  } else if (id === 'abyar') {
    tone(240, now, 0.12, sfx, 'triangle', 0.3, 0.7);
    tone(170, now + 0.03, 0.16, sfx, 'sine', 0.22);
  } else if (id === 'abpari') {
    hiss(now, 0.5, 0.05, 3000, sfx);
    tone(520, now + 0.05, 0.25, sfx, 'sine', 0.12);
  } else if (id === 'abino') {
    tone(2400, now, 0.08, sfx, 'sine', 0.18, 1.3);
    tone(2700, now + 0.1, 0.07, sfx, 'sine', 0.14, 1.2);
  }
}
