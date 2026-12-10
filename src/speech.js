// Reads a Persian sentence out loud with the device's own voice, so a child who
// is still learning to read can hear what to do. There is no audio file.

/// Speaks the sentence. Answers false when the device has voices but none of
/// them Persian, so the screen can say so instead of staying silent.
export function speak(text) {
  if (typeof window === 'undefined') return false;

  const synth = window.speechSynthesis;
  if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') return false;

  try {
    synth.cancel();

    const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
    const persian = voices.find(
      (voice) => voice.lang && voice.lang.toLowerCase().indexOf('fa') === 0
    );
    if (voices.length > 0 && !persian) return false;

    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = 'fa-IR';
    utterance.rate = 0.9;
    utterance.pitch = 1;
    if (persian) utterance.voice = persian;

    synth.speak(utterance);
    return true;
  } catch (error) {
    return false;
  }
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

const AUTO_KEY = 'team-ab:autoread';

/// Whether a mission is read out by itself when a screen opens.
export function autoReadOn() {
  try {
    return window.localStorage.getItem(AUTO_KEY) !== 'off';
  } catch (error) {
    return true;
  }
}

export function setAutoRead(on) {
  try {
    window.localStorage.setItem(AUTO_KEY, on ? 'on' : 'off');
  } catch (error) {
    // No storage: the choice lasts for this session only.
  }
  if (!on) stopSpeaking();
}
