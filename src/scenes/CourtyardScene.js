// The third neighborhood: the courtyard. A pipe leaks under one of three
// suspicious patches, and آب‌یار needs the right tool from the toolbox.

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
const MARKS = 3;
const SPOTS = [0.3, 0.55, 0.8];

const TOOLS = [
  { id: 'wrench', name: 'آچار', icon: 'wrench' },
  { id: 'tape', name: 'چسب', icon: 'bandage' },
  { id: 'gloves', name: 'دستکش', icon: 'hand' },
  { id: 'scissors', name: 'قیچی', icon: 'scissors' }
];

export class CourtyardScene extends Phaser.Scene {
  constructor() {
    super('Courtyard');
  }

  init() {
    this.progress = loadProgress();
    this.round = 0;
    this.leak = Phaser.Math.Between(0, MARKS - 1);
    this.found = false;
    this.earned = 0;
    this.hint = '';
    this.finished = false;
    this.busy = false;
    this.mistakes = 0;
  }

  create() {
    this.build();
    autoReadMission(this);
    startAmbient('yard');

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      stopAmbient();
    });

    // Space walks the three patches and then the four tools, so the stage can
    // be played without a screen to touch. Escape goes back to the map.
    this.input.keyboard.on('keydown-SPACE', () => this.next());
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

  next() {
    if (this.finished || this.busy) return;

    if (!this.found) {
      this.onMark((this.walked + 1) % MARKS);
      this.walked = (this.walked + 1) % MARKS;
      return;
    }
    if (this.toolIndex === -1) this.toolIndex = 0;
    else this.toolIndex = (this.toolIndex + 1) % TOOLS.length;
    this.onTool(TOOLS[this.toolIndex].id);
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
    this.markViews = [];
    this.toolViews = [];
    this.hintText = null;
    this.pill = null;
    this.walked = -1;
    this.toolIndex = -1;

    this.root.add(paintSky(this, [0xf7fdf6, 0xeffaf0, 0xe8f7ea, 0xdff3e3]));

    const bar = makeTopBar(this, {
      title: 'حیاط محله',
      drops: this.progress.drops,
      onBack: () => this.leave()
    });
    this.root.add(bar);
    this.pill = bar.pill;

    // --- the speech bubble: what آب‌یار asks for next ---
    const bubbleTop = compact ? 66 : 74;
    const bubbleWidth = w - 28;
    const bubbleRight = w - 20;

    let ask;
    if (this.finished) {
      ask = 'همهٔ نشتی‌ها را بستیم! حالا آب حیاط هدر نمی‌رود.';
    } else if (this.found) {
      ask = 'آفرین، پیدایش کردی! حالا ابزار درست را از جعبه‌به من بده.';
    } else {
      ask = 'در حیاط محله لولهٔ آب نشتی دارد! محل نشتی را روی لوله پیدا کن.';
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

    const speaker = label(this, 'آب‌یار', {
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
        () => this.mission.play(),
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

    // --- three droplets showing how much of the mission is done ---
    const dotsY = bubbleBottom + (compact ? 26 : 42);
    for (let index = 0; index < ROUNDS; index++) {
      const done = index < this.round || this.finished;
      const drop = this.add.image(w / 2 + (index - 1) * 32, dotsY, 'icon-droplet');
      drop.setDisplaySize(compact ? 22 : 26, compact ? 22 : 26);
      drop.setTint(done ? COLORS.teal : COLORS.gray);
      drop.setAlpha(done ? 1 : 0.55);
      this.root.add(drop);
    }

    // --- the courtyard: wall, ground, pipe and the three patches ---
    const toolboxHeight = compact ? 76 : 112;
    const panelTop = dotsY + (compact ? 16 : 22);
    const panelBottom = h - 14 - toolboxHeight - 10;
    const panelHeight = Math.max(90, panelBottom - panelTop);
    const panelLeft = 12;
    const panelWidth = w - 24;

    this.paintCourtyard(panelLeft, panelTop, panelWidth, panelHeight);

    // --- the toolbox, one tile per tool ---
    const toolboxTop = panelTop + panelHeight + 10;
    const gap = 8;
    const tileWidth = (w - 24 - gap * (TOOLS.length - 1)) / TOOLS.length;
    const tileHeight = Math.max(58, h - 14 - toolboxTop);

    TOOLS.forEach((tool, index) => {
      const x = 12 + tileWidth * (index + 0.5) + gap * index;
      this.paintTool(tool, x, toolboxTop + tileHeight / 2, tileWidth, tileHeight);
    });

    this.refresh();
  }

  paintCourtyard(left, top, width, height) {
    const wallBottom = top + height * 0.56;
    const groundTop = wallBottom;
    const groundHeight = top + height - wallBottom;

    const courtyard = this.add.graphics();

    courtyard.fillStyle(0xfdf4e3, 1);
    courtyard.fillRoundedRect(left, top, width, height, 20);

    courtyard.lineStyle(1, 0xf0e2c8, 1);
    for (let y = top + 24; y < wallBottom; y += 24) {
      courtyard.beginPath();
      courtyard.moveTo(left + 6, y);
      courtyard.lineTo(left + width - 6, y);
      courtyard.strokePath();
    }

    courtyard.fillStyle(0xdcefd2, 1);
    courtyard.fillRoundedRect(left, groundTop, width, groundHeight, {
      tl: 0,
      tr: 0,
      bl: 20,
      br: 20
    });

    // آب‌یار stands at the left of the courtyard while the pipe is repaired,
    // so the pipe starts after him and the patches stay clear of his feet
    const heroHeight = Math.min(130, height * 0.58, width * 0.19 * (26 / 20));
    const heroWidth = (heroHeight * 20) / 26;
    const showHero = heroHeight >= 78;

    // the water pipe along the wall, with a cap at each end
    const pipeLeft = left + 16 + (showHero ? heroWidth + 10 : 0);
    const pipeLength = left + width - 16 - pipeLeft;
    const pipeY = wallBottom - 26;

    courtyard.fillStyle(0x8fa6b5, 1);
    courtyard.fillRoundedRect(pipeLeft, pipeY, pipeLength, 26, 13);
    courtyard.fillStyle(0xcfe0ea, 1);
    courtyard.fillRoundedRect(pipeLeft, pipeY + 4, pipeLength, 7, 4);
    courtyard.fillStyle(0x7f95a3, 1);
    courtyard.fillRoundedRect(pipeLeft - 9, pipeY - 12, 18, 50, 9);
    courtyard.fillRoundedRect(pipeLeft + pipeLength - 9, pipeY - 12, 18, 50, 9);

    this.root.add(courtyard);

    if (showHero) {
      const hero = this.add.image(left + 26 + heroWidth / 2, top + height - 4, 'char-mirab');
      hero.setDisplaySize(heroWidth, heroHeight);
      hero.setOrigin(0.5, 1);
      hero.setTint(0xa8e0c0);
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

    // the three suspicious patches, one of them dripping
    const groundLocal = groundTop + groundHeight - 10;

    for (let index = 0; index < MARKS; index++) {
      const x = pipeLeft + pipeLength * SPOTS[index];
      const mark = this.add.container(x, pipeY + 13);

      const patch = this.add.graphics();
      patch.fillStyle(0xb9cbd8, 1);
      patch.fillRoundedRect(-15, -21, 30, 46, 9);
      patch.fillStyle(0xd5e3ec, 1);
      patch.fillRoundedRect(-15, -21, 30, 14, 7);
      patch.fillStyle(0x7f95a3, 1);
      patch.fillCircle(-8, 16, 2);
      patch.fillCircle(8, 16, 2);
      mark.add(patch);

      const ring = this.add.graphics();
      ring.lineStyle(4, COLORS.orange, 0.95);
      ring.strokeRoundedRect(-19, -25, 38, 54, 11);
      mark.add(ring);

      const dripping = index === this.leak;
      const fallDistance = groundLocal - (pipeY + 13) - 10;

      const drips = this.add.container(0, 26);
      for (let bead = 0; bead < 2; bead++) {
        const drop = this.add.image(0, 0, 'icon-droplet');
        drop.setDisplaySize(10, 13);
        drop.setTint(0x4fbfe6);
        drop.setAlpha(0.9);
        drips.add(drop);
        this.tweens.add({
          targets: drop,
          y: fallDistance,
          alpha: 0.2,
          duration: 1150,
          delay: bead * 560,
          repeat: -1,
          ease: 'Quad.in'
        });
      }
      drips.setVisible(dripping && !this.finished);
      mark.add(drips);

      const puddle = this.add.graphics();
      puddle.fillStyle(0x8fd0e8, 0.9);
      puddle.fillEllipse(0, fallDistance + 16, 46, 13);
      puddle.setVisible(dripping && !this.finished);
      mark.add(puddle);

      this.root.add(mark);

      // The taps must not overlap, or the last one drawn would take every touch.
      const hitWidth = Math.max(48, Math.min(84, pipeLength * 0.26));
      const zone = this.add.zone(x, pipeY + 13, hitWidth, 96);
      zone.setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => {
        this.walked = index;
        this.onMark(index);
      });
      this.root.add(zone);

      this.markViews.push({ index, container: mark, ring, drips, puddle });
    }
  }

  paintTool(tool, x, y, width, height) {
    const tile = this.add.container(x, y);

    tile.add(panel(this, width, height - 8, 16, COLORS.white, 0.96));

    const iconSize = Math.min(width * 0.42, height * 0.42);
    const icon = this.add.image(0, -height * 0.12, `icon-${tool.icon}`);
    icon.setDisplaySize(iconSize, iconSize);
    icon.setTint(COLORS.deep);
    tile.add(icon);

    const name = label(this, tool.name, {
      size: Math.min(13, width * 0.19),
      color: COLORS.muted,
      bold: true,
      wrap: width - 8
    }).setOrigin(0.5, 0);
    name.setPosition(0, height * 0.16);
    tile.add(name);

    this.root.add(tile);

    const zone = this.add.zone(x, y, width, height - 8);
    zone.setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.onTool(tool.id));
    this.root.add(zone);

    this.toolViews.push({ id: tool.id, container: tile });
  }

  refresh() {
    for (const view of this.markViews) {
      view.ring.setVisible(this.found && view.index === this.leak);
    }

    for (const view of this.toolViews) {
      view.container.setAlpha(this.found ? 1 : 0.6);
    }
  }

  showHint() {
    if (this.hintText) this.hintText.setText(this.hint);
  }

  onMark(index) {
    if (this.finished || this.busy || this.found) return;

    if (index === this.leak) {
      this.found = true;
      this.hint = 'همین‌جاست! حالا ابزار درست را به آب‌یار بده.';
      haptic('drop');
      this.refresh();
      this.showHint();

      const ring = this.markViews[index].ring;
      this.tweens.add({
        targets: ring,
        alpha: 0.2,
        duration: 520,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut'
      });
      return;
    }

    this.hint = 'اینجا خشک است؛ یکی دیگر از علامت‌ها را نگاه کن.';
    this.mistakes += 1;
    haptic('wrong');
    this.showHint();

    const view = this.markViews[index];
    this.tweens.add({
      targets: view.container,
      x: view.container.x + 6,
      duration: 60,
      yoyo: true,
      repeat: 2
    });
  }

  onTool(id) {
    if (this.finished || this.busy) return;

    if (!this.found) {
      this.hint = 'اول محل نشتی را روی لوله پیدا کن.';
      haptic('tick');
      this.showHint();
      return;
    }

    if (id !== 'wrench') {
      this.hint = 'برای لولهٔ نشتی آچار لازم است. یکی دیگر را امتحان کن.';
      this.mistakes += 1;
      haptic('wrong');
      this.showHint();
      return;
    }

    this.repair();
  }

  // The wrench turns, the drip stops and the water dries up.
  repair() {
    this.busy = true;

    const view = this.markViews[this.leak];
    const markX = view.container.x;
    const markY = view.container.y;

    this.hint = 'آفرین! نشتی لوله را بستیم.';
    this.showHint();
    this.refresh();
    haptic('drop');

    view.drips.setVisible(false);
    this.tweens.add({ targets: view.puddle, alpha: 0, duration: 500 });

    const fixed = this.add.graphics();
    fixed.fillStyle(COLORS.teal, 1);
    fixed.fillRoundedRect(markX - 15, markY - 8, 30, 20, 8);
    this.root.add(fixed);

    const wrench = this.add.image(markX, markY - 6, 'icon-wrench');
    wrench.setDisplaySize(36, 36);
    wrench.setTint(COLORS.deep);
    this.root.add(wrench);
    this.tweens.add({
      targets: wrench,
      angle: 24,
      duration: 150,
      yoyo: true,
      repeat: 4,
      onComplete: () => wrench.destroy()
    });

    for (let index = 0; index < 3; index++) {
      const sparkle = this.add.image(markX + (index - 1) * 20, markY - 14, 'icon-sparkles');
      sparkle.setDisplaySize(18, 18);
      sparkle.setTint(COLORS.orange);
      sparkle.setAlpha(0.9);
      this.root.add(sparkle);
      this.tweens.add({
        targets: sparkle,
        y: sparkle.y - 26,
        alpha: 0,
        duration: 700,
        delay: index * 110,
        onComplete: () => sparkle.destroy()
      });
    }

    this.earned += DROPS_PER_TASK;
    this.progress.drops += DROPS_PER_TASK;
    saveProgress(this.progress);
    this.popDrops();
    if (this.pill) this.pill.setValue(this.progress.drops);

    this.time.delayedCall(920, () => {
      this.busy = false;
      this.round += 1;
      if (this.round >= ROUNDS) this.finishStage();
      else this.startRound();
    });
  }

  startRound() {
    const previous = this.leak;
    let leak = Phaser.Math.Between(0, MARKS - 1);
    while (leak === previous) leak = Phaser.Math.Between(0, MARKS - 1);

    this.leak = leak;
    this.found = false;
    this.hint = '';
    this.build();
  }

  // A droplet flies up to the drops counter while it ticks over.
  popDrops() {
    const { width: w } = this.scale.gameSize;
    const view = this.markViews[this.leak];
    const from = view
      ? { x: view.container.x, y: view.container.y }
      : { x: w - 60, y: 300 };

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
      duration: 660,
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
    if (!this.progress.done.includes('yard')) this.progress.done.push('yard');
    if (!this.progress.team.includes('abyar')) this.progress.team.push('abyar');
    if (!this.progress.team.includes('abpari')) this.progress.team.push('abpari');
    if (this.mistakes === 0 && !this.progress.perfect.includes('yard')) {
      this.progress.perfect.push('yard');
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

    const title = label(this, 'آب‌پری به تیم آب پیوست!', {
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

    const about = label(this, 'ساعت شنی حاضرِه! بیا آزمایشش کنیم.', {
      size: 14,
      color: COLORS.muted,
      wrap: cardWidth - 56
    }).setOrigin(0.5, 0);
    about.setPosition(0, figure.y + figureHeight + 8);
    card.add(about);

    const result = label(
      this,
      `حیاط حل شد و ${toPersian(this.earned)} قطره گرفتی. محلهٔ خانهٔ آب‌پری باز شد.`,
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
