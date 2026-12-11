// The game's look in one place: the water palette, right-to-left text,
// rounded buttons, the drops counter, toasts and a confirm card. Everything is
// drawn with Graphics, so the game needs no art files.

import { playSound } from '../audio.js';
import { speak, stopSpeaking, autoReadOn } from '../speech.js';
import { hasWorldArt, paintGlass, paintWorld } from './world.js';

export const FONT =
  '"Vazirmatn", "Geeza Pro", "IRANSansX", -apple-system, system-ui, sans-serif';

export const COLORS = {
  deep: 0x12333e,
  ink: 0x193b40,
  teal: 0x09656d,
  tealDark: 0x084d54,
  sky: 0x9fe5dd,
  mist: 0xe8f5f0,
  paper: 0xfff7e9,
  sand: 0xeac99d,
  sandDark: 0xba8856,
  grass: 0xb9e3a0,
  grassDark: 0x8ecb7a,
  orange: 0xd08b39,
  green: 0x347457,
  red: 0xae453e,
  white: 0xffffff,
  gray: 0xa8bcc9,
  muted: 0x4d6b73
};

export function css(value) {
  return `#${value.toString(16).padStart(6, '0')}`;
}

/// Numbers as Persian digits, which is how the game counts drops.
export function toPersian(value) {
  return String(value).replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
}

/// A text object with the project's font and Persian defaults.
export function label(scene, text, options = {}) {
  const {
    size = 16,
    color = COLORS.ink,
    bold = false,
    align = 'center',
    wrap = 0,
    lineSpacing = 6,
    stroke = null
  } = options;

  const style = {
    fontFamily: FONT,
    fontSize: `${size}px`,
    color: css(color),
    align,
    lineSpacing
  };
  if (bold) style.fontStyle = 'bold';
  if (wrap > 0) style.wordWrap = { width: wrap, useAdvancedWrap: true };
  if (stroke !== null) {
    style.stroke = css(stroke);
    style.strokeThickness = 3;
  }

  return scene.add.text(0, 0, text, style);
}

/// An icon texture from src/icons.js, sized and tinted for the water palette.
export function iconImage(scene, name, size, color) {
  const image = scene.add.image(0, 0, `icon-${name}`);
  image.setDisplaySize(size, size);
  image.setTint(color);
  return image;
}

/// Sky bands and soft bubbles: the blue backdrop shared by the screens.
export function paintSky(scene, bands = [0xeaf9ff, 0xdff3fe, 0xd2eefa, 0xc5e8f7, 0xb9e2f4]) {
  if (hasWorldArt(scene)) return paintWorld(scene);

  const { width, height } = scene.scale.gameSize;
  const graphics = scene.add.graphics();
  const bandHeight = height / bands.length;

  bands.forEach((color, index) => {
    graphics.fillStyle(color, 1);
    graphics.fillRect(0, index * bandHeight, width, bandHeight + 1);
  });

  for (let index = 0; index < 16; index++) {
    const x = (index * 97 + 34) % width;
    const y = (index * 173 + 48) % height;
    graphics.fillStyle(COLORS.white, 0.3);
    graphics.fillCircle(x, y, 5 + (index % 4) * 5);
  }

  return graphics;
}

/// A rounded face for cards, bubbles and pills, centred on its position.
export function panel(scene, width, height, radius, fill, alpha = 1) {
  const graphics = scene.add.graphics();
  graphics.fillStyle(fill, alpha);
  graphics.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
  return graphics;
}

/// A big rounded button. Tap, click and Enter all work: the canvas reacts to
/// pointer events, and a screen that needs a key wires it separately.
export function makeButton(scene, options) {
  const {
    width = 240,
    height = 58,
    radius = 18,
    text = '',
    icon = null,
    bg = COLORS.teal,
    fg = COLORS.white,
    size: fontSize = 20,
    onTap = () => {}
  } = options;

  const button = scene.add.container(0, 0);
  const face = scene.add.graphics();

  face.fillStyle(0x071920, 0.32);
  face.fillRoundedRect(-width / 2, -height / 2 + 5, width, height, radius);
  face.fillStyle(bg, 1);
  face.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
  face.lineStyle(1.5, bg === COLORS.white ? COLORS.sandDark : COLORS.sand, 0.68);
  face.strokeRoundedRect(-width / 2 + 0.75, -height / 2 + 0.75, width - 1.5, height - 1.5, radius - 1);
  button.add(face);

  const iconSize = Math.round(height * 0.44);
  if (icon) {
    const image = iconImage(scene, icon, iconSize, fg);
    image.setPosition(width / 2 - iconSize / 2 - 18, 0);
    button.add(image);
  }

  const caption = label(scene, text, { size: fontSize, color: fg, bold: true }).setOrigin(0.5);
  caption.setPosition(icon ? -iconSize / 2 - 6 : 0, 0);
  button.add(caption);

  // Phaser uses the container size and its centered display origin to align the hit area.
  button.setSize(width, height).setInteractive({ useHandCursor: true });

  const press = (scale) =>
    scene.tweens.add({ targets: button, scaleX: scale, scaleY: scale, duration: 90 });

  button.on('pointerdown', () => press(0.96));
  button.on('pointerout', () => press(1));
  button.on('pointerup', () => {
    press(1);
    playSound('tap');
    onTap();
  });

  return button;
}

