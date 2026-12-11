// The second neighborhood: the school's washroom. Eight taps, one meter. One
// of the taps drips, and the needle of the meter is how the children find it.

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
import { paintGlass } from '../ui/world.js';

const TAPS = 8;
const ROUNDS = 3;

const ASKS = [
  'در آبخوری مدرسه یک شیر چکه می‌کند و آب هدر می‌رود! شیرها را یکی‌یکی باز کن و به عقربهٔ مصرف‌سنج نگاه کن؛ بعد شیر چکه‌کننده را ببند.',
  'آفرین! یک شیر دیگر هم چکه می‌کند. دوباره شیرها را باز کن و عقربه را ببین.',
  'یکی مانده! آخرین شیر چکه‌کننده را پیدا کن و ببندش.'
];

export class SchoolScene extends Phaser.Scene {
  constructor() {
    super('School');
  }

  init() {
    this.progress = loadProgress();
    this.round = 0;
    this.leaky = Phaser.Math.Between(0, TAPS - 1);
    this.current = -1;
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
    startAmbient('school');

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      stopAmbient();
    });

    // Space opens or closes the next tap, Escape goes back to the map.
    this.input.keyboard.on('keydown-SPACE', () => this.tapNext());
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

  // The keyboard has no finger to point with, so it walks the taps in order.
  tapNext() {
    if (this.finished || this.busy) return;
    if (this.found) {
      this.onTap(this.current);
      return;
    }
    this.onTap((this.current + 1) % TAPS);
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
    this.needle = null;
    this.hintText = null;
    this.pill = null;
    this.tapViews = [];

    this.root.add(paintSky(this));

    const bar = makeTopBar(this, {
      title: 'مدرسه',
      drops: this.progress.drops,
      onBack: () => this.leave()
    });
    this.root.add(bar);
    this.pill = bar.pill;

    // --- the speech bubble with Ghatreban's mission ---
    const bubbleTop = compact ? 68 : 74;
    const bubbleWidth = Math.min(w - 26, 900);
    const bubbleRight = (w + bubbleWidth) / 2;

    const ask = this.finished
      ? 'همهٔ شیرهای چکه‌کننده را بستیم! حالا آب مدرسه هدر نمی‌رود.'
      : ASKS[Math.min(this.round, ASKS.length - 1)];

    const askText = missionText(this, ask, {
      size: compact ? 14 : 16,
      wrap: bubbleWidth - 52
    });
    askText.setPosition(bubbleRight - 14, bubbleTop + (compact ? 38 : 44));
    this.mission = askText;

    const bubbleHeight = Math.max(compact ? 82 : 96, askText.height + (compact ? 54 : 66));

    const bubble = this.add.graphics();
    bubble.fillStyle(COLORS.deep, 0.12);
    bubble.fillRoundedRect(bubbleRight - bubbleWidth, bubbleTop + 5, bubbleWidth, bubbleHeight, 20);
    bubble.fillStyle(COLORS.paper, 1);
    bubble.fillRoundedRect(bubbleRight - bubbleWidth, bubbleTop, bubbleWidth, bubbleHeight, 20);
    this.root.add(bubble);

    const speaker = label(this, 'قطره‌بان', {
      size: compact ? 12 : 14,
      color: COLORS.teal,
      bold: true
    }).setOrigin(1, 0);
    speaker.setPosition(bubbleRight - 14, bubbleTop + (compact ? 12 : 16));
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
      color: COLORS.paper,
      stroke: COLORS.deep,
      align: 'right',
      wrap: w - 56
    }).setOrigin(1, 0);
    hintText.setPosition(bubbleRight - 14, bubbleBottom + (compact ? 4 : 8));
    this.root.add(hintText);
    this.hintText = hintText;

    // --- three droplets showing how much of the mission is done ---
    const dotsY = bubbleBottom + (compact ? 30 : 46);
    this.root.add(panel(this, 110, 31, 15, COLORS.deep, 0.94).setPosition(w / 2, dotsY));
    for (let index = 0; index < ROUNDS; index++) {
      const done = index < this.round || this.finished;
      const drop = this.add.image(w / 2 + (index - 1) * 32, dotsY, 'icon-droplet');
      drop.setDisplaySize(compact ? 22 : 26, compact ? 22 : 26);
      drop.setTint(done ? COLORS.sky : COLORS.paper);
      drop.setAlpha(done ? 1 : 0.55);
      this.root.add(drop);
    }

    // --- the meter, with Ghatreban standing beside it ---
    const rowTop = dotsY + (compact ? 20 : 26);
    const meterHeight = compact ? 78 : 112;
    const heroHeight = Math.min(150, meterHeight * 1.05, w * 0.3 * (26 / 20));
    const heroWidth = heroHeight * (20 / 26);
    const showHero = heroHeight >= 78;

    const meterWidth = Math.min(w - 32 - (showHero ? heroWidth + 14 : 0), 300);
    const groupWidth = meterWidth + (showHero ? heroWidth + 14 : 0);
    const groupLeft = (w - groupWidth) / 2;
    const meterX = groupLeft + (showHero ? heroWidth + 14 : 0) + meterWidth / 2;
    const heroX = groupLeft + heroWidth / 2;

    this.paintMeter(meterX, rowTop, meterWidth, meterHeight);

    if (showHero) {
      const hero = this.add.image(heroX, rowTop + meterHeight + 4, 'char-ghatreban');
      hero.setDisplaySize(heroWidth, heroHeight);
      hero.setOrigin(0.5, 1);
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

    // --- eight taps in the washroom ---
    const tapsTop = rowTop + meterHeight + (compact ? 10 : 20);
    const tapsBottom = h - 17;
    const rows = (tapsBottom - tapsTop) / 2 >= 110 ? 2 : 1;
    const columns = TAPS / rows;
    const playWidth = Math.min(w - 24, 940);
    const playLeft = (w - playWidth) / 2;
    const cellWidth = playWidth / columns;
    const cellHeight = (tapsBottom - tapsTop) / rows;
    this.root.add(paintGlass(this, playLeft, tapsTop, playWidth, tapsBottom - tapsTop, 22, 0.39));

    for (let index = 0; index < TAPS; index++) {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const x = playLeft + cellWidth * (column + 0.5);
      const y = tapsTop + cellHeight * (row + 0.5);
      const scale = Math.min(cellWidth / 96, cellHeight / 176, 1.15);

      this.paintTap(index, x, y, scale);

      const zone = this.add.zone(x, y, cellWidth - 4, cellHeight - 4);
      zone.setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => this.onTap(index));
      this.root.add(zone);
    }

    this.refreshTaps();
    if (this.needle) {
      this.needle.setRotation(Math.PI + (this.current === -1 ? 0.04 : this.found ? 0.95 : 0.24) * Math.PI);
    }
  }

  paintMeter(x, top, width, height) {
    const card = panel(this, width, height, 20, COLORS.white, 0.96);
    card.setPosition(x, top + height / 2);
    this.root.add(card);

    const title = label(this, 'مصرف‌سنج', {
      size: height < 90 ? 11 : 13,
      color: COLORS.muted,
      bold: true
    }).setOrigin(1, 0);
    title.setPosition(x + width / 2 - 12, top + 6);
    this.root.add(title);

    const radius = Math.min(width * 0.3, height * 0.52);
    const arcX = x;
    const arcY = top + height - 12;

    const gauge = this.add.graphics();
    gauge.setPosition(arcX, arcY);

    gauge.lineStyle(10, COLORS.green, 1);
    gauge.beginPath();
    gauge.arc(0, 0, radius, Math.PI, Math.PI + 0.55 * Math.PI);
    gauge.strokePath();

    gauge.lineStyle(10, 0xf0c14f, 1);
    gauge.beginPath();
    gauge.arc(0, 0, radius, Math.PI + 0.56 * Math.PI, Math.PI + 0.8 * Math.PI);
    gauge.strokePath();

    gauge.lineStyle(10, COLORS.red, 1);
    gauge.beginPath();
    gauge.arc(0, 0, radius, Math.PI + 0.81 * Math.PI, Math.PI * 2);
    gauge.strokePath();

    this.root.add(gauge);

    const needle = this.add.container(arcX, arcY);
    const bar = this.add.graphics();
    bar.fillStyle(COLORS.deep, 1);
    bar.fillRoundedRect(0, -3, radius - 4, 6, 3);
    bar.fillStyle(COLORS.orange, 1);
    bar.fillRoundedRect(radius - 16, -4, 12, 8, 4);
    needle.add(bar);
    needle.setRotation(Math.PI + 0.04 * Math.PI);
    this.root.add(needle);
    this.needle = needle;

    const hub = this.add.graphics();
    hub.setPosition(arcX, arcY);
    hub.fillStyle(COLORS.deep, 1);
    hub.fillCircle(0, 0, height < 90 ? 5 : 7);
    this.root.add(hub);

    const low = label(this, 'کم', {
      size: height < 90 ? 10 : 11,
      color: COLORS.green,
      bold: true
    }).setOrigin(0.5, 0);
    low.setPosition(arcX - radius + 6, top + height - 10);
    this.root.add(low);

    const high = label(this, 'زیاد', {
      size: height < 90 ? 10 : 11,
      color: COLORS.red,
      bold: true
    }).setOrigin(0.5, 0);
    high.setPosition(arcX + radius - 6, top + height - 10);
    this.root.add(high);
  }

  paintTap(index, x, y, scale) {
    const tap = this.add.container(x, y);
    tap.setScale(scale);

    // the washbasin, with the water in it shown on top of the porcelain
    const basin = this.add.graphics();
    basin.fillStyle(0xdfeef6, 1);
    basin.fillRoundedRect(-40, 18, 80, 48, 14);
    basin.fillStyle(0xffffff, 1);
    basin.fillRoundedRect(-40, 14, 80, 30, 12);
    tap.add(basin);

    const water = this.add.graphics();
    water.fillStyle(COLORS.sky, 1);
    water.fillRoundedRect(-34, 20, 68, 22, 10);
    tap.add(water);

    // the tap itself: a pipe with a spout, and a lever the child turns
    const metal = this.add.graphics();
    metal.fillStyle(0x9fb6c4, 1);
    metal.fillRoundedRect(-6, -62, 12, 84, 6);
    metal.fillStyle(0xcfe0ea, 1);
    metal.fillRoundedRect(-6, -62, 5, 84, 3);
    metal.fillStyle(0x9fb6c4, 1);
    metal.fillRoundedRect(-34, -62, 36, 12, 6);
    metal.fillStyle(0x7f95a3, 1);
    metal.fillRoundedRect(-4, -2, 8, 22, 4);
    tap.add(metal);

    const handle = this.add.graphics();
    handle.setPosition(16, -44);
    tap.add(handle);

    // the drops that fall while a tap is open
    const drips = this.add.container(-26, -48);
    for (let drop = 0; drop < 2; drop++) {
      const bead = this.add.image(0, 0, 'icon-droplet');
      bead.setDisplaySize(10, 13);
      bead.setTint(0x4fbfe6);
      bead.setAlpha(0.9);
      drips.add(bead);
      this.tweens.add({
        targets: bead,
        y: 68,
        alpha: 0.25,
        duration: 900,
        delay: drop * 320,
        repeat: -1,
        ease: 'Quad.in'
      });
    }
    tap.add(drips);

    // a ring around the tap the child has just found
    const alert = this.add.graphics();
    alert.lineStyle(4, COLORS.orange, 0.9);
    alert.strokeCircle(0, -16, 46);
    tap.add(alert);

    this.root.add(tap);

    this.tapViews.push({ index, handle, water, drips, alert, pulsed: false });
  }

  refreshTaps() {
    for (const view of this.tapViews) {
      const open = this.current === view.index;
      const leaking = open && this.found;

      view.handle.clear();
      view.handle.fillStyle(open ? COLORS.teal : COLORS.gray, 1);
      view.handle.fillRoundedRect(-4, -16, 8, 32, 4);
      view.handle.fillStyle(COLORS.white, 0.7);
      view.handle.fillRoundedRect(-4, -16, 3, 32, 2);
      view.handle.setRotation(open ? -0.55 : 0.55);

      view.water.setVisible(open);
      view.drips.setVisible(open);
      view.alert.setVisible(leaking);

      if (leaking && !view.pulsed) {
        view.pulsed = true;
        this.tweens.add({
          targets: view.alert,
          alpha: 0.2,
          duration: 520,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.inOut'
        });
      }
      if (!leaking) {
        view.pulsed = false;
        this.tweens.killTweensOf(view.alert);
        view.alert.setAlpha(1);
      }
    }
  }

  onTap(index) {
    if (this.finished || this.busy) return;

    // Tapping the tap that is already open closes it again.
    if (this.current === index) {
      if (this.found) {
        this.closeLeak();
        return;
      }

      this.current = -1;
      this.setMeter(0.04);
      this.hint = 'این شیر چکه نمی‌کرد. یکی دیگر را امتحان کن.';
      haptic('tick');
      this.refreshTaps();
      this.showHint();
      return;
    }

    // A new tap: only one is open at a time, so the needle speaks clearly.
    this.current = index;
    this.found = index === this.leaky;
    this.setMeter(this.found ? 0.95 : 0.24);
    this.hint = this.found
      ? 'عقربه بالا رفت؛ همین شیر چکه می‌کند! دوباره لمسش کن تا ببندیش.'
      : 'عقربه فقط کمی بالا رفت. این شیر چکه نمی‌کند.';
    haptic(this.found ? 'drop' : 'tick');
    this.refreshTaps();
    this.showHint();
  }

  showHint() {
    if (this.hintText) this.hintText.setText(this.hint);
  }

  setMeter(level) {
    if (!this.needle) return;
    this.tweens.add({
      targets: this.needle,
      rotation: Math.PI + level * Math.PI,
      duration: 420,
      ease: 'Cubic.out'
    });
  }

  closeLeak() {
    this.busy = true;
    this.current = -1;
    this.found = false;
    this.setMeter(0.04);
    this.hint = 'آفرین! شیر چکه‌کننده را بستی.';
    this.refreshTaps();
    this.showHint();

    this.earned += DROPS_PER_TASK;
    this.progress.drops += DROPS_PER_TASK;
    saveProgress(this.progress);
    haptic('drop');

    this.popDrops();
    if (this.pill) this.pill.setValue(this.progress.drops);

    this.time.delayedCall(840, () => {
      this.busy = false;
      this.round += 1;
      if (this.round >= ROUNDS) this.finishStage();
      else this.startRound();
    });
  }

  startRound() {
    const previous = this.leaky;
    let leaky = Phaser.Math.Between(0, TAPS - 1);
    while (leaky === previous) leaky = Phaser.Math.Between(0, TAPS - 1);

    this.leaky = leaky;
    this.current = -1;
    this.found = false;
    this.hint = '';
    this.build();
  }

  // A droplet flies up to the drops counter while it ticks over.
  popDrops() {
    const { width: w, height: h } = this.scale.gameSize;
    const from = { x: w - 60, y: this.needle ? this.needle.y : h * 0.4 };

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
    if (!this.progress.done.includes('school')) this.progress.done.push('school');
    if (!this.progress.team.includes('ghatreban')) this.progress.team.push('ghatreban');
    if (!this.progress.team.includes('abyar')) this.progress.team.push('abyar');
    if (this.mistakes === 0 && !this.progress.perfect.includes('school')) {
      this.progress.perfect.push('school');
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

    const title = label(this, 'کارت قطره‌بان گرفتی!', {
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
      `مدرسه حل شد و ${toPersian(this.earned)} قطره گرفتی. آب‌یار آزاد شد و محلهٔ حیاط باز شد.`,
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
