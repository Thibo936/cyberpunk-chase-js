// js/audio.js
export const DEFAULT_AUDIO_SAMPLE_PATHS = ['assets/loud-explosion-425457.mp3'];
export const DEFAULT_SIREN_SAMPLE_PATH = 'assets/police-siren-imitation-75271.mp3';

const audioState = {
  context: null,
  boomBuffer: null,
  sirenBuffer: null,
  sirenSource: null,
  sirenPlayedOnce: false,
};

function getAudioContext() {
  if (!audioState.context) {
    const AC = window.AudioContext || window.webkitAudioContext;
    audioState.context = new AC();
  }
  return audioState.context;
}

export async function initAudio({ boomUrls = DEFAULT_AUDIO_SAMPLE_PATHS, sirenUrl = DEFAULT_SIREN_SAMPLE_PATH } = {}) {
  let explosionLoaded = false;
  for (const url of boomUrls) {
    if (await tryLoadBoomSample(url)) { explosionLoaded = true; break; }
  }
  if (!explosionLoaded) {
    console.warn('[audio] Aucun sample d explosion trouvé, utilisation du boom synthétique');
  }
  await tryLoadSirenSample(sirenUrl);
}

async function tryLoadBoomSample(url) {
  try {
    const ctx = getAudioContext();
    const response = await fetch(url);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const buffer = await response.arrayBuffer();
    audioState.boomBuffer = await ctx.decodeAudioData(buffer);
    console.log('[audio] Sample chargé:', url);
    return true;
  } catch (error) {
    console.warn('[audio] Echec chargement sample', url, error);
    return false;
  }
}

async function tryLoadSirenSample(url) {
  try {
    const ctx = getAudioContext();
    const response = await fetch(url);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const buffer = await response.arrayBuffer();
    audioState.sirenBuffer = await ctx.decodeAudioData(buffer);
    console.log('[audio] Sirène chargée:', url);
    return true;
  } catch (error) {
    console.warn('[audio] Echec chargement sirène', url, error);
    return false;
  }
}

export function resumeAudioContext() {
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') ctx.resume();
}

export function playBoom() {
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') ctx.resume();
  if (audioState.boomBuffer) playSampleBoom(); else playSynthBoom();
}

export function playPoliceSirenOnce() {
  if (audioState.sirenPlayedOnce) return;
  const buffer = audioState.sirenBuffer;
  if (!buffer) return;
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') ctx.resume();
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = 0.8;
  source.connect(gain).connect(ctx.destination);
  audioState.sirenSource = source;
  source.start();
  audioState.sirenPlayedOnce = true;
}

export function allowSirenAgain() {
  audioState.sirenPlayedOnce = false;
}

function playSampleBoom() {
  const ctx = getAudioContext();
  const source = ctx.createBufferSource();
  source.buffer = audioState.boomBuffer;
  const gain = ctx.createGain();
  gain.gain.value = 0.9;
  source.connect(gain).connect(ctx.destination);
  source.start();
}

function playSynthBoom() {
  const ctx = getAudioContext();
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(0.8, now + 0.01);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
  master.connect(ctx.destination);

  const noiseDuration = 0.35;
  const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * noiseDuration, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.6;
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(1200, now);
  lowpass.frequency.exponentialRampToValueAtTime(220, now + noiseDuration);
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.9, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + noiseDuration);
  noise.connect(lowpass).connect(noiseGain).connect(master);
  noise.start(now);
  noise.stop(now + noiseDuration);

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(160, now);
  osc.frequency.exponentialRampToValueAtTime(45, now + 0.5);
  const oscGain = ctx.createGain();
  oscGain.gain.setValueAtTime(0.0001, now);
  oscGain.gain.linearRampToValueAtTime(0.7, now + 0.02);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
  osc.connect(oscGain).connect(master);
  osc.start(now);
  osc.stop(now + 0.6);
}
