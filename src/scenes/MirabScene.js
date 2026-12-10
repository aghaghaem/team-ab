// The first neighborhood: Mir'ab's kitchen. Three dishes have to be washed, and
// the tap has to be closed while they are being scrubbed and opened to rinse
// them, so no water is wasted.

import {
  COLORS,
  autoReadMission,
  label,
  listenButton,
  makeButton,
  makeTopBar,
  missionText,
  paintSky,
  panel,
  toPersian
} from '../ui/ui.js';
import { DROPS_PER_TASK } from '../game/stages.js';
import { loadProgress, saveProgress } from '../game/state.js';
import { haptic } from '../game/feedback.js';
import { startAmbient, stopAmbient } from '../audio.js';

const ROUNDS = [
  {
    wantsWater: false,
    ask: 'داریم ظرف‌ها را کف می‌زنیم. شیر آب را ببند تا آب بی‌خودی هدر نرود!'
  },
  {
    wantsWater: true,
    ask: 'کف همهٔ ظرف‌ها را زدیم. برای آبکشی، شیر آب را دوباره باز کن.'
  },
  {
    wantsWater: false,
    ask: 'آبکشی تمام شد! دوباره برای کف زدن، شیر آب را ببند.'
  }
];

const PLATES = 3;

export class MirabScene extends Phaser.Scene {
  constructor() {
    super('Mirab');
  }

  init() {
    this.progress = loadProgress();
    this.round = 0;
    this.waterOn = true;
    this.earned = 0;
    this.hint = '';
    this.finished = false;
    this.busy = false;
    this.mistakes = 0;
  }

