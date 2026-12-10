// One funnel for feedback: every event that is felt is heard too, so a scene
// asks for feedback once and both the Taptic Engine and the speakers answer.

import { haptic as playHaptic } from '../haptics.js';
import { playSound } from '../audio.js';

export function haptic(name) {
  playHaptic(name);
  playSound(name);
}