/// The drops counter: a white pill with a droplet and the player's drops.
export function dropsPill(scene, value) {
  const width = 92;
  const height = 40;

  const pill = scene.add.container(0, 0);
  const face = scene.add.graphics();
  face.fillStyle(COLORS.white, 0.95);
  face.fillRoundedRect(-width / 2, -height / 2, width, height, height / 2);
  pill.add(face);

  const drop = iconImage(scene, 'droplet', 22, COLORS.teal);
  drop.setPosition(-width / 2 + 24, 0);
  pill.add(drop);

  const count = label(scene, toPersian(value), {
    size: 20,
    color: COLORS.deep,
    bold: true
  }).setOrigin(0.5);
  count.setPosition(9, 0);
  pill.add(count);

  pill.setValue = (next) => count.setText(toPersian(next));
  return pill;
}

/// The bar along the top: title in the middle, drops at the start (left) and
/// the way back at the end (right), the way Persian reads.
export function makeTopBar(scene, options) {
  const { width } = scene.scale.gameSize;
  const { title = '', drops = 0, onBack = null } = options;

  const bar = scene.add.container(0, 0);

  const pill = dropsPill(scene, drops);
  pill.setPosition(56, 34);
  bar.add(pill);

  const illustrated = hasWorldArt(scene);
  const heading = label(scene, title, {
    size: 18,
    color: illustrated ? COLORS.paper : COLORS.deep,
    bold: true
  }).setOrigin(0.5);
  heading.setPosition(width / 2, 34);
  if (illustrated) {
    const titleWidth = Math.min(width - 152, Math.max(126, heading.width + 30));
    bar.add(paintGlass(scene, (width - titleWidth) / 2, 14, titleWidth, 40, 16, 0.94));
  }
  bar.add(heading);

  if (onBack) {
    const back = scene.add.container(width - 38, 34);
    const face = scene.add.graphics();
    face.fillStyle(COLORS.white, 0.95);
    face.fillCircle(0, 0, 21);
    back.add(face);

    const arrow = iconImage(scene, 'chevron-right', 22, COLORS.deep);
    back.add(arrow);

    back.setSize(52, 52).setInteractive({ useHandCursor: true });
    back.on('pointerup', onBack);
    bar.add(back);
  }

  bar.pill = pill;
  return bar;
}

/// A mission sentence laid out word by word, so the words can light up one at a
/// time while it is read out loud.
export function missionText(scene, text, options = {}) {
  const { size = 16, wrap = 300 } = options;

  const style = {
    fontFamily: FONT,
    fontSize: `${size}px`,
    color: css(COLORS.muted),
    align: 'right',
    fontStyle: 'bold'
  };

  const box = scene.add.container(0, 0);
  const words = text.split(' ').filter((word) => word.length > 0);
  const pieces = [];

  for (const word of words) {
    const piece = scene.add.text(0, 0, word, style);
    piece.setOrigin(1, 0);
    box.add(piece);
    pieces.push(piece);
  }

  if (pieces.length === 0) {
    box.setSize(10, size);
    return box;
  }

  const space = size * 0.28;
  const lineHeight = pieces[0].height + size * 0.3;
  let lineY = 0;
  let lineWidth = 0;

  for (const piece of pieces) {
    if (lineWidth > 0 && lineWidth + piece.width > wrap) {
      lineY += lineHeight;
      lineWidth = 0;
    }
    piece.setPosition(-lineWidth, lineY);
    lineWidth += piece.width + space;
  }

  box.setSize(wrap, lineY + lineHeight);

  let lit = -1;

  const light = (upTo) => {
    for (let index = lit + 1; index <= upTo && index < pieces.length; index++) {
      pieces[index].setColor(css(COLORS.tealDark));
    }
    lit = Math.max(lit, upTo);
  };

  box.play = () => {
    for (const piece of pieces) piece.setColor(css(COLORS.muted));
    lit = -1;

    if (!speak(text)) showToast(scene, 'صدای فارسی در این دستگاه نیست.');
    light(0);

    const counter = { value: 0 };
    scene.tweens.add({
      targets: counter,
      value: pieces.length,
      duration: pieces.length * 300,
      ease: 'Linear',
      onUpdate: () => light(Math.ceil(counter.value) - 1)
    });
  };

  return box;
}