  create() {
    this.build();
    autoReadMission(this);
    startAmbient('home');

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      stopAmbient();
    });

    // Space turns the tap the way a finger does, Escape goes back to the map.
    this.input.keyboard.on('keydown-SPACE', () => this.toggleFaucet());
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

  build() {
    const { width: w, height: h } = this.scale.gameSize;

    this.tweens.killAll();
    if (this.reward) {
      this.reward.destroy(true);
      this.reward = null;
    }
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);
    this.stream = null;
    this.lever = null;
    this.hintText = null;
    this.pill = null;
    this.foam = [];

    this.root.add(paintSky(this, [0xf7fdff, 0xeef9fd, 0xe6f5fb, 0xdeeff8]));

    const bar = makeTopBar(this, {
      title: 'خانهٔ محله',
      drops: this.progress.drops,
      onBack: () => this.leave()
    });
    this.root.add(bar);
    this.pill = bar.pill;

    // --- the speech bubble with the mission ---
    const barBottom = 68;
    const bubbleTop = barBottom + 6;
    const bubbleWidth = w - 28;
    const bubbleRight = w - 20;

    const ask = this.finished
      ? 'همهٔ کارها را درست انجام دادی! خانهٔ محله حل شد.'
      : ROUNDS[this.round].ask;

    const askText = missionText(this, ask, {
      size: 16,
      wrap: bubbleWidth - 52
    });
    askText.setPosition(bubbleRight, bubbleTop + 44);
    this.mission = askText;

    const bubbleHeight = Math.max(94, askText.height + 66);

    const bubble = this.add.graphics();
    bubble.fillStyle(COLORS.deep, 0.12);
    bubble.fillRoundedRect(bubbleRight - bubbleWidth, bubbleTop + 5, bubbleWidth, bubbleHeight, 20);
    bubble.fillStyle(COLORS.paper, 1);
    bubble.fillRoundedRect(bubbleRight - bubbleWidth, bubbleTop, bubbleWidth, bubbleHeight, 20);
    this.root.add(bubble);

    const speaker = label(this, 'میرآب', {
      size: 14,
      color: COLORS.teal,
      bold: true
    }).setOrigin(1, 0);
    speaker.setPosition(bubbleRight, bubbleTop + 16);
    this.root.add(speaker);
    this.root.add(askText);

    // The mission in words, and now also in the device's own voice.
    this.root.add(
      listenButton(this, () => this.mission.play(), bubbleRight - bubbleWidth + 28, bubbleTop + 24, 18)
    );

    const bubbleBottom = bubbleTop + bubbleHeight;

    // --- the hint Mir'ab gives after a wrong tap ---
    const hintText = label(this, this.hint, {
      size: 13,
      color: COLORS.red,
      align: 'right',
      wrap: w - 56
    }).setOrigin(1, 0);
    hintText.setPosition(w - 26, bubbleBottom + 8);
    this.root.add(hintText);
    this.hintText = hintText;

    // --- three droplets showing how much of the mission is done ---
    const dotsY = bubbleBottom + 46;
    for (let index = 0; index < ROUNDS.length; index++) {
      const done = index < this.round || this.finished;
      const drop = this.add.image(w / 2 + (index - 1) * 32, dotsY, 'icon-droplet');
      drop.setDisplaySize(26, 26);
      drop.setTint(done ? COLORS.teal : COLORS.gray);
      drop.setAlpha(done ? 1 : 0.55);
      this.root.add(drop);
    }

    const counterTop = Math.max(dotsY + 96, h - 168);

    this.paintKitchen(w, h, counterTop);
    this.paintFaucet(w, counterTop);
    this.paintDishes(w, counterTop);
    this.paintHero(w, h, counterTop);

    this.applyWater();
  }

  paintKitchen(w, h, counterTop) {
    const kitchen = this.add.graphics();

    kitchen.fillStyle(0xf3fbfe, 1);
    kitchen.fillRect(0, 0, w, counterTop);

    kitchen.lineStyle(1, 0xffffff, 0.85);
    for (let x = 0; x <= w; x += 48) {
      kitchen.beginPath();
      kitchen.moveTo(x, 0);
      kitchen.lineTo(x, counterTop);
      kitchen.strokePath();
    }

    kitchen.fillStyle(0xdae8ef, 1);
    kitchen.fillRect(0, counterTop, w, h - counterTop);

    // the counter the dishes stand on
    const left = 10;
    const right = w - 10;
    kitchen.fillStyle(0x6f8592, 0.25);
    kitchen.fillRoundedRect(left, counterTop + 6, right - left, h - counterTop - 4, 18);
    kitchen.fillStyle(0xf6e7c6, 1);
    kitchen.fillRoundedRect(left, counterTop, right - left, h - counterTop - 14, 18);
    kitchen.fillStyle(0xe8d5ab, 1);
    kitchen.fillRoundedRect(left, counterTop, right - left, 16, 18);

    this.root.add(kitchen);
  }

  paintFaucet(w, counterTop) {
    const baseX = w - 64;
    const top = counterTop - 96;

    const faucet = this.add.graphics();

    // the handle the player turns, which shows whether the water is on
    this.handle = this.add.graphics();
    this.handle.fillStyle(0x8fa6b5, 1);
    this.handle.fillRoundedRect(baseX - 9, top, 18, counterTop - top - 8, 6);
    this.handle.fillStyle(0xc7d8e2, 1);
    this.handle.fillRoundedRect(baseX - 9, top, 7, counterTop - top - 8, 4);
    this.handle.fillStyle(0x8fa6b5, 1);
    this.handle.fillRoundedRect(baseX - 58, top, 58, 18, 8);
    this.handle.fillStyle(0x6f8592, 1);
    this.handle.fillRoundedRect(baseX - 16, counterTop - 14, 32, 16, 6);
    faucet.add(this.handle);

    // the lever itself: it leans one way when the water runs and the other when
    // it is closed, so the tap reads even without the stream
    const lever = this.add.graphics();
    lever.fillStyle(COLORS.teal, 1);
    lever.fillRoundedRect(-6, -22, 12, 44, 6);
    lever.fillStyle(COLORS.white, 0.7);
    lever.fillRoundedRect(-6, -22, 4, 44, 2);
    lever.setPosition(baseX + 13, counterTop - 52);
    this.lever = lever;
    faucet.add(lever);

    this.root.add(faucet);

    // the stream of water, falling from the spout into the sink
    const streamTop = top + 18;
    const streamBottom = counterTop - 18;
    this.stream = this.add.container(baseX - 52, streamTop);

    for (let index = 0; index < 4; index++) {
      const drop = this.add.image(0, 0, 'icon-droplet');
      drop.setDisplaySize(13, 17);
      drop.setTint(0x4fc0e8);
      drop.setAlpha(0.85);
      this.stream.add(drop);
      this.tweens.add({
        targets: drop,
        y: streamBottom - streamTop,
        alpha: 0,
        duration: 640,
        delay: index * 160,
        repeat: -1,
        ease: 'Linear'
      });
    }
    this.root.add(this.stream);

    // everything above the counter is the tap: a big, thumb-sized target
    this.dropFrom = { x: baseX - 52, y: counterTop - 40 };

    const zone = this.add.zone(
      baseX - 20,
      (top + counterTop) / 2,
      160,
      counterTop - top + 24
    );
    zone.setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.toggleFaucet());
    this.root.add(zone);
  }

  paintDishes(w, counterTop) {
    const start = Math.max(w * 0.36, 132);
    const end = w - 92;
    const step = (end - start) / (PLATES - 1);

    for (let index = 0; index < PLATES; index++) {
      const x = start + index * step;
      const y = counterTop - 4;

      const plate = this.add.graphics();
      plate.fillStyle(0xffffff, 1);
      plate.fillEllipse(x, y, 54, 16);
      plate.fillStyle(0xdfeaf2, 1);
      plate.fillEllipse(x, y + 2, 38, 9);
      this.root.add(plate);

      const foam = this.add.container(x, y - 12);
      for (let bubble = 0; bubble < 4; bubble++) {
        const puff = this.add.graphics();
        puff.fillStyle(COLORS.white, 0.95);
        puff.fillCircle((bubble - 1.5) * 9, (bubble % 2) * -6, 6 + (bubble % 3));
        foam.add(puff);
      }
      this.tweens.add({
        targets: foam,
        scaleX: 1.12,
        scaleY: 1.12,
        duration: 620,
        yoyo: true,
        repeat: -1,
        delay: index * 120,
        ease: 'Sine.inOut'
      });
      this.foam.push(foam);
      this.root.add(foam);
    }
  }

  paintHero(w, h, counterTop) {
    const height = Math.min(200, h * 0.24, w * 0.34 * (26 / 20));
    if (height < 70) return;

    const hero = this.add.image(56, h - 6, 'char-mirab');
    hero.setDisplaySize(height * (20 / 26), height);
    hero.setOrigin(0.5, 1);
    this.root.add(hero);

    this.tweens.add({
      targets: hero,
      y: hero.y - 6,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut'
    });
  }

  // Whether the water should run: the stream shows or hides, and the dishes
  // foam up while they are being scrubbed with the tap closed.
  applyWater() {
    if (this.stream) this.stream.setVisible(this.waterOn);
    if (this.lever) this.lever.setRotation(this.waterOn ? -0.6 : 0.6);

    for (const foam of this.foam) foam.setVisible(!this.waterOn && !this.finished);
  }

  toggleFaucet() {
    if (this.finished || this.busy) return;

    this.waterOn = !this.waterOn;
    const step = ROUNDS[this.round];

    if (this.waterOn === step.wantsWater) {
      this.correct();
      return;
    }

    // Wrong: the tap goes back the way it was, and Mir'ab gives a clue.
    this.waterOn = !this.waterOn;
    this.hint = step.wantsWater
      ? 'اینجا برای آبکشی آب باید باز بماند.'
      : 'برای کف زدن، شیر آب باید بسته باشد.';
    this.mistakes += 1;
    haptic('wrong');

    if (this.hintText) this.hintText.setText(this.hint);
    this.applyWater();
  }

  correct() {
    this.busy = true;
    this.earned += DROPS_PER_TASK;
    this.progress.drops += DROPS_PER_TASK;
    saveProgress(this.progress);

    this.hint = '';
    if (this.hintText) this.hintText.setText('');
    haptic('drop');

    this.popDrops();
    this.applyWater();

    if (this.pill) this.pill.setValue(this.progress.drops);

    this.time.delayedCall(820, () => {
      this.busy = false;
      this.round += 1;
      if (this.round >= ROUNDS.length) this.finishStage();
      else this.build();
    });
  }

  // A droplet flies to the counter while the drops tick up.
  popDrops() {
    const from = this.dropFrom ?? { x: this.scale.gameSize.width - 92, y: this.scale.gameSize.height * 0.45 };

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
    if (!this.progress.done.includes('home')) this.progress.done.push('home');
    if (!this.progress.team.includes('ghatreban')) this.progress.team.push('ghatreban');
    if (this.mistakes === 0 && !this.progress.perfect.includes('home')) {
      this.progress.perfect.push('home');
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

    const title = label(this, 'قطره‌بان به تیم آب پیوست!', {
      size: 19,
      color: COLORS.teal,
      bold: true,
      wrap: cardWidth - 48
    }).setOrigin(0.5, 0);
    title.setPosition(0, -cardHeight / 2 + 26);
    card.add(title);

    const figureHeight = Math.min(150, cardHeight * 0.34);
    const figure = this.add.image(0, -cardHeight / 2 + 74, 'char-ghatreban');
    figure.setDisplaySize(figureHeight * (20 / 26), figureHeight);
    figure.setOrigin(0.5, 0);
    card.add(figure);

    const about = label(this, 'اگه مصرف آب بالا بره، بهت خبر می‌دم.', {
      size: 14,
      color: COLORS.muted,
      wrap: cardWidth - 56
    }).setOrigin(0.5, 0);
    about.setPosition(0, figure.y + figureHeight + 8);
    card.add(about);

    const result = label(
      this,
      `خانهٔ محله حل شد و ${toPersian(this.earned)} قطره گرفتی. محلهٔ مدرسه روی نقشه باز شد.`,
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
