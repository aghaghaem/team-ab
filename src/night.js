// The game's night mode: the whole picture takes dark, calm colours, and the
// choice is remembered on the device.

const KEY = 'team-ab:night';

export function nightOn() {
  try {
    return window.localStorage.getItem(KEY) === 'on';
  } catch (error) {
    return false;
  }
}

export function setNight(on) {
  try {
    window.localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch (error) {
    // No storage: the choice lasts for this session only.
  }
  applyNight();
}

/// Paints the night look over the whole game at once: the page behind the
/// picture and the picture itself.
export function applyNight() {
  const on = nightOn();

  if (document && document.documentElement) {
    document.documentElement.classList.toggle('night', on);
  }

  const stage = document.getElementById('stage');
  if (!stage) return;

  stage.style.filter = on ? 'invert(1) hue-rotate(180deg) saturate(0.92)' : '';
}
