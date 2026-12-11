// The starting scene: it paints the game's images once, then hands over to the
// home screen. A scene is the unit of a Phaser game — preload() loads, create()
// builds, update(time, delta) runs once a frame.

import { registerIcons } from '../icons.js';
import { renderPixelArt } from '../core/PixelRenderer.js';
import { MIRAB, GHATREBAN } from '../sprites/characters.js';
import { createLogoTexture } from '../sprites/logo.js';
import { setCharacterPortrait } from '../sprites/posters.js';
import { TEAM } from '../game/stages.js';
import { attachAudio, startMusic } from '../audio.js';
import { applyNight } from '../night.js';
import { loadWorldArt } from '../ui/world.js';

// Every symbol the screens draw, as `icon-<name>` textures.
const ICONS = [
  'house',
  'school',
  'wrench',
  'shower-head',
  'flower-2',
  'party-popper',
  'lock',
  'droplet',
  'check',
  'rotate-ccw',
  'chevron-right',
  'gauge',
  'sparkles',
  'bandage',
  'hand',
  'scissors',
  'volume-2',
  'volume-x',
  'chevron-left',
  'hourglass',
  'star',
  'clock',
  'book-open',
  'flag',
  'store',
  'moon',
  'trash-2',
  'trash',
  'trophy',
  'pencil'
];

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    registerIcons(this, ICONS, 96, '#ffffff');
    loadWorldArt(this);

    for (const id of Object.keys(TEAM)) {
      const portrait = new URL(`../sprites/${id}.webp`, import.meta.url);
      this.load.image(`photo-${id}`, portrait.href);
    }
  }

  create() {
    createLogoTexture(this, 'logo-water', 256);

    // Keep every character texture available even if a portrait fails to load.
    for (const { id, texture } of Object.values(TEAM)) {
      if (setCharacterPortrait(this, `photo-${id}`, texture)) continue;

      const fallback = id === 'ghatreban' ? GHATREBAN : MIRAB;
      renderPixelArt(this, fallback.pixels, fallback.palette, texture);
    }

    // The browser only allows sound after the first touch or key press, so the
    // music waits for Phaser to unlock the audio, then runs for good.
    attachAudio(this);
    if (this.sound.locked) this.sound.once('unlocked', () => startMusic());
    else startMusic();

    // The night look from the last time, before anything is drawn.
    applyNight();

    this.scene.start('Home');
  }
}