/// Opens the mission on its own and reads it, when the child has turned that on
/// in the home screen.
export function autoReadMission(scene) {
  if (!autoReadOn() || !scene.mission) return;

  scene.time.delayedCall(350, () => {
    if (scene.mission) scene.mission.play();
  });
}

/// A small speaker beside a character's bubble: it reads the mission out loud
/// in Persian, and it goes quiet when the screen is left.
export function listenButton(scene, text, x, y, radius = 18) {
  const button = scene.add.container(x, y);

  const face = scene.add.graphics();
  face.fillStyle(COLORS.white, 0.96);
  face.fillCircle(0, 0, radius);
  face.lineStyle(2, COLORS.teal, 0.85);
  face.strokeCircle(0, 0, radius);
  button.add(face);

  const icon = iconImage(scene, 'volume-2', radius * 1.05, COLORS.teal);
  button.add(icon);

  button.setSize(radius * 2.6, radius * 2.6).setInteractive({ useHandCursor: true });
  button.on('pointerup', () => {
    playSound('tap');
    if (typeof text === 'function') {
      text();
      return;
    }
    if (!speak(text)) showToast(scene, 'صدای فارسی در این دستگاه نیست.');
  });

  scene.events.once('shutdown', () => stopSpeaking());

  return button;
}

/// A short message over the screen that fades away on its own.
export function showToast(scene, message) {
  const { width, height } = scene.scale.gameSize;
  const wrap = Math.min(width - 96, 310);
  const body = label(scene, message, {
    size: 15,
    color: COLORS.white,
    wrap
  }).setOrigin(0.5);

  const boxWidth = Math.min(Math.max(body.width, 120) + 44, width - 28);
  const boxHeight = Math.max(52, body.height + 26);

  const face = scene.add.graphics();
  face.fillStyle(COLORS.deep, 0.93);
  face.fillRoundedRect(-boxWidth / 2, -boxHeight / 2, boxWidth, boxHeight, 16);

  const toast = scene.add.container(width / 2, height - 92, [face, body]);
  toast.setDepth(8000).setAlpha(0);

  scene.tweens.add({
    targets: toast,
    alpha: 1,
    y: height - 108,
    duration: 220,
    ease: 'Cubic.out'
  });

  scene.time.delayedCall(2400, () => {
    scene.tweens.add({
      targets: toast,
      alpha: 0,
      duration: 260,
      onComplete: () => toast.destroy()
    });
  });
}

/// Asks before something is thrown away. Nothing else on the screen is
/// reachable while it is up.
export function confirmCard(scene, message, onConfirm, options = {}) {
  const { width, height } = scene.scale.gameSize;
  const { yesText = 'بله، از اول', noText = 'نه، ادامه بده' } = options;

  const layer = scene.add.container(0, 0).setDepth(9000);

  const shade = scene.add.graphics();
  shade.fillStyle(COLORS.deep, 0.55);
  shade.fillRect(0, 0, width, height);
  layer.add(shade);

  const blocker = scene.add.zone(width / 2, height / 2, width, height).setInteractive();
  layer.add(blocker);

  const cardWidth = Math.min(width - 56, 340);
  const body = label(scene, message, {
    size: 17,
    color: COLORS.ink,
    wrap: cardWidth - 48
  }).setOrigin(0.5, 0);

  const cardHeight = 34 + body.height + 26 + 50 + 10 + 50 + 26;
  const card = scene.add.container(width / 2, height / 2);

  card.add(panel(scene, cardWidth, cardHeight, 24, COLORS.paper, 1));
  body.setPosition(0, -cardHeight / 2 + 34);
  card.add(body);

  const close = () => {
    layer.destroy(true);
    card.destroy(true);
  };

  const yes = makeButton(scene, {
    width: cardWidth - 64,
    height: 50,
    text: yesText,
    bg: COLORS.red,
    size: 17,
    onTap: () => {
      close();
      onConfirm();
    }
  });
  yes.setPosition(0, cardHeight / 2 - 50);
  card.add(yes);

  const cancel = makeButton(scene, {
    width: cardWidth - 64,
    height: 50,
    text: noText,
    bg: COLORS.white,
    fg: COLORS.deep,
    size: 17,
    onTap: close
  });
  cancel.setPosition(0, cardHeight / 2 - 110);
  card.add(cancel);

  layer.add(card);
  return layer;
}
