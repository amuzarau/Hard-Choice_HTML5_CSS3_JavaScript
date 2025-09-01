// Data
const hardChoice = ['картошку', 'макароны'];

// Generic helper to pick a random item from an array
function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Returns a random choice from hardChoice
function randomChoice() {
  return pickRandom(hardChoice);
}

// --- Speech helpers ---
function waitForVoices() {
  // Resolves when voices are available (immediately if already loaded)
  return new Promise((resolve) => {
    const voices = speechSynthesis.getVoices();
    if (voices && voices.length) {
      resolve(voices);
      return;
    }
    window.speechSynthesis.onvoiceschanged = () => {
      resolve(speechSynthesis.getVoices());
    };
  });
}

async function speak(text, lang = 'ru-RU') {
  if (!('speechSynthesis' in window)) {
    console.warn('SpeechSynthesis API is not supported in this browser.');
    return;
  }

  await waitForVoices();

  const utter = new SpeechSynthesisUtterance(text);
  // Prefer a Russian voice if available
  const voice = speechSynthesis.getVoices().find(v => (v.lang || '').toLowerCase().startsWith('ru'));
  if (voice) utter.voice = voice;
  utter.lang = 'ru-RU';
  utter.rate = 1;      // speed
  utter.pitch = 1;     // tone
  utter.volume = 1;    // volume

  // Some browsers need to flush any pending speech
  if (speechSynthesis.speaking) speechSynthesis.cancel();
  speechSynthesis.speak(utter);
}

// --- Audio helpers ---
function playToEnd(audioEl) {
  return new Promise((resolve, reject) => {
    const onEnded = () => {
      cleanup();
      resolve();
    };
    const onError = (e) => {
      cleanup();
      reject(e);
    };
    const cleanup = () => {
      audioEl.removeEventListener('ended', onEnded);
      audioEl.removeEventListener('error', onError);
    };
    audioEl.addEventListener('ended', onEnded);
    audioEl.addEventListener('error', onError);
    const p = audioEl.play();
    if (p && typeof p.then === 'function') {
      p.catch(err => {
        // Autoplay policies might block; ensure this only runs after a user click.
        console.error('Audio play was blocked or failed:', err);
        reject(err);
      });
    }
  });
}

// --- UI logic ---
const startBtn = document.getElementById('startBtn');
const statusEl = document.getElementById('status');
const resultEl = document.getElementById('result');
const drum = document.getElementById('drum');

startBtn.addEventListener('click', async () => {
  // Ensure interaction-initiated context for audio/speech policies
  startBtn.disabled = true;
  resultEl.textContent = '—';
  statusEl.textContent = 'Барабанная дробь…';

  try {
    drum.currentTime = 0;
    await playToEnd(drum);
  } catch (e) {
    // If audio failed, still proceed to show/speak result
    console.warn('Не удалось проиграть аудио. Продолжаем.', e);
  }

  const choice = randomChoice();
  statusEl.textContent = 'Выбор сделан!';
  resultEl.textContent = choice;

  // Speak the whole phrase, so it sounds natural
  await speak(`Сегодня будем есть ${choice}.`, 'ru-RU');
  startBtn.disabled = false;
});
