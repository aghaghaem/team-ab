// The last stop: the neighborhood party. Every problem of the game comes back
// once, and the child picks which member of the water team solves it.

import {
  COLORS,
  label,
  makeTopBar,
  makeButton,
  paintSky,
  panel,
  toPersian
} from '../ui/ui.js';
import { STAGES, TEAM, DROPS_PER_TASK, isGoldenTeam } from '../game/stages.js';
import { loadProgress, saveProgress, resetProgress } from '../game/state.js';
import { haptic } from '../game/feedback.js';
import { startPartyMusic, stopPartyMusic } from '../audio.js';

const PROBLEMS = [
  {
    stageId: 'abpari',
    icon: 'shower-head',
    text: 'دوش گرفتن طولانی شده و آب زیادی مصرف می‌شود.',
    answer: 'abpari',
    options: ['abpari', 'mirab', 'abyar']
  },
  {
    stageId: 'school',
    icon: 'droplet',
    text: 'شیر آبخوری مدرسه چکه می‌کند.',
    answer: 'ghatreban',
    options: ['ghatreban', 'abino']
  },
  {
    stageId: 'yard',
    icon: 'wrench',
    text: 'لولهٔ حیاط محله نشتی دارد.',
    answer: 'abyar',
    options: ['abyar', 'abpari', 'ghatreban']
  },
  {
    stageId: 'garden',
    icon: 'flower-2',
    text: 'باغچه بیش از اندازه آب می‌خورد.',
    answer: 'abino',
    options: ['abino', 'mirab']
  },
  {
    stageId: 'home',
    icon: 'house',
    text: 'موقع ظرف‌شستن در خانه آب هدر می‌رود.',
    answer: 'mirab',
    options: ['mirab', 'abpari', 'abyar']
  }
];

const TINTS = {
  mirab: null,
  ghatreban: null,
  abyar: 0xa8e0c0,
  abpari: 0xc0a6e8,
  abino: 0x9fd6c8
};

export class FestivalScene extends Phaser.Scene {
  constructor() {
    super('Festival');
  }

  init() {
    this.progress = loadProgress();
    this.problems = PROBLEMS.map((problem) => ({
      ...problem,
      options: Phaser.Utils.Array.Shuffle([...problem.options])
    }));
    this.index = 0;
    this.solved = {};
    this.earned = 0;
    this.hint = '';
    this.finished = false;
    this.busy = false;
  }

