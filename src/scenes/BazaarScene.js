// «بازار مشهد»: the sixth neighborhood. A tiled fountain drips, and the
// child finds the leak and repairs it instead of closing the bazaar's water.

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
const SPOTS = [0.2, 0.5, 0.8];

const KASHI = 0x2f9d8f;
const KASHI_DARK = 0x227066;
const POOL = 0x6fc9e8;

export class BazaarScene extends Phaser.Scene {
  constructor() {
    super('Bazaar');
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
    startAmbient('bazaar');

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      stopAmbient();
    });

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

  // The keyboard walks the three marks, then picks the repair.
  next() {
    if (this.finished || this.busy) return;

    if (!this.found) {
      this.walked = ((this.walked ?? -1) + 1) % MARKS;
      this.onMark(this.walked);
      return;
    }
    this.onChoice('fix');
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
    this.hintText = null;
    this.pill = null;
    this.walked = -1;

    this.root.add(paintSky(this, [0xeffaf7, 0xe7f6f3, 0xdff2ee, 0xd7efe9]));

    const bar = makeTopBar(this, {
      title: 'بازار مشهد',
      drops: this.progress.drops,
      onBack: () => this.leave()
    });
    this.root.add(bar);
    this.pill = bar.pill;

    // --- the speech bubble of the neighborhood's guide ---
    const bubbleTop = compact ? 66 : 74;
    const bubbleWidth = w - 28;
    const bubbleRight = w - 20;

    let ask;
    if (this.finished) {
      ask = 'همهٔ نشتی‌های فواره را بستیم! آب بازار هدر نمی‌رود.';
    } else if (this.found) {
      ask = 'همین‌جاست! کار درست را انتخاب کن: تعمیرش کنیم یا آب بازار را ببندیم؟';
    } else {
      ask = 'در فوارهٔ کاشی‌کاری بازار یک شیر چکه می‌کند. سه نشان روی لوله را لمس کن تا جای نشتی را پیدا کنی.';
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

    const speaker = label(this, 'میرآب', {
      size: compact ? 12 : 14,
      color: COLORS.teal,
      bold: true
    }).setOrigin(1, 0);
    speaker.setPosition(bubbleRight, bubbleTop + (compact ? 10 : 16));
    this.root.add(speaker);
    this.root.add(askText);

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

    // --- three droplets, one per repaired leak ---
    const dotsY = bubbleBottom + (compact ? 26 : 42);
    for (let index = 0; index < ROUNDS; index++) {
      const done = index < this.round || this.finished;
      const drop = this.add.image(w / 2 + (index - 1) * 32, dotsY, 'icon-droplet');
      drop.setDisplaySize(compact ? 22 : 26, compact ? 22 : 26);
      drop.setTint(done ? COLORS.teal : COLORS.gray);
      drop.setAlpha(done ? 1 : 0.55);
      this.root.add(drop);
    }

    // --- the fountain of the bazaar ---
    const left = 12;
    const panelTop = dotsY + (compact ? 16 : 22);
    const panelWidth = w - 24;
    const panelHeight = Math.max(200, h - 14 - panelTop);

    this.paintFountain(left, panelTop, panelWidth, panelHeight);

    // --- the two ways to stop the drip ---
    const choiceWidth = (panelWidth - 48) / 2;
    const choiceY = panelTop + panelHeight - 44;

    const fix = makeButton(this, {
      width: choiceWidth,
      height: 44,
      radius: 22,
      text: 'تعمیر',
      bg: KASHI,
      size: 16,
      onTap: () => this.onChoice('fix')
    });
    fix.setPosition(left + 20 + choiceWidth / 2, choiceY);
    this.root.add(fix);

    const shut = makeButton(this, {
      width: choiceWidth,
      height: 44,
      radius: 22,
      text: 'بستن آب بازار',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 14,
      onTap: () => this.onChoice('shut')
    });
    shut.setPosition(left + panelWidth - 20 - choiceWidth / 2, choiceY);
    this.root.add(shut);

    this.refresh();
  }

  paintFountain(left, top, width, height) {
    const fountain = this.add.graphics();

    fountain.fillStyle(0xe9f6f3, 1);
    fountain.fillRoundedRect(left, top, width, height, 20);

    // the tiled wall of the bazaar, in rows of kashi squares
    const tile = Math.max(18, Math.min(28, width / 14));
    fountain.fillStyle(0xd6ece7, 0.9);
    for (let y = top + tile; y < top + height; y += tile) {
      for (let x = left + tile / 2; x < left + width; x += tile) {
        fountain.fillCircle(x, y, 2);
      }
    }

    // the stone fountain at the middle of the panel
    const fountainLeft = left + 22;
    const fountainWidth = width - 44;
    const fountainTop = top + 18;
    const fountainBottom = top + height - 84;

    fountain.fillStyle(KASHI_DARK, 1);
    fountain.fillRoundedRect(
      fountainLeft,
      fountainTop,
      fountainWidth,
      fountainBottom - fountainTop,
      18
    );
    fountain.fillStyle(KASHI, 1);
    fountain.fillRoundedRect(
      fountainLeft + 6,
      fountainTop + 6,
      fountainWidth - 12,
      fountainBottom - fountainTop - 12,
      16
    );

    // the pool of the fountain, and its three basins
    const poolTop = fountainBottom - 42;
    fountain.fillStyle(POOL, 1);
    fountain.fillRoundedRect(fountainLeft + 14, poolTop, fountainWidth - 28, 24, 10);
    fountain.fillStyle(0xbfe9f7, 1);
    fountain.fillRoundedRect(fountainLeft + 20, poolTop + 4, fountainWidth - 40, 8, 4);

    // the pipe that carries the water, with its three suspicious marks
    const pipeY = fountainTop + 34;
    const pipeLeft = fountainLeft + 14;
    const pipeWidth = fountainWidth - 28;

    fountain.fillStyle(0x9fb6c4, 1);
    fountain.fillRoundedRect(pipeLeft, pipeY, pipeWidth, 14, 7);
    fountain.fillStyle(0xcfe0ea, 1);
    fountain.fillRoundedRect(pipeLeft, pipeY + 3, pipeWidth, 4, 2);

    this.root.add(fountain);

    // the three marks, one of them hiding the leak
    for (let index = 0; index < MARKS; index++) {
      const x = pipeLeft + pipeWidth * SPOTS[index];
      const mark = this.add.container(x, pipeY + 7);

      const plate = this.add.graphics();
      plate.fillStyle(COLORS.white, 0.95);
      plate.fillCircle(0, 0, 13);
      plate.lineStyle(2, KASHI, 1);
      plate.strokeCircle(0, 0, 13);
      mark.add(plate);

      const ring = this.add.graphics();
      ring.lineStyle(4, COLORS.orange, 0.95);
      ring.strokeCircle(0, 0, 17);
      ring.setVisible(false);
      mark.add(ring);

      const drops = this.add.container(0, 8);
      for (let bead = 0; bead < 2; bead++) {
        const drop = this.add.image(0, 0, 'icon-droplet');
        drop.setDisplaySize(10, 13);
        drop.setTint(0x4fbfe6);
        drop.setAlpha(0.9);
        drops.add(drop);
        this.tweens.add({
          targets: drop,
          y: poolTop - (pipeY + 7) - 12,
          alpha: 0.2,
          duration: 1100,
          delay: bead * 520,
          repeat: -1,
          ease: 'Quad.in'
        });
      }
      drops.setVisible(false);
      mark.add(drops);

      this.root.add(mark);

      const zone = this.add.zone(x, pipeY + 7, 74, 90);
      zone.setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => {
        this.walked = index;
        this.onMark(index);
      });
      this.root.add(zone);

      this.markViews.push({ index, mark, ring, drops });
    }
  }

  refresh() {
    for (const view of this.markViews) {
      const leaking = this.found && view.index === this.leak;
      view.ring.setVisible(leaking);
      view.drops.setVisible(leaking && !this.finished);
    }
  }

  showHint() {
    if (this.hintText) this.hintText.setText(this.hint);
  }

  onMark(index) {
    if (this.finished || this.busy || this.found) return;

    if (index === this.leak) {
      this.found = true;
      this.hint = 'همین‌جاست! حالا کار درست را انتخاب کن.';
      haptic('drop');
      this.refresh();
      this.showHint();
      return;
    }

    this.hint = 'این قسمت خشک است؛ جای دیگری از لوله را نگاه کن.';
    this.mistakes += 1;
    haptic('wrong');
    this.showHint();

    const view = this.markViews[index];
    this.tweens.add({
      targets: view.mark,
      x: view.mark.x + 5,
      duration: 60,
      yoyo: true,
      repeat: 2
    });
  }

  onChoice(choice) {
    if (this.finished || this.busy) return;

    if (!this.found) {
      this.hint = 'اول جای نشتی را روی لوله پیدا کن.';
      haptic('tick');
      this.showHint();
      return;
    }

    if (choice !== 'fix') {
      this.hint = 'اگر آب بازار را ببندیم، مردم بی‌آب می‌مانند؛ تعمیرش کنیم بهتر است.';
      this.mistakes += 1;
      haptic('wrong');
      this.showHint();
      return;
    }

    this.repair();
  }

  // The wrench turns and the drip stops.
  repair() {
    this.busy = true;

    const view = this.markViews[this.leak];
    const markX = view.mark.x;
    const markY = view.mark.y;

    this.hint = 'آفرین! نشتی فواره را تعمیر کردیم.';
    this.showHint();
    haptic('drop');
    view.drops.setVisible(false);

    const wrench = this.add.image(markX, markY, 'icon-wrench');
    wrench.setDisplaySize(30, 30);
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
      const sparkle = this.add.image(markX + (index - 1) * 18, markY - 12, 'icon-sparkles');
      sparkle.setDisplaySize(16, 16);
      sparkle.setTint(COLORS.orange);
      this.root.add(sparkle);
      this.tweens.add({
        targets: sparkle,
        y: sparkle.y - 22,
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
    const from = view ? { x: view.mark.x, y: view.mark.y } : { x: w / 2, y: 300 };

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
    if (!this.progress.done.includes('bazaar')) this.progress.done.push('bazaar');
    if (this.mistakes === 0 && !this.progress.perfect.includes('bazaar')) {
      this.progress.perfect.push('bazaar');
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

    const title = label(this, 'بازار مشهد حل شد!', {
      size: 19,
      color: KASHI,
      bold: true,
      wrap: cardWidth - 48
    }).setOrigin(0.5, 0);
    title.setPosition(0, -cardHeight / 2 + 26);
    card.add(title);

    const medal = this.add.graphics();
    medal.fillStyle(KASHI, 1);
    medal.fillCircle(0, -cardHeight / 2 + 96, 26);
    card.add(medal);

    const icon = this.add.image(0, -cardHeight / 2 + 96, 'icon-store');
    icon.setDisplaySize(26, 26);
    icon.setTint(COLORS.white);
    card.add(icon);

    const result = label(
      this,
      `فوارهٔ بازار تعمیر شد و ${toPersian(this.earned)} قطره گرفتی. نشان تازه‌ات روی نقشه و در کارنامه آمد.`,
      { size: 15, color: COLORS.ink, wrap: cardWidth - 56 }
    ).setOrigin(0.5, 0);
    result.setPosition(0, -cardHeight / 2 + 138);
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
