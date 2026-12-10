// The fourth neighborhood: آب‌پری's bathroom. The shower runs against an
// hourglass, and the shower has to be closed before the sand runs out.

import {
  COLORS,
  autoReadMission,
  label,
  listenButton,
  makeTopBar,
  makeButton,
  missionText,
  paintSky,
  panel,
  toPersian
} from '../ui/ui.js';
import { DROPS_PER_TASK } from '../game/stages.js';
import { loadProgress, saveProgress } from '../game/state.js';
import { haptic } from '../game/feedback.js';
import { startAmbient, stopAmbient } from '../audio.js';

const ROUNDS = 3;
// Every shower gives the child less time than the one before it.
const LIMITS = [8, 6, 4];

const ASKS = [
  'هر روز دوش می‌گیریم، اما دوش طولانی آب زیادی می‌برد. شیر دوش را باز کن و پیش از تمام‌شدن ساعت شنی ببندش.',
  'آفرین! این بار ساعت شنی زودتر خالی می‌شود. دوش را باز کن و به‌موقع ببندش.',
  'آخرین دوش! این بار سریع‌ترین ساعت شنی است؛ وقت تلف نکن.'
];

export class AbpariScene extends Phaser.Scene {
  constructor() {
    super('Abpari');
  }

  init() {
    this.progress = loadProgress();
    this.round = 0;
    this.limit = LIMITS[0];
    this.remaining = LIMITS[0];
    this.showerOn = false;
    this.running = false;
    this.earned = 0;
    this.hint = '';
    this.finished = false;
    this.busy = false;
    this.mistakes = 0;
  }