  create() {
    this.build();
    startPartyMusic();

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      stopPartyMusic();
    });

    // Space picks the next helper, Escape and Enter go back to the map.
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
    const problem = this.problems[this.index];
    if (!problem) return;
    this.walked = ((this.walked ?? -1) + 1) % problem.options.length;
    this.onChoice(problem.options[this.walked], null);
  }

  build() {
    const { width: w, height: h } = this.scale.gameSize;
    const compact = h < 560;

    this.tweens.killAll();
    if (this.final) {
      this.final.destroy(true);
      this.final = null;
    }
    if (this.root) this.root.destroy(true);
    this.root = this.add.container(0, 0);
    this.markers = [];
    this.hintText = null;
    this.pill = null;
    this.walked = -1;

    this.root.add(paintSky(this, [0xfdf6ff, 0xf8efff, 0xf3e9fc, 0xeee2f7]));

    const bar = makeTopBar(this, {
      title: 'جشن محله',
      drops: this.progress.drops,
      onBack: () => this.leave()
    });
    this.root.add(bar);
    this.pill = bar.pill;

    // --- the speech bubble: the whole team speaks here ---
    const bubbleTop = compact ? 66 : 74;
    const bubbleWidth = w - 28;
    const bubbleRight = w - 20;
    // After the last problem the end card covers the screen, but a resize can
    // still rebuild this screen, so keep drawing something valid.
    const problem = this.problems[Math.min(this.index, this.problems.length - 1)];

    const ask = `همه با هم جشن می‌گیریم! برای هر مشکل، کمک درست را از تیم آب انتخاب کن. (${
      toPersian(Math.min(this.index + 1, this.problems.length))
    } از ${toPersian(this.problems.length)})`;

    const askText = label(this, ask, {
      size: compact ? 13 : 16,
      color: COLORS.ink,
      bold: true,
      align: 'right',
      wrap: bubbleWidth - 52
    });
    askText.setOrigin(1, 0);
    askText.setPosition(bubbleRight, bubbleTop + (compact ? 34 : 42));

    const bubbleHeight = Math.max(compact ? 70 : 88, askText.height + (compact ? 44 : 60));

    const bubble = this.add.graphics();
    bubble.fillStyle(COLORS.deep, 0.12);
    bubble.fillRoundedRect(bubbleRight - bubbleWidth, bubbleTop + 5, bubbleWidth, bubbleHeight, 20);
    bubble.fillStyle(COLORS.paper, 1);
    bubble.fillRoundedRect(bubbleRight - bubbleWidth, bubbleTop, bubbleWidth, bubbleHeight, 20);
    this.root.add(bubble);

    const speaker = label(this, 'تیم آب', {
      size: compact ? 12 : 14,
      color: COLORS.teal,
      bold: true
    }).setOrigin(1, 0);
    speaker.setPosition(bubbleRight, bubbleTop + (compact ? 10 : 16));
    this.root.add(speaker);
    this.root.add(askText);

    const bubbleBottom = bubbleTop + bubbleHeight;

    const hintText = label(this, this.hint, {
      size: compact ? 12 : 13,
      color: COLORS.red,
      align: 'right',
      wrap: w - 56
    }).setOrigin(1, 0);
    hintText.setPosition(w - 26, bubbleBottom + (compact ? 2 : 6));
    this.root.add(hintText);
    this.hintText = hintText;

    // --- the map of the five neighborhoods, which shows every result ---
    const left = 12;
    const panelWidth = w - 24;
    const stripTop = bubbleBottom + (compact ? 20 : 30);
    const stripHeight = compact ? 58 : 86;

    this.paintStrip(left, stripTop, panelWidth, stripHeight);

    // --- the problem of this round ---
    const cardTop = stripTop + stripHeight + (compact ? 10 : 16);
    const cardHeight = compact ? 84 : 124;
    this.paintProblem(problem, left, cardTop, panelWidth, cardHeight);

    // --- the helpers to choose from ---
    const choicesTop = cardTop + cardHeight + (compact ? 8 : 14);
    const choicesHeight = Math.max(70, h - 14 - choicesTop);
    const gap = 10;
    const choiceWidth =
      (panelWidth - gap * (problem.options.length - 1)) / problem.options.length;
    const choiceHeight = Math.min(compact ? 84 : 150, choicesHeight - 8);

    problem.options.forEach((memberId, position) => {
      const x = left + choiceWidth / 2 + position * (choiceWidth + gap);
      const y = choicesTop + choiceHeight / 2;
      this.paintChoice(memberId, x, y, choiceWidth, choiceHeight);
    });

    this.refreshStrip();
  }

  paintStrip(left, top, width, height) {
    const strip = panel(this, width, height, 18, COLORS.white, 0.94);
    strip.setPosition(left + width / 2, top + height / 2);
    this.root.add(strip);

    const radius = Math.min(26, height * 0.34);

    STAGES.forEach((stage, index) => {
      const x = left + (width * (index + 0.5)) / STAGES.length;
      const y = top + height / 2;

      const plate = this.add.graphics();
      this.root.add(plate);

      const icon = this.add.image(x, y, `icon-${stage.icon}`);
      icon.setDisplaySize(radius * 1.15, radius * 1.15);
      this.root.add(icon);

      this.markers.push({ id: stage.id, x, y, radius, plate, icon, color: stage.color });
    });
  }

  paintProblem(problem, left, top, width, height) {
    const card = panel(this, width, height, 20, COLORS.paper, 1);
    card.setPosition(left + width / 2, top + height / 2);
    this.root.add(card);

    const iconBox = this.add.graphics();
    const size = Math.min(height - 26, 64);
    iconBox.fillStyle(COLORS.mist, 1);
    iconBox.fillRoundedRect(left + 14, top + (height - size) / 2, size, size, 14);
    this.root.add(iconBox);

    const icon = this.add.image(left + 14 + size / 2, top + height / 2, `icon-${problem.icon}`);
    icon.setDisplaySize(size * 0.6, size * 0.6);
    icon.setTint(COLORS.teal);
    this.root.add(icon);

    const textLeft = left + size + 28;
    const text = label(this, problem.text, {
      size: Math.min(16, height * 0.16),
      color: COLORS.ink,
      bold: true,
      align: 'right',
      wrap: left + width - 16 - textLeft
    }).setOrigin(1, 0);
    text.setPosition(left + width - 16, top + (height - text.height) / 2);
    this.root.add(text);
  }

  paintChoice(memberId, x, y, width, height) {
    const member = TEAM[memberId];
    const card = this.add.container(x, y);
    card.add(panel(this, width, height, 16, COLORS.white, 0.97));

    const avatarHeight = Math.min(height * 0.5, 76);
    const avatarWidth = (avatarHeight * 20) / 26;
    const avatar = this.add.image(0, -height * 0.12, member.texture);
    avatar.setDisplaySize(avatarWidth, avatarHeight);
    avatar.setOrigin(0.5, 0.5);
    const tint = TINTS[memberId];
    if (tint) avatar.setTint(tint);
    card.add(avatar);

    const name = label(this, member.name, {
      size: Math.min(14, width * 0.2),
      color: COLORS.deep,
      bold: true,
      wrap: width - 10
    }).setOrigin(0.5, 0);
    name.setPosition(0, height * 0.28);
    card.add(name);

    this.root.add(card);

    const zone = this.add.zone(x, y, width, height);
    zone.setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.onChoice(memberId, card));
    this.root.add(zone);
  }

  refreshStrip() {
    for (const marker of this.markers) {
      const done = this.solved[marker.id] === true;

      marker.plate.clear();
      marker.plate.fillStyle(done ? marker.color : 0xe3edf3, 1);
      marker.plate.fillCircle(marker.x, marker.y, marker.radius);
      marker.icon.setTint(done ? COLORS.white : COLORS.gray);
    }
  }

  onChoice(memberId, card) {
    if (this.finished || this.busy) return;

    const problem = this.problems[this.index];
    if (!problem) return;

    if (memberId !== problem.answer) {
      this.hint = 'این یکی مأموریت دیگری دارد؛ یکی دیگر را انتخاب کن.';
      haptic('wrong');
      this.showHint();

      if (card) {
        this.tweens.add({
          targets: card,
          x: card.x + 6,
          duration: 60,
          yoyo: true,
          repeat: 2
        });
      }
      return;
    }

    this.celebrate(problem);
  }

  celebrate(problem) {
    this.busy = true;
    this.solved[problem.stageId] = true;
    this.earned += DROPS_PER_TASK;
    this.progress.drops += DROPS_PER_TASK;
    saveProgress(this.progress);

    this.hint = 'آفرین! این کار همان عضو تیم بود.';
    this.showHint();
    haptic('drop');
    this.popDrops();
    if (this.pill) this.pill.setValue(this.progress.drops);

    this.refreshStrip();

    const marker = this.markers.find((entry) => entry.id === problem.stageId);
    if (marker) this.flourish(problem.stageId, marker);

    this.time.delayedCall(950, () => {
      this.busy = false;
      this.index += 1;
      if (this.index >= this.problems.length) this.finishStage();
      else this.build();
    });
  }

  // What the child sees change on the map: the drip stops, the meter needle
  // falls and the garden flowers perk up.
  flourish(stageId, marker) {
    if (stageId === 'home') {
      for (let index = 0; index < 3; index++) {
        const drop = this.add.image(marker.x, marker.y + 6, 'icon-droplet');
        drop.setDisplaySize(12, 14);
        drop.setTint(0x4fbfe6);
        this.root.add(drop);
        this.tweens.add({
          targets: drop,
          y: drop.y + 26,
          alpha: 0,
          duration: 520,
          delay: index * 140,
          onComplete: () => drop.destroy()
        });
      }
    }

    if (stageId === 'school') {
      const needle = this.add.graphics();
      needle.lineStyle(3, COLORS.red, 1);
      needle.beginPath();
      needle.moveTo(marker.x, marker.y);
      needle.lineTo(marker.x + marker.radius - 2, marker.y - 6);
      needle.strokePath();
      this.root.add(needle);
      this.tweens.add({
        targets: needle,
        angle: 70,
        duration: 620,
        ease: 'Cubic.out',
        onComplete: () => needle.destroy()
      });
    }

    if (stageId === 'yard') {
      const wrench = this.add.image(marker.x, marker.y, 'icon-wrench');
      wrench.setDisplaySize(20, 20);
      wrench.setTint(COLORS.deep);
      this.root.add(wrench);
      this.tweens.add({
        targets: wrench,
        angle: 30,
        duration: 160,
        yoyo: true,
        repeat: 2,
        onComplete: () => wrench.destroy()
      });
    }

    if (stageId === 'garden') {
      for (let index = 0; index < 2; index++) {
        const flower = this.add.graphics();
        flower.fillStyle(COLORS.green, 1);
        flower.fillRoundedRect(-1.5, 0, 3, 10, 1);
        flower.fillStyle(0xf2b8d0, 1);
        flower.fillCircle(0, -2, 5);
        flower.setPosition(marker.x + (index - 0.5) * 14, marker.y + 4);
        flower.setScale(0.4);
        this.root.add(flower);
        this.tweens.add({
          targets: flower,
          scaleX: 1.1,
          scaleY: 1.1,
          duration: 520,
          delay: index * 120,
          ease: 'Back.out'
        });
      }
    }

    if (stageId === 'abpari') {
      const shower = this.add.image(marker.x, marker.y, 'icon-shower-head');
      shower.setDisplaySize(18, 18);
      shower.setTint(COLORS.teal);
      this.root.add(shower);
      this.tweens.add({
        targets: shower,
        scaleX: 1.6,
        scaleY: 1.6,
        alpha: 0,
        duration: 700,
        onComplete: () => shower.destroy()
      });
    }

    this.tweens.add({
      targets: marker.icon,
      scaleX: 1.5,
      scaleY: 1.5,
      duration: 220,
      yoyo: true,
      ease: 'Sine.inOut'
    });
  }

  showHint() {
    if (this.hintText) this.hintText.setText(this.hint);
  }

  // A droplet flies up to the drops counter while it ticks over.
  popDrops() {
    const { width: w, height: h } = this.scale.gameSize;
    const from = { x: w / 2, y: h * 0.4 };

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
    haptic('unlock');
    this.time.delayedCall(400, () => this.showFinal());
  }

  // The end screen: the badge of the whole team and the way back to the start.
  showFinal() {
    if (this.final) this.final.destroy(true);

    const { width: w, height: h } = this.scale.gameSize;
    const layer = this.add.container(0, 0).setDepth(6000);
    this.final = layer;

    const shade = this.add.graphics();
    shade.fillStyle(COLORS.deep, 0.55);
    shade.fillRect(0, 0, w, h);
    layer.add(shade);

    const blocker = this.add.zone(w / 2, h / 2, w, h).setInteractive();
    layer.add(blocker);

    const cardWidth = Math.min(w - 40, 370);
    const cardHeight = Math.min(h - 70, 460);
    const card = this.add.container(w / 2, h / 2);
    card.add(panel(this, cardWidth, cardHeight, 26, COLORS.paper, 1));

    const title = label(this, 'جشن محله!', {
      size: 24,
      color: COLORS.teal,
      bold: true,
      wrap: cardWidth - 48
    }).setOrigin(0.5, 0);
    title.setPosition(0, -cardHeight / 2 + 22);
    card.add(title);

    // the badge: all five members of the water team together
    const badgeSize = Math.min(78, cardWidth * 0.22);
    const badgeTop = title.y + title.height + 12;
    const badge = this.add.graphics();
    badge.fillStyle(COLORS.mist, 1);
    badge.fillRoundedRect(-cardWidth / 2 + 20, badgeTop, cardWidth - 40, badgeSize + 16, 18);
    card.add(badge);

    const members = ['mirab', 'ghatreban', 'abyar', 'abpari', 'abino'];
    members.forEach((memberId, index) => {
      const member = TEAM[memberId];
      const x = -cardWidth / 2 + 20 + ((cardWidth - 40) * (index + 0.5)) / members.length;
      const avatarHeight = badgeSize * 0.9;
      const avatar = this.add.image(x, badgeTop + badgeSize / 2 + 8, member.texture);
      avatar.setDisplaySize((avatarHeight * 20) / 26, avatarHeight);
      const tint = TINTS[memberId];
      if (tint) avatar.setTint(tint);
      card.add(avatar);
    });

    // A golden team solved every neighborhood without a wrong tap: the badge
    // of the team is then framed in gold.
    if (isGoldenTeam(this.progress)) {
      const frame = this.add.graphics();
      frame.lineStyle(4, 0xf2b93b, 1);
      frame.strokeRoundedRect(
        -cardWidth / 2 + 16,
        badgeTop - 4,
        cardWidth - 32,
        badgeSize + 24,
        20
      );
      card.add(frame);
    }

    const text = label(
      this,
      `همهٔ پنج محله حل شدند و ${toPersian(this.progress.drops)} قطره جمع کردی. تیم آب کنار هم در جشن محله است!`,
      { size: 15, color: COLORS.ink, wrap: cardWidth - 56 }
    ).setOrigin(0.5, 0);
    text.setPosition(0, badgeTop + badgeSize + 26);
    card.add(text);

    const buttonWidth = (cardWidth - 70) / 2;
    const buttonY = cardHeight / 2 - 52;

    const guide = makeButton(this, {
      width: buttonWidth,
      height: 50,
      radius: 25,
      text: 'راهنمای معلم',
      bg: COLORS.white,
      fg: COLORS.deep,
      size: 14,
      onTap: () => this.scene.start('Teacher', { from: 'Festival' })
    });
    guide.setPosition(-(buttonWidth + 10) / 2, buttonY);
    card.add(guide);

    const again = makeButton(this, {
      width: buttonWidth,
      height: 50,
      radius: 25,
      text: 'بازی از اول',
      icon: 'rotate-ccw',
      bg: COLORS.teal,
      size: 14,
      onTap: () => {
        resetProgress();
        this.scene.start('Home');
      }
    });
    again.setPosition((buttonWidth + 10) / 2, buttonY);
    card.add(again);

    const signature = label(this, 'GH.MORADI', {
      size: 10,
      color: COLORS.gray
    }).setOrigin(0, 0.5);
    signature.setPosition(-cardWidth / 2 + 16, cardHeight / 2 - 14);
    card.add(signature);

    layer.add(card);
  }
}
