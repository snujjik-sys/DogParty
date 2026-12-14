'use strict';

const soundToggle = document.getElementById('sound-toggle');
const dogMusic = new Audio('audio/room.mp3');
dogMusic.loop = true;
dogMusic.preload = 'none';

const dogSoundPlayers = new Map();
const lastDogSoundTimes = new Map();
const dogSoundIntervals = { soap: 130, rinse: 220 };
let dogSoundEnabled = true;
let dogAudioStarted = false;

function syncDogMusic() {
  if (dogSoundEnabled && dogAudioStarted && !document.hidden) {
    if (dogMusic.paused) dogMusic.play().catch(() => {});
  } else {
    dogMusic.pause();
    for (const player of dogSoundPlayers.values()) player.pause();
  }
}

function playDogSound(name) {
  if (!dogSoundEnabled || !dogAudioStarted || document.hidden) return;

  const now = performance.now();
  if (now - (lastDogSoundTimes.get(name) ?? -Infinity) < (dogSoundIntervals[name] ?? 50)) return;
  lastDogSoundTimes.set(name, now);

  let player = dogSoundPlayers.get(name);
  if (!player) {
    player = new Audio(`audio/${name}.mp3`);
    dogSoundPlayers.set(name, player);
  }
  player.currentTime = 0;
  player.play().catch(() => {});
}

soundToggle.addEventListener('click', () => {
  dogSoundEnabled = !dogSoundEnabled;
  soundToggle.setAttribute('aria-pressed', String(dogSoundEnabled));
  if (dogSoundEnabled) dogAudioStarted = true;
  syncDogMusic();
});

document.addEventListener('click', (event) => {
  if (soundToggle.contains(event.target) || !dogSoundEnabled) return;

  dogAudioStarted = true;
  syncDogMusic();
}, true);

document.addEventListener('visibilitychange', syncDogMusic);
