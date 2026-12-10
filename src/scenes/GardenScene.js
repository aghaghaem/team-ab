// The fifth neighborhood: the garden. Five pots, some with dry cracked soil
// and some already wet, and only the dry ones may be watered.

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

const POTS = 5;
const DRY_POTS = 3;

const ASKS = {
  inspect: 'در باغچه چند گلدان هست؛ خاک بعضی خشک است و بعضی خیس. با لمس هر گلدان خاکش را ببین، بعد با آب‌پاش فقط گلدان‌های خشک را آب بده.',
  pick: 'آب‌پاش در دست توست. گلدانی را بزن که خاکش خشک است.',
  done: 'همهٔ گلدان‌های خشک را آب دادی! باغچه سرحال شد.'
};

export class GardenScene extends Phaser.Scene {
  constructor() {
    super('Garden');
  }

  init() {
    this.progress = loadProgress();
    this.dry = this.pickDryPots();
    this.watered = [false, false, false, false, false];
    this.picked = false;
    this.earned = 0;
    this.hint = '';
    this.finished = false;
    this.busy = false;
    this.mistakes = 0;
  }

  // Three of the five pots need water; the rest are already wet.
  pickDryPots() {
    const order = [0, 1, 2, 3, 4];
    for (let index = order.length - 1; index > 0; index--) {
      const swap = Phaser.Math.Between(0, index);
      const held = order[index];
      order[index] = order[swap];
      order[swap] = held;
    }

    const dry = [false, false, false, false, false];
    for (let index = 0; index < DRY_POTS; index++) dry[order[index]] = true;
    return dry;
  }