  create() {
    this.build();
    autoReadMission(this);
    startAmbient('abpari');

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      stopAmbient();
    });

    // Space turns the shower on and off the way a finger does.
    this.input.keyboard.on('keydown-SPACE', () => this.toggleShower());
    this.input.keyboard.on('keydown-ESC', () => this.leave());
    this.input.keyboard.on('keydown-ENTER', () => this.leave());
  }

  handleResize(gameSize) {
    this.cameras.resize(gameSize.width, gameSize.height);
    this.build();
  }

  leave() {
    this.scene.start('Map');
  }

  // The sand runs down while the shower is on, and the shower has to close
  // before the hourglass is empty.
  update(time, delta) {
    if (!this.running || this.busy || this.finished) return;

    this.remaining = Math.max(0, this.remaining - delta / 1000);
    this.drawSand(this.remaining / this.limit);
    if (this.secondsText) {
      this.secondsText.setText(`${toPersian(Math.ceil(this.remaining))} ثانیه`);
    }

    if (this.remaining <= 0) this.timeUp();
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;
    const compact = h < 560;

    this.tweens.killAll();
    if (this.reward) {
      this.reward.destroy(true);
      this.reward = null;
    }
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);
    this.sand = null;
    this.stream = null;
    this.knob = null;
    this.hintText = null;
    this.secondsText = null;
    this.pill = null;

    this.root.add(paintSky(this, [0xfaf7ff, 0xf4efff, 0xeee8fb, 0xe8e0f6]));

    const bar = makeTopBar(this, {
      title: 'خانهٔ آب‌پری',
      drops: this.progress.drops,
      onBack: () => this.leave()
    });
    this.root.add(bar);
    this.pill = bar.pill;

    // --- the speech bubble with آب‌پری's mission ---
    const bubbleTop = compact ? 66 : 74;
    const bubbleWidth = w - 28;
    const bubbleRight = w - 20;

    let ask;
    if (this.finished) {
      ask = 'همهٔ دوش‌ها کوتاه شدند! حالا آب کمتری هدر می‌رود.';
    } else if (this.running) {
      ask = 'آب دوش باز است و ساعت شنی دارد خالی می‌شود. زودتر ببندش!';
    } else {
      ask = ASKS[Math.min(this.round, ASKS.length - 1)];
    }

    const askText = missionText(this, ask, {
      size: compact ? 13 : 16,
      wrap: bubbleWidth - 52
    });
    askText.setPosition(bubbleRight, bubbleTop + (compact ? 36 : 44));
    this.mission = askText;

    const bubbleHeight = Math.max(compact ? 76 : 92, askText.height + (compact ? 48 : 64));

    const bubble = this.add.graphics();
    bubble.fillStyle(COLORS.deep, 0.12);
    bubble.fillRoundedRect(bubbleRight - bubbleWidth, bubbleTop + 5, bubbleWidth, bubbleHeight, 20);
    bubble.fillStyle(COLORS.paper, 1);
    bubble.fillRoundedRect(bubbleRight - bubbleWidth, bubbleTop, bubbleWidth, bubbleHeight, 20);
    this.root.add(bubble);

    const speaker = label(this, 'آب‌پری', {
      size: compact ? 12 : 14,
      color: COLORS.teal,
      bold: true
    }).setOrigin(1, 0);
    speaker.setPosition(bubbleRight, bubbleTop + (compact ? 10 : 16));
    this.root.add(speaker);
    this.root.add(askText);

    // The mission in words, and now also in the device's own voice.
    this.root.add(
      listenButton(
        this,
        ask,
        bubbleRight - bubbleWidth + (compact ? 24 : 28),
        bubbleTop + (compact ? 22 : 24),
        compact ? 15 : 18
      )
    );

    const bubbleBottom = bubbleTop + bubbleHeight;

    const hintText = label(this, this.hint, {
      size: compact ? 12 : 13,
      color: COLORS.red,
      align: 'right',
      wrap: w - 56
    }).setOrigin(1, 0);
    hintText.setPosition(w - 26, bubbleBottom + (compact ? 4 : 8));
    this.root.add(hintText);
    this.hintText = hintText;

    // --- three droplets showing how many showers are done ---
    const dotsY = bubbleBottom + (compact ? 26 : 42);
    for (let index = 0; index < ROUNDS; index++) {
      const done = index < this.round || this.finished;
      const drop = this.add.image(w / 2 + (index - 1) * 32, dotsY, 'icon-droplet');
      drop.setDisplaySize(compact ? 22 : 26, compact ? 22 : 26);
      drop.setTint(done ? COLORS.teal : COLORS.gray);
      drop.setAlpha(done ? 1 : 0.55);
      this.root.add(drop);
    }

    // --- the bathroom ---
    const left = 12;
    const panelTop = dotsY + (compact ? 16 : 22);
    const panelWidth = w - 24;
    const panelHeight = Math.max(120, h - 14 - panelTop);
    const floorTop = panelTop + panelHeight * 0.7;

    this.paintBathroom(left, panelTop, panelWidth, panelHeight, floorTop);
    this.paintShower(left, panelTop, panelWidth, floorTop);
    this.paintHourglass(left, panelTop, panelWidth, panelHeight);
    this.paintHero(left, panelWidth, panelHeight, floorTop);

    this.applyShower();
    this.drawSand(this.remaining / this.limit);
  }

  paintBathroom(left, top, width, height, floorTop) {
    const bathroom = this.add.graphics();

    bathroom.fillStyle(0xf5fcff, 1);
    bathroom.fillRoundedRect(left, top, width, height, 20);

    bathroom.lineStyle(1, 0xdfeff8, 1);
    for (let x = left + 44; x < left + width - 4; x += 44) {
      bathroom.beginPath();
      bathroom.moveTo(x, top + 6);
      bathroom.lineTo(x, floorTop);
      bathroom.strokePath();
    }
    for (let y = top + 36; y < floorTop; y += 36) {
      bathroom.beginPath();
      bathroom.moveTo(left + 6, y);
      bathroom.lineTo(left + width - 6, y);
      bathroom.strokePath();
    }

    bathroom.fillStyle(0xe3eef4, 1);
    bathroom.fillRoundedRect(left, floorTop, width, top + height - floorTop, {
      tl: 0,
      tr: 0,
      bl: 20,
      br: 20
    });

    bathroom.fillStyle(0xc6d6de, 1);
    bathroom.fillEllipse(left + width / 2, floorTop + 30, 46, 16);

    this.root.add(bathroom);
  }

  paintShower(left, top, width, floorTop) {
    const pipeX = left + width - 74;
    const pipeTop = top + 16;
    const headY = top + 104;
    const streamX = pipeX - 44;

    const shower = this.add.graphics();

    shower.fillStyle(0x9fb6c4, 1);
    shower.fillRoundedRect(pipeX - 7, pipeTop, 14, headY - pipeTop, 7);
    shower.fillStyle(0x8fa6b5, 1);
    shower.fillRoundedRect(pipeX - 50, headY - 12, 50, 13, 6);
    shower.fillStyle(0x7f95a3, 1);
    shower.fillEllipse(streamX, headY + 6, 52, 16);
    shower.fillStyle(0xcfe0ea, 1);
    shower.fillEllipse(streamX, headY + 3, 40, 10);

    this.root.add(shower);

    // the knob that turns the shower on and off
    const knob = this.add.container(pipeX, headY - 52);
    const ring = this.add.graphics();
    ring.fillStyle(COLORS.white, 1);
    ring.fillCircle(0, 0, 17);
    ring.lineStyle(3, COLORS.teal, 1);
    ring.strokeCircle(0, 0, 17);
    knob.add(ring);

    const lever = this.add.graphics();
    lever.fillStyle(COLORS.teal, 1);
    lever.fillRoundedRect(-3, -13, 6, 26, 3);
    knob.add(lever);

    this.root.add(knob);
    this.knob = knob;

    // a soft ring around the knob, so the child sees where to turn the shower
    const halo = this.add.graphics();
    halo.lineStyle(3, COLORS.teal, 0.7);
    halo.strokeCircle(pipeX, headY - 52, 27);
    this.root.add(halo);
    this.tweens.add({
      targets: halo,
      alpha: 0.1,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });

    // the water that runs while the shower is open
    const fallTop = headY + 16;
    const fallDistance = floorTop + 16 - fallTop;
    this.stream = this.add.container(streamX, fallTop);

    for (let index = 0; index < 5; index++) {
      const drop = this.add.image((index % 2) * 8 - 4, 0, 'icon-droplet');
      drop.setDisplaySize(12, 15);
      drop.setTint(0x6fc6ec);
      drop.setAlpha(0.9);
      this.stream.add(drop);
      this.tweens.add({
        targets: drop,
        y: fallDistance,
        alpha: 0.15,
        duration: 620,
        delay: index * 120,
        repeat: -1,
        ease: 'Quad.in'
      });
    }
    this.root.add(this.stream);

    // the whole shower column is the thing to touch, big enough for a thumb
    const zone = this.add.zone(pipeX - 20, headY - 6, 150, 240);
    zone.setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.toggleShower());
    this.root.add(zone);
  }

  paintHourglass(left, top, width, height) {
    const size = Math.min(170, height * 0.54, width * 0.3);
    const scale = size / 140;
    const centerX = left + width * 0.4;
    const centerY = top + height * 0.42;

    const clock = this.add.container(centerX, centerY);
    clock.setScale(scale);

    const glass = this.add.graphics();
    glass.fillStyle(0xdff2fb, 0.85);
    glass.beginPath();
    glass.moveTo(-30, -64);
    glass.lineTo(30, -64);
    glass.lineTo(6, -6);
    glass.lineTo(-6, -6);
    glass.closePath();
    glass.fillPath();
    glass.beginPath();
    glass.moveTo(-6, 6);
    glass.lineTo(6, 6);
    glass.lineTo(30, 64);
    glass.lineTo(-30, 64);
    glass.closePath();
    glass.fillPath();
    clock.add(glass);

    this.sand = this.add.graphics();
    clock.add(this.sand);

    const frame = this.add.graphics();
    frame.fillStyle(0xb07a3a, 1);
    frame.fillRoundedRect(-44, -74, 11, 148, 5);
    frame.fillRoundedRect(33, -74, 11, 148, 5);
    frame.fillRoundedRect(-48, -82, 96, 12, 6);
    frame.fillRoundedRect(-48, 70, 96, 12, 6);
    clock.add(frame);

    const falling = this.add.container(0, 0);
    for (let index = 0; index < 3; index++) {
      const grain = this.add.ellipse(0, 0, 4, 6, 0xf0c14f, 0.95);
      falling.add(grain);
      this.tweens.add({
        targets: grain,
        y: 52,
        duration: 320,
        delay: index * 100,
        repeat: -1,
        ease: 'Linear'
      });
    }
    clock.add(falling);
    this.falling = falling;

    this.root.add(clock);

    // the hourglass rocks gently all the time, like آب‌پری's card in the team
    this.tweens.add({
      targets: clock,
      angle: 4,
      duration: 2200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });

    this.secondsText = label(this, `${toPersian(Math.ceil(this.remaining))} ثانیه`, {
      size: Math.max(12, Math.min(16, size * 0.15)),
      color: COLORS.deep,
      bold: true
    }).setOrigin(0.5, 0);
    this.secondsText.setPosition(centerX, centerY + (76 * size) / 140 + 6);
    this.root.add(this.secondsText);
  }

  paintHero(left, width, height, floorTop) {
    const heroHeight = Math.min(140, height * 0.3, width * 0.19 * (26 / 20));
    if (heroHeight < 78) return;

    const hero = this.add.image(left + 26 + (heroHeight * 20) / 26 / 2, floorTop + 34, 'char-mirab');
    hero.setDisplaySize((heroHeight * 20) / 26, heroHeight);
    hero.setOrigin(0.5, 1);
    hero.setTint(0xc0a6e8);
    this.root.add(hero);

    this.tweens.add({
      targets: hero,
      y: hero.y - 5,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });
  }

  // The sand in the top bulb, which shrinks as the shower runs.
  drawSand(ratio) {
    if (!this.sand) return;

    const graphics = this.sand;
    graphics.clear();

    const topY = -64;
    const neckY = -6;
    const levelY = topY + (neckY - topY) * (1 - ratio);
    const halfAt = (y) => 3 + 26 * ((neckY - y) / (neckY - topY));

    graphics.fillStyle(0xf0c14f, 1);
    graphics.beginPath();
    graphics.moveTo(-halfAt(levelY), levelY);
    graphics.lineTo(halfAt(levelY), levelY);
    graphics.lineTo(3, neckY);
    graphics.lineTo(-3, neckY);
    graphics.closePath();
    graphics.fillPath();

    const fallen = 1 - ratio;
    if (fallen > 0.02) {
      graphics.fillEllipse(0, 54, 10 + 44 * fallen, 6 + 16 * fallen);
    }
  }

  applyShower() {
    if (this.stream) this.stream.setVisible(this.showerOn);
    if (this.falling) this.falling.setVisible(this.running);
    if (this.knob) this.knob.setRotation(this.showerOn ? 0.6 : -0.6);
  }

  toggleShower() {
    if (this.finished || this.busy) return;

    if (this.running) {
      this.finishShower();
      return;
    }

    this.showerOn = true;
    this.running = true;
    this.remaining = this.limit;
    this.hint = 'شیر دوش باز است! پیش از تمام‌شدن ساعت شنی ببندش.';
    haptic('tick');
    this.applyShower();
    this.showHint();
    this.drawSand(1);
    if (this.secondsText) {
      this.secondsText.setText(`${toPersian(Math.ceil(this.remaining))} ثانیه`);
    }
  }

  // The shower closed in time: the sand was not all used up.
  finishShower() {
    this.busy = true;
    this.running = false;
    this.showerOn = false;
    this.applyShower();

    this.hint = 'آفرین! دوش کوتاه بود و آب کمتری مصرف شد.';
    this.showHint();
    haptic('drop');

    this.earned += DROPS_PER_TASK;
    this.progress.drops += DROPS_PER_TASK;
    saveProgress(this.progress);
    this.popDrops();
    if (this.pill) this.pill.setValue(this.progress.drops);

    this.time.delayedCall(900, () => {
      this.busy = false;
      this.round += 1;
      if (this.round >= ROUNDS) this.finishStage();
      else this.startAttempt(true);
    });
  }

  // The hourglass ran out while the shower was still open.
  timeUp() {
    this.running = false;
    this.busy = true;
    this.showerOn = false;
    this.remaining = 0;
    this.applyShower();
    this.drawSand(0);

    this.hint = 'آب زیادی مصرف شد! ساعت شنی تمام شد؛ دوباره امتحان کن.';
    this.showHint();
    this.mistakes += 1;
    haptic('wrong');

    if (this.knob) {
      this.tweens.add({
        targets: this.knob,
        angle: 12,
        duration: 70,
        yoyo: true,
        repeat: 3
      });
    }

    this.time.delayedCall(1000, () => {
      this.busy = false;
      this.startAttempt(false);
    });
  }

  startAttempt(newRound) {
    if (newRound) this.hint = '';
    this.running = false;
    this.showerOn = false;
    this.limit = LIMITS[Math.min(this.round, LIMITS.length - 1)];
    this.remaining = this.limit;
    this.build();
  }

  showHint() {
    if (this.hintText) this.hintText.setText(this.hint);
  }

  // A droplet flies up to the drops counter while it ticks over.
  popDrops() {
    const { width: w, height: h } = this.scale.gameSize;
    const from = { x: w - 70, y: h * 0.42 };

    const flying = this.add.image(from.x, from.y, 'icon-droplet');
    flying.setDisplaySize(26, 30);
    flying.setTint(COLORS.teal);
    flying.setDepth(4000);
    this.tweens.add({
      targets: flying,
      x: 56,
      y: 34,
      scaleX: 0.5,
      scaleY: 0.5,
      alpha: 0.2,
      duration: 620,
      ease: 'Cubic.in',
      onComplete: () => flying.destroy()
    });

    const gained = label(this, `+${toPersian(DROPS_PER_TASK)}`, {
      size: 26,
      color: COLORS.teal,
      bold: true
    }).setOrigin(0.5);
    gained.setPosition(from.x, from.y - 26);
    gained.setDepth(4000);
    this.tweens.add({
      targets: gained,
      y: gained.y - 40,
      alpha: 0,
      duration: 900,
      ease: 'Cubic.out',
      onComplete: () => gained.destroy()
    });
  }

  finishStage() {
    this.finished = true;
    if (!this.progress.done.includes('abpari')) this.progress.done.push('abpari');
    if (!this.progress.team.includes('abpari')) this.progress.team.push('abpari');
    if (this.mistakes === 0 && !this.progress.perfect.includes('abpari')) {
      this.progress.perfect.push('abpari');
    }
    saveProgress(this.progress);

    haptic('unlock');
    this.build();
    this.time.delayedCall(500, () => this.showReward());
  }

  showReward() {
    if (this.reward) this.reward.destroy(true);

    const { width: w, height: h } = this.scale.gameSize;
    const layer = this.add.container(0, 0).setDepth(6000);
    this.reward = layer;

    const shade = this.add.graphics();
    shade.fillStyle(COLORS.deep, 0.55);
    shade.fillRect(0, 0, w, h);
    layer.add(shade);

    const blocker = this.add.zone(w / 2, h / 2, w, h).setInteractive();
    layer.add(blocker);

    const cardWidth = Math.min(w - 44, 360);
    const cardHeight = Math.min(h - 76, 430);
    const card = this.add.container(w / 2, h / 2);
    card.add(panel(this, cardWidth, cardHeight, 26, COLORS.paper, 1));

    const title = label(this, 'خانهٔ آب‌پری حل شد!', {
      size: 19,
      color: COLORS.teal,
      bold: true,
      wrap: cardWidth - 48
    }).setOrigin(0.5, 0);
    title.setPosition(0, -cardHeight / 2 + 26);
    card.add(title);

    const figureHeight = Math.min(150, cardHeight * 0.34);
    const figure = this.add.image(0, -cardHeight / 2 + 74, 'char-mirab');
    figure.setDisplaySize(figureHeight * (20 / 26), figureHeight);
    figure.setOrigin(0.5, 0);
    figure.setTint(0xc0a6e8);
    card.add(figure);

    const about = label(this, 'ساعت شنی حاضرِه! بیا آزمایشش کنیم چطور کمتر آب مصرف کنیم.', {
      size: 14,
      color: COLORS.muted,
      wrap: cardWidth - 56
    }).setOrigin(0.5, 0);
    about.setPosition(0, figure.y + figureHeight + 8);
    card.add(about);

    const result = label(
      this,
      `سه دوش کوتاه گرفتی و ${toPersian(this.earned)} قطره بردی. محلهٔ باغچهٔ محله باز شد.`,
      { size: 15, color: COLORS.ink, wrap: cardWidth - 56 }
    ).setOrigin(0.5, 0);
    result.setPosition(0, about.y + about.height + 10);
    card.add(result);

    const toMap = makeButton(this, {
      width: cardWidth - 56,
      height: 52,
      text: 'برو به نقشه',
      bg: COLORS.teal,
      size: 19,
      onTap: () => this.leave()
    });
    toMap.setPosition(0, cardHeight / 2 - 48);
    card.add(toMap);

    layer.add(card);
  }
}
