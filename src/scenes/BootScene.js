// The starting scene: it paints the game's images once, then hands over to the
// home screen. A scene is the unit of a Phaser game — preload() loads, create()
// builds, update(time, delta) runs once a frame.

import { registerIcons } from '../icons.js';
import { renderPixelArt } from '../core/PixelRenderer.js';
import { MIRAB, GHATREBAN } from '../sprites/characters.js';
import { createLogoTexture } from '../sprites/logo.js';
import { cutPoster } from '../sprites/posters.js';
import { attachAudio, startMusic } from '../audio.js';
import { applyNight } from '../night.js';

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

// The characters whose own pictures may sit in assets/ as <id>.png.
const PHOTOS = ['mirab', 'ghatreban', 'abyar', 'abpari', 'abino'];

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    registerIcons(this, ICONS, 96, '#ffffff');

    // The characters' own pictures, when those files sit in assets/. A missing
    // one is skipped and the drawn mascot stands in for it.
    for (const id of PHOTOS) {
      this.load.image(`photo-${id}`, `assets/${id}.png`);
    }
  }

  create() {
    renderPixelArt(this, MIRAB.pixels, MIRAB.palette, 'char-mirab', 4);
    renderPixelArt(this, GHATREBAN.pixels, GHATREBAN.palette, 'char-ghatreban', 4);
    createLogoTexture(this, 'logo-water', 256);

    // A character's own picture takes the place of its drawn mascot on every
    // screen; the drawn one is kept for every character without a picture.
    for (const id of PHOTOS) {
      cutPoster(this, `photo-${id}`, `char-${id}`);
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