  create() {
    this.build();
    autoReadMission(this);
    startAmbient('garden');

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      stopAmbient();
    });

    // Space walks the pots and then the watering can, Escape goes back.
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
    if (!this.picked) this.onCan();
    else this.onPot((this.walked + 1) % POTS);
    this.walked = (this.walked + 1) % POTS;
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
    this.potViews = [];
    this.hintText = null;
    this.pill = null;
    this.can = null;
    this.canHighlight = null;
    this.canLabel = null;
    this.walked = -1;

    this.root.add(paintSky(this, [0xf6fdf3, 0xeefae9, 0xe6f6e2, 0xddf2db]));

    const bar = makeTopBar(this, {
      title: 'باغچهٔ محله',
      drops: this.progress.drops,
      onBack: () => this.leave()
    });
    this.root.add(bar);
    this.pill = bar.pill;

    // --- the speech bubble with آبینو's mission ---
    const bubbleTop = compact ? 66 : 74;
    const bubbleWidth = w - 28;
    const bubbleRight = w - 20;

    let ask;
    if (this.finished) ask = ASKS.done;
    else if (this.picked) ask = ASKS.pick;
    else ask = ASKS.inspect;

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

    const speaker = label(this, 'آبینو', {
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

    // --- three droplets, one per pot that needed water ---
    const dotsY = bubbleBottom + (compact ? 26 : 42);
    const wateredCount = this.wateredCount();

    for (let index = 0; index < DRY_POTS; index++) {
      const done = index < wateredCount || this.finished;
      const drop = this.add.image(w / 2 + (index - 1) * 32, dotsY, 'icon-droplet');
      drop.setDisplaySize(compact ? 22 : 26, compact ? 22 : 26);
      drop.setTint(done ? COLORS.teal : COLORS.gray);
      drop.setAlpha(done ? 1 : 0.55);
      this.root.add(drop);
    }

    // --- the garden itself ---
    const left = 12;
    const panelTop = dotsY + (compact ? 16 : 22);
    const panelWidth = w - 24;
    const panelHeight = Math.max(130, h - 14 - panelTop);

    this.paintGarden(left, panelTop, panelWidth, panelHeight);

    const rowGap = panelHeight * 0.3;
    const potScale = Math.max(0.5, Math.min(1, rowGap / 84));
    const firstRowY = panelTop + panelHeight * 0.24;
    const secondRowY = firstRowY + rowGap;

    const top = [0.2, 0.5, 0.8];
    const bottom = [0.35, 0.65];

    for (let index = 0; index < POTS; index++) {
      const firstRow = index < top.length;
      const fraction = firstRow ? top[index] : bottom[index - top.length];
      const x = left + panelWidth * fraction;
      const y = firstRow ? firstRowY : secondRowY;
      this.paintPot(index, x, y, potScale);
    }

    // --- the watering can ---
    const canScale = Math.max(0.7, Math.min(1, panelHeight / 320));
    this.paintCan(left + panelWidth / 2, panelTop + panelHeight * 0.88, canScale);

    // آبینو, standing beside the pots
    this.paintHero(left, panelTop, panelWidth, panelHeight);

    this.refresh();
  }

  paintGarden(left, top, width, height) {
    const garden = this.add.graphics();

    garden.fillStyle(0xeef9ea, 1);
    garden.fillRoundedRect(left, top, width, height, 20);

    garden.fillStyle(0xcfeab9, 1);
    garden.fillRoundedRect(left, top + height * 0.16, width, height * 0.84, {
      tl: 0,
      tr: 0,
      bl: 20,
      br: 20
    });

    // little flowers and grass tufts, so it reads as a garden
    const tufts = [0.12, 0.28, 0.72, 0.9];
    for (const fraction of tufts) {
      const x = left + width * fraction;
      const y = top + height * 0.16 + 10;
      garden.fillStyle(0xa8d98e, 1);
      garden.fillTriangle(x - 6, y, x, y - 16, x + 6, y);
      garden.fillTriangle(x + 2, y, x + 10, y - 12, x + 16, y);
    }

    const flowers = [0.08, 0.92];
    for (const fraction of flowers) {
      const x = left + width * fraction;
      const y = top + height * 0.2;
      garden.fillStyle(0x4f9d3f, 1);
      garden.fillRoundedRect(x - 1.5, y, 3, 16, 2);
      garden.fillStyle(0xf2b8d0, 1);
      garden.fillCircle(x, y - 2, 5);
      garden.fillStyle(0xffd76a, 1);
      garden.fillCircle(x, y - 2, 2);
    }

    this.root.add(garden);
  }

  paintPot(index, x, y, scale) {
    const pot = this.add.container(x, y);
    pot.setScale(scale);

    const body = this.add.graphics();
    body.fillStyle(0xc98a5c, 1);
    body.fillRoundedRect(-34, 6, 68, 56, { tl: 4, tr: 4, bl: 18, br: 18 });
    body.fillStyle(0xe0a06a, 1);
    body.fillRoundedRect(-40, -6, 80, 18, 7);
    body.fillStyle(0xb4754a, 0.6);
    body.fillRoundedRect(-40, 6, 80, 4, 2);
    pot.add(body);

    const soil = this.add.graphics();
    pot.add(soil);

    const sprout = this.add.graphics();
    sprout.fillStyle(0x4f9d3f, 1);
    sprout.fillEllipse(-10, -18, 20, 10);
    sprout.fillEllipse(10, -22, 20, 10);
    sprout.fillStyle(0x2f7a3a, 1);
    sprout.fillRoundedRect(-2, -22, 4, 18, 2);
    sprout.setVisible(false);
    pot.add(sprout);

    this.root.add(pot);

    const zone = this.add.zone(x, y + 20 * scale, 112 * scale, 124 * scale);
    zone.setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => {
      this.walked = index;
      this.onPot(index);
    });
    this.root.add(zone);

    this.potViews.push({ index, container: pot, soil, sprout });
    this.drawSoil(index);
  }

  paintCan(x, y, scale) {
    const can = this.add.container(x, y);
    can.setScale(scale);

    const body = this.add.graphics();
    body.fillStyle(COLORS.teal, 1);
    body.fillRoundedRect(-30, -20, 58, 42, 10);
    body.fillStyle(0x7fd5ef, 1);
    body.fillRoundedRect(-26, -16, 20, 30, 8);
    body.fillStyle(COLORS.tealDark, 1);
    body.fillRoundedRect(-32, -24, 62, 8, 4);

    // the handle and the spout
    body.lineStyle(7, COLORS.tealDark, 1);
    body.beginPath();
    body.arc(-6, -26, 20, Math.PI, Math.PI * 2);
    body.strokePath();

    body.fillStyle(COLORS.teal, 1);
    body.beginPath();
    body.moveTo(26, -12);
    body.lineTo(54, -26);
    body.lineTo(58, -18);
    body.lineTo(28, 0);
    body.closePath();
    body.fillPath();

    body.fillStyle(0x9fd6e8, 1);
    body.fillEllipse(54, -24, 20, 12);
    can.add(body);

    const highlight = this.add.graphics();
    highlight.lineStyle(4, COLORS.orange, 0.95);
    highlight.strokeRoundedRect(-40, -32, 100, 62, 18);
    highlight.setVisible(false);
    can.add(highlight);

    this.root.add(can);

    const name = label(this, 'آب‌پاش', {
      size: 13,
      color: this.picked ? COLORS.teal : COLORS.muted,
      bold: true
    }).setOrigin(0.5, 0);
    name.setPosition(x, y + 38 * scale);
    this.root.add(name);

    const zone = this.add.zone(x, y, 140 * scale, 110 * scale);
    zone.setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.onCan());
    this.root.add(zone);

    this.can = can;
    this.canHighlight = highlight;
    this.canLabel = name;
  }

  paintHero(left, top, width, height) {
    const heroHeight = Math.min(104, height * 0.2, width * 0.2 * (26 / 20));
    if (heroHeight < 64) return;

    const heroWidth = (heroHeight * 20) / 26;
    const hero = this.add.image(left + 24 + heroWidth / 2, top + height * 0.92, 'char-mirab');
    hero.setDisplaySize(heroWidth, heroHeight);
    hero.setOrigin(0.5, 1);
    hero.setTint(0x9fd6c8);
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

  // Dry soil is light and cracked; wet soil is dark, and it stays dark once
  // the pot has been watered.
  drawSoil(index) {
    const view = this.potViews[index];
    if (!view) return;

    const graphics = view.soil;
    graphics.clear();

    const wet = !this.dry[index] || this.watered[index];
    graphics.fillStyle(wet ? 0x6b4a33 : 0xd9c39a, 1);
    graphics.fillEllipse(0, 0, 64, 18);

    if (wet) {
      graphics.fillStyle(0x8f6a4c, 0.7);
      graphics.fillEllipse(-8, -3, 24, 6);
    } else {
      graphics.lineStyle(1, 0xa98b5e, 1);
      graphics.beginPath();
      graphics.moveTo(-20, -3);
      graphics.lineTo(-8, 2);
      graphics.lineTo(2, -2);
      graphics.strokePath();
      graphics.beginPath();
      graphics.moveTo(4, 6);
      graphics.lineTo(16, 1);
      graphics.strokePath();
      graphics.beginPath();
      graphics.moveTo(-4, 4);
      graphics.lineTo(-16, 7);
      graphics.strokePath();
    }

    view.sprout.setVisible(this.watered[index]);
  }

  wateredCount() {
    return this.dry.filter((dry, index) => dry && this.watered[index]).length;
  }

  refresh() {
    if (this.canHighlight) this.canHighlight.setVisible(this.picked);
    if (this.canLabel) {
      this.canLabel.setText(this.picked ? 'آب‌پاش در دست' : 'آب‌پاش');
      this.canLabel.setColor(
        this.picked ? `#${COLORS.teal.toString(16)}` : `#${COLORS.muted.toString(16)}`
      );
    }
  }

  showHint() {
    if (this.hintText) this.hintText.setText(this.hint);
  }

  onCan() {
    if (this.finished || this.busy) return;

    if (this.picked) {
      this.picked = false;
      const dryLeft = this.dry.some((dry, index) => dry && !this.watered[index]);
      if (dryLeft) this.mistakes += 1;
      this.hint = dryLeft
        ? 'هنوز گلدانی با خاک خشک مانده؛ جا نگذارش.'
        : 'آب‌پاش را زمین گذاشتی.';
      this.refresh();
      this.showHint();
      return;
    }

    this.picked = true;
    this.hint = 'آب‌پاش را برداشتی؛ گلدانی را بزن که خاکش خشک است.';
    haptic('tick');
    this.refresh();
    this.showHint();
  }

  onPot(index) {
    if (this.finished || this.busy) return;

    const wet = !this.dry[index] || this.watered[index];

    if (!this.picked) {
      // just looking at the soil, which is how the child decides
      this.hint = wet
        ? 'خاک این گلدان خیس و تیره است؛ آب لازم ندارد.'
        : 'خاک این گلدان خشک و ترک‌خورده است؛ آب لازم دارد.';
      haptic('tick');
      this.showHint();
      return;
    }

    if (this.watered[index]) {
      this.hint = 'این گلدان را آبیاری کردی؛ خاکش خیس است.';
      haptic('tick');
      this.showHint();
      return;
    }

    if (wet) {
      this.hint = 'این گلدان آب دارد! خاکش خیس است؛ گلدانِ خشک را پیدا کن.';
      this.mistakes += 1;
      haptic('wrong');
      this.showHint();
      return;
    }

    this.water(index);
  }

  water(index) {
    this.busy = true;
    this.watered[index] = true;
    this.drawSoil(index);

    const view = this.potViews[index];
    this.hint = 'آفرین! گلدانِ خشک را آب دادی.';
    this.showHint();
    haptic('drop');

    // water falls from the can onto the soil
    for (let drop = 0; drop < 4; drop++) {
      const bead = this.add.image(
        this.can ? this.can.x - 8 : this.scale.gameSize.width / 2,
        this.can ? this.can.y - 24 : 320,
        'icon-droplet'
      );
      bead.setDisplaySize(12, 15);
      bead.setTint(0x5fc6ec);
      bead.setDepth(3000);
      this.tweens.add({
        targets: bead,
        x: view.container.x + (drop - 1.5) * 12,
        y: view.container.y - 4,
        duration: 380,
        delay: drop * 80,
        ease: 'Quad.in',
        onComplete: () => bead.destroy()
      });
    }

    this.tweens.add({
      targets: view.sprout,
      scaleX: 1.2,
      scaleY: 1.2,
      duration: 220,
      yoyo: true,
      ease: 'Sine.inOut'
    });

    this.earned += DROPS_PER_TASK;
    this.progress.drops += DROPS_PER_TASK;
    saveProgress(this.progress);
    this.popDrops();
    if (this.pill) this.pill.setValue(this.progress.drops);

    this.time.delayedCall(760, () => {
      this.busy = false;
      if (this.wateredCount() >= DRY_POTS) this.finishStage();
      else this.build();
    });
  }

  // A droplet flies up to the drops counter while it ticks over.
  popDrops() {
    const { width: w, height: h } = this.scale.gameSize;
    const from = { x: w / 2, y: h * 0.45 };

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
    if (!this.progress.done.includes('garden')) this.progress.done.push('garden');
    for (const member of ['mirab', 'ghatreban', 'abyar', 'abpari', 'abino']) {
      if (!this.progress.team.includes(member)) this.progress.team.push(member);
    }
    if (this.mistakes === 0 && !this.progress.perfect.includes('garden')) {
      this.progress.perfect.push('garden');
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

    const title = label(this, 'همهٔ اعضای تیم آب آزاد شدند!', {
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
    figure.setTint(0x9fd6c8);
    card.add(figure);

    const about = label(this, 'من عاشق سؤال پرسیدنم! بیا رازهای آب را کشف کنیم.', {
      size: 14,
      color: COLORS.muted,
      wrap: cardWidth - 56
    }).setOrigin(0.5, 0);
    about.setPosition(0, figure.y + figureHeight + 8);
    card.add(about);

    const result = label(
      this,
      `باغچه سرحال شد و ${toPersian(this.earned)} قطره گرفتی. «جشن محله» روی نقشه باز شد.`,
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
